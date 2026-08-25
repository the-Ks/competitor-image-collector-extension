use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    fs::{self, OpenOptions},
    io::{Read, Write},
    net::{SocketAddr, TcpStream},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    thread,
    time::{Duration, Instant},
};
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, RunEvent, Runtime, WindowEvent,
};
use uuid::Uuid;

const SIDECAR_NAME: &str = "guanlan-backend.exe";
const APP_VERSION: &str = env!("CARGO_PKG_VERSION");
const HEALTH_ADDRESS: &str = "127.0.0.1:18012";
const STARTUP_TIMEOUT: Duration = Duration::from_secs(45);
const SHUTDOWN_TIMEOUT: Duration = Duration::from_secs(8);
const DESKTOP_DATA_MODE: &str = env!("GUANLAN_DESKTOP_DATA_MODE");
const FORMAL_APP_DIRECTORY_NAME: &str = "Shanghaiguanlan";
const FORMAL_DATA_DIRECTORY_NAME: &str = "data";
const INTERNAL_DATA_DIRECTORY_NAME: &str = "r2-internal-test";
const ONBOARDING_STATE_FILE_NAME: &str = "onboarding-state.json";
const ONBOARDING_STATE_PENDING_FILE_NAME: &str = "onboarding-state.pending.json";
const ONBOARDING_STATE_BACKUP_FILE_NAME: &str = "onboarding-state.previous.json";
const EXTENSION_DIRECTORY_NAME: &str = "browser-extension";
const EXTENSION_SOURCE_DIRECTORY_NAME: &str = "extension";
const CHROME_EXTENSIONS_URL: &str = "chrome://extensions";
const TAOBAO_LOGIN_URL: &str = "https://login.taobao.com";
const MAX_MAINTENANCE_OUTPUT_BYTES: usize = 4 * 1024 * 1024;

#[derive(Debug, Clone, Default, Deserialize, Serialize)]
#[serde(default)]
struct OnboardingState {
    completed: bool,
    current_step: String,
    data_decision: String,
    chrome_confirmed: bool,
    extension_released: bool,
    first_product_confirmed: bool,
}

#[derive(Debug, Clone, Serialize)]
struct OnboardingSnapshot {
    mode: String,
    data_dir: String,
    data_status: String,
    formal_data_ready: bool,
    data_directory_exists: bool,
    database_exists: bool,
    layout_marker_exists: bool,
    extension_dir: String,
    extension_installed: bool,
    extension_version: Option<String>,
    chrome_installed: bool,
    chrome_path: Option<String>,
    backend_status: String,
    backend_error: Option<String>,
    onboarding: OnboardingState,
}

struct DesktopState {
    child: Mutex<Option<Child>>,
    launch_token: Mutex<Option<String>>,
    backend_error: Mutex<Option<String>>,
    exiting: AtomicBool,
    maintenance_active: AtomicBool,
}

struct MaintenanceReset<'a>(&'a AtomicBool);

impl Drop for MaintenanceReset<'_> {
    fn drop(&mut self) {
        self.0.store(false, Ordering::SeqCst);
    }
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn sidecar_path() -> Result<PathBuf, String> {
    let executable = std::env::current_exe().map_err(|error| error.to_string())?;
    let packaged = executable
        .parent()
        .ok_or_else(|| "无法确定桌面程序目录".to_string())?
        .join("sidecars")
        .join(SIDECAR_NAME);
    if packaged.is_file() {
        return Ok(packaged);
    }

    let development = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("sidecars")
        .join(SIDECAR_NAME);
    if development.is_file() {
        return Ok(development);
    }

    Err(format!("未找到 FastAPI sidecar：{}", packaged.display()))
}

fn extension_source_path() -> Result<PathBuf, String> {
    let executable = std::env::current_exe().map_err(|error| error.to_string())?;
    if let Some(parent) = executable.parent() {
        let packaged = parent.join(EXTENSION_SOURCE_DIRECTORY_NAME);
        if packaged.is_dir() {
            return Ok(packaged);
        }
    }
    let development = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("..")
        .join("..")
        .join("..")
        .join(EXTENSION_SOURCE_DIRECTORY_NAME);
    if development.is_dir() {
        return Ok(development);
    }
    Err(format!("未找到采集伴侣文件：{}", development.display()))
}

fn stable_extension_path<R: Runtime, M: Manager<R>>(app: &M) -> Result<PathBuf, String> {
    Ok(brand_support_root(app)?.join(EXTENSION_DIRECTORY_NAME))
}

fn extension_version(path: &Path) -> Option<String> {
    let content = fs::read_to_string(path.join("manifest.json")).ok()?;
    serde_json::from_str::<Value>(&content)
        .ok()?
        .get("version")
        .and_then(Value::as_str)
        .map(str::to_owned)
}

fn copy_extension_tree(source: &Path, destination: &Path) -> Result<(), String> {
    fs::create_dir_all(destination).map_err(|error| error.to_string())?;
    for entry in fs::read_dir(source).map_err(|error| error.to_string())? {
        let entry = entry.map_err(|error| error.to_string())?;
        let source_path = entry.path();
        let destination_path = destination.join(entry.file_name());
        if source_path.is_dir() {
            copy_extension_tree(&source_path, &destination_path)?;
        } else if source_path.is_file() {
            fs::copy(&source_path, &destination_path).map_err(|error| error.to_string())?;
        }
    }
    Ok(())
}

fn replace_extension_tree(source: &Path, destination: &Path) -> Result<(), String> {
    let parent = destination
        .parent()
        .ok_or_else(|| "无法确定采集伴侣目录。".to_string())?;
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    let suffix = Uuid::new_v4();
    let pending = parent.join(format!(".{EXTENSION_DIRECTORY_NAME}.pending-{suffix}"));
    let previous = parent.join(format!(".{EXTENSION_DIRECTORY_NAME}.previous"));
    if let Err(error) = copy_extension_tree(source, &pending) {
        let _ = fs::remove_dir_all(&pending);
        return Err(error);
    }
    if !pending.join("manifest.json").is_file() {
        let _ = fs::remove_dir_all(&pending);
        return Err("采集伴侣文件不完整，缺少 manifest.json。".to_string());
    }
    if previous.exists() {
        fs::remove_dir_all(&previous).map_err(|error| error.to_string())?;
    }
    if destination.exists() {
        fs::rename(destination, &previous).map_err(|error| error.to_string())?;
    }
    if let Err(error) = fs::rename(&pending, destination) {
        if previous.exists() {
            let _ = fs::rename(&previous, destination);
        }
        return Err(error.to_string());
    }
    if previous.exists() {
        let _ = fs::remove_dir_all(previous);
    }
    Ok(())
}

