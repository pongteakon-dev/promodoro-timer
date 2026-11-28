//! Thin wasm-bindgen layer over mockup-core.
//!
//! Build it with:  wasm-pack build crates/mockup-wasm --target web
//! That writes a `pkg/` folder (JS glue + .wasm) the web app can import.
//! Not wired into apps/web yet; see the README "Next steps".

use wasm_bindgen::prelude::*;

/// `#[wasm_bindgen]` makes this callable from JavaScript as `hello()`.
#[wasm_bindgen]
pub fn hello() -> String {
    mockup_core::hello("web (WASM)")
}
