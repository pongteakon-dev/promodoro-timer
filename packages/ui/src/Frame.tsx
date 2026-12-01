import type { ReactNode } from "react";

export function Readout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-ink-soft">{label}</p>
      <p className="truncate text-sm font-semibold">{children}</p>
    </div>
  );
}

interface FrameProps {
  children: ReactNode;
  action?: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
}

export function Frame({ children, action, left, right }: FrameProps) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto]">
      <header
        data-tauri-drag-region
        className="grid h-13 grid-cols-[1fr_auto_1fr] items-center px-4 select-none"
      >
        <span data-tauri-drag-region className="col-start-2 text-sm font-semibold">
          Promodoro
        </span>
        <div className="col-start-3 flex min-w-0 justify-end">{action}</div>
      </header>
      <main className="grid grid-cols-[minmax(0,1fr)] place-items-center px-5 py-8">{children}</main>
      <footer className="flex min-h-16 items-end justify-between gap-8 px-5 pb-4">
        {left ?? <span />}
        <div className="min-w-0 text-right">{right}</div>
      </footer>
    </div>
  );
}