fn chrome_executable_path() -> Option<PathBuf> {
    let mut candidates = Vec::new();
    for variable in ["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"] {
        if let Ok(root) = std::env::var(variable) {
            candidates.push(PathBuf::from(root).join("Google/Chrome/Application/chrome.exe"));
        }
    }
    candidates.push(PathBuf::from(
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
    ));
    candidates.push(PathBuf::from(
        "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    ));
    candidates
        .into_iter()
        .find(|path| path.is_file())
        .or_else(|| {
            let command = if cfg!(windows) { "where.exe" } else { "which" };
            let output = Command::new(command).arg("chrome.exe").output().ok()?;
            if !output.status.success() {
                return None;
            }
            String::from_utf8(output.stdout)
                .ok()?
                .lines()
                .map(str::trim)
                .map(PathBuf::from)
                .find(|path| path.is_file())
        })
}

fn open_static_url(url: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        let mut command = Command::new("explorer.exe");
        command.arg(url);
        hide_child_console(&mut command);
        command.spawn().map_err(|error| error.to_string())?;
        Ok(())
    }
    #[cfg(not(windows))]
    {
        Command::new("xdg-open")
            .arg(url)
            .spawn()
            .map_err(|error| error.to_string())?;
        Ok(())
    }
}

fn data_directory_for_mode(
    mode: &str,
    local_data_root: &Path,
    app_local_data_root: &Path,
) -> Result<PathBuf, String> {
    match mode {
        "internal" => Ok(app_local_data_root.join(INTERNAL_DATA_DIRECTORY_NAME)),
        "formal" => Ok(local_data_root
            .join(FORMAL_APP_DIRECTORY_NAME)
            .join(FORMAL_DATA_DIRECTORY_NAME)),
        mode => Err(format!("未知桌面数据模式：{mode}")),
    }
}

fn data_directory<R: Runtime, M: Manager<R>>(app: &M) -> Result<(String, PathBuf), String> {
    let mode = DESKTOP_DATA_MODE.to_string();
    let local_data_root = app
        .path()
        .local_data_dir()
        .map_err(|error| error.to_string())?;
    let app_local_data_root = app
        .path()
        .app_local_data_dir()
        .map_err(|error| error.to_string())?;
    let data_dir = data_directory_for_mode(&mode, &local_data_root, &app_local_data_root)?;
    Ok((mode, data_dir))
}

fn brand_support_root<R: Runtime, M: Manager<R>>(app: &M) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .local_data_dir()
        .map_err(|error| error.to_string())?
        .join(FORMAL_APP_DIRECTORY_NAME))
}

fn read_onboarding_state<R: Runtime, M: Manager<R>>(app: &M) -> Result<OnboardingState, String> {
    let root = brand_support_root(app)?;
    for name in [
        ONBOARDING_STATE_FILE_NAME,
        ONBOARDING_STATE_PENDING_FILE_NAME,
        ONBOARDING_STATE_BACKUP_FILE_NAME,
    ] {
        let path = root.join(name);
        if !path.is_file() {
            continue;
        }
        let Ok(content) = fs::read_to_string(&path) else {
            continue;
        };
        if let Ok(state) = serde_json::from_str(&content) {
            return Ok(state);
        }
    }
    Ok(OnboardingState::default())
}

fn validate_onboarding_state(state: &OnboardingState) -> Result<(), String> {
    const STEPS: [&str; 7] = [
        "service",
        "data",
        "chrome",
        "extension",
        "connector",
        "taobao",
        "product",
    ];
    if !state.current_step.is_empty() && !STEPS.contains(&state.current_step.as_str()) {
        return Err("首次启动步骤无效。".to_string());
    }
    if !matches!(
        state.data_decision.as_str(),
        "" | "blank_workspace" | "existing_workspace"
    ) {
        return Err("正式数据确认状态无效。".to_string());
    }
    if state.completed
        && (!state.chrome_confirmed || !state.extension_released || !state.first_product_confirmed)
    {
        return Err("首次启动前置步骤尚未完成。".to_string());
    }
    Ok(())
}

fn write_onboarding_state<R: Runtime, M: Manager<R>>(
    app: &M,
    state: &OnboardingState,
) -> Result<(), String> {
    validate_onboarding_state(state)?;
    let root = brand_support_root(app)?;
    fs::create_dir_all(&root).map_err(|error| error.to_string())?;
    let content = serde_json::to_string_pretty(state).map_err(|error| error.to_string())?;
    let state_path = root.join(ONBOARDING_STATE_FILE_NAME);
    let pending_path = root.join(ONBOARDING_STATE_PENDING_FILE_NAME);
    let backup_path = root.join(ONBOARDING_STATE_BACKUP_FILE_NAME);
    fs::write(&pending_path, content + "\n").map_err(|error| error.to_string())?;
    if state_path.is_file() {
        fs::copy(&state_path, &backup_path).map_err(|error| error.to_string())?;
        fs::remove_file(&state_path).map_err(|error| error.to_string())?;
    }
    fs::rename(&pending_path, &state_path).map_err(|error| error.to_string())
}

fn formal_layout_marker_is_valid(path: &Path) -> bool {
    let Ok(content) = fs::read_to_string(path) else {
        return false;
    };
    let Ok(metadata) = serde_json::from_str::<Value>(&content) else {
        return false;
    };
    formal_layout_metadata_is_valid(&metadata)
}

