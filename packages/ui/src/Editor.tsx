import { useEffect, useState, type ReactNode } from "react";
import { Frame, Readout } from "./Frame";
import { usePlatform } from "./platform";
import { TrafficLightButton } from "./TrafficLightButton";

export function Editor({ action, left }: { action?: ReactNode; left?: ReactNode }) {
  const platform = usePlatform();
  const [message, setMessage] = useState("…");

  useEffect(() => {
    platform.hello().then(setMessage).catch((err) => setMessage(`Error: ${err}`));
  }, [platform]);

  return (
    <Frame action={action} left={left} right={<Readout label={`Engine (${platform.name})`}>{message}</Readout>}>
      <TrafficLightButton />
    </Frame>
  );
}
