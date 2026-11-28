import type { Platform } from "@mockup/ui";

// Web implementation. For now it answers from plain JS.
// Next step: build crates/mockup-wasm with wasm-pack and call its hello() here,
// so the web app talks to the same Rust engine as desktop.
export const webPlatform: Platform = {
  name: "web",
  hello: async () => "Hello from the web platform (WASM engine not wired up yet)",
};