fn formal_layout_metadata_is_valid(metadata: &Value) -> bool {
    metadata.get("schema").and_then(Value::as_str) == Some("project-012-data-layout.v1")
        && metadata.get("mode").and_then(Value::as_str) == Some("formal")
        && metadata.get("layout_version").and_then(Value::as_str)
            == Some("project-012-formal-data.v1")
        && metadata.get("database").and_then(Value::as_str) == Some("012-system.db")
}

fn data_status(mode: &str, data_dir: &Path) -> (String, bool, bool, bool) {
    let data_directory_exists = data_dir.is_dir();
    let layout_marker = data_dir.join("data-layout.json");
    let layout_marker_exists = layout_marker.is_file();
    let database_exists = data_dir
        .join(if mode == "formal" {
            "012-system.db"
        } else {
            "guanlan-r2-internal.db"
        })
        .is_file();
    if mode == "formal" {
        let valid_marker = formal_layout_marker_is_valid(&layout_marker);
        let status = if valid_marker && database_exists {
            "ready"
        } else if valid_marker {
            "workspace_created"
        } else if data_directory_exists && layout_marker_exists {
            "invalid"
        } else {
            "missing"
        };
        return (
            status.to_string(),
            valid_marker && database_exists,
            database_exists,
            layout_marker_exists,
        );
    }
    (
        if database_exists { "ready" } else { "missing" }.to_string(),
        database_exists,
        database_exists,
        layout_marker_exists,
    )
}

fn formal_data_can_start(data_dir: &Path) -> bool {
    let (status, _, _, _) = data_status("formal", data_dir);
    status == "ready" || status == "workspace_created"
}

fn sidecar_log_path(data_mode: &str, data_dir: &Path) -> PathBuf {
    if data_mode == "formal" {
        data_dir.join("logs").join("sidecar.log")
    } else {
        data_dir.join("sidecar.log")
    }
}

#[cfg(windows)]
fn hide_child_console(command: &mut Command) {
    use std::os::windows::process::CommandExt;
    command.creation_flags(0x08000000);
}

#[cfg(not(windows))]
fn hide_child_console(_command: &mut Command) {}

fn health_response_matches(response: &str, launch_token: &str) -> bool {
    let Some((headers, body)) = response.split_once("\r\n\r\n") else {
        return false;
    };
    if !headers.starts_with("HTTP/1.1 200") {
        return false;
    }
    serde_json::from_str::<Value>(body)
        .ok()
        .and_then(|value| {
            value
                .get("launch_token")
                .and_then(Value::as_str)
                .map(str::to_owned)
        })
        .is_some_and(|token| token == launch_token)
}

fn backend_is_owned(launch_token: &str) -> bool {
    let address: SocketAddr = match HEALTH_ADDRESS.parse() {
        Ok(address) => address,
        Err(_) => return false,
    };
    let mut stream = match TcpStream::connect_timeout(&address, Duration::from_millis(350)) {
        Ok(stream) => stream,
        Err(_) => return false,
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(500)));
    let _ = stream.set_write_timeout(Some(Duration::from_millis(500)));
    if stream
        .write_all(
            b"GET /health/desktop HTTP/1.1\r\nHost: 127.0.0.1:18012\r\nConnection: close\r\n\r\n",
        )
        .is_err()
    {
        return false;
    }
    let mut response = String::new();
    stream.read_to_string(&mut response).is_ok() && health_response_matches(&response, launch_token)
}

fn wait_for_backend(child: &mut Child, launch_token: &str) -> Result<(), String> {
    let deadline = Instant::now() + STARTUP_TIMEOUT;
    while Instant::now() < deadline {
        if backend_is_owned(launch_token) {
            return Ok(());
        }
        if let Some(status) = child.try_wait().map_err(|error| error.to_string())? {
            return Err(format!("FastAPI sidecar 提前退出（{status}）"));
        }
        thread::sleep(Duration::from_millis(250));
    }
    Err("FastAPI sidecar 健康检查超时".to_string())
}

fn stop_child(child: &mut Child) {
    if let Some(mut stdin) = child.stdin.take() {
        let _ = stdin.write_all(b"q");
    }
    let deadline = Instant::now() + SHUTDOWN_TIMEOUT;
    while Instant::now() < deadline {
        match child.try_wait() {
            Ok(Some(_)) => return,
            Ok(None) => thread::sleep(Duration::from_millis(100)),
            Err(_) => break,
        }
    }
    let _ = child.kill();
    let _ = child.wait();
}

fn stop_sidecar(app: &AppHandle) {
    let Some(state) = app.try_state::<DesktopState>() else {
        return;
    };
    if let Ok(mut child) = state.child.lock() {
        if let Some(mut child) = child.take() {
            stop_child(&mut child);
        }
    };
    if let Ok(mut launch_token) = state.launch_token.lock() {
        *launch_token = None;
    };
}

fn begin_shutdown(app: &AppHandle) {
    if let Some(state) = app.try_state::<DesktopState>() {
        state.exiting.store(true, Ordering::SeqCst);
    }
    stop_sidecar(app);
}

fn spawn_sidecar<R: Runtime, M: Manager<R>>(app: &M) -> Result<(Child, String), String> {
    let sidecar = sidecar_path()?;
    let (data_mode, data_dir) = data_directory(app)?;
    if data_mode == "formal" && !formal_data_can_start(&data_dir) {
        return Err("正式数据目录尚未确认，先完成数据迁移或创建空白正式工作区。".to_string());
    }
    fs::create_dir_all(&data_dir).map_err(|error| error.to_string())?;
    let log_path = sidecar_log_path(&data_mode, &data_dir);
    if let Some(log_directory) = log_path.parent() {
        fs::create_dir_all(log_directory).map_err(|error| error.to_string())?;
    }
    let stdout = OpenOptions::new()
        .create(true)
        .append(true)
        .open(&log_path)
        .map_err(|error| error.to_string())?;
    let stderr = stdout.try_clone().map_err(|error| error.to_string())?;
    let launch_token = Uuid::new_v4().to_string();

    let mut command = Command::new(&sidecar);
    command
        .current_dir(&data_dir)
        .env("GUANLAN_DATA_DIR", &data_dir)
        .env("GUANLAN_DATA_MODE", data_mode)
        .env("GUANLAN_APP_VERSION", APP_VERSION)
        .env("GUANLAN_DESKTOP_LAUNCH_TOKEN", &launch_token)
        .stdin(Stdio::piped())
        .stdout(Stdio::from(stdout))
        .stderr(Stdio::from(stderr));
    hide_child_console(&mut command);

    let mut child = command.spawn().map_err(|error| {
        format!(
            "无法启动 FastAPI sidecar：{error}\n日志：{}",
            log_path.display()
        )
    })?;
    if let Err(error) = wait_for_backend(&mut child, &launch_token) {
        stop_child(&mut child);
        return Err(format!("{error}\n日志：{}", log_path.display()));
    }
    Ok((child, launch_token))
}

