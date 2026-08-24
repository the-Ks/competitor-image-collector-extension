param(
    [string]$InstallerPath = (Join-Path $PSScriptRoot "商海观澜-Setup-0.1.0-rc.2.exe"),
    [string]$UpgradeInstallerPath = "",
    [string]$EvidenceDirectory = (Join-Path ([Environment]::GetFolderPath("Desktop")) "商海观澜-R4-验收证据"),
    [switch]$AllowDeveloperTools
)

$ErrorActionPreference = "Stop"

$InstallerPath = $InstallerPath.Trim()
$UpgradeInstallerPath = $UpgradeInstallerPath.Trim()
$EvidenceDirectory = $EvidenceDirectory.Trim()

function Assert-Condition([bool]$Condition, [string]$Message) {
    if (-not $Condition) { throw $Message }
}

function Wait-DesktopHealth([int]$TimeoutSeconds = 60) {
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    do {
        try {
            $health = Invoke-RestMethod -Uri "http://127.0.0.1:18012/health/desktop" -TimeoutSec 2
            if ($health.status -eq "ready") { return $health }
        }
        catch { }
        Start-Sleep -Milliseconds 500
    } while ((Get-Date) -lt $deadline)
    throw "本机服务未在 $TimeoutSeconds 秒内就绪。"
}

function Wait-PortStopped([int]$TimeoutSeconds = 20) {
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    do {
        $listener = Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 18012 -State Listen -ErrorAction SilentlyContinue
        if (-not $listener) { return }
        Start-Sleep -Milliseconds 300
    } while ((Get-Date) -lt $deadline)
    throw "退出应用后 127.0.0.1:18012 仍在监听。"
}

function Get-BusinessSummary {
    $products = Invoke-RestMethod -Uri "http://127.0.0.1:18012/api/v1/products?platform=TAOBAO&page=1&page_size=100" -TimeoutSec 5
    $tasks = Invoke-RestMethod -Uri "http://127.0.0.1:18012/api/v1/collection-tasks?page=1&page_size=100" -TimeoutSec 5
    $connector = Invoke-RestMethod -Uri "http://127.0.0.1:18012/api/v1/local-connector/status" -TimeoutSec 5
    return [ordered]@{
        products = [int]$products.total
        history = [int](($products.items | Measure-Object -Property snapshot_count -Sum).Sum)
        images = [int](($products.items | Measure-Object -Property image_count -Sum).Sum)
        tasks = [int]$tasks.total
        connector_status = [string]$connector.status
        extension_version = [string]$connector.extension_version
        taobao_status = [string]$connector.taobao_status
    }
}

