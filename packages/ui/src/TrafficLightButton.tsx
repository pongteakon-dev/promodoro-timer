import { useEditorStore, type Light } from "./store";

const STYLES: Record<Light, string> = {
  green: "bg-green-500 hover:bg-green-600 text-white",
  yellow: "bg-yellow-400 hover:bg-yellow-500 text-black",
  red: "bg-red-500 hover:bg-red-600 text-white",
};

export function TrafficLightButton() {
  const light = useEditorStore((s) => s.light);
  const nextLight = useEditorStore((s) => s.nextLight);
  const count = useEditorStore((s) => s.count)

  return (
    <button
      type="button"
      onClick={nextLight}
      className={`rounded-xl px-8 py-4 text-lg font-semibold capitalize shadow transition-colors ${STYLES[light]}`}
    >
      {light}: {count}
    </button>
  );
}
