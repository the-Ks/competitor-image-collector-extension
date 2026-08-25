const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const tauriRoot = path.join(root, "system", "frontend", "src-tauri");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function readBuffer(relativePath) {
  return fs.readFileSync(path.join(root, relativePath));
}

function json(relativePath) {
  return JSON.parse(read(relativePath));
}

test("R4 release config produces a per-user formal NSIS package with all runtime resources", () => {
  const base = json("system/frontend/src-tauri/tauri.conf.json");
  const release = json("system/frontend/src-tauri/tauri.release.conf.json");
  const cargo = read("system/frontend/src-tauri/Cargo.toml");
  const pythonVersion = read("system/src/app/core/release_version.py");

  assert.equal(base.version, "0.1.0-rc.3");
  assert.equal(release.version, "0.1.0-rc.3");
  assert.equal(release.identifier, "com.shanghaiguanlan.workbench");
  assert.equal(release.mainBinaryName, "guanlan");
  assert.match(cargo, /version = "0\.1\.0-rc\.3"/);
  assert.match(pythonVersion, /DEFAULT_APP_VERSION = "0\.1\.0-rc\.3"/);

  assert.equal(release.bundle.active, true);
  assert.equal(release.bundle.targets, "nsis");
  assert.equal(release.bundle.resources["sidecars/guanlan-backend.exe"], "sidecars/guanlan-backend.exe");
  assert.equal(release.bundle.resources["../../../extension/"], "extension/");
  assert.equal(release.bundle.windows.allowDowngrades, false);
  assert.deepEqual(release.bundle.windows.webviewInstallMode, { type: "embedBootstrapper", silent: true });
  assert.equal(release.bundle.windows.nsis.installMode, "currentUser");
  assert.deepEqual(release.bundle.windows.nsis.languages, ["SimpChinese"]);
  assert.equal(release.bundle.windows.nsis.startMenuFolder, "Guanlan");
  assert.equal(release.bundle.windows.nsis.installerHooks, "windows/installer-hooks.nsh");
  assert.equal(release.bundle.windows.nsis.customLanguageFiles.SimpChinese, "windows/SimpChinese.nsh");
  assert.equal(Object.hasOwn(release, "plugins"), false, "R4 must not enable online updating");
});

test("R4 installer hooks back up upgrades, create shortcuts, and only delete formal data after explicit consent", () => {
  const hooks = read("system/frontend/src-tauri/windows/installer-hooks.nsh");
  const language = read("system/frontend/src-tauri/windows/SimpChinese.nsh");

  assert.match(hooks, /NSIS_HOOK_PREINSTALL/);
  assert.match(hooks, /CheckIfAppIsRunning/);
  assert.match(hooks, /backup-create --kind automatic/);
  assert.match(hooks, /Shanghaiguanlan\\data\\012-system\.db/);
  assert.match(hooks, /NSIS_HOOK_POSTINSTALL[\s\S]*CreateOrUpdateDesktopShortcut/);
  assert.match(hooks, /NSIS_HOOK_POSTUNINSTALL/);
  assert.match(hooks, /DeleteAppDataCheckboxState/);
  assert.match(hooks, /RMDir \/r "\$LOCALAPPDATA\\Shanghaiguanlan"/);
  assert.match(language, /同时永久删除商品、图片和备份（默认保留）/);
});

