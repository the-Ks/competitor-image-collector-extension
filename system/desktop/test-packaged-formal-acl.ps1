param(
    [string]$SidecarPath = (Join-Path $PSScriptRoot "..\frontend\src-tauri\sidecars\guanlan-backend.exe")
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$systemRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$cacheRoot = [IO.Path]::GetFullPath((Join-Path $systemRoot ".cache")).TrimEnd("\")
$sidecar = (Resolve-Path -LiteralPath $SidecarPath).Path
$testRoot = [IO.Path]::GetFullPath((Join-Path $cacheRoot ("r4-formal-acl-" + [guid]::NewGuid().ToString("N"))))
$evidencePath = Join-Path $cacheRoot "latest-packaged-formal-acl.json"
$dataRoot = Join-Path $testRoot "Shanghaiguanlan\data"
$marker = Join-Path $dataRoot "data-layout.json"
$database = Join-Path $dataRoot "012-system.db"
$process = $null
$identityObject = [System.Security.Principal.WindowsIdentity]::GetCurrent()
$identity = $identityObject.Name
$principal = New-Object System.Security.Principal.WindowsPrincipal($identityObject)
$isAdministrator = $principal.IsInRole([System.Security.Principal.WindowsBuiltInRole]::Administrator)

function Assert-UnderCache([string]$Path) {
    $full = [IO.Path]::GetFullPath($Path)
    if (-not $full.StartsWith($cacheRoot + "\", [StringComparison]::OrdinalIgnoreCase)) {
        throw "Refusing to use a path outside the isolated cache root: $full"
    }
}

function Stop-Child([Diagnostics.Process]$Child) {
    if (-not $Child) { return }
    if (-not $Child.HasExited) {
        try {
            $Child.StandardInput.Write("q")
            $Child.StandardInput.Flush()
        }
        catch { }
        if (-not $Child.WaitForExit(15000)) {
            $Child.Kill()
            [void]$Child.WaitForExit(5000)
        }
    }
    $Child.Dispose()
}

function Stop-LeakedSidecars {
    $sidecarFull = [IO.Path]::GetFullPath($sidecar)
    $processes = @(Get-CimInstance Win32_Process | Where-Object {
        $_.ExecutablePath -and [IO.Path]::GetFullPath($_.ExecutablePath) -eq $sidecarFull
    })
    foreach ($candidate in $processes) {
        Stop-Process -Id ([int]$candidate.ProcessId) -Force -ErrorAction SilentlyContinue
    }
}

function Start-Child([string]$Version) {
    $token = [guid]::NewGuid().ToString()
    $startInfo = [Diagnostics.ProcessStartInfo]::new($sidecar)
    $startInfo.WorkingDirectory = $dataRoot
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardInput = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $startInfo.Environment["GUANLAN_DATA_DIR"] = $dataRoot
    $startInfo.Environment["GUANLAN_DATA_MODE"] = "formal"
    $startInfo.Environment["GUANLAN_APP_VERSION"] = $Version
    $startInfo.Environment["GUANLAN_DESKTOP_LAUNCH_TOKEN"] = $token
    $child = [Diagnostics.Process]::new()
    $child.StartInfo = $startInfo
    [void]$child.Start()

    $deadline = (Get-Date).AddSeconds(60)
    do {
        if ($child.HasExited) {
            $errorText = $child.StandardError.ReadToEnd()
            throw "Packaged sidecar exited before health became ready: $errorText"
        }
        try {
            $health = Invoke-RestMethod -Uri "http://127.0.0.1:18012/health/desktop" -TimeoutSec 1
            if ($health.status -eq "ready" -and $health.launch_token -eq $token) {
                return $child
            }
        }
        catch { }
        Start-Sleep -Milliseconds 250
    } while ((Get-Date) -lt $deadline)

    Stop-Child $child
    throw "Packaged sidecar health check timed out."
}

function Invoke-Maintenance([string[]]$Arguments, [string]$Version) {
    $previousDataDir = $env:GUANLAN_DATA_DIR
    $previousDataMode = $env:GUANLAN_DATA_MODE
    $previousAppVersion = $env:GUANLAN_APP_VERSION
    $previousLaunchToken = $env:GUANLAN_DESKTOP_LAUNCH_TOKEN
    try {
        $env:GUANLAN_DATA_DIR = $dataRoot
        $env:GUANLAN_DATA_MODE = "formal"
        $env:GUANLAN_APP_VERSION = $Version
        Remove-Item Env:GUANLAN_DESKTOP_LAUNCH_TOKEN -ErrorAction SilentlyContinue
        $lines = @(& $sidecar @Arguments 2>&1)
        $exitCode = $LASTEXITCODE
    }
    finally {
        if ($null -eq $previousDataDir) { Remove-Item Env:GUANLAN_DATA_DIR -ErrorAction SilentlyContinue } else { $env:GUANLAN_DATA_DIR = $previousDataDir }
        if ($null -eq $previousDataMode) { Remove-Item Env:GUANLAN_DATA_MODE -ErrorAction SilentlyContinue } else { $env:GUANLAN_DATA_MODE = $previousDataMode }
        if ($null -eq $previousAppVersion) { Remove-Item Env:GUANLAN_APP_VERSION -ErrorAction SilentlyContinue } else { $env:GUANLAN_APP_VERSION = $previousAppVersion }
        if ($null -eq $previousLaunchToken) { Remove-Item Env:GUANLAN_DESKTOP_LAUNCH_TOKEN -ErrorAction SilentlyContinue } else { $env:GUANLAN_DESKTOP_LAUNCH_TOKEN = $previousLaunchToken }
    }
    $jsonLine = $lines | Where-Object { $_ -and $_.ToString().Trim().StartsWith("{") } | Select-Object -Last 1
    if (-not $jsonLine) {
        throw "Packaged maintenance returned no JSON: $($lines -join [Environment]::NewLine)"
    }
    $payload = $jsonLine | ConvertFrom-Json
    if ($exitCode -ne 0 -or -not $payload.ok) {
        throw "Packaged maintenance failed: $($payload.error.message)"
    }
    return $payload.data
}

function Assert-CurrentUserReadWrite([string]$Path, [string]$Kind) {
    if ($Kind -eq "directory") {
        $probe = Join-Path $Path (".acl-probe-" + [guid]::NewGuid().ToString("N"))
        [IO.File]::WriteAllText($probe, "probe")
        if ((Get-Content -LiteralPath $probe -Raw) -ne "probe") {
            throw "Current-user read-back failed: $probe"
        }
        Remove-Item -LiteralPath $probe -Force
        return
    }

    $stream = [IO.File]::Open(
        $Path,
        [IO.FileMode]::Open,
        [IO.FileAccess]::ReadWrite,
        [IO.FileShare]::ReadWrite
    )
    try {
        if ($stream.Length -gt 0) { [void]$stream.ReadByte() }
    }
    finally {
        $stream.Dispose()
    }
}

try {
    Assert-UnderCache $testRoot
    if (Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 18012 -State Listen -ErrorAction SilentlyContinue) {
        throw "Formal ACL smoke requires port 127.0.0.1:18012 to be free."
    }
    if ($isAdministrator) {
        throw "Formal ACL smoke must run as a non-administrator account."
    }
    New-Item -ItemType Directory -Force $dataRoot | Out-Null
    $metadata = @{
        schema = "project-012-data-layout.v1"
        mode = "formal"
        layout_version = "project-012-formal-data.v1"
        database = "012-system.db"
        product_images = "product-images"
    } | ConvertTo-Json
    [IO.File]::WriteAllText($marker, $metadata + "`n", [Text.UTF8Encoding]::new($false))

    $process = Start-Child "0.1.0-rc.1"
    Stop-Child $process
    $process = $null

    $upgraded = Invoke-Maintenance @("release-prepare", "--version", "0.1.0-rc.3") "0.1.0-rc.3"
    if ($upgraded.status -ne "upgraded") { throw "Expected the isolated formal workspace to upgrade." }
    if ($upgraded.automatic_backup.kind -ne "automatic" -or $upgraded.safety_backup.kind -ne "pre_restore") {
        throw "The upgrade did not create both automatic and pre-restore backups."
    }

    $imageRoot = Join-Path $dataRoot "product-images"
    Assert-CurrentUserReadWrite $dataRoot "directory"
    Assert-CurrentUserReadWrite $database "file"
    Assert-CurrentUserReadWrite $imageRoot "directory"

    $aclEvidence = @($dataRoot, $database, $imageRoot) | ForEach-Object {
        [ordered]@{
            path = $_
            icacls = ((& icacls $_ 2>&1) -join " | ")
        }
    }

    $process = Start-Child "0.1.0-rc.3"
    $restartHealth = Invoke-RestMethod -Uri "http://127.0.0.1:18012/health/desktop" -TimeoutSec 2
    if ($restartHealth.status -ne "ready") { throw "Sidecar restart did not become ready." }
    Stop-Child $process
    $process = $null

    $current = Invoke-Maintenance @("release-prepare", "--version", "0.1.0-rc.3") "0.1.0-rc.3"
    if ($current.status -ne "current") { throw "Repeated release preparation was not idempotent." }
    $backupCount = @(Get-ChildItem -LiteralPath (Join-Path $dataRoot "backups") -Filter "*.guanlan-backup" -File).Count
    if ($backupCount -ne 2) { throw "Expected two upgrade backups, found $backupCount." }

    $evidence = [ordered]@{
        schema = "shanghaiguanlan-packaged-formal-acl.v1"
        status = "PASS"
        identity = $identity
        administrator_token = $isAdministrator
        data_root = $dataRoot
        acl_restore_current_user_read_write = "PASS"
        sidecar_restart_after_restore = "PASS"
        release_prepare_automatic_backup = "PASS"
        release_prepare_idempotent = "PASS"
        backup_count = $backupCount
        acl = $aclEvidence
    }
    $evidenceJson = $evidence | ConvertTo-Json -Depth 8
    [IO.File]::WriteAllText($evidencePath, $evidenceJson + "`n", [Text.UTF8Encoding]::new($false))
    $evidenceJson

    "PACKAGED_FORMAL_ACL_CURRENT_USER = PASS identity=$identity"
    "PACKAGED_FORMAL_SIDECAR_RESTART = PASS"
    "PACKAGED_FORMAL_RELEASE_BACKUP = PASS backups=$backupCount"
}
finally {
    if ($process) { Stop-Child $process }
    Stop-LeakedSidecars
    if (Test-Path -LiteralPath $testRoot) {
        Assert-UnderCache $testRoot
        Remove-Item -LiteralPath $testRoot -Recurse -Force
    }
}
