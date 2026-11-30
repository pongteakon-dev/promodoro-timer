use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn hello() -> String {
    mockup_core::hello("web (WASM)")
}
