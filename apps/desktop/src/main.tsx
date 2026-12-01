import React from "react";
import ReactDOM from "react-dom/client";
import { Editor, FirstLaunch, keepOnThisDevice, PlatformProvider, Readout } from "@mockup/ui";
import { tauriPlatform } from "./platform";
import "./index.css";

keepOnThisDevice();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <PlatformProvider platform={tauriPlatform}>
      <FirstLaunch>
        <Editor left={<Readout label="Saved">On this computer</Readout>} />
      </FirstLaunch>
    </PlatformProvider>
  </React.StrictMode>,
);
