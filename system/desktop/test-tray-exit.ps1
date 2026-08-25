param(
    [string]$ArtifactRoot = (Join-Path $PSScriptRoot 'artifacts\m6-release-r3-3-internal'),
    [string]$RealDatabasePath = (Join-Path $PSScriptRoot '..\data\012-system.db'),
    [int]$ExitTimeoutSeconds = 15
)

$ErrorActionPreference = 'Stop'

$artifactRoot = (Resolve-Path -LiteralPath $ArtifactRoot).Path
$artifact = Get-ChildItem -LiteralPath $artifactRoot -Filter '*.exe' -File | Select-Object -First 1
if (-not $artifact) { throw 'Desktop artifact missing.' }

$sidecar = Join-Path $artifactRoot 'sidecars\guanlan-backend.exe'
if (-not (Test-Path -LiteralPath $sidecar)) { throw 'Desktop sidecar missing.' }

$realDatabase = (Resolve-Path -LiteralPath $RealDatabasePath).Path
$realDatabaseHashBefore = (Get-FileHash -LiteralPath $realDatabase -Algorithm SHA256).Hash
$expectedQuitLabel = [string]::Concat(
    [char]0x9000,
    [char]0x51FA,
    [char]0x5E94,
    [char]0x7528
)

$nativeSource = @'
using System;
using System.Text;
using System.Threading;
using System.Runtime.InteropServices;