fn start_and_store_sidecar(app: &AppHandle) -> Result<(), String> {
    prepare_release_data(app)?;
    let (mut child, launch_token) = spawn_sidecar(app)?;
    let Some(state) = app.try_state::<DesktopState>() else {
        stop_child(&mut child);
        return Err("桌面运行状态尚未初始化。".to_string());
    };
    let mut child_slot = match state.child.lock() {
        Ok(slot) => slot,
        Err(_) => {
            stop_child(&mut child);
            return Err("桌面进程状态锁不可用。".to_string());
        }
    };
    let mut token_slot = match state.launch_token.lock() {
        Ok(slot) => slot,
        Err(_) => {
            stop_child(&mut child);
            return Err("桌面启动令牌状态锁不可用。".to_string());
        }
    };
    *child_slot = Some(child);
    *token_slot = Some(launch_token);
    set_backend_error(app, None);
    Ok(())
}

fn with_maintenance_lock<T>(
    app: &AppHandle,
    operation: impl FnOnce() -> Result<T, String>,
) -> Result<T, String> {
    let state = app
        .try_state::<DesktopState>()
        .ok_or_else(|| "桌面运行状态尚未初始化。".to_string())?;
    let _reset = acquire_maintenance(&state)?;
    operation()
}

fn acquire_maintenance(state: &DesktopState) -> Result<MaintenanceReset<'_>, String> {
    if state.exiting.load(Ordering::SeqCst) {
        return Err("应用正在退出，不能开始数据维护。".to_string());
    }
    state
        .maintenance_active
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .map_err(|_| "已有数据维护操作正在进行，请等待完成。".to_string())?;
    let reset = MaintenanceReset(&state.maintenance_active);
    if state.exiting.load(Ordering::SeqCst) {
        return Err("应用正在退出，不能开始数据维护。".to_string());
    }
    Ok(reset)
}

fn maintenance_blocks_exit(state: &DesktopState) -> bool {
    state.exiting.store(true, Ordering::SeqCst);
    if state.maintenance_active.load(Ordering::SeqCst) {
        state.exiting.store(false, Ordering::SeqCst);
        return true;
    }
    false
}

fn last_json_line(stdout: &[u8]) -> Option<Value> {
    stdout
        .split(|byte| *byte == b'\n')
        .rev()
        .filter_map(|line| {
            let text = String::from_utf8_lossy(line);
            let text = text.trim().trim_start_matches('\u{feff}');
            if text.is_empty() {
                return None;
            }
            serde_json::from_str(text).ok()
        })
        .next()
}

fn maintenance_response(stdout: &[u8], stderr: &[u8], success: bool) -> Result<Value, String> {
    if stdout.len() > MAX_MAINTENANCE_OUTPUT_BYTES || stderr.len() > MAX_MAINTENANCE_OUTPUT_BYTES {
        return Err("数据维护返回内容异常。".to_string());
    }
    let payload = last_json_line(stdout).ok_or_else(|| {
        if stdout.is_empty() {
            "数据维护没有返回结果。".to_string()
        } else {
            "数据维护返回格式无效。".to_string()
        }
    })?;
    if success && payload.get("ok").and_then(Value::as_bool) == Some(true) {
        return payload
            .get("data")
            .cloned()
            .ok_or_else(|| "数据维护结果缺少数据。".to_string());
    }
    let message = payload
        .pointer("/error/message")
        .and_then(Value::as_str)
        .unwrap_or("数据维护失败，当前数据未修改。");
    let technical = payload
        .pointer("/error/technical_detail")
        .and_then(Value::as_str)
        .or_else(|| std::str::from_utf8(stderr).ok())
        .unwrap_or_default()
        .trim();
    if !technical.is_empty() {
        log::error!("sidecar maintenance failed: {technical}");
    }
    Err(message.to_string())
}

fn run_sidecar_maintenance(app: &AppHandle, arguments: &[String]) -> Result<Value, String> {
    let sidecar = sidecar_path()?;
    let (data_mode, data_dir) = data_directory(app)?;
    if !data_dir.is_dir() {
        return Err("本机数据目录尚未就绪。".to_string());
    }
    let mut command = Command::new(sidecar);
    command
        .args(arguments)
        .current_dir(&data_dir)
        .env("GUANLAN_DATA_DIR", &data_dir)
        .env("GUANLAN_DATA_MODE", data_mode)
        .env("GUANLAN_APP_VERSION", APP_VERSION)
        .env_remove("GUANLAN_DESKTOP_LAUNCH_TOKEN")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_child_console(&mut command);
    let output = command
        .output()
        .map_err(|_| "无法启动本机数据维护程序。".to_string())?;
    maintenance_response(&output.stdout, &output.stderr, output.status.success())
}

fn release_prepare_arguments(
    mode: &str,
    database_exists: bool,
    app_version: &str,
) -> Option<Vec<String>> {
    if mode != "formal" || !database_exists {
        return None;
    }
    Some(vec![
        "release-prepare".to_string(),
        "--version".to_string(),
        app_version.to_string(),
    ])
}

fn prepare_release_data(app: &AppHandle) -> Result<(), String> {
    let (mode, data_dir) = data_directory(app)?;
    let database_exists = data_dir.join("012-system.db").is_file();
    let Some(arguments) = release_prepare_arguments(&mode, database_exists, APP_VERSION) else {
        return Ok(());
    };
    run_sidecar_maintenance(app, &arguments).map(|_| ())
}

