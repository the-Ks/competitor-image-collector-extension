param(
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$systemRoot = Join-Path $repoRoot "system"
$frontendRoot = Join-Path $systemRoot "frontend"
$runtimeRoot = Join-Path $systemRoot "runtime"
$logRoot = Join-Path $runtimeRoot "logs"
$pythonExe = Join-Path $systemRoot ".venv\Scripts\python.exe"

function Stop-WithMessage {
    param([string]$Message)
    Write-Error $Message
    exit 1
}

if (-not (Test-Path $systemRoot)) {
    Stop-WithMessage "system directory not found: $systemRoot"
}

if (-not (Test-Path $pythonExe)) {
    Stop-WithMessage "Python virtual environment not found. Create it from system\\ with: py -3.12 -m venv .venv; .\\.venv\\Scripts\\python.exe -m pip install -e `".[dev]`""
}

if (-not (Test-Path (Join-Path $frontendRoot "node_modules"))) {
    Stop-WithMessage "Frontend dependencies not found. Install them from system\\frontend with: npm install"
}

New-Item -ItemType Directory -Force $logRoot | Out-Null

$backendLog = Join-Path $logRoot "backend-$(Get-Date -Format 'yyyyMMdd-HHmmss').log"
$frontendLog = Join-Path $logRoot "frontend-$(Get-Date -Format 'yyyyMMdd-HHmmss').log"

$backendScript = @"
`$ErrorActionPreference = 'Continue'
Set-Location '$systemRoot'
`$env:PYTHONPATH = '$($systemRoot.Replace("'", "''"))\src'
& '$pythonExe' -m uvicorn app.main:app --host 127.0.0.1 --port 18012 *>> '$backendLog'
exit `$LASTEXITCODE
"@

$frontendScript = @"
`$ErrorActionPreference = 'Continue'
Set-Location '$frontendRoot'
npm run dev *>> '$frontendLog'
exit `$LASTEXITCODE
"@

$backend = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList @(
    "-NoProfile",
    "-ExecutionPolicy", "Bypass",
    "-Command", $backendScript
)

$frontend = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList @(
    "-NoProfile",
    "-ExecutionPolicy", "Bypass",
    "-Command", $frontendScript
)

$healthUrl = "http://127.0.0.1:18012/health"
$frontendUrl = "http://127.0.0.1:18013"
$health = $null

for ($i = 0; $i -lt 20; $i++) {
    try {
        $health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 1
        break
    }
    catch {
        Start-Sleep -Milliseconds 500
    }
}

Write-Output "012 unified local system started"
Write-Output "Backend PID: $($backend.Id)"
Write-Output "Frontend PID: $($frontend.Id)"
Write-Output "Backend health: $healthUrl"
Write-Output "Frontend URL: $frontendUrl"
Write-Output "Backend log: $backendLog"
Write-Output "Frontend log: $frontendLog"

if ($health) {
    Write-Output "Health status: OK"
}
else {
    Write-Output "Health status: not ready yet; inspect backend log before retrying."
}

if (-not $NoBrowser) {
    Start-Process $frontendUrl | Out-Null
}
