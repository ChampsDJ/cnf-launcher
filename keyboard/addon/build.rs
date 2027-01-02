fn main() {
    println!("cargo:rerun-if-changed=exports.def");
    println!("cargo:rustc-cdylib-link-arg=/DEF:{}\\exports.def", std::env::var("CARGO_MANIFEST_DIR").unwrap());
}