fn run_with_sidecar_paused(app: &AppHandle, arguments: &[String]) -> Result<Value, String> {
    if backend_status(app) != "ready" {
        return Err("本机服务尚未就绪，不能开始数据维护。".to_string());
    }
    stop_sidecar(app);
    let maintenance_result = run_sidecar_maintenance(app, arguments);
    let restart_result = start_and_store_sidecar(app);
    match (maintenance_result, restart_result) {
        (Ok(value), Ok(())) => Ok(value),
        (Ok(_), Err(restart_error)) => {
            set_backend_error(app, Some(restart_error));
            Err("数据维护已完成，但本机服务重启失败；请退出并重新打开 App。".to_string())
        }
        (Err(maintenance_error), Ok(())) => Err(maintenance_error),
        (Err(maintenance_error), Err(restart_error)) => {
            set_backend_error(app, Some(restart_error));
            Err(format!(
                "{maintenance_error} 本机服务同时未能重新启动，请退出并重新打开 App。"
            ))
        }
    }
}

#[cfg(windows)]
fn show_startup_error(message: &str) {
    use std::iter::once;
    use windows_sys::Win32::UI::WindowsAndMessaging::{MessageBoxW, MB_ICONERROR, MB_OK};

    let title: Vec<u16> = "商海观澜启动失败".encode_utf16().chain(once(0)).collect();
    let body: Vec<u16> = message.encode_utf16().chain(once(0)).collect();
    unsafe {
        MessageBoxW(
            std::ptr::null_mut(),
            body.as_ptr(),
            title.as_ptr(),
            MB_OK | MB_ICONERROR,
        );
    }
}

#[cfg(not(windows))]
fn show_startup_error(message: &str) {
    eprintln!("{message}");
}

#[cfg(windows)]
fn show_maintenance_active_notice() {
    use std::iter::once;
    use windows_sys::Win32::UI::WindowsAndMessaging::{MessageBoxW, MB_ICONINFORMATION, MB_OK};

    let title: Vec<u16> = "商海观澜".encode_utf16().chain(once(0)).collect();
    let body: Vec<u16> = "正在进行数据备份或恢复，请等待完成后再退出应用。"
        .encode_utf16()
        .chain(once(0))
        .collect();
    unsafe {
        MessageBoxW(
            std::ptr::null_mut(),
            body.as_ptr(),
            title.as_ptr(),
            MB_OK | MB_ICONINFORMATION,
        );
    }
}

#[cfg(not(windows))]
fn show_maintenance_active_notice() {
    eprintln!("正在进行数据备份或恢复，请等待完成后再退出应用。");
}

fn backend_status(app: &AppHandle) -> String {
    let Some(state) = app.try_state::<DesktopState>() else {
        return "stopped".to_string();
    };
    let token = state
        .launch_token
        .lock()
        .ok()
        .and_then(|value| value.clone());
    if let Some(token) = token {
        if backend_is_owned(&token) {
            return "ready".to_string();
        }
    }
    if let Ok(mut child) = state.child.lock() {
        let process_status = match child.as_mut() {
            Some(process) => process.try_wait(),
            None => return "stopped".to_string(),
        };
        return match process_status {
            Ok(None) => "starting".to_string(),
            Ok(Some(_)) | Err(_) => {
                *child = None;
                if let Ok(mut launch_token) = state.launch_token.lock() {
                    *launch_token = None;
                }
                "stopped".to_string()
            }
        };
    }
    "stopped".to_string()
}

fn backend_error(app: &AppHandle) -> Option<String> {
    app.try_state::<DesktopState>().and_then(|state| {
        state
            .backend_error
            .lock()
            .ok()
            .and_then(|value| value.clone())
    })
}

fn set_backend_error(app: &AppHandle, error: Option<String>) {
    if let Some(state) = app.try_state::<DesktopState>() {
        if let Ok(mut current) = state.backend_error.lock() {
            *current = error;
        }
    }
}

fn onboarding_snapshot(app: &AppHandle) -> Result<OnboardingSnapshot, String> {
    let (mode, data_dir) = data_directory(app)?;
    let (data_status, formal_data_ready, database_exists, layout_marker_exists) =
        data_status(&mode, &data_dir);
    let extension_dir = stable_extension_path(app)?;
    let extension_installed = extension_dir.join("manifest.json").is_file();
    let chrome_path = chrome_executable_path();
    Ok(OnboardingSnapshot {
        mode,
        data_dir: data_dir.display().to_string(),
        data_status,
        formal_data_ready,
        data_directory_exists: data_dir.is_dir(),
        database_exists,
        layout_marker_exists,
        extension_dir: extension_dir.display().to_string(),
        extension_installed,
        extension_version: extension_version(&extension_dir),
        chrome_installed: chrome_path.is_some(),
        chrome_path: chrome_path.map(|path| path.display().to_string()),
        backend_status: backend_status(app),
        backend_error: backend_error(app),
        onboarding: read_onboarding_state(app)?,
    })
}

#[tauri::command]
fn get_onboarding_snapshot(app: AppHandle) -> Result<OnboardingSnapshot, String> {
    onboarding_snapshot(&app)
}

#[tauri::command]
fn save_onboarding_state(
    app: AppHandle,
    state: OnboardingState,
) -> Result<OnboardingSnapshot, String> {
    write_onboarding_state(&app, &state)?;
    onboarding_snapshot(&app)
}

#[tauri::command]
fn confirm_formal_workspace(app: AppHandle) -> Result<OnboardingSnapshot, String> {
    if DESKTOP_DATA_MODE != "formal" {
        return Err("当前构建不是正式模式。".to_string());
    }
    let (_, data_dir) = data_directory(&app)?;
    if data_dir.exists() {
        let has_entries = fs::read_dir(&data_dir)
            .map_err(|error| error.to_string())?
            .next()
            .transpose()
            .map_err(|error| error.to_string())?
            .is_some();
        if has_entries {
            return Err("正式数据目录已有内容，不能覆盖；请先完成既有数据迁移。".to_string());
        }
    }
    let marker = data_dir.join("data-layout.json");
    fs::create_dir_all(&data_dir).map_err(|error| error.to_string())?;
    fs::create_dir_all(data_dir.join("product-images")).map_err(|error| error.to_string())?;
    fs::create_dir_all(data_dir.join("backups")).map_err(|error| error.to_string())?;
    fs::create_dir_all(data_dir.join("logs")).map_err(|error| error.to_string())?;
    fs::create_dir_all(data_dir.join("cache")).map_err(|error| error.to_string())?;
    let metadata = serde_json::json!({
        "schema": "project-012-data-layout.v1",
        "mode": "formal",
        "layout_version": "project-012-formal-data.v1",
        "database": "012-system.db",
        "product_images": "product-images"
    });
    fs::write(
        marker,
        serde_json::to_string_pretty(&metadata).map_err(|error| error.to_string())? + "\n",
    )
    .map_err(|error| error.to_string())?;
    let mut state = read_onboarding_state(&app)?;
    state.data_decision = "blank_workspace".to_string();
    state.current_step = "chrome".to_string();
    write_onboarding_state(&app, &state)?;
    onboarding_snapshot(&app)
}

#[tauri::command]
fn start_backend(app: AppHandle) -> Result<OnboardingSnapshot, String> {
    if backend_status(&app) == "ready" {
        return onboarding_snapshot(&app);
    }
    if let Err(error) = start_and_store_sidecar(&app) {
        set_backend_error(&app, Some(error.clone()));
        return Err(error);
    }
    onboarding_snapshot(&app)
}

#[tauri::command]
fn release_extension(app: AppHandle) -> Result<OnboardingSnapshot, String> {
    let source = extension_source_path()?;
    let manifest = source.join("manifest.json");
    if !manifest.is_file() {
        return Err("采集伴侣文件不完整，缺少 manifest.json。".to_string());
    }
    let destination = stable_extension_path(&app)?;
    replace_extension_tree(&source, &destination)?;
    let mut state = read_onboarding_state(&app)?;
    state.extension_released = true;
    write_onboarding_state(&app, &state)?;
    onboarding_snapshot(&app)
}

#[tauri::command]
fn open_chrome_extensions() -> Result<(), String> {
    let chrome = chrome_executable_path()
        .ok_or_else(|| "未检测到 Chrome，请先安装或启动 Chrome。".to_string())?;
    let mut command = Command::new(chrome);
    command.args(["--new-window", CHROME_EXTENSIONS_URL]);
    hide_child_console(&mut command);
    command.spawn().map_err(|error| error.to_string())?;
    Ok(())
}

#[tauri::command]
fn open_extension_directory(app: AppHandle) -> Result<(), String> {
    let directory = stable_extension_path(&app)?;
    fs::create_dir_all(&directory).map_err(|error| error.to_string())?;
    open_static_url(&directory.display().to_string())
}

#[tauri::command]
fn open_taobao_login() -> Result<(), String> {
    if let Some(chrome) = chrome_executable_path() {
        let mut command = Command::new(chrome);
        command.args(["--new-window", TAOBAO_LOGIN_URL]);
        hide_child_console(&mut command);
        command.spawn().map_err(|error| error.to_string())?;
        return Ok(());
    }
    open_static_url(TAOBAO_LOGIN_URL)
}

async fn blocking_maintenance(
    operation: impl FnOnce() -> Result<Value, String> + Send + 'static,
) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(operation)
        .await
        .map_err(|_| "数据维护任务意外中断。".to_string())?
}

fn restore_maintenance_arguments(
    backup_id: Option<&str>,
    path: Option<&str>,
) -> Result<Vec<String>, String> {
    match (
        backup_id.map(str::trim).filter(|value| !value.is_empty()),
        path.map(str::trim).filter(|value| !value.is_empty()),
    ) {
        (Some(backup_id), None) => Ok(vec![
            "backup-restore".to_string(),
            "--backup-id".to_string(),
            backup_id.to_string(),
        ]),
        (None, Some(path)) => Ok(vec![
            "backup-restore".to_string(),
            "--path".to_string(),
            path.to_string(),
        ]),
        _ => Err("恢复时必须且只能选择一个备份来源。".to_string()),
    }
}

#[tauri::command]
async fn list_data_backups(app: AppHandle) -> Result<Value, String> {
    blocking_maintenance(move || {
        with_maintenance_lock(&app, || {
            run_sidecar_maintenance(&app, &["backup-list".to_string()])
        })
    })
    .await
}

#[tauri::command]
async fn create_data_backup(app: AppHandle) -> Result<Value, String> {
    blocking_maintenance(move || {
        with_maintenance_lock(&app, || {
            run_with_sidecar_paused(
                &app,
                &[
                    "backup-create".to_string(),
                    "--kind".to_string(),
                    "manual".to_string(),
                ],
            )
        })
    })
    .await
}

#[tauri::command]
async fn verify_data_backup(app: AppHandle, path: String) -> Result<Value, String> {
    let path = path.trim().to_string();
    if path.is_empty() {
        return Err("请选择备份文件。".to_string());
    }
    blocking_maintenance(move || {
        with_maintenance_lock(&app, || {
            run_sidecar_maintenance(
                &app,
                &["backup-verify".to_string(), "--path".to_string(), path],
            )
        })
    })
    .await
}

#[tauri::command]
async fn export_data_backup(
    app: AppHandle,
    backup_id: String,
    destination: String,
) -> Result<Value, String> {
    let backup_id = backup_id.trim().to_string();
    let destination = destination.trim().to_string();
    if backup_id.is_empty() || destination.is_empty() {
        return Err("请选择备份和导出位置。".to_string());
    }
    blocking_maintenance(move || {
        with_maintenance_lock(&app, || {
            run_sidecar_maintenance(
                &app,
                &[
                    "backup-export".to_string(),
                    "--backup-id".to_string(),
                    backup_id,
                    "--destination".to_string(),
                    destination,
                ],
            )
        })
    })
    .await
}

