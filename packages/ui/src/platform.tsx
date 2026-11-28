import { createContext, useContext, type ReactNode } from "react";

/**
 * Everything the UI needs from the outside world goes through this interface.
 * The UI never imports Tauri or WASM itself. Each app passes in its own version:
 *   apps/desktop/src/platform.ts -> Tauri invoke()
 *   apps/web/src/platform.ts     -> browser APIs (+ WASM later)
 */
export interface Platform {
  /** "desktop" or "web", handy for debugging. */
  name: string;

  /** Hello-world round trip to the Rust engine. */
  hello(): Promise<string>;

  // Planned, add them one at a time as you build each feature:
  // openImage(): Promise<ImageData>;
  // loadTemplates(): Promise<Template[]>;
  // render(job: RenderJob): Promise<Uint8Array>;
  // saveFile(bytes: Uint8Array, name: string): Promise<void>;
}

// React context lets any component get the platform without passing props down.
const PlatformContext = createContext<Platform | null>(null);

export function PlatformProvider({
  platform,
  children,
}: {
  platform: Platform;
  children: ReactNode;
}) {
  return <PlatformContext.Provider value={platform}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): Platform {
  const platform = useContext(PlatformContext);
  if (!platform) throw new Error("usePlatform() must be used inside <PlatformProvider>");
  return platform;
}