test("R4 build script uses formal mode and emits the exact RC installer name without touching formal data", () => {
  const build = read("system/desktop/build-release-candidate.ps1");
  const internalBuild = read("system/desktop/build-internal.ps1");
  const cleanAcceptance = read("system/desktop/r4-clean-windows-acceptance.ps1");
  const cleanAcceptanceBytes = readBuffer("system/desktop/r4-clean-windows-acceptance.ps1");

  assert.deepEqual([...cleanAcceptanceBytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.match(build, /GUANLAN_DESKTOP_DATA_MODE\s*=\s*"formal"/);
  assert.match(build, /GUANLAN_APP_VERSION\s*=\s*\$Version/);
  assert.match(build, /tauri\.release\.conf\.json/);
  assert.match(build, /Guanlan-Setup-0\.1\.0-rc\.3\.exe/);
  assert.match(build, /M6_RELEASE_R4_RC3_ACCEPTANCE\.md/);
  assert.match(build, /r4-clean-windows-acceptance\.ps1/);
  assert.match(build, /Windows PowerShell 5\.1 requires the acceptance script to use UTF-8 BOM/);
  assert.match(build, /m6_b3_real_chrome\s*=\s*"PASS_TARGETED_RC1_RC2"/);
  assert.match(build, /m6_b3_real_chrome\s*=\s*"acceptance\/M6_RELEASE_R4_RC3_ACCEPTANCE\.md"/);
  assert.match(internalBuild, /\$desktopArtifactName\s*=\s*"guanlan\.exe"/);
  assert.match(internalBuild, /target\\release\\\$desktopArtifactName/);
  assert.match(cleanAcceptance, /final_reinstall_exit\s*=\s*"PASS_USER_CONFIRMED"/);
  assert.match(cleanAcceptance, /dataBeforeUninstall\s*=\s*\$dataAfterUpgrade/);
  assert.match(cleanAcceptance, /upgradeBackupDelta\s*-gt\s*0/);
  assert.match(cleanAcceptance, /\$UpgradeInstallerPath\s*=\s*\$UpgradeInstallerPath\.Trim\(\)/);
  assert.match(cleanAcceptance, /\[switch\]\$AllowDeveloperTools/);
  assert.match(cleanAcceptance, /development_tools_absent\s*=\s*\$developmentToolsAbsent/);
  assert.match(cleanAcceptance, /dependency_isolation\s*=\s*\$dependencyIsolation/);
  assert.doesNotMatch(cleanAcceptance, /Assert-Condition\s+\(\$developerTools\.Count\s+-eq\s+0\)/);
  assert.match(cleanAcceptance, /本次是数据保留验收的中间卸载，不是测试电脑的最终清理/);
  assert.match(cleanAcceptance, /Read-Host[^\r\n]+请输入 KEEP/);
  assert.match(cleanAcceptance, /\$keepDataConfirmation\s+-ne\s+"KEEP"/);
  assert.match(cleanAcceptance, /验收证据生成后，再单独卸载并勾选永久删除/);
  assert.match(cleanAcceptance, /卸载重装后外部导出备份内容变化/);
  assert.doesNotMatch(cleanAcceptance, /dataAfterUninstall\.database_sha256\s*-eq\s*\$dataBeforeUpgrade\.database_sha256/);
  assert.doesNotMatch(build, /New-Item[^\r\n]+Shanghaiguanlan\\data/i);
  assert.equal(fs.existsSync(path.join(tauriRoot, "windows", "installer-hooks.nsh")), true);
  assert.equal(
    fs.existsSync(path.join(root, "system", "docs", "release", "M6_RELEASE_R4_RC3_ACCEPTANCE.md")),
    true,
  );
});

test("RC.3 packaged image smoke proves isolated persistence, cover selection, and gallery content", () => {
  const smoke = read("system/desktop/test-packaged-task-image-loop.ps1");

  assert.match(smoke, /r4-packaged-image-loop-/);
  assert.match(smoke, /GUANLAN_DATA_MODE"\]\s*=\s*"internal"/);
  assert.match(smoke, /local-connector\/taobao\/products\/\$ProductId\/images/);
  assert.match(smoke, /image_count\s*-ne\s*2/);
  assert.match(smoke, /cover_image_url\s*-ne\s*\$main\.image\.content_url/);
  assert.match(smoke, /api\/v1\/products\/\$\(\$ingest\.product_id\)\/images/);
  assert.match(smoke, /formal data root/i);
  assert.match(smoke, /real database/i);
});
