import { create } from "zustand";

export const LIGHTS = ["green", "yellow", "red"] as const;
export type Light = (typeof LIGHTS)[number];

interface EditorState {
  light: Light;
  count: number;
  nextLight: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  light: "green",
  count: 0,
  nextLight: () =>
    set((state) => {
      const i = LIGHTS.indexOf(state.light);
      return { light: LIGHTS[(i + 1) % LIGHTS.length], count: state.count + 1 };
    }),
}));

export function resetEditor() {
  useEditorStore.setState(useEditorStore.getInitialState());
}
