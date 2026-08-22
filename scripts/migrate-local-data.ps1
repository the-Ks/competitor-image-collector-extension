param(
    [Parameter(Mandatory = $true)]
    [string]$Source,
    [Parameter(Mandatory = $true)]
    [string]$Destination,
    [Parameter(Mandatory = $true)]
    [string]$Backup
)

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$pythonExe = Join-Path $repoRoot "system\.venv\Scripts\python.exe"
$migrationScript = Join-Path $repoRoot "system\scripts\migrate-data.py"

if (-not (Test-Path -LiteralPath $pythonExe)) {
    throw "Missing system Python environment: $pythonExe"
}

$listener = Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 18012 -State Listen -ErrorAction SilentlyContinue
if ($listener) {
    throw "停止本机工作台和桌面 App 后再迁移；127.0.0.1:18012 当前仍在监听。"
}

& $pythonExe $migrationScript --source $Source --destination $Destination --backup $Backup
if ($LASTEXITCODE -ne 0) {
    throw "Local data migration failed."
}