public static class DesktopTrayProbe
{
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")]
    private static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetClassName(IntPtr hWnd, StringBuilder text, int maxCount);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    [DllImport("user32.dll")]
    public static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool PostMessage(IntPtr hWnd, uint message, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll")]
    public static extern IntPtr SendMessage(IntPtr hWnd, uint message, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll")]
    public static extern int GetMenuItemCount(IntPtr menu);

    [DllImport("user32.dll")]
    public static extern uint GetMenuItemID(IntPtr menu, int position);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetMenuString(
        IntPtr menu,
        uint item,
        StringBuilder text,
        int maxCount,
        uint flags
    );

    public static IntPtr FindWindow(uint processId, string className, bool visibleOnly)
    {
        IntPtr found = IntPtr.Zero;
        EnumWindows((hWnd, _) =>
        {
            uint ownerProcessId;
            GetWindowThreadProcessId(hWnd, out ownerProcessId);
            var currentClass = new StringBuilder(128);
            GetClassName(hWnd, currentClass, currentClass.Capacity);
            if (ownerProcessId == processId &&
                currentClass.ToString() == className &&
                (!visibleOnly || IsWindowVisible(hWnd)))
            {
                found = hWnd;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        return found;
    }

    public static IntPtr WaitForWindow(uint processId, string className, bool visibleOnly, int timeoutMs)
    {
        var deadline = DateTime.UtcNow.AddMilliseconds(timeoutMs);
        IntPtr found;
        do
        {
            found = FindWindow(processId, className, visibleOnly);
            if (found != IntPtr.Zero)
            {
                return found;
            }
            Thread.Sleep(50);
        }
        while (DateTime.UtcNow < deadline);
        return IntPtr.Zero;
    }
}
'@

Add-Type -TypeDefinition $nativeSource

function Get-ExactProcessIds([string]$ExecutablePath) {
    @(
        Get-CimInstance Win32_Process |
            Where-Object { $_.ExecutablePath -eq $ExecutablePath } |
            ForEach-Object { [int]$_.ProcessId }
    )
}

function Wait-ForDesktopHealth([System.Diagnostics.Process]$Process) {
    $deadline = (Get-Date).AddSeconds(50)
    do {
        if ($Process.HasExited) { throw 'Desktop process exited before health became ready.' }
        try {
            $health = Invoke-RestMethod -Uri 'http://127.0.0.1:18012/health/desktop' -TimeoutSec 1
            if ($health.status -eq 'ready' -and $health.launch_token) { return $health }
        }
        catch { }
        Start-Sleep -Milliseconds 250
    } while ((Get-Date) -lt $deadline)
    throw 'Desktop health check timed out.'
}

function Wait-ForNoDesktopRuntime {
    $deadline = (Get-Date).AddSeconds($ExitTimeoutSeconds)
    do {
        $desktopIds = @(Get-ExactProcessIds $artifact.FullName)
        $sidecarIds = @(Get-ExactProcessIds $sidecar)
        $listener = Get-NetTCPConnection `
            -LocalAddress 127.0.0.1 `
            -LocalPort 18012 `
            -State Listen `
            -ErrorAction SilentlyContinue
        if ($desktopIds.Count -eq 0 -and $sidecarIds.Count -eq 0 -and -not $listener) { return }
        Start-Sleep -Milliseconds 250
    } while ((Get-Date) -lt $deadline)
    throw "Desktop runtime remained alive after $ExitTimeoutSeconds seconds: desktop=$($desktopIds -join ',') sidecar=$($sidecarIds -join ',') listener=$($listener.OwningProcess -join ',')"
}

$existingDesktopIds = @(Get-ExactProcessIds $artifact.FullName)
$existingSidecarIds = @(Get-ExactProcessIds $sidecar)
$existingListener = Get-NetTCPConnection `
    -LocalAddress 127.0.0.1 `
    -LocalPort 18012 `
    -State Listen `
    -ErrorAction SilentlyContinue
if ($existingDesktopIds.Count -gt 0 -or $existingSidecarIds.Count -gt 0 -or $existingListener) {
    throw 'Tray exit smoke requires a clean desktop runtime.'
}

$desktop = $null
try {
    $desktop = Start-Process `
        -FilePath $artifact.FullName `
        -WorkingDirectory $artifactRoot `
        -PassThru `
        -WindowStyle Normal
    $health = Wait-ForDesktopHealth $desktop

    $secondInstance = Start-Process `
        -FilePath $artifact.FullName `
        -WorkingDirectory $artifactRoot `
        -PassThru `
        -WindowStyle Normal
    if (-not $secondInstance.WaitForExit(5000)) {
        throw 'Second desktop launch did not exit through the single-instance guard.'
    }
    $healthAfterSecondLaunch = Invoke-RestMethod `
        -Uri 'http://127.0.0.1:18012/health/desktop' `
        -TimeoutSec 2
    $desktopIdsAfterSecondLaunch = @(Get-ExactProcessIds $artifact.FullName)
    if (
        $healthAfterSecondLaunch.launch_token -ne $health.launch_token -or
        $desktopIdsAfterSecondLaunch.Count -ne 1
    ) {
        throw 'Second desktop launch replaced or duplicated the running instance.'
    }

    $mainWindow = [DesktopTrayProbe]::WaitForWindow($desktop.Id, 'Tauri Window', $true, 5000)
    $trayWindow = [DesktopTrayProbe]::WaitForWindow($desktop.Id, 'tray_icon_app', $false, 5000)
    if ($mainWindow -eq [IntPtr]::Zero -or $trayWindow -eq [IntPtr]::Zero) {
        throw 'Desktop or tray window was not created.'
    }

    [void][DesktopTrayProbe]::PostMessage($mainWindow, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 500
    if ([DesktopTrayProbe]::IsWindowVisible($mainWindow)) { throw 'Window close did not hide to tray.' }
    if ($desktop.HasExited) { throw 'Window close exited the desktop process.' }

    [void][DesktopTrayProbe]::PostMessage($trayWindow, 6002, [IntPtr]::Zero, [IntPtr]0x0202)
    Start-Sleep -Milliseconds 500
    if (-not [DesktopTrayProbe]::IsWindowVisible($mainWindow)) { throw 'Tray left click did not reopen the window.' }

    [void][DesktopTrayProbe]::PostMessage($mainWindow, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 300
    [void][DesktopTrayProbe]::PostMessage($trayWindow, 6002, [IntPtr]::Zero, [IntPtr]0x0205)
    $popup = [DesktopTrayProbe]::WaitForWindow($desktop.Id, '#32768', $true, 5000)
    if ($popup -eq [IntPtr]::Zero) { throw 'Tray menu did not open.' }

    $menu = [DesktopTrayProbe]::SendMessage($popup, 0x01E1, [IntPtr]::Zero, [IntPtr]::Zero)
    if ($menu -eq [IntPtr]::Zero -or [DesktopTrayProbe]::GetMenuItemCount($menu) -ne 2) {
        throw 'Tray menu shape was unexpected.'
    }
    $quitText = [Text.StringBuilder]::new(64)
    [void][DesktopTrayProbe]::GetMenuString($menu, 1, $quitText, $quitText.Capacity, 0x0400)
    if ($quitText.ToString() -ne $expectedQuitLabel) { throw "Unexpected tray quit label: $quitText" }
    $quitCommand = [DesktopTrayProbe]::GetMenuItemID($menu, 1)
    if ($quitCommand -eq [uint32]::MaxValue) { throw 'Tray quit command was missing.' }

    [void][DesktopTrayProbe]::PostMessage($trayWindow, 0x001F, [IntPtr]::Zero, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 250
    $exitRequestedAt = Get-Date
    [void][DesktopTrayProbe]::SendMessage(
        $trayWindow,
        0x0111,
        [IntPtr][long]$quitCommand,
        [IntPtr]::Zero
    )
    Wait-ForNoDesktopRuntime
    $exitElapsedSeconds = ((Get-Date) - $exitRequestedAt).TotalSeconds

    $realDatabaseHashAfter = (Get-FileHash -LiteralPath $realDatabase -Algorithm SHA256).Hash
    if ($realDatabaseHashBefore -ne $realDatabaseHashAfter) {
        throw 'Real database hash changed during isolated tray exit smoke.'
    }

    "DESKTOP_SINGLE_INSTANCE = PASS token=$($health.launch_token)"
    "TRAY_EXIT_STOPPED_IN_SECONDS = $([math]::Round($exitElapsedSeconds, 2))"
    "TRAY_EXIT_STOPS_SIDECAR = PASS realDatabaseHash=$realDatabaseHashAfter"
}
finally {
    $cleanupIds = @(
        @(Get-ExactProcessIds $artifact.FullName) +
        @(Get-ExactProcessIds $sidecar)
    ) | Select-Object -Unique
    foreach ($processId in $cleanupIds) {
        Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
    }
}
