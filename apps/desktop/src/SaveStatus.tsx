import { Readout, useSaveStatus } from "@mockup/ui";
import { useEffect, useState } from "react";

const PROBLEM = "Couldn't save to this computer";

export function SaveReadout() {
  const failed = useSaveStatus((s) => s.failed);
  return (
    <div className="shrink-0">
      <Readout label={failed ? "Not saved" : "Saved"}>{failed ? PROBLEM : "On this computer"}</Readout>
    </div>
  );
}

export function SaveAnnouncer() {
  const failed = useSaveStatus((s) => s.failed);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setMessage((last) => (failed ? `Not saved. ${PROBLEM}.` : last && "Saved on this computer."));
  }, [failed]);

  return (
    <p role="status" className="sr-only">
      {message}
    </p>
  );
}
