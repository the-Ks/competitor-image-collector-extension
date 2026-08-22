$ErrorActionPreference = "Stop"

$systemRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$frontendRoot = Join-Path $systemRoot "frontend"
$tauriRoot = Join-Path $frontendRoot "src-tauri"
$artifactRoot = Join-Path $PSScriptRoot "artifacts\m6-release-r3-3-internal"
$sidecarRoot = Join-Path $tauriRoot "sidecars"
$desktopArtifactName = [string]::Concat([char]0x5546, [char]0x6D77, [char]0x89C2, [char]0x6F9C, ".exe")

function Import-VisualStudioBuildEnvironment {
    $originalPath = $env:PATH
    $vswherePath = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
    if (-not (Test-Path $vswherePath)) {
        throw "Visual Studio Installer vswhere.exe was not found. Install Visual Studio Build Tools 2022 with Desktop development with C++."
    }

    $installationPath = (& $vswherePath -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath | Select-Object -First 1).Trim()
    if (-not $installationPath) {
        throw "No Visual Studio installation with the MSVC C++ toolchain was found. Install Visual Studio Build Tools 2022 with Desktop development with C++."
    }

    $vcvarsPath = Join-Path $installationPath "VC\Auxiliary\Build\vcvars64.bat"
    if (-not (Test-Path $vcvarsPath)) {
        throw "Visual Studio C++ environment script was not found: $vcvarsPath"
    }

    $command = "`"$vcvarsPath`" amd64 >nul && set"
    $environmentLines = @(& cmd.exe /d /s /c $command)
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to load the Visual Studio C++ build environment: $vcvarsPath"
    }

    foreach ($line in $environmentLines) {
        $separator = $line.IndexOf("=")
        if ($separator -le 0) {
            continue
        }
        $name = $line.Substring(0, $separator)
        $value = $line.Substring($separator + 1)
        [Environment]::SetEnvironmentVariable($name, $value, "Process")
    }

    $pathEntries = @($env:PATH -split ";" | Where-Object { $_ })
    $pathEntries += @($originalPath -split ";" | Where-Object { $_ })
    $cargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
    if (Test-Path (Join-Path $cargoBin "cargo.exe")) {
        $pathEntries += $cargoBin
    }
    $env:PATH = ($pathEntries | Select-Object -Unique) -join ";"

    if (-not (Get-Command link.exe -ErrorAction SilentlyContinue)) {
        throw "Visual Studio C++ environment loaded, but link.exe is still unavailable. Repair Desktop development with C++ in Visual Studio Build Tools Installer."
    }
    if (-not (Get-Command cargo.exe -ErrorAction SilentlyContinue)) {
        throw "cargo.exe was not found. Install Rust with rustup or add the Rust toolchain to PATH."
    }

    Write-Output "Loaded Visual Studio C++ environment: $installationPath"
}

Import-VisualStudioBuildEnvironment

$env:GUANLAN_DESKTOP_DATA_MODE = "internal"

& (Join-Path $PSScriptRoot "build-sidecar.ps1") -OutputDirectory $sidecarRoot
if ($LASTEXITCODE -ne 0) {
    throw "Sidecar build failed."
}

Push-Location $frontendRoot
try {
    npm exec tauri build -- --no-bundle
    if ($LASTEXITCODE -ne 0) {
        throw "Tauri build failed."
    }
}
finally {
    Pop-Location
}

$desktopExe = Join-Path $tauriRoot "target\release\guanlan-desktop.exe"
$sidecarExe = Join-Path $sidecarRoot "guanlan-backend.exe"
if (-not (Test-Path $desktopExe)) { throw "Desktop executable missing: $desktopExe" }
if (-not (Test-Path $sidecarExe)) { throw "Sidecar executable missing: $sidecarExe" }

New-Item -ItemType Directory -Force $artifactRoot | Out-Null
Get-ChildItem -LiteralPath $artifactRoot -Filter "*.exe" -File | Remove-Item -Force
New-Item -ItemType Directory -Force (Join-Path $artifactRoot "sidecars") | Out-Null
Copy-Item -Force $desktopExe (Join-Path $artifactRoot $desktopArtifactName)
Copy-Item -Force $sidecarExe (Join-Path $artifactRoot "sidecars\guanlan-backend.exe")
$extensionSource = Join-Path $systemRoot "..\extension"
$extensionDestination = Join-Path $artifactRoot "extension"
$artifactRootFull = [IO.Path]::GetFullPath($artifactRoot).TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
$extensionDestinationFull = [IO.Path]::GetFullPath($extensionDestination)
$artifactPrefix = $artifactRootFull + [IO.Path]::DirectorySeparatorChar
if (-not $extensionDestinationFull.StartsWith($artifactPrefix, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Extension destination escaped the internal artifact directory: $extensionDestinationFull"
}
if (-not (Test-Path -LiteralPath (Join-Path $extensionSource "manifest.json"))) {
    throw "Bundled extension source missing: $extensionSource"
}
if (Test-Path -LiteralPath $extensionDestination) {
    Remove-Item -LiteralPath $extensionDestination -Recurse -Force
}
Copy-Item -LiteralPath $extensionSource -Destination $extensionDestination -Recurse -Force

Write-Output "Internal desktop build: $(Join-Path $artifactRoot $desktopArtifactName)"
