import { useEditorStore, type Light } from "./store";

// Tailwind only generates CSS for class names it finds written out in full in
// your source, so build classes from a lookup table, not `bg-${color}-500`.
const STYLES: Record<Light, string> = {
  green: "bg-green-500 hover:bg-green-600 text-white",
  yellow: "bg-yellow-400 hover:bg-yellow-500 text-black",
  red: "bg-red-500 hover:bg-red-600 text-white",
};

export function TrafficLightButton() {
  // Select only the pieces you need, so the component re-renders only when they change.
  const light = useEditorStore((s) => s.light);
  const nextLight = useEditorStore((s) => s.nextLight);

  return (
    <button
      type="button"
      onClick={nextLight}
      className={`rounded-xl px-8 py-4 text-lg font-semibold capitalize shadow transition-colors ${STYLES[light]}`}
    >
      {light}
    </button>
  );
}
