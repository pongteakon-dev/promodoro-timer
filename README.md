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

```[en]
crates/
  mockup-core/    the engine (pure Rust)
  mockup-wasm/    wasm-bindgen wrapper around mockup-core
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

## Next steps

- **Pomodoro Timer.** Create a timer that counts down from a set time.
- **Connect to Google Calendar API.** Add that Timer to Google Calendar based on configurations from user
