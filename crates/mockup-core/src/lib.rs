//! mockup-core: the engine.
//!
//! Everything platform-independent lives here. The desktop app, the WASM
//! module and the CLI are thin wrappers that call into this crate.
//!
//! Planned modules (not written yet):
//! - `template`   – parse the JSON + PNG template format
//! - `homography` – compute the 3x3 perspective matrix from 4 corner points
//! - `composite`  – warp the user's image and blend it with the template layers
//! - `export`     – full-resolution (2x / 4x) render to PNG bytes

/// Hello-world placeholder. Proves each wrapper can call the engine.
pub fn hello(caller: &str) -> String {
    format!("Hello {caller}, from mockup-core v{}", env!("CARGO_PKG_VERSION"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hello_mentions_caller() {
        assert!(hello("test").contains("test"));
    }
}
