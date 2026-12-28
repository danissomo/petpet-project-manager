use std::net::TcpStream;
use std::time::Duration;

use tauri::Manager;
use tauri_plugin_shell::ShellExt;

const PORT: u16 = 3117;

fn is_server_up(port: u16) -> bool {
  TcpStream::connect(("127.0.0.1", port)).is_ok()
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
      let triple = env!("TAURI_ENV_TARGET_TRIPLE");
      let server_js = resource.join(format!("binaries/server-dist/server.js"));
      let data_dir = handle.path().app_data_dir()?;
      std::thread::spawn(move || {
        let cmd = match handle.shell().sidecar(format!("binaries/server-{triple}")) {
          Ok(c) => c,
          Err(_) => return,
        };
        if cmd
          .arg(server_js)
          .env("PORT", PORT.to_string())
          .env("PPM_DATA_DIR", data_dir)
          .spawn()
          .is_err()
        {
          return;
        }
        for _ in 0..40 {
          if is_server_up(PORT) {
            break;
          }
          std::thread::sleep(Duration::from_millis(250));
        }
      });
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}