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
    AppHandle, Manager, RunEvent, WindowEvent,
};
use uuid::Uuid;

const SIDECAR_NAME: &str = "guanlan-backend.exe";
const HEALTH_ADDRESS: &str = "127.0.0.1:18012";
const STARTUP_TIMEOUT: Duration = Duration::from_secs(45);
const SHUTDOWN_TIMEOUT: Duration = Duration::from_secs(8);
const DESKTOP_DATA_MODE: &str = "internal";
const FORMAL_APP_DIRECTORY_NAME: &str = "Shanghaiguanlan";
const FORMAL_DATA_DIRECTORY_NAME: &str = "data";
const INTERNAL_DATA_DIRECTORY_NAME: &str = "r2-internal-test";

struct DesktopState {
    child: Mutex<Option<Child>>,
    exiting: AtomicBool,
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

fn data_directory(app: &tauri::App) -> Result<(String, PathBuf), String> {
    let mode = std::env::var("GUANLAN_DESKTOP_DATA_MODE")
        .unwrap_or_else(|_| DESKTOP_DATA_MODE.to_string());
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
}

fn begin_shutdown(app: &AppHandle) {
    if let Some(state) = app.try_state::<DesktopState>() {
        state.exiting.store(true, Ordering::SeqCst);
    }
    stop_sidecar(app);
}

fn spawn_sidecar(app: &tauri::App) -> Result<Child, String> {
    let sidecar = sidecar_path()?;
    let (data_mode, data_dir) = data_directory(app)?;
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
    Ok(child)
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
        .setup(|app| {
            let child = match spawn_sidecar(app) {
                Ok(child) => child,
                Err(error) => {
                    show_startup_error(&error);
                    return Err(std::io::Error::other(error).into());
                }
            };
            app.manage(DesktopState {
                child: Mutex::new(Some(child)),
                exiting: AtomicBool::new(false),
            });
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
    app.run(|app, event| {
        if matches!(event, RunEvent::Exit | RunEvent::ExitRequested { .. }) {
            begin_shutdown(app);
        }
    });
}

#[cfg(test)]
mod tests {
    use std::path::Path;

    use super::{
        data_directory_for_mode, health_response_matches, sidecar_log_path, DESKTOP_DATA_MODE,
        FORMAL_APP_DIRECTORY_NAME, FORMAL_DATA_DIRECTORY_NAME, INTERNAL_DATA_DIRECTORY_NAME,
    };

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
    fn data_modes_keep_formal_and_internal_roots_separate() {
        let local_root = Path::new("C:/Users/test/AppData/Local");
        let app_local_root = local_root.join("com.shanghaiguanlan.workbench.internal");

        assert_eq!(DESKTOP_DATA_MODE, "internal");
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
}
