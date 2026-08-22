# M6-Release-R2 internal desktop build

This directory owns the internal Tauri 2 desktop shell and the PyInstaller FastAPI sidecar build.

## Build

```powershell
Set-Location D:\work\012\system\frontend
npm run desktop:build
```

The ignored internal artifact is written to:

```text
system\desktop\artifacts\m6-release-r2-internal\商海观澜.exe
```

The executable must remain beside `sidecars\guanlan-backend.exe`. R2 uses an isolated application-data directory named `r2-internal-test`; it does not read or migrate `system\data`. Formal installation, upgrades, data migration, first-run guidance, and extension installation belong to R3.

## R3 formal data mode

The formal layout is `%LOCALAPPDATA%\Shanghaiguanlan\data`, with `product-images`, `backups`, `logs`, and `cache` support directories. Run `scripts\migrate-local-data.ps1` explicitly before selecting formal mode; first-run guidance and the user-facing mode switch belong to the next R3 step. The migration tool refuses an existing destination and leaves R2's isolated data untouched.

## Lifecycle smoke

Run the tray lifecycle check only when no desktop instance or `18012` listener is active:

```powershell
Set-Location D:\work\012
system\desktop\test-tray-exit.ps1
```

The smoke starts a fresh internal artifact, checks close-to-tray and tray reopen, invokes the native quit command, and requires the desktop process, sidecar processes, and `18012` listener to stop together. It also verifies that the real `system\data\012-system.db` hash is unchanged.
