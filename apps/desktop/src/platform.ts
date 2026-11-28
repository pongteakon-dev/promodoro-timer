import { invoke } from "@tauri-apps/api/core";
import type { Platform } from "@mockup/ui";

// Desktop implementation: every call goes to a #[tauri::command] in src-tauri/src/lib.rs.
export const tauriPlatform: Platform = {
  name: "desktop",
  hello: () => invoke<string>("hello"),
};
