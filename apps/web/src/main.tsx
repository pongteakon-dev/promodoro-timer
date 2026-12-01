import React from "react";
import ReactDOM from "react-dom/client";
import { PlatformProvider } from "@mockup/ui";
import { App } from "./App";
import { webPlatform } from "./platform";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <PlatformProvider platform={webPlatform}>
      <App />
    </PlatformProvider>
  </React.StrictMode>,
);
