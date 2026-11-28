import { useEffect, useState } from "react";
import { usePlatform } from "./platform";
import { TrafficLightButton } from "./TrafficLightButton";

/** The root screen, shared by desktop and web. */
export function Editor() {
  const platform = usePlatform();
  const [message, setMessage] = useState("…");

  // Ask the platform for its hello message once, when the screen first mounts.
  useEffect(() => {
    platform.hello().then(setMessage).catch((err) => setMessage(`Error: ${err}`));
  }, [platform]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-neutral-100 text-neutral-900">
      <h1 className="text-3xl font-bold">Mockup Studio</h1>
      <TrafficLightButton />
      <p className="text-sm text-neutral-500">
        [{platform.name}] {message}
      </p>
    </main>
  );
}
