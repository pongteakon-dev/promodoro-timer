//! Run with:  cargo run -p mockup-cli
//! Later this will take a template + image and write a rendered PNG.

fn main() {
    println!("{}", mockup_core::hello("CLI"));
}
