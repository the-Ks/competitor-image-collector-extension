param(
    [string]$SidecarPath = (Join-Path $PSScriptRoot "..\frontend\src-tauri\sidecars\guanlan-backend.exe")
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$systemRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$sidecar = (Resolve-Path -LiteralPath $SidecarPath).Path
$cacheRoot = [IO.Path]::GetFullPath((Join-Path $systemRoot ".cache")).TrimEnd("\")
$testRoot = [IO.Path]::GetFullPath((Join-Path $cacheRoot ("r4-packaged-upgrade-" + [guid]::NewGuid().ToString("N"))))
$dataRoot = Join-Path $testRoot "Shanghaiguanlan\data"
$database = Join-Path $dataRoot "012-system.db"
$marker = Join-Path $dataRoot "data-layout.json"
$releaseMarker = Join-Path $dataRoot "app-release.json"
$cachePrefix = $cacheRoot + "\"
$process = $null

if (-not $testRoot.StartsWith($cachePrefix, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Packaged upgrade test escaped the isolated cache root: $testRoot"
}
$listener = Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 18012 -State Listen -ErrorAction SilentlyContinue
if ($listener) { throw "Packaged upgrade smoke requires port 127.0.0.1:18012 to be free." }

function Invoke-Maintenance([string[]]$Arguments) {
    $previousDataDir = $env:GUANLAN_DATA_DIR
    $previousDataMode = $env:GUANLAN_DATA_MODE
    $previousAppVersion = $env:GUANLAN_APP_VERSION
    $previousLaunchToken = $env:GUANLAN_DESKTOP_LAUNCH_TOKEN
    try {
        $env:GUANLAN_DATA_DIR = $dataRoot
        $env:GUANLAN_DATA_MODE = "formal"
        $env:GUANLAN_APP_VERSION = "0.1.0-rc.3"
        Remove-Item Env:GUANLAN_DESKTOP_LAUNCH_TOKEN -ErrorAction SilentlyContinue
        $lines = @(& $sidecar @Arguments 2>&1)
        $exitCode = $LASTEXITCODE
    }
    finally {
        $env:GUANLAN_DATA_DIR = $previousDataDir
        $env:GUANLAN_DATA_MODE = $previousDataMode
        $env:GUANLAN_APP_VERSION = $previousAppVersion
        $env:GUANLAN_DESKTOP_LAUNCH_TOKEN = $previousLaunchToken
    }
    $jsonLine = $lines | Where-Object { $_ -and $_.ToString().Trim().StartsWith("{") } | Select-Object -Last 1
    if (-not $jsonLine) { throw "Packaged maintenance returned no JSON: $($lines -join [Environment]::NewLine)" }
    $payload = $jsonLine | ConvertFrom-Json
    if ($exitCode -ne 0 -or -not $payload.ok) {
        throw "Packaged maintenance failed: $($payload.error.message)"
    }
    return $payload.data
}

try {
    New-Item -ItemType Directory -Force $dataRoot | Out-Null
    [ordered]@{
        schema = "project-012-data-layout.v1"
        mode = "formal"
        layout_version = "project-012-formal-data.v1"
        database = "012-system.db"
        product_images = "product-images"
    } | ConvertTo-Json | Set-Content -LiteralPath $marker -Encoding utf8

    $launchToken = [guid]::NewGuid().ToString()
    $startInfo = [Diagnostics.ProcessStartInfo]::new($sidecar)
    $startInfo.WorkingDirectory = $dataRoot
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardInput = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $startInfo.Environment["GUANLAN_DATA_DIR"] = $dataRoot
    $startInfo.Environment["GUANLAN_DATA_MODE"] = "formal"
    $startInfo.Environment["GUANLAN_APP_VERSION"] = "0.1.0-rc.2"
    $startInfo.Environment["GUANLAN_DESKTOP_LAUNCH_TOKEN"] = $launchToken
    $process = [Diagnostics.Process]::new()
    $process.StartInfo = $startInfo
    [void]$process.Start()
    $deadline = (Get-Date).AddSeconds(60)
    $health = $null
    do {
        if ($process.HasExited) {
            throw "Packaged sidecar exited during initial formal workspace creation: $($process.StandardError.ReadToEnd())"
        }
        try {
            $health = Invoke-RestMethod -Uri "http://127.0.0.1:18012/health/desktop" -TimeoutSec 1
            if ($health.status -eq "ready" -and $health.launch_token -eq $launchToken) { break }
        }
        catch { }
        Start-Sleep -Milliseconds 250
    } while ((Get-Date) -lt $deadline)
    if (-not $health -or $health.launch_token -ne $launchToken) {
        throw "Packaged sidecar formal startup timed out."
    }
    $process.StandardInput.Write("q")
    $process.StandardInput.Flush()
    if (-not $process.WaitForExit(15000)) {
        $process.Kill()
        throw "Packaged sidecar did not stop after the parent lifetime signal."
    }
    if (-not (Test-Path -LiteralPath $database)) { throw "Packaged sidecar did not create the formal database." }
    if (-not (Test-Path -LiteralPath $releaseMarker)) { throw "Packaged sidecar did not create the release marker." }
    $initialMarker = Get-Content -LiteralPath $releaseMarker -Raw | ConvertFrom-Json
    if ($initialMarker.app_version -ne "0.1.0-rc.2") { throw "Initial release marker version is invalid." }

    $upgraded = Invoke-Maintenance -Arguments @("release-prepare", "--version", "0.1.0-rc.3")
    if ($upgraded.status -ne "upgraded") { throw "Packaged release upgrade did not run." }
    if ($upgraded.automatic_backup.kind -ne "automatic" -or $upgraded.safety_backup.kind -ne "pre_restore") {
        throw "Packaged release upgrade did not create both safety backups."
    }
    $backupCount = @(Get-ChildItem -LiteralPath (Join-Path $dataRoot "backups") -Filter "*.guanlan-backup" -File).Count
    if ($backupCount -ne 2) { throw "Expected two packaged upgrade backups, found $backupCount." }
    $upgradedMarker = Get-Content -LiteralPath $releaseMarker -Raw | ConvertFrom-Json
    if ($upgradedMarker.app_version -ne "0.1.0-rc.3") { throw "Upgraded release marker version is invalid." }

    $current = Invoke-Maintenance -Arguments @("release-prepare", "--version", "0.1.0-rc.3")
    if ($current.status -ne "current") { throw "Repeated packaged release preparation was not idempotent." }
    $currentBackupCount = @(Get-ChildItem -LiteralPath (Join-Path $dataRoot "backups") -Filter "*.guanlan-backup" -File).Count
    if ($currentBackupCount -ne 2) { throw "Repeated release preparation created duplicate backups." }

    Write-Output "PACKAGED_FORMAL_WORKSPACE_START = PASS"
    Write-Output "PACKAGED_RELEASE_UPGRADE_BACKUP = PASS automatic=$($upgraded.automatic_backup.backup_id)"
    Write-Output "PACKAGED_RELEASE_UPGRADE_ATOMIC = PASS safety=$($upgraded.safety_backup.backup_id)"
    Write-Output "PACKAGED_RELEASE_PREPARE_IDEMPOTENT = PASS"
}
finally {
    if ($process -and -not $process.HasExited) {
        try {
            $process.StandardInput.Write("q")
            $process.StandardInput.Flush()
            if (-not $process.WaitForExit(5000)) { $process.Kill() }
        }
        catch { }
    }
    if (Test-Path -LiteralPath $testRoot) {
        $resolved = [IO.Path]::GetFullPath($testRoot)
        if (-not $resolved.StartsWith($cachePrefix, [StringComparison]::OrdinalIgnoreCase)) {
            throw "Refusing to remove a path outside the isolated cache root: $resolved"
        }
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
