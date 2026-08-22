"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const backupSource = fs.readFileSync(
  path.join(root, "system", "src", "app", "core", "data_backup.py"),
  "utf8"
);
const sidecarSource = fs.readFileSync(
  path.join(root, "system", "desktop", "sidecar_main.py"),
  "utf8"
);
const desktopSource = fs.readFileSync(
  path.join(root, "system", "frontend", "src-tauri", "src", "lib.rs"),
  "utf8"
);
const pageSource = fs.readFileSync(
  path.join(root, "system", "frontend", "src", "pages", "BackupsPage.tsx"),
  "utf8"
);
const buildSource = fs.readFileSync(
  path.join(root, "system", "desktop", "build-internal.ps1"),
  "utf8"
);

test("the portable archive is versioned and limited to the database and product images", () => {
  assert.match(backupSource, /BACKUP_SCHEMA = "shanghaiguanlan-local-backup\.v1"/);
  assert.match(backupSource, /DATABASE_ARCHIVE_PATH = "data\/database\.sqlite3"/);
  assert.match(backupSource, /IMAGE_ARCHIVE_ROOT = "data\/product-images"/);
  assert.match(backupSource, /if set\(members\) != declared_paths/);
  assert.match(backupSource, /PRAGMA integrity_check/);
  assert.match(backupSource, /sha256/);
});

test("restore validates and upgrades the staged database before the live swap", () => {
  const verifyIndex = backupSource.indexOf("selected = verify_backup(staged_archive");
  const prepareIndex = backupSource.indexOf("database_preparer(staged_database)");
  const safetyIndex = backupSource.indexOf('safety_backup = create_backup(layout, kind="pre_restore")');
  const swapIndex = backupSource.indexOf("_replace_path(layout.database_path, old_database)");

  assert.ok(verifyIndex >= 0 && verifyIndex < prepareIndex);
  assert.ok(prepareIndex < safetyIndex);
  assert.ok(safetyIndex < swapIndex);
  assert.match(backupSource, /previous_database_sha256/);
  assert.match(backupSource, /previous_images_sha256/);
  assert.match(sidecarSource, /database_preparer=lambda database_path: migrate/);
});

test("desktop maintenance pauses the owned sidecar and prevents exit during the operation", () => {
  const maintenanceStart = desktopSource.indexOf("fn run_with_sidecar_paused");
  const maintenanceEnd = desktopSource.indexOf("#[cfg(windows)]", maintenanceStart);
  const maintenanceBody = desktopSource.slice(maintenanceStart, maintenanceEnd);

  assert.ok(maintenanceBody.indexOf("stop_sidecar(app)") < maintenanceBody.indexOf("run_sidecar_maintenance"));
  assert.ok(maintenanceBody.indexOf("run_sidecar_maintenance") < maintenanceBody.indexOf("start_and_store_sidecar"));
  assert.match(desktopSource, /maintenance_blocks_exit/);
  assert.match(desktopSource, /api\.prevent_exit\(\)/);
});

test("the customer surface exposes backup actions and keeps technical fields behind details", () => {
  for (const label of ["立即备份", "选择备份恢复", "确认恢复", "商品数", "历史数", "图片数", "备份技术详情"]) {
    assert.match(pageSource, new RegExp(label));
  }
  assert.match(pageSource, /technical_details\.archive_sha256/);
  assert.match(pageSource, /technical_details\.archive_path/);
  assert.match(buildSource, /m6-release-r3-3-internal/);
});
