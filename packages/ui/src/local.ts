import { readItem, useSaveStatus, writeItem } from "./storage";
import { LIGHTS, useEditorStore } from "./store";

const KEY = "editor";
const VERSION = 1;

function parse(text: string) {
  try {
    const { version = VERSION, light, count, ...unknown } = JSON.parse(text);
    const lightOk = LIGHTS.includes(light);
    const countOk = Number.isSafeInteger(count) && count >= 0;
    return {
      fields: { ...(lightOk && { light }), ...(countOk && { count }) },
      complete: lightOk && countOk && version === VERSION && Object.keys(unknown).length === 0,
    };
  } catch {
    return { fields: {}, complete: false };
  }
}

function backUp(text: string) {
  for (let n = 1; ; n++) {
    const kept = readItem(`${KEY}.backup.${n}`);
    if (kept === undefined) return false;
    if (kept === text) return true;
    if (kept === null) return writeItem(`${KEY}.backup.${n}`, text);
  }
}

function safeToReplace(loaded: boolean) {
  const text = readItem(KEY);
  if (text === undefined) return false;
  return text === null || (loaded && parse(text).complete) || backUp(text);
}

export function keepOnThisDevice() {
  const text = readItem(KEY);
  const loaded = text !== undefined;
  if (!loaded) useSaveStatus.setState({ failed: true });
  if (typeof text === "string") useEditorStore.setState(parse(text).fields);

  let safe = false;
  return useEditorStore.subscribe(({ light, count }) => {
    safe ||= safeToReplace(loaded);
    const saved = safe && writeItem(KEY, JSON.stringify({ version: VERSION, light, count }));
    useSaveStatus.setState({ failed: !saved });
  });
}
