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