function Get-DataFingerprint([string]$DataRoot) {
    $database = Join-Path $DataRoot "012-system.db"
    Assert-Condition (Test-Path -LiteralPath $database -PathType Leaf) "正式数据库不存在。"
    $images = @(Get-ChildItem -LiteralPath (Join-Path $DataRoot "product-images") -Recurse -File -ErrorAction SilentlyContinue | Sort-Object FullName)
    $imageManifest = @($images | ForEach-Object {
        [ordered]@{
            relative_path = $_.FullName.Substring($DataRoot.Length).TrimStart("\")
            sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
        }
    })
    return [ordered]@{
        database_sha256 = (Get-FileHash -LiteralPath $database -Algorithm SHA256).Hash
        image_count = $images.Count
        images = $imageManifest
    }
}

function Read-Gate([string]$Prompt) {
    $answer = (Read-Host "$Prompt，完成后输入 PASS").Trim().ToUpperInvariant()
    if ($answer -eq "PASS") { return "PASS_USER_CONFIRMED" }
    return "NOT_PASSED"
}

function Find-WebView2Version {
    $roots = @(
        "HKCU:\Software\Microsoft\EdgeUpdate\Clients\*",
        "HKLM:\Software\Microsoft\EdgeUpdate\Clients\*",
        "HKLM:\Software\WOW6432Node\Microsoft\EdgeUpdate\Clients\*"
    )
    return Get-ItemProperty $roots -ErrorAction SilentlyContinue |
        Where-Object { $_.name -match "WebView2" } |
        Select-Object -First 1 -ExpandProperty pv
}

$installer = (Resolve-Path -LiteralPath $InstallerPath).Path
$currentInstaller = $installer
$developerTools = @(@("python.exe", "node.exe", "cargo.exe", "rustc.exe") | ForEach-Object {
    $command = Get-Command $_ -ErrorAction SilentlyContinue
    if ($command) { $command.Source }
})
$developmentToolsAbsent = $developerTools.Count -eq 0
$dependencyIsolation = if ($developmentToolsAbsent) { "PASS" } else { "NOT_PROVEN" }
if (-not $developmentToolsAbsent) {
    if (-not $AllowDeveloperTools.IsPresent) {
        throw "检测到 Python、Node 或 Rust。仅做功能验收时请显式传入 -AllowDeveloperTools；该结果不会记为依赖隔离通过。"
    }
    Write-Warning "检测到开发工具，本次继续功能验收，但依赖隔离状态将记录为 NOT_PROVEN：$($developerTools -join ', ')"
}

New-Item -ItemType Directory -Force $EvidenceDirectory | Out-Null
$evidencePath = Join-Path $EvidenceDirectory "r4-clean-windows-acceptance.json"
$formalDataRoot = Join-Path $env:LOCALAPPDATA "Shanghaiguanlan\data"
$uninstallKey = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\商海观澜"

Write-Host "即将打开 RC 安装程序。请保持默认的当前用户安装，并创建桌面快捷方式。"
$install = Start-Process -FilePath $installer -PassThru -Wait
Assert-Condition ($install.ExitCode -eq 0) "安装程序返回失败。"
Assert-Condition (Test-Path -LiteralPath $uninstallKey) "未找到安装登记信息。"
$installRoot = (Get-ItemProperty -LiteralPath $uninstallKey).InstallLocation.Trim('"')
$mainExecutable = Join-Path $installRoot "商海观澜.exe"
$sidecar = Join-Path $installRoot "sidecars\guanlan-backend.exe"
$extensionManifest = Join-Path $installRoot "extension\manifest.json"
$uninstaller = Join-Path $installRoot "uninstall.exe"
foreach ($required in @($mainExecutable, $sidecar, $extensionManifest, $uninstaller)) {
    Assert-Condition (Test-Path -LiteralPath $required -PathType Leaf) "安装资源缺失：$required"
}
$desktopShortcut = Join-Path ([Environment]::GetFolderPath("Desktop")) "商海观澜.lnk"
$startMenuShortcut = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs\商海观澜\商海观澜.lnk"
Assert-Condition (Test-Path -LiteralPath $desktopShortcut) "桌面快捷方式未创建。"
Assert-Condition (Test-Path -LiteralPath $startMenuShortcut) "开始菜单入口未创建。"
$webView2Version = Find-WebView2Version
Assert-Condition (-not [string]::IsNullOrWhiteSpace($webView2Version)) "未检测到 WebView2 Runtime。"

Start-Process -FilePath $mainExecutable | Out-Null
Write-Host "请在 App 和 Chrome 中手动完成：首次启动、加载观澜插件、心跳、淘宝登录、多个商品、监控任务、历史/近期调整、创建/导出/恢复备份。"
Read-Host "完成完整业务流程后按 Enter 继续" | Out-Null
Wait-DesktopHealth | Out-Null
$beforeUpgrade = Get-BusinessSummary
Assert-Condition ($beforeUpgrade.products -ge 2) "至少需要两个真实测试商品。"
Assert-Condition ($beforeUpgrade.connector_status -eq "connected") "插件心跳未连接。"

$exportedBackupInput = (Read-Host "输入刚才导出的 .guanlan-backup 完整路径").Trim('"')
$exportedBackup = (Resolve-Path -LiteralPath $exportedBackupInput).Path
Assert-Condition ($exportedBackup.EndsWith(".guanlan-backup", [StringComparison]::OrdinalIgnoreCase)) "导出备份扩展名无效。"
$exportedBackupHash = (Get-FileHash -LiteralPath $exportedBackup -Algorithm SHA256).Hash

$m6b3 = [ordered]@{
    task_page_closed = Read-Gate "验证任务页中途关闭后任务失败可重试，并能重新执行"
    page_not_ready = Read-Gate "验证页面未就绪不会完成任务，重试后可执行"
    login_or_permission_failure = Read-Gate "验证登录失效或权限失败会阻断任务且不写入成功"
    lease_recovery_no_duplicates = Read-Gate "验证租约释放/过期回收后可重新执行，且没有重复活动任务"
}

Read-Host "现在关闭 App 窗口，确认进入托盘后按 Enter" | Out-Null
Wait-DesktopHealth | Out-Null
Read-Host "从托盘点击“退出应用”，托盘图标消失后按 Enter" | Out-Null
Wait-PortStopped

$dataBeforeUpgrade = Get-DataFingerprint $formalDataRoot
$dataBeforeUninstall = $dataBeforeUpgrade
$backupCountBeforeUpgrade = @(Get-ChildItem -LiteralPath (Join-Path $formalDataRoot "backups") -Filter "*.guanlan-backup" -File -ErrorAction SilentlyContinue).Count
$upgradeBackupDelta = 0
$upgradeStatus = "NOT_RUN"
if (-not [string]::IsNullOrWhiteSpace($UpgradeInstallerPath)) {
    $upgradeInstaller = (Resolve-Path -LiteralPath $UpgradeInstallerPath).Path
    $upgrade = Start-Process -FilePath $upgradeInstaller -PassThru -Wait
    Assert-Condition ($upgrade.ExitCode -eq 0) "覆盖升级失败。"
    Start-Process -FilePath $mainExecutable | Out-Null
    Wait-DesktopHealth | Out-Null
    $afterUpgrade = Get-BusinessSummary
    Assert-Condition ($afterUpgrade.products -eq $beforeUpgrade.products) "覆盖升级后商品数量变化。"
    Assert-Condition ($afterUpgrade.images -eq $beforeUpgrade.images) "覆盖升级后图片数量变化。"
    $upgradeStatus = "PASS"
    $currentInstaller = $upgradeInstaller
    Read-Host "覆盖升级验证完成，请从托盘退出应用后按 Enter" | Out-Null
    Wait-PortStopped
    $dataAfterUpgrade = Get-DataFingerprint $formalDataRoot
    Assert-Condition (($dataAfterUpgrade.images | ConvertTo-Json -Compress) -eq ($dataBeforeUpgrade.images | ConvertTo-Json -Compress)) "覆盖升级后商品图片文件变化。"
    $backupCountAfterUpgrade = @(Get-ChildItem -LiteralPath (Join-Path $formalDataRoot "backups") -Filter "*.guanlan-backup" -File -ErrorAction SilentlyContinue).Count
    $upgradeBackupDelta = $backupCountAfterUpgrade - $backupCountBeforeUpgrade
    Assert-Condition ($upgradeBackupDelta -gt 0) "覆盖升级没有创建新的本机安全备份。"
    $dataBeforeUninstall = $dataAfterUpgrade
}

Write-Warning "本次是数据保留验收的中间卸载，不是测试电脑的最终清理。"
$keepDataConfirmation = (Read-Host "本次必须保持删除数据复选框未勾选；确认后请输入 KEEP").Trim().ToUpperInvariant()
if ($keepDataConfirmation -ne "KEEP") {
    throw "未确认保留数据，验收在启动卸载程序前停止。"
}
Write-Host "验收证据生成后，再单独卸载并勾选永久删除，以清理借用电脑。"
Write-Host "即将打开卸载程序。请保持“同时永久删除商品、图片和备份”未勾选。"
$uninstall = Start-Process -FilePath $uninstaller -PassThru -Wait
Assert-Condition ($uninstall.ExitCode -eq 0) "卸载失败。"
Assert-Condition (Test-Path -LiteralPath $formalDataRoot) "默认卸载错误删除了正式数据。"
$dataAfterUninstall = Get-DataFingerprint $formalDataRoot
Assert-Condition ($dataAfterUninstall.database_sha256 -eq $dataBeforeUninstall.database_sha256) "卸载修改了数据库。"
Assert-Condition (($dataAfterUninstall.images | ConvertTo-Json -Compress) -eq ($dataBeforeUninstall.images | ConvertTo-Json -Compress)) "卸载修改了商品图片。"

Write-Host "即将重装同一 RC，用于验证保留数据可恢复。"
$reinstall = Start-Process -FilePath $currentInstaller -PassThru -Wait
Assert-Condition ($reinstall.ExitCode -eq 0) "重装失败。"
$installRoot = (Get-ItemProperty -LiteralPath $uninstallKey).InstallLocation.Trim('"')
$mainExecutable = Join-Path $installRoot "商海观澜.exe"
Start-Process -FilePath $mainExecutable | Out-Null
Wait-DesktopHealth | Out-Null
$afterReinstall = Get-BusinessSummary
Assert-Condition ($afterReinstall.products -eq $beforeUpgrade.products) "重装后商品数量未恢复。"
Assert-Condition ($afterReinstall.images -eq $beforeUpgrade.images) "重装后图片数量未恢复。"
Read-Host "重装数据验证完成，请关闭窗口并从托盘点击“退出应用”，图标消失后按 Enter" | Out-Null
Wait-PortStopped
Assert-Condition (Test-Path -LiteralPath $exportedBackup -PathType Leaf) "卸载重装后外部导出备份不存在。"
Assert-Condition ((Get-FileHash -LiteralPath $exportedBackup -Algorithm SHA256).Hash -eq $exportedBackupHash) "卸载重装后外部导出备份内容变化。"
$finalSignature = Get-AuthenticodeSignature -LiteralPath $currentInstaller

$evidence = [ordered]@{
    schema = "shanghaiguanlan-r4-clean-windows-acceptance.v1"
    recorded_at = (Get-Date).ToUniversalTime().ToString("o")
    installer_sha256 = (Get-FileHash -LiteralPath $currentInstaller -Algorithm SHA256).Hash
    authenticode_status = [string]$finalSignature.Status
    webview2_version = $webView2Version
    development_tools_absent = $developmentToolsAbsent
    developer_tools_detected = $developerTools
    dependency_isolation = $dependencyIsolation
    bundled_resources = "PASS"
    desktop_shortcut = "PASS"
    start_menu_shortcut = "PASS"
    business_summary = $beforeUpgrade
    exported_backup_sha256 = $exportedBackupHash
    tray_close_and_exit = "PASS_USER_CONFIRMED"
    overlay_upgrade = $upgradeStatus
    overlay_upgrade_backup_delta = $upgradeBackupDelta
    uninstall_preserved_data = "PASS"
    reinstall_restored_counts = "PASS"
    final_reinstall_exit = "PASS_USER_CONFIRMED"
    m6_b3 = $m6b3
}
$evidence | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $evidencePath -Encoding utf8
Write-Output "R4_CLEAN_WINDOWS_ACCEPTANCE = COMPLETE_WITH_RECORDED_GATES"
Write-Output "R4_DEPENDENCY_ISOLATION = $dependencyIsolation"
Write-Output "Evidence: $evidencePath"
