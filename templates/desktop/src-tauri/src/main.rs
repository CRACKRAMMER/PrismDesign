use std::fs;
use tauri::{menu::MenuBuilder, tray::TrayIconBuilder, Manager};
use tauri_plugin_updater::UpdaterExt;

#[tauri::command]
fn read_preferences(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = app
        .path()
        .app_config_dir()
        .map_err(|e| e.to_string())?
        .join("appearance.json");
    match fs::read_to_string(path) {
        Ok(data) => Ok(Some(data)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn save_preferences(app: tauri::AppHandle, data: String) -> Result<(), String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let tmp = dir.join("appearance.tmp");
    fs::write(&tmp, data)
        .and_then(|_| fs::rename(&tmp, dir.join("appearance.json")))
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_update(app: tauri::AppHandle) -> Result<String, String> {
    let updater = app
        .updater()
        .map_err(|e| format!("请配置更新地址和公钥 · {e}"))?;
    match updater.check().await.map_err(|e| e.to_string())? {
        Some(update) => Ok(format!("发现新版本 {}", update.version)),
        None => Ok("已是最新版本".to_string()),
    }
}
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            check_update,
            read_preferences,
            save_preferences
        ])
        .setup(|app| {
            let menu = MenuBuilder::new(app)
                .text("show", "显示窗口")
                .text("exit", "退出")
                .build()?;
            let mut tray = TrayIconBuilder::new().menu(&menu);
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone())
            }
            tray.on_menu_event(|app, event| match event.id().as_ref() {
                "show" => {
                    if let Some(w) = app.get_webview_window("main") {
                        let _ = w.show();
                        let _ = w.unminimize();
                        let _ = w.set_focus();
                    }
                }
                "exit" => app.exit(0),
                _ => (),
            })
            .build(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Cannot start Prism Desktop");
}
