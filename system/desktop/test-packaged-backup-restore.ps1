$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$systemRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$artifactRoot = (Resolve-Path (Join-Path $PSScriptRoot "artifacts\m6-release-r3-3-internal")).Path
$sidecar = Join-Path $artifactRoot "sidecars\guanlan-backend.exe"
$python = Join-Path $systemRoot ".venv\Scripts\python.exe"
$cacheRoot = [IO.Path]::GetFullPath((Join-Path $systemRoot ".cache")).TrimEnd(
    [IO.Path]::DirectorySeparatorChar,
    [IO.Path]::AltDirectorySeparatorChar
)
$testRoot = [IO.Path]::GetFullPath((Join-Path $cacheRoot ("r3-3-packaged-backup-" + [Guid]::NewGuid().ToString("N"))))
$dataRoot = Join-Path $testRoot "r2-internal-test"
$database = Join-Path $dataRoot "guanlan-r2-internal.db"
$realDatabase = (Resolve-Path (Join-Path $systemRoot "data\012-system.db")).Path
$realDatabaseHashBefore = (Get-FileHash -Algorithm SHA256 -LiteralPath $realDatabase).Hash

$cachePrefix = $cacheRoot + [IO.Path]::DirectorySeparatorChar
if (-not $testRoot.StartsWith($cachePrefix, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Packaged backup test root escaped the isolated cache directory: $testRoot"
}
if (-not (Test-Path -LiteralPath $sidecar)) { throw "Packaged sidecar missing: $sidecar" }
if (-not (Test-Path -LiteralPath $python)) { throw "System Python missing: $python" }
$listener = Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 18012 -State Listen -ErrorAction SilentlyContinue
if ($listener) { throw "Packaged backup smoke requires port 127.0.0.1:18012 to be free." }

function Invoke-PackagedMaintenance {
    param([Parameter(Mandatory = $true)][string[]]$Arguments)

    $previousDataDir = $env:GUANLAN_DATA_DIR
    $previousDataMode = $env:GUANLAN_DATA_MODE
    $previousLaunchToken = $env:GUANLAN_DESKTOP_LAUNCH_TOKEN
    try {
        $env:GUANLAN_DATA_DIR = $dataRoot
        $env:GUANLAN_DATA_MODE = "internal"
        Remove-Item Env:GUANLAN_DESKTOP_LAUNCH_TOKEN -ErrorAction SilentlyContinue
        $lines = @(& $sidecar @Arguments 2>&1)
        $exitCode = $LASTEXITCODE
    }
    finally {
        $env:GUANLAN_DATA_DIR = $previousDataDir
        $env:GUANLAN_DATA_MODE = $previousDataMode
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
    $databaseUrl = "sqlite:///" + $database.Replace("\", "/")
    $previousDatabaseUrl = $env:DATABASE_URL
    try {
        $env:DATABASE_URL = $databaseUrl
        Push-Location $systemRoot
        try {
            & $python -m alembic upgrade head
            if ($LASTEXITCODE -ne 0) { throw "Failed to initialize packaged backup test database." }
        }
        finally {
            Pop-Location
        }
    }
    finally {
        $env:DATABASE_URL = $previousDatabaseUrl
    }

    $created = Invoke-PackagedMaintenance -Arguments @("backup-create", "--kind", "manual")
    $listed = Invoke-PackagedMaintenance -Arguments @("backup-list")
    if ($listed.backups.Count -ne 1 -or $listed.backups[0].backup_id -ne $created.backup_id) {
        throw "Packaged backup list did not return the created archive."
    }

    $exported = Invoke-PackagedMaintenance -Arguments @(
        "backup-export",
        "--backup-id",
        $created.backup_id,
        "--destination",
        (Join-Path $testRoot "external-copy")
    )
    $exportedPath = $exported.technical_details.destination
    if (-not (Test-Path -LiteralPath $exportedPath)) { throw "Packaged backup export is missing." }

    $addedAfterBackup = Join-Path $dataRoot "product-images\added-after-backup.bin"
    [IO.File]::WriteAllBytes($addedAfterBackup, [byte[]](1, 2, 3, 4))
    $restored = Invoke-PackagedMaintenance -Arguments @("backup-restore", "--path", $exportedPath)
    if ($restored.restored_backup_id -ne $created.backup_id) {
        throw "Packaged restore returned the wrong backup id."
    }
    if (Test-Path -LiteralPath $addedAfterBackup) {
        throw "Packaged restore left an image file that was created after the selected backup."
    }
    if ($restored.safety_backup.kind -ne "pre_restore") {
        throw "Packaged restore did not create the pre-restore safety backup."
    }

    Write-Output "PACKAGED_BACKUP_CREATE_LIST = PASS backupId=$($created.backup_id)"
    Write-Output "PACKAGED_BACKUP_EXPORT = PASS file=$([IO.Path]::GetFileName($exportedPath))"
    Write-Output "PACKAGED_BACKUP_RESTORE_ROLLBACK_GUARD = PASS safetyBackup=$($restored.safety_backup.archive_name)"
}
finally {
    if (Test-Path -LiteralPath $testRoot) {
        $resolvedTestRoot = [IO.Path]::GetFullPath($testRoot)
        if (-not $resolvedTestRoot.StartsWith($cachePrefix, [StringComparison]::OrdinalIgnoreCase)) {
            throw "Refusing to remove a path outside the isolated cache directory: $resolvedTestRoot"
        }
        Remove-Item -LiteralPath $resolvedTestRoot -Recurse -Force
    }
}

$realDatabaseHashAfter = (Get-FileHash -Algorithm SHA256 -LiteralPath $realDatabase).Hash
if ($realDatabaseHashAfter -ne $realDatabaseHashBefore) {
    throw "Real database hash changed during packaged backup smoke."
}
Write-Output "REAL_DATABASE_UNCHANGED = PASS hash=$realDatabaseHashAfter"
