import { LIGHTS, useEditorStore, type Light } from "./store";

const KEY = "editor";

function load(): { light: Light; count: number } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const valid = LIGHTS.includes(saved?.light) && Number.isSafeInteger(saved?.count);
    return valid ? { light: saved.light, count: saved.count } : null;
  } catch {
    return null;
  }
}

export function keepOnThisDevice() {
  const saved = load();
  if (saved) useEditorStore.setState(saved);
  return useEditorStore.subscribe(({ light, count }) => {
    localStorage.setItem(KEY, JSON.stringify({ light, count }));
  });
}
