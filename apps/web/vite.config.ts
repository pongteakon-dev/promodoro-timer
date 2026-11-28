import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // One copy of React, even though @mockup/ui lives in another package.
  resolve: { dedupe: ["react", "react-dom"] },
});
