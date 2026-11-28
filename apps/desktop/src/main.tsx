import React from "react";
import ReactDOM from "react-dom/client";
import { Editor, PlatformProvider } from "@mockup/ui";
import { tauriPlatform } from "./platform";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <PlatformProvider platform={tauriPlatform}>
      <Editor />
    </PlatformProvider>
  </React.StrictMode>,
);
