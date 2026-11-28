// A Tauri "command" is a Rust function the frontend can call with
// `invoke("hello")` from @tauri-apps/api/core.
// Docs: https://tauri.app/develop/calling-rust/
//
// Keep these functions thin: unpack the arguments, call mockup-core, return the result.
#[tauri::command]
fn hello() -> String {
    mockup_core::hello("desktop (Tauri)")
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Every command must be registered here, or invoke() will fail.
        .invoke_handler(tauri::generate_handler![hello])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
