import { invoke } from "@tauri-apps/api/core";
import type { Platform } from "@mockup/ui";

export const tauriPlatform: Platform = {
  name: "desktop",
  hello: () => invoke<string>("hello"),
};
