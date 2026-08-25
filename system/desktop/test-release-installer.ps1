param(
    [string]$InstallerPath = (Join-Path $PSScriptRoot "artifacts\m6-release-r4-0.1.0-rc.3\Guanlan-Setup-0.1.0-rc.3.exe")
)

$ErrorActionPreference = "Stop"

$systemRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$cacheParent = Join-Path $systemRoot ".cache\r4-installer-smoke"
$formalRoot = Join-Path $env:LOCALAPPDATA "Shanghaiguanlan"
$uninstallKey = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\商海观澜"
$installer = (Resolve-Path -LiteralPath $InstallerPath).Path

if (Test-Path -LiteralPath $formalRoot) {
    throw "Installer smoke refuses to run while the formal data root exists: $formalRoot"
}
if (Test-Path -LiteralPath $uninstallKey) {
    throw "Installer smoke refuses to replace an existing 商海观澜 installation."
}

New-Item -ItemType Directory -Force $cacheParent | Out-Null
$cacheParentFull = (Resolve-Path -LiteralPath $cacheParent).Path.TrimEnd("\")
$runRoot = Join-Path $cacheParent ([guid]::NewGuid().ToString("N"))
$installRoot = Join-Path $runRoot "installed-app"
$evidencePath = Join-Path $cacheParent "latest-installer-smoke.json"

function Assert-UnderSmokeRoot([string]$Path) {
    $full = [IO.Path]::GetFullPath($Path)
    if (-not $full.StartsWith($cacheParentFull + "\", [StringComparison]::OrdinalIgnoreCase)) {
        throw "Smoke path escaped the isolated cache root: $full"
    }
}

function Invoke-Installer {
    $process = Start-Process `
        -FilePath $installer `
        -ArgumentList "/S /NS /D=$installRoot" `
        -PassThru `
        -Wait `
        -WindowStyle Hidden
    if ($process.ExitCode -ne 0) {
        throw "NSIS installer failed with exit code $($process.ExitCode)."
    }
}

Assert-UnderSmokeRoot $runRoot
New-Item -ItemType Directory -Force $runRoot | Out-Null

$mainExecutable = Join-Path $installRoot "guanlan.exe"
$sidecar = Join-Path $installRoot "sidecars\guanlan-backend.exe"
$extensionManifest = Join-Path $installRoot "extension\manifest.json"
$uninstaller = Join-Path $installRoot "uninstall.exe"

try {
    Invoke-Installer
    foreach ($required in @($mainExecutable, $sidecar, $extensionManifest, $uninstaller)) {
        if (-not (Test-Path -LiteralPath $required -PathType Leaf)) {
            throw "Installed package is missing: $required"
        }
    }
    $firstSidecarHash = (Get-FileHash -LiteralPath $sidecar -Algorithm SHA256).Hash
    $firstExtensionHash = (Get-FileHash -LiteralPath $extensionManifest -Algorithm SHA256).Hash

    Invoke-Installer
    if ((Get-FileHash -LiteralPath $sidecar -Algorithm SHA256).Hash -ne $firstSidecarHash) {
        throw "Same-version overlay changed the bundled sidecar unexpectedly."
    }
    if ((Get-FileHash -LiteralPath $extensionManifest -Algorithm SHA256).Hash -ne $firstExtensionHash) {
        throw "Same-version overlay changed the extension manifest unexpectedly."
    }
    if (Test-Path -LiteralPath $formalRoot) {
        throw "Package-only smoke created the formal data root without launching the App."
    }

    $evidence = [ordered]@{
        schema = "shanghaiguanlan-installer-smoke.v1"
        installer_sha256 = (Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash
        authenticode_status = [string](Get-AuthenticodeSignature -LiteralPath $installer).Status
        installed_main_sha256 = (Get-FileHash -LiteralPath $mainExecutable -Algorithm SHA256).Hash
        installed_sidecar_sha256 = $firstSidecarHash
        installed_extension_manifest_sha256 = $firstExtensionHash
        same_version_overlay = "PASS"
        formal_data_root_created = $false
    }
    $evidence | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $evidencePath -Encoding utf8

    $uninstall = Start-Process -FilePath $uninstaller -ArgumentList "/S" -PassThru -Wait -WindowStyle Hidden
    if ($uninstall.ExitCode -ne 0) {
        throw "NSIS uninstaller failed with exit code $($uninstall.ExitCode)."
    }
    $deadline = (Get-Date).AddSeconds(15)
    while ((Test-Path -LiteralPath $installRoot) -and (Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 200
    }
    if (Test-Path -LiteralPath $installRoot) {
        throw "NSIS uninstaller left the isolated install directory behind: $installRoot"
    }
    if (Test-Path -LiteralPath $formalRoot) {
        throw "Silent uninstall created or changed the formal data root."
    }

    Write-Output "R4_INSTALLER_PACKAGE_SMOKE = PASS"
    Write-Output "Evidence: $evidencePath"
}
finally {
    if (Test-Path -LiteralPath $runRoot) {
        Assert-UnderSmokeRoot $runRoot
        Remove-Item -LiteralPath $runRoot -Recurse -Force
    }
}
