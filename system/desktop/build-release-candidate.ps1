param(
    [string]$Version = "0.1.0-rc.3"
)

$ErrorActionPreference = "Stop"

$expectedVersion = "0.1.0-rc.3"
if ($Version -ne $expectedVersion) {
    throw "This release-candidate source tree is pinned to $expectedVersion; got $Version."
}

$systemRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$repositoryRoot = (Resolve-Path (Join-Path $systemRoot "..")).Path
$frontendRoot = Join-Path $systemRoot "frontend"
$tauriRoot = Join-Path $frontendRoot "src-tauri"
$releaseConfigPath = Join-Path $tauriRoot "tauri.release.conf.json"
$sidecarRoot = Join-Path $tauriRoot "sidecars"
$artifactRoot = Join-Path $PSScriptRoot "artifacts\m6-release-r4-$Version"
$installerName = "Guanlan-Setup-0.1.0-rc.3.exe"
$acceptanceScriptPath = Join-Path $PSScriptRoot "r4-clean-windows-acceptance.ps1"
$acceptanceGuidePath = Join-Path $systemRoot "docs\release\M6_RELEASE_R4_RC3_ACCEPTANCE.md"

function Import-VisualStudioBuildEnvironment {
    $originalPath = $env:PATH
    $vswherePath = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
    if (-not (Test-Path -LiteralPath $vswherePath)) {
        throw "Visual Studio Installer vswhere.exe was not found. Install Visual Studio Build Tools 2022 with Desktop development with C++."
    }

    $installationPath = (& $vswherePath -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath | Select-Object -First 1).Trim()
    if (-not $installationPath) {
        throw "No Visual Studio installation with the MSVC C++ toolchain was found."
    }

    $vcvarsPath = Join-Path $installationPath "VC\Auxiliary\Build\vcvars64.bat"
    if (-not (Test-Path -LiteralPath $vcvarsPath)) {
        throw "Visual Studio C++ environment script was not found: $vcvarsPath"
    }

    $environmentLines = @(& cmd.exe /d /s /c "`"$vcvarsPath`" amd64 >nul && set")
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to load the Visual Studio C++ build environment."
    }
    foreach ($line in $environmentLines) {
        $separator = $line.IndexOf("=")
        if ($separator -le 0) { continue }
        [Environment]::SetEnvironmentVariable(
            $line.Substring(0, $separator),
            $line.Substring($separator + 1),
            "Process"
        )
    }

    $pathEntries = @($env:PATH -split ";" | Where-Object { $_ })
    $pathEntries += @($originalPath -split ";" | Where-Object { $_ })
    $cargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
    if (Test-Path -LiteralPath (Join-Path $cargoBin "cargo.exe")) { $pathEntries += $cargoBin }
    $env:PATH = ($pathEntries | Select-Object -Unique) -join ";"

    if (-not (Get-Command link.exe -ErrorAction SilentlyContinue)) {
        throw "Visual Studio environment loaded, but link.exe is unavailable."
    }
    if (-not (Get-Command cargo.exe -ErrorAction SilentlyContinue)) {
        throw "cargo.exe was not found."
    }
    Write-Output "Loaded Visual Studio C++ environment: $installationPath"
}

function Assert-ReleaseConfiguration {
    $baseConfig = Get-Content -LiteralPath (Join-Path $tauriRoot "tauri.conf.json") -Raw | ConvertFrom-Json
    $releaseConfig = Get-Content -LiteralPath $releaseConfigPath -Raw | ConvertFrom-Json
    $cargoManifest = Get-Content -LiteralPath (Join-Path $tauriRoot "Cargo.toml") -Raw
    $pythonVersion = Get-Content -LiteralPath (Join-Path $systemRoot "src\app\core\release_version.py") -Raw
    if ($baseConfig.version -ne $Version -or $releaseConfig.version -ne $Version) {
        throw "Tauri release versions are not aligned with $Version."
    }
    if ($releaseConfig.identifier -ne "com.shanghaiguanlan.workbench") {
        throw "Formal Tauri bundle identifier is invalid."
    }
    if ($cargoManifest -notmatch ('version\s*=\s*"' + [regex]::Escape($Version) + '"')) {
        throw "Cargo package version is not aligned with $Version."
    }
    if ($pythonVersion -notmatch ('DEFAULT_APP_VERSION\s*=\s*"' + [regex]::Escape($Version) + '"')) {
        throw "Sidecar package version is not aligned with $Version."
    }
    if (-not (Test-Path -LiteralPath (Join-Path $repositoryRoot "extension\manifest.json"))) {
        throw "Bundled browser extension is missing."
    }
    foreach ($acceptanceFile in @($acceptanceScriptPath, $acceptanceGuidePath)) {
        if (-not (Test-Path -LiteralPath $acceptanceFile -PathType Leaf)) {
            throw "Release acceptance material is missing: $acceptanceFile"
        }
    }
    $acceptanceScriptBytes = [IO.File]::ReadAllBytes($acceptanceScriptPath)
    $hasUtf8Bom = $acceptanceScriptBytes.Length -ge 3 `
        -and $acceptanceScriptBytes[0] -eq 0xEF `
        -and $acceptanceScriptBytes[1] -eq 0xBB `
        -and $acceptanceScriptBytes[2] -eq 0xBF
    if (-not $hasUtf8Bom) {
        throw "Windows PowerShell 5.1 requires the acceptance script to use UTF-8 BOM."
    }
}

Import-VisualStudioBuildEnvironment
Assert-ReleaseConfiguration

$env:GUANLAN_DESKTOP_DATA_MODE = "formal"
$env:GUANLAN_APP_VERSION = $Version

& (Join-Path $PSScriptRoot "build-sidecar.ps1") -OutputDirectory $sidecarRoot
if ($LASTEXITCODE -ne 0) { throw "Sidecar build failed." }

$buildStarted = Get-Date
Push-Location $frontendRoot
try {
    npm exec tauri build -- --config "src-tauri/tauri.release.conf.json"
    if ($LASTEXITCODE -ne 0) { throw "Tauri NSIS build failed." }
}
finally {
    Pop-Location
}

$bundleRoot = Join-Path $tauriRoot "target\release\bundle\nsis"
$bundleInstaller = Get-ChildItem -LiteralPath $bundleRoot -Filter "*.exe" -File |
    Where-Object { $_.LastWriteTime -ge $buildStarted.AddMinutes(-1) } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
if (-not $bundleInstaller) {
    throw "Tauri NSIS installer output was not found in $bundleRoot."
}

New-Item -ItemType Directory -Force $artifactRoot | Out-Null
$installerPath = Join-Path $artifactRoot $installerName
Copy-Item -LiteralPath $bundleInstaller.FullName -Destination $installerPath -Force
$acceptanceRoot = Join-Path $artifactRoot "acceptance"
New-Item -ItemType Directory -Force $acceptanceRoot | Out-Null
Copy-Item -LiteralPath $acceptanceScriptPath -Destination $acceptanceRoot -Force
Copy-Item -LiteralPath $acceptanceGuidePath -Destination $acceptanceRoot -Force

$sidecarPath = Join-Path $sidecarRoot "guanlan-backend.exe"
$signature = Get-AuthenticodeSignature -LiteralPath $installerPath
$manifest = [ordered]@{
    schema = "shanghaiguanlan-release-candidate.v1"
    version = $Version
    channel = "internal-test-rc"
    customer_release = $false
    installer = [ordered]@{
        name = $installerName
        size = (Get-Item -LiteralPath $installerPath).Length
        sha256 = (Get-FileHash -LiteralPath $installerPath -Algorithm SHA256).Hash
        authenticode_status = [string]$signature.Status
        signer = if ($signature.SignerCertificate) { $signature.SignerCertificate.Subject } else { $null }
    }
    bundled_sidecar_sha256 = (Get-FileHash -LiteralPath $sidecarPath -Algorithm SHA256).Hash
    extension_manifest_sha256 = (Get-FileHash -LiteralPath (Join-Path $repositoryRoot "extension\manifest.json") -Algorithm SHA256).Hash
    install_mode = "currentUser"
    webview2_mode = "embedBootstrapper"
    data_root = "%LOCALAPPDATA%\Shanghaiguanlan\data"
    online_updater = $false
    acceptance_kit = [ordered]@{
        script = "acceptance/r4-clean-windows-acceptance.ps1"
        guide = "acceptance/M6_RELEASE_R4_RC3_ACCEPTANCE.md"
    }
    gates = [ordered]@{
        packaged_runtime_independence = "VERIFY_AT_RUNTIME_CHAIN"
        windows_code_signing = if ($signature.Status -eq "Valid") { "PASS" } else { "NOT_AVAILABLE" }
        chrome_web_store = "NOT_PUBLISHED"
        clean_windows_full_workflow = "NOT_RUN"
        m6_b3_real_chrome = "PASS_TARGETED_RC1_RC2"
    }
    gate_evidence = [ordered]@{
        m6_b3_real_chrome = "acceptance/M6_RELEASE_R4_RC3_ACCEPTANCE.md"
    }
}
$manifestPath = Join-Path $artifactRoot "release-manifest.json"
$manifest | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $manifestPath -Encoding utf8

Write-Output "Release candidate installer: $installerPath"
Write-Output "Release candidate manifest: $manifestPath"
Write-Output "Installer SHA256: $($manifest.installer.sha256)"
Write-Output "Authenticode: $($manifest.installer.authenticode_status)"
