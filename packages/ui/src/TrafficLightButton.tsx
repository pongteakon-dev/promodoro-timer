import { useEditorStore, type Light } from "./store";

const STYLES: Record<Light, string> = {
  green: "bg-green-600",
  yellow: "bg-yellow-400",
  red: "bg-red-600",
};

export function TrafficLightButton() {
  const light = useEditorStore((s) => s.light);
  const nextLight = useEditorStore((s) => s.nextLight);
  const count = useEditorStore((s) => s.count)

  return (
    <button
      type="button"
      onClick={nextLight}
      className="flex flex-col items-center gap-2 rounded-3xl px-12 py-6 transition-colors outline-offset-2 hover:bg-blush/50 focus-visible:outline-2 focus-visible:outline-ink"
    >
      <span className="title text-8xl tabular-nums">{count}</span>
      <span className="flex items-center gap-2 text-sm font-semibold capitalize">
        <span className={`size-2.5 rounded-full transition-colors ${STYLES[light]}`} />
        {light}
      </span>
    </button>
  );
}
