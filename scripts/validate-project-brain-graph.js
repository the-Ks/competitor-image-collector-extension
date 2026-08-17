#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const brainRoot = path.join(repoRoot, '.project-brain');
const homeRel = 'HOME.md';
const categoryIndexes = [
  'REPORTS/extension/README.md',
  'REPORTS/system/README.md',
  'REPORTS/integration/README.md',
];

function toPosix(value) {
  return value.replace(/\\/g, '/');
}

function relFromBrain(filePath) {
  return toPosix(path.relative(brainRoot, filePath));
}

function withoutMd(value) {
  return toPosix(value).replace(/\.md$/i, '').replace(/^\/+|\/+$/g, '').toLowerCase();
}

function walkMarkdown(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const output = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      output.push(...walkMarkdown(fullPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      output.push(fullPath);
    }
  }
  return output;
}

function extractLinks(markdown) {
  const links = [];

  for (const match of markdown.matchAll(/\[\[([^\]\n]+)\]\]/g)) {
    const raw = match[1];
    const target = raw.split('|')[0].split('#')[0].trim();
    if (target) {
      links.push({ type: 'wiki', raw, target });
    }
  }

  for (const match of markdown.matchAll(/\[[^\]\n]*\]\(([^)\n]+\.md(?:#[^)]+)?)\)/g)) {
    const raw = match[1].trim();
    const target = raw.split('#')[0].trim();
    if (target && !/^[a-z]+:/i.test(target)) {
      links.push({ type: 'markdown', raw, target });
    }
  }

  return links;
}

function makeIndexes(files) {
  const relFiles = files.map(relFromBrain).sort((a, b) => a.localeCompare(b));
  const relSet = new Set(relFiles);
  const byNoExt = new Map(relFiles.map((file) => [withoutMd(file), file]));
  const byBasename = new Map();

  for (const file of relFiles) {
    const stem = path.posix.basename(file, '.md').toLowerCase();
    if (!byBasename.has(stem)) {
      byBasename.set(stem, []);
    }
    byBasename.get(stem).push(file);
  }

  return { relFiles, relSet, byNoExt, byBasename };
}

function resolveLink(sourceRel, link, indexes) {
  const rawTarget = toPosix(link.target).replace(/^\.\//, '');

  if (link.type === 'markdown') {
    const candidate = path.posix.normalize(path.posix.join(path.posix.dirname(sourceRel), rawTarget));
    if (indexes.relSet.has(candidate)) {
      return { ok: true, target: candidate };
    }
    return { ok: false, kind: 'broken', target: candidate };
  }

  if (rawTarget.includes('/')) {
    const candidate = path.posix.normalize(rawTarget.toLowerCase().endsWith('.md') ? rawTarget : `${rawTarget}.md`);
    if (indexes.relSet.has(candidate)) {
      return { ok: true, target: candidate };
    }
    return { ok: false, kind: 'broken', target: candidate };
  }

  const matches = indexes.byBasename.get(rawTarget.toLowerCase()) || [];
  if (matches.length === 1) {
    return { ok: true, target: matches[0] };
  }
  if (matches.length > 1) {
    return { ok: false, kind: 'ambiguous', matches };
  }
  return { ok: false, kind: 'broken', target: rawTarget };
}

function depthFirst(start, graph) {
  const seen = new Set();
  const stack = [start];
  while (stack.length > 0) {
    const node = stack.pop();
    if (seen.has(node)) {
      continue;
    }
    seen.add(node);
    for (const next of graph.get(node) || []) {
      if (!seen.has(next)) {
        stack.push(next);
      }
    }
  }
  return seen;
}

function validateCategoryCoverage(categoryIndex, graph, allFiles) {
  const categoryDir = path.posix.dirname(categoryIndex);
  const expected = allFiles.filter((file) => file.startsWith(`${categoryDir}/`) && file !== categoryIndex);
  const linked = graph.get(categoryIndex) || new Set();
  return expected.filter((file) => !linked.has(file));
}

function main() {
  if (!fs.existsSync(brainRoot)) {
    throw new Error(`Missing project brain: ${brainRoot}`);
  }

  const files = walkMarkdown(brainRoot);
  const indexes = makeIndexes(files);
  const graph = new Map(indexes.relFiles.map((file) => [file, new Set()]));
  const reverse = new Map(indexes.relFiles.map((file) => [file, new Set()]));
  const brokenLinks = [];
  const ambiguousLinks = [];
  const utf8Failures = [];
  const frontmatterFailures = [];

  for (const filePath of files) {
    const sourceRel = relFromBrain(filePath);
    let markdown;
    try {
      markdown = fs.readFileSync(filePath, 'utf8');
    } catch (error) {
      utf8Failures.push({ source: sourceRel, error: String(error) });
      continue;
    }

    if (!markdown.startsWith('---')) {
      frontmatterFailures.push(sourceRel);
    }

    for (const link of extractLinks(markdown)) {
      const resolved = resolveLink(sourceRel, link, indexes);
      if (resolved.ok) {
        graph.get(sourceRel).add(resolved.target);
        reverse.get(resolved.target)?.add(sourceRel);
      } else if (resolved.kind === 'ambiguous') {
        ambiguousLinks.push({ source: sourceRel, link: link.raw, matches: resolved.matches });
      } else {
        brokenLinks.push({ source: sourceRel, link: link.raw, target: resolved.target });
      }
    }
  }

  const reachable = depthFirst(homeRel, graph);
  const unreachable = indexes.relFiles.filter((file) => !reachable.has(file));
  const orphanNotes = indexes.relFiles.filter((file) => {
    return (graph.get(file)?.size || 0) === 0 && (reverse.get(file)?.size || 0) === 0;
  });

  const undirected = new Map(indexes.relFiles.map((file) => [file, new Set()]));
  for (const [source, targets] of graph.entries()) {
    for (const target of targets) {
      if (!undirected.has(target)) {
        continue;
      }
      undirected.get(source).add(target);
      undirected.get(target).add(source);
    }
  }

  const componentSeen = new Set();
  let connectedComponentCount = 0;
  for (const file of indexes.relFiles) {
    if (componentSeen.has(file)) {
      continue;
    }
    connectedComponentCount += 1;
    for (const seen of depthFirst(file, undirected)) {
      componentSeen.add(seen);
    }
  }

  const missingIndexCoverage = [];
  for (const categoryIndex of categoryIndexes) {
    if (!indexes.relSet.has(categoryIndex)) {
      missingIndexCoverage.push({ index: categoryIndex, missing: ['INDEX_FILE_MISSING'] });
      continue;
    }
    const missing = validateCategoryCoverage(categoryIndex, graph, indexes.relFiles);
    if (missing.length > 0) {
      missingIndexCoverage.push({ index: categoryIndex, missing });
    }
  }

  const summary = {
    MARKDOWN_FILE_COUNT: indexes.relFiles.length,
    BROKEN_LINK_COUNT: brokenLinks.length,
    AMBIGUOUS_LINK_COUNT: ambiguousLinks.length,
    ORPHAN_NOTE_COUNT: orphanNotes.length,
    UNREACHABLE_FROM_HOME_COUNT: unreachable.length,
    REPORT_INDEX_MISSING_COUNT: missingIndexCoverage.reduce((total, item) => total + item.missing.length, 0),
    CONNECTED_COMPONENT_COUNT: connectedComponentCount,
    HOME_REACHABLE_FILE_COUNT: reachable.size,
  };

  for (const [key, value] of Object.entries(summary)) {
    console.log(`${key} = ${value}`);
  }

  if (brokenLinks.length > 0) {
    console.error('BROKEN_LINKS:', JSON.stringify(brokenLinks.slice(0, 20), null, 2));
  }
  if (ambiguousLinks.length > 0) {
    console.error('AMBIGUOUS_LINKS:', JSON.stringify(ambiguousLinks.slice(0, 20), null, 2));
  }
  if (orphanNotes.length > 0) {
    console.error('ORPHAN_NOTES:', JSON.stringify(orphanNotes.slice(0, 40), null, 2));
  }
  if (unreachable.length > 0) {
    console.error('UNREACHABLE_FROM_HOME:', JSON.stringify(unreachable.slice(0, 40), null, 2));
  }
  if (missingIndexCoverage.length > 0) {
    console.error('REPORT_INDEX_MISSING:', JSON.stringify(missingIndexCoverage.slice(0, 10), null, 2));
  }
  if (utf8Failures.length > 0) {
    console.error('UTF8_FAILURES:', JSON.stringify(utf8Failures.slice(0, 20), null, 2));
  }
  if (frontmatterFailures.length > 0) {
    console.error('FRONTMATTER_FAILURES:', JSON.stringify(frontmatterFailures.slice(0, 40), null, 2));
  }

  const ok =
    utf8Failures.length === 0 &&
    frontmatterFailures.length === 0 &&
    brokenLinks.length === 0 &&
    ambiguousLinks.length === 0 &&
    orphanNotes.length === 0 &&
    unreachable.length === 0 &&
    missingIndexCoverage.length === 0 &&
    connectedComponentCount === 1 &&
    reachable.size === indexes.relFiles.length;

  if (!ok) {
    process.exitCode = 1;
    return;
  }

  console.log('PROJECT_BRAIN_GRAPH = PASS');
}

main();
