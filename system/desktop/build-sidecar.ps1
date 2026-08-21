param(
    [string]$OutputDirectory = (Join-Path $PSScriptRoot "..\frontend\src-tauri\sidecars")
)

$ErrorActionPreference = "Stop"

$systemRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$pythonExe = Join-Path $systemRoot ".venv\Scripts\python.exe"
$entryPoint = Join-Path $PSScriptRoot "sidecar_main.py"
$workRoot = Join-Path $systemRoot "desktop\build\pyinstaller"

if (-not (Test-Path $pythonExe)) {
    throw "Missing system Python environment: $pythonExe"
}

& $pythonExe -c "import PyInstaller"
if ($LASTEXITCODE -ne 0) {
    throw "PyInstaller is missing from system/.venv. Install it with: .\.venv\Scripts\python.exe -m pip install pyinstaller"
}

New-Item -ItemType Directory -Force $OutputDirectory | Out-Null
New-Item -ItemType Directory -Force $workRoot | Out-Null

& $pythonExe -m PyInstaller `
    --noconfirm `
    --clean `
    --onefile `
    --name guanlan-backend `
    --distpath $OutputDirectory `
    --workpath (Join-Path $workRoot "work") `
    --specpath (Join-Path $workRoot "spec") `
    --paths (Join-Path $systemRoot "src") `
    --add-data "$(Join-Path $systemRoot 'alembic.ini');." `
    --add-data "$(Join-Path $systemRoot 'alembic');alembic" `
    --hidden-import uvicorn.logging `
    --hidden-import uvicorn.loops.auto `
    --hidden-import uvicorn.protocols.http.auto `
    --hidden-import uvicorn.protocols.websockets.auto `
    --hidden-import uvicorn.lifespan.on `
    --hidden-import sqlalchemy.dialects.sqlite `
    $entryPoint

if ($LASTEXITCODE -ne 0) {
    throw "PyInstaller sidecar build failed."
}

$sidecarPath = Join-Path $OutputDirectory "guanlan-backend.exe"
if (-not (Test-Path $sidecarPath)) {
    throw "Sidecar output missing: $sidecarPath"
}

Write-Output $sidecarPath
