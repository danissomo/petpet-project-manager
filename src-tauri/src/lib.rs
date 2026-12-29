use std::io::Write;
use std::process::{Command, Stdio};
use std::thread;
use std::time::Duration;

use tauri::Manager;

const PORT: u16 = 3117;

/// Запускает sidecar и перезапускает его при падении; stderr → sidecar.log.
/// Sidecar (externalBin) бандлится рядом с main-exe под именем «server»
/// (Tauri отбрасывает triple-суффикс), server.js — в resources.
fn supervise_sidecar(app: &tauri::AppHandle, resource: std::path::PathBuf) {
  let server_js = resource.join("binaries/server-dist/server.js");
  let exe = std::env::current_exe().ok();
  let sidecar = exe
    .as_ref()
    .and_then(|e| e.parent())
    .map(|d| d.join(if cfg!(windows) { "server.exe" } else { "server" }));
  let log_path = app
    .path()
    .app_data_dir()
    .ok()
    .map(|d| d.join("sidecar.log"));
  loop {
    let mut cmd = match sidecar
      .as_ref()
      .map(|p| Command::new(p))
      .unwrap_or_else(|| Command::new("server"))
      .arg(&server_js)
      .env("PORT", PORT.to_string())
      // HOSTNAME фиксируем: иначе server.js биндится на хостнейм рантайм-машины
      // (или падает на нерезолвимом имени), а webview ходит на 127.0.0.1
      .env("HOSTNAME", "127.0.0.1")
      .env("PPM_DATA_DIR", app.path().app_data_dir().unwrap_or_default())
      .stdout(Stdio::null())
      .stderr(Stdio::piped())
      .spawn()
    {
      Ok(c) => c,
      Err(e) => {
        if let Some(mut f) = log_path
          .as_ref()
          .and_then(|p| std::fs::OpenOptions::new().append(true).create(true).open(p).ok())
        {
          let _ = writeln!(f, "spawn error: {e}");
        }
        thread::sleep(Duration::from_secs(2));
        continue;
      }
    };
    let stderr = cmd.stderr.take();
    let status = cmd.wait();
    if let (Some(mut log), Some(err)) = (log_path.as_ref().and_then(|p| std::fs::OpenOptions::new().append(true).create(true).open(p).ok()), stderr) {
      let mut reader = std::io::BufReader::new(err);
      let mut buf = String::new();
      let _ = std::io::Read::read_to_string(&mut reader, &mut buf);
      let _ = writeln!(log, "sidecar exit {status:?}\n{buf}");
    }
    // сервер жив — ждём падения; падает быстро → пауза, чтобы не спамить
    thread::sleep(Duration::from_secs(2));
  }
}

pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_shell::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        // dev: Next-сервер поднимает beforeDevCommand (npm run dev на :3000)
        return Ok(());
      }
      // packaged: sidecar standalone-сервер на :3117
      let handle = app.handle().clone();
      let resource = handle.path().resource_dir()?;
      let data_dir = handle.path().app_data_dir()?;
      std::fs::create_dir_all(&data_dir).ok();
      let res = resource.clone();
      let t = thread::spawn(move || supervise_sidecar(&handle, res));
      let _ = t;
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}