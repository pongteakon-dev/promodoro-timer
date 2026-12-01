const base =
  "inline-flex min-h-11 items-center justify-center gap-2.5 rounded-xl px-5 text-[0.9375rem] font-semibold transition-colors duration-150 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-60";

export const primaryButton = `${base} bg-ink text-blush-light hover:bg-brick active:bg-ink`;
export const quietButton = `${base} border border-ink/55 bg-white/60 text-ink hover:bg-white active:bg-blush`;
export const textLink =
  "rounded-md font-semibold text-ink underline decoration-ink/40 underline-offset-4 transition-colors hover:text-brick hover:decoration-current outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink";
export const cornerLink =
  "inline-flex min-h-11 max-w-full items-center rounded-xl px-3 text-sm font-semibold transition-colors hover:bg-blush outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-ink";