#[tauri::command]
async fn restore_data_backup(
    app: AppHandle,
    backup_id: Option<String>,
    path: Option<String>,
) -> Result<Value, String> {
    let arguments = restore_maintenance_arguments(backup_id.as_deref(), path.as_deref())?;
    blocking_maintenance(move || {
        with_maintenance_lock(&app, || run_with_sidecar_paused(&app, &arguments))
    })
    .await
}

fn build_tray(app: &tauri::App) -> tauri::Result<()> {
    let show_item = MenuItem::with_id(app, "show", "打开商品监控工作台", true, None::<&str>)?;
    let show_item_id = show_item.id().clone();
    let quit_item = PredefinedMenuItem::quit(app, Some("退出应用"))?;
    let menu = Menu::with_items(app, &[&show_item, &quit_item])?;

    TrayIconBuilder::new()
        .tooltip("商海观澜")
        .icon(app.default_window_icon().expect("desktop icon").clone())
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(move |app, event| {
            if event.id() == &show_item_id {
                show_main_window(app);
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        })
        .build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_main_window(app);
        }))
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_onboarding_snapshot,
            save_onboarding_state,
            confirm_formal_workspace,
            start_backend,
            release_extension,
            open_chrome_extensions,
            open_extension_directory,
            open_taobao_login,
            list_data_backups,
            create_data_backup,
            verify_data_backup,
            export_data_backup,
            restore_data_backup
        ])
        .setup(|app| {
            app.manage(DesktopState {
                child: Mutex::new(None),
                launch_token: Mutex::new(None),
                backend_error: Mutex::new(None),
                exiting: AtomicBool::new(false),
                maintenance_active: AtomicBool::new(false),
            });
            let (_, data_dir) = data_directory(app).map_err(std::io::Error::other)?;
            let should_start = DESKTOP_DATA_MODE == "internal" || formal_data_can_start(&data_dir);
            if should_start {
                match start_and_store_sidecar(app.handle()) {
                    Ok(()) => {}
                    Err(error) if DESKTOP_DATA_MODE == "formal" => {
                        let state = app.state::<DesktopState>();
                        *state
                            .backend_error
                            .lock()
                            .map_err(|_| std::io::Error::other("桌面错误状态锁不可用"))? =
                            Some(error);
                    }
                    Err(error) => {
                        show_startup_error(&error);
                        return Err(std::io::Error::other(error).into());
                    }
                }
            }
            build_tray(app)?;
            show_main_window(app.handle());
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let should_hide = window
                    .app_handle()
                    .try_state::<DesktopState>()
                    .is_some_and(|state| !state.exiting.load(Ordering::SeqCst));
                if should_hide {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        });

    let app = builder
        .build(tauri::generate_context!())
        .expect("failed to build desktop application");
    app.run(|app, event| match event {
        RunEvent::ExitRequested { api, .. } => {
            let maintenance_active = app
                .try_state::<DesktopState>()
                .is_some_and(|state| maintenance_blocks_exit(&state));
            if maintenance_active {
                api.prevent_exit();
                show_main_window(app);
                show_maintenance_active_notice();
            } else {
                begin_shutdown(app);
            }
        }
        RunEvent::Exit => begin_shutdown(app),
        _ => {}
    });
}

#[cfg(test)]
mod tests {
    use std::{fs, path::Path};
    use uuid::Uuid;

    use super::{
        acquire_maintenance, data_directory_for_mode, formal_layout_metadata_is_valid,
        health_response_matches, maintenance_blocks_exit, maintenance_response,
        release_prepare_arguments, replace_extension_tree, restore_maintenance_arguments,
        sidecar_log_path, validate_onboarding_state, DesktopState, OnboardingState,
        DESKTOP_DATA_MODE, FORMAL_APP_DIRECTORY_NAME, FORMAL_DATA_DIRECTORY_NAME,
        INTERNAL_DATA_DIRECTORY_NAME,
    };

    fn desktop_state() -> DesktopState {
        DesktopState {
            child: std::sync::Mutex::new(None),
            launch_token: std::sync::Mutex::new(None),
            backend_error: std::sync::Mutex::new(None),
            exiting: std::sync::atomic::AtomicBool::new(false),
            maintenance_active: std::sync::atomic::AtomicBool::new(false),
        }
    }

    #[test]
    fn health_response_requires_the_current_launch_token() {
        let response = "HTTP/1.1 200 OK\r\ncontent-type: application/json\r\n\r\n{\"status\":\"ready\",\"launch_token\":\"current\"}";
        assert!(health_response_matches(response, "current"));
        assert!(!health_response_matches(response, "old"));
    }

    #[test]
    fn health_response_rejects_non_success_status() {
        let response = "HTTP/1.1 404 Not Found\r\n\r\n{\"launch_token\":\"current\"}";
        assert!(!health_response_matches(response, "current"));
    }

    #[test]
    fn maintenance_response_returns_data_and_hides_technical_failure_details() {
        let success = br#"{"ok":true,"data":{"backup_id":"current"}}"#;
        assert_eq!(
            maintenance_response(success, b"", true).unwrap()["backup_id"],
            "current"
        );

        let failure = r#"{"ok":false,"error":{"message":"备份校验失败。","technical_detail":"C:\\private\\data"}}"#.as_bytes();
        assert_eq!(
            maintenance_response(failure, b"", false).unwrap_err(),
            "备份校验失败。"
        );
    }

