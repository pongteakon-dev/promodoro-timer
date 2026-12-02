import React from "react";
import ReactDOM from "react-dom/client";
import { Editor, FirstLaunch, keepOnThisDevice, PlatformProvider } from "@mockup/ui";
import { tauriPlatform } from "./platform";
import { SaveAnnouncer, SaveReadout } from "./SaveStatus";
import "./index.css";

keepOnThisDevice();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <PlatformProvider platform={tauriPlatform}>
      <FirstLaunch>
        <Editor left={<SaveReadout />} />
      </FirstLaunch>
      <SaveAnnouncer />
    </PlatformProvider>
  </React.StrictMode>,
);
