# Mockup Studio

One Rust engine and one React UI, shared by a Tauri desktop app and a static web app.

## Run it

```sh
pnpm install            # once
pnpm dev:desktop        # Tauri window (first run compiles Rust, ~1 min)
pnpm dev:web            # browser at http://localhost:5173
pnpm test               # cargo test --workspace
cargo run -p mockup-cli # prints a hello from the engine
```

## Layout

```
crates/
  mockup-core/    the engine (pure Rust, no UI). Only hello() for now
  mockup-wasm/    wasm-bindgen wrapper around mockup-core (not wired up yet)
  mockup-cli/     command-line wrapper around mockup-core
apps/
  desktop/        Tauri v2: src/ = tiny React entry, src-tauri/ = Rust shell
  web/            Vite: tiny React entry for the browser
packages/
  ui/             the shared React app: Editor, store, Platform interface
templates/        template format (placeholder JSON for now)
Cargo.toml        Cargo workspace (all Rust crates)
pnpm-workspace.yaml  pnpm workspace (all JS packages)
```

## How the pieces connect

**The traffic-light button** is plain React with no Rust involved:

1. [packages/ui/src/store.ts](packages/ui/src/store.ts): a Zustand store holds `light` and a `nextLight()` action.
2. [packages/ui/src/TrafficLightButton.tsx](packages/ui/src/TrafficLightButton.tsx) reads `light` from the store, maps it to Tailwind classes, and calls `nextLight()` on click.
3. Zustand re-renders every component that reads `light`.

**The hello line under the button** goes through the whole stack:

```
Editor.tsx ──usePlatform().hello()──┐
                                    ├─ desktop: invoke("hello") → src-tauri/src/lib.rs → mockup_core::hello()
                                    └─ web:     plain JS for now (later: mockup-wasm → mockup_core::hello())
```

The UI only knows the `Platform` interface in
[packages/ui/src/platform.tsx](packages/ui/src/platform.tsx). Each app passes in its own version
([desktop](apps/desktop/src/platform.ts), [web](apps/web/src/platform.ts)).

**Adding a new Rust function the UI can call (desktop):**

1. Write it in `mockup-core`.
2. Wrap it in a `#[tauri::command]` in `apps/desktop/src-tauri/src/lib.rs` and add it to `generate_handler![...]`.
3. Add a method to the `Platform` interface, then implement it in both `platform.ts` files.

## Next steps

- **Wire up WASM for the web app.** Homebrew's Rust has no `wasm32` target, so install
  Rust through [rustup](https://rustup.rs) instead, then:
  `rustup target add wasm32-unknown-unknown`, `cargo install wasm-pack`,
  `wasm-pack build crates/mockup-wasm --target web`. Import `pkg/` in `apps/web/src/platform.ts`.
- **shadcn/ui:** run `pnpm dlx shadcn@latest init` inside `packages/ui` when you need components.
- **First real milestone:** `mockup-core` warps one image onto one template, called from both apps.
- **CI:** GitHub Actions with `tauri-action` once there's something to release.