    #[test]
    fn maintenance_response_ignores_non_utf8_noise_before_valid_json() {
        let mut output = vec![0xff, 0xfe, b'\n'];
        output.extend_from_slice(br#"{"ok":true,"data":{"backup_id":"current"}}"#);

        assert_eq!(
            maintenance_response(&output, b"", true).unwrap()["backup_id"],
            "current"
        );
    }

    #[test]
    fn maintenance_response_accepts_a_utf8_bom_before_json() {
        let output = b"\xef\xbb\xbf{\"ok\":true,\"data\":{\"backup_id\":\"current\"}}\n";

        assert_eq!(
            maintenance_response(output, b"", true).unwrap()["backup_id"],
            "current"
        );
    }

    #[test]
    fn maintenance_response_rejects_output_without_a_json_payload() {
        assert_eq!(
            maintenance_response(b"not json\n", b"", true).unwrap_err(),
            "数据维护返回格式无效。"
        );
    }

    #[test]
    fn restore_arguments_require_exactly_one_source() {
        assert_eq!(
            restore_maintenance_arguments(Some("backup-id"), None).unwrap(),
            ["backup-restore", "--backup-id", "backup-id"]
        );
        assert_eq!(
            restore_maintenance_arguments(None, Some("D:/backup.guanlan-backup")).unwrap(),
            ["backup-restore", "--path", "D:/backup.guanlan-backup"]
        );
        assert!(restore_maintenance_arguments(None, None).is_err());
        assert!(restore_maintenance_arguments(Some("id"), Some("path")).is_err());
    }

    #[test]
    fn maintenance_and_exit_reserve_the_desktop_lifecycle_exclusively() {
        use std::sync::atomic::Ordering;

        let state = desktop_state();
        let guard = acquire_maintenance(&state).unwrap();
        assert!(state.maintenance_active.load(Ordering::SeqCst));
        assert!(maintenance_blocks_exit(&state));
        assert!(!state.exiting.load(Ordering::SeqCst));
        drop(guard);
        assert!(!state.maintenance_active.load(Ordering::SeqCst));

        assert!(!maintenance_blocks_exit(&state));
        assert!(state.exiting.load(Ordering::SeqCst));
        assert!(acquire_maintenance(&state).is_err());
    }

    #[test]
    fn data_modes_keep_formal_and_internal_roots_separate() {
        let local_root = Path::new("C:/Users/test/AppData/Local");
        let app_local_root = local_root.join("com.shanghaiguanlan.workbench.internal");

        assert!(matches!(DESKTOP_DATA_MODE, "internal" | "formal"));
        assert_eq!(INTERNAL_DATA_DIRECTORY_NAME, "r2-internal-test");
        assert_eq!(FORMAL_APP_DIRECTORY_NAME, "Shanghaiguanlan");
        assert_eq!(FORMAL_DATA_DIRECTORY_NAME, "data");
        assert_eq!(
            data_directory_for_mode("internal", local_root, &app_local_root).unwrap(),
            app_local_root.join("r2-internal-test")
        );
        assert_eq!(
            data_directory_for_mode("formal", local_root, &app_local_root).unwrap(),
            local_root.join("Shanghaiguanlan").join("data")
        );
        assert!(data_directory_for_mode("unknown", local_root, &app_local_root).is_err());
    }

    #[test]
    fn formal_sidecar_logs_stay_in_the_support_directory() {
        let data_root = Path::new("C:/Users/test/AppData/Local/Shanghaiguanlan/data");

        assert_eq!(
            sidecar_log_path("formal", data_root),
            data_root.join("logs").join("sidecar.log")
        );
        assert_eq!(
            sidecar_log_path("internal", data_root),
            data_root.join("sidecar.log")
        );
    }

    #[test]
    fn release_preparation_only_runs_for_existing_formal_data() {
        assert_eq!(
            release_prepare_arguments("formal", true, "0.1.0-rc.2"),
            Some(vec![
                "release-prepare".to_string(),
                "--version".to_string(),
                "0.1.0-rc.2".to_string(),
            ])
        );
        assert_eq!(
            release_prepare_arguments("formal", false, "0.1.0-rc.2"),
            None
        );
        assert_eq!(
            release_prepare_arguments("internal", true, "0.1.0-rc.2"),
            None
        );
    }

    #[test]
    fn formal_workspace_marker_requires_the_exact_layout_contract() {
        let marker = serde_json::json!({
            "schema": "project-012-data-layout.v1",
            "mode": "formal",
            "layout_version": "project-012-formal-data.v1",
            "database": "012-system.db",
            "product_images": "product-images"
        });
        assert!(formal_layout_metadata_is_valid(&marker));

        let mut wrong_database = marker;
        wrong_database["database"] = serde_json::json!("other.db");
        assert!(!formal_layout_metadata_is_valid(&wrong_database));
    }

    #[test]
    fn onboarding_state_contains_no_browser_or_login_material() {
        let serialized = serde_json::to_string(&OnboardingState::default()).unwrap();
        assert!(!serialized.to_ascii_lowercase().contains("cookie"));
        assert!(!serialized.to_ascii_lowercase().contains("token"));
        assert!(!serialized.to_ascii_lowercase().contains("profile"));
        assert!(!serialized.contains("taobao_status"));
    }

    #[test]
    fn onboarding_completion_requires_the_local_setup_prerequisites() {
        let mut state = OnboardingState {
            completed: true,
            current_step: "product".to_string(),
            first_product_confirmed: true,
            ..OnboardingState::default()
        };
        assert!(validate_onboarding_state(&state).is_err());

        state.chrome_confirmed = true;
        state.extension_released = true;
        assert!(validate_onboarding_state(&state).is_ok());

        state.current_step = "unknown".to_string();
        assert!(validate_onboarding_state(&state).is_err());
    }

    #[test]
    fn companion_release_replaces_stale_files_in_the_managed_directory() {
        let root = std::env::temp_dir().join(format!("guanlan-extension-test-{}", Uuid::new_v4()));
        assert!(root.starts_with(std::env::temp_dir()));
        let source = root.join("source");
        let destination = root.join("browser-extension");
        fs::create_dir_all(&source).unwrap();
        fs::create_dir_all(&destination).unwrap();
        fs::write(source.join("manifest.json"), "{\"version\":\"0.2.0\"}").unwrap();
        fs::write(source.join("service-worker.js"), "// current").unwrap();
        fs::write(destination.join("stale.js"), "// stale").unwrap();

        replace_extension_tree(&source, &destination).unwrap();

        assert!(destination.join("manifest.json").is_file());
        assert!(destination.join("service-worker.js").is_file());
        assert!(!destination.join("stale.js").exists());
        fs::remove_dir_all(root).unwrap();
    }
}
