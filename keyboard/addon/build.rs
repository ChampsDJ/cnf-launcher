fn main() {
    println!("cargo:rerun-if-changed=exports.def");
    let def = std::path::Path::new(&std::env::var_os("CARGO_MANIFEST_DIR").unwrap()).join("exports.def");
    // (Microsoft's linker takes the list by an option; GNU's, which builds the add-on on Linux, as one more file.)
    let how = if std::env::var("CARGO_CFG_TARGET_ENV").is_ok_and(|e| e == "msvc") { "/DEF:" } else { "" };
    println!("cargo:rustc-cdylib-link-arg={how}{}", def.display());
}
