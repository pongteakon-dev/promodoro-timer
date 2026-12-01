import { useState, type ReactNode } from "react";
import { primaryButton } from "./buttons";
import { Frame } from "./Frame";

const KEY = "welcomed";

export function FirstLaunch({ children }: { children: ReactNode }) {
  const [welcomed, setWelcomed] = useState(() => localStorage.getItem(KEY) === "yes");
  if (welcomed) return children;

  const start = () => {
    localStorage.setItem(KEY, "yes");
    setWelcomed(true);
  };

  return (
    <Frame>
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <h1 className="title text-4xl">Your focus stays here</h1>
        <p className="text-ink-soft">
          Promodoro works offline and saves everything on this computer. You don't need an account.
        </p>
        <button type="button" autoFocus onClick={start} className={`${primaryButton} mt-3 min-w-44`}>
          Start using it
        </button>
      </div>
    </Frame>
  );
}
