import type { Platform } from "@mockup/ui";

export const webPlatform: Platform = {
  name: "web",
  hello: async () => "Hello from the web platform (WASM engine not wired up yet)",
};
