# Shanghaiguanlan desktop builds

This directory owns the Tauri 2 desktop shell, the PyInstaller FastAPI sidecar,
and the Windows release validation scripts.

## Internal build

Run the isolated internal build from the repository root:

```powershell
system\desktop\build-internal.ps1
```

The ignored artifact is written to:

```text
system\desktop\artifacts\m6-release-r3-3-internal\guanlan.exe
```

The executable must remain beside `sidecars\guanlan-backend.exe` and the
bundled `extension` directory. Internal builds use an isolated application-data
directory and never read or migrate `system\data`.

## R4 release candidate

Build the pinned formal release candidate from a developer workstation with
Node.js, Rust, PyInstaller, and the Visual Studio C++ build tools:

```powershell
system\desktop\build-release-candidate.ps1
```

The exact installer output is:

```text
system\desktop\artifacts\m6-release-r4-0.1.0-rc.3\Guanlan-Setup-0.1.0-rc.3.exe
```

The artifact directory also contains `release-manifest.json` and an
`acceptance` kit. The formal package uses the current-user NSIS install mode,
creates desktop and Start menu shortcuts, bundles the FastAPI sidecar and Chrome
extension, and embeds the Microsoft WebView2 bootstrapper. A machine without an
existing WebView2 Runtime needs network access while the bootstrapper installs
the runtime.

Formal customer data remains under
`%LOCALAPPDATA%\Shanghaiguanlan\data`, separate from the installed program.
Starting a new App version creates an automatic backup and prepares the database
through a staged, rollback-capable restore transaction. Overlay installation does
not overwrite this directory. Uninstall keeps data by default; deletion requires
the user to select the explicit data-deletion checkbox.

## R4 validation

The local automated checks use only random directories below `system\.cache`:

```powershell
system\desktop\test-release-installer.ps1
system\desktop\test-packaged-task-image-loop.ps1
system\desktop\test-packaged-release-upgrade.ps1
system\desktop\test-packaged-formal-acl.ps1
system\desktop\test-m6-b3-release-gate.ps1
```

`test-packaged-formal-acl.ps1` creates a formal workspace below `system\.cache`,
performs an isolated release preparation, checks current-user read/write access
to the restored database and image directory, restarts the packaged sidecar, and
confirms repeated preparation does not create duplicate backups. It never uses
`%LOCALAPPDATA%\Shanghaiguanlan\data`.

Run the interactive clean-Windows workflow from the artifact's `acceptance`
directory on a Windows account without Python, Node.js, Rust, or project source:

```powershell
.\r4-clean-windows-acceptance.ps1 `
  -InstallerPath ..\Guanlan-Setup-0.1.0-rc.3.exe
```

The RC remains an internal-test package until the clean-Windows workflow and the
real-Chrome M6-B.3 scenarios are recorded as passed. Chrome Web Store publication
and Windows code signing are separate release gates. There is no online updater
in R4.

## Tray lifecycle smoke

Run the tray lifecycle check only when no desktop instance or `18012` listener is
active:

```powershell
system\desktop\test-tray-exit.ps1
```

The smoke starts a fresh internal artifact, checks close-to-tray and tray reopen,
invokes the native quit command, and requires the desktop process, sidecar
processes, and `18012` listener to stop together. It also verifies that the real
`system\data\012-system.db` hash is unchanged.
