param(
    [string]$Label = "manual"
)

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$systemRoot = Join-Path $repoRoot "system"
$dataRoot = Join-Path $systemRoot "data"
$pythonExe = Join-Path $systemRoot ".venv\Scripts\python.exe"

if (-not (Test-Path $pythonExe)) {
    Write-Error "Missing system Python environment: $pythonExe"
    exit 1
}

if (-not (Test-Path (Join-Path $dataRoot "012-system.db"))) {
    Write-Error "Missing local SQLite database under system\\data"
    exit 1
}

$safeLabel = ($Label -replace '[^a-zA-Z0-9._-]', '-').Trim('-')
if (-not $safeLabel) {
    $safeLabel = "manual"
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupRoot = Join-Path $dataRoot "backups\m5-$safeLabel-$timestamp"
New-Item -ItemType Directory -Force $backupRoot | Out-Null

$script = @'
import hashlib
import json
import shutil
import sqlite3
import sys
from pathlib import Path

data_root = Path(sys.argv[1])
backup_root = Path(sys.argv[2])
source_db = data_root / "012-system.db"
backup_db = backup_root / "012-system.db"
image_source = data_root / "product-images"
image_target = backup_root / "product-images"

def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()

source = sqlite3.connect(f"file:{source_db.as_posix()}?mode=ro", uri=True)
target = sqlite3.connect(backup_db)
source.backup(target)
target.close()
source.close()

if image_source.exists():
    shutil.copytree(image_source, image_target)

entries = []
for path in sorted(backup_root.rglob("*")):
    if path.is_file():
        entries.append(
            {
                "path": path.relative_to(backup_root).as_posix(),
                "size": path.stat().st_size,
                "sha256": sha256_file(path),
            }
        )

manifest = {
    "schema": "project-012-local-backup-manifest.v1",
    "backup_root": str(backup_root),
    "file_count": len(entries),
    "total_size": sum(item["size"] for item in entries),
    "entries": entries,
}

(backup_root / "SHA256SUMS.json").write_text(
    json.dumps(manifest, ensure_ascii=False, indent=2),
    encoding="utf-8",
)

print(str(backup_root))
print(f"file_count={manifest['file_count']}")
print(f"total_size={manifest['total_size']}")
'@

$result = $script | & $pythonExe - $dataRoot $backupRoot
$result
