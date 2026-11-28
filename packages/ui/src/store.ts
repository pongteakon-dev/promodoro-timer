import { create } from "zustand";

// The order the light cycles through. `as const` makes the type
// "green" | "yellow" | "red" instead of plain string.
export const LIGHTS = ["green", "yellow", "red"] as const;
export type Light = (typeof LIGHTS)[number];

/**
 * App-wide state. Later this holds the template, layers and export settings.
 * For now it only holds the traffic light.
 */
interface EditorState {
  light: Light;
  nextLight: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  light: "green",
  nextLight: () =>
    set((state) => {
      const i = LIGHTS.indexOf(state.light);
      return { light: LIGHTS[(i + 1) % LIGHTS.length] };
    }),
}));
