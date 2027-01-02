fn main() {
    keyboard();
    tauri_build::build()
}

/// Builds the keyboard and mouse add-on, which the launcher carries in itself. It runs inside cnf, so it is a Windows library on Linux
/// too, which needs Rust's x86_64-pc-windows-gnu target and mingw-w64 there.
fn keyboard() {
    let from = std::path::Path::new(&std::env::var_os("CARGO_MANIFEST_DIR").unwrap()).with_file_name("keyboard");
    let out = std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
    for what in ["addon", "truekeys", "Cargo.toml", "Cargo.lock"] {
        println!("cargo:rerun-if-changed={}", from.join(what).display());
    }
    let mut cargo = std::process::Command::new(std::env::var_os("CARGO").unwrap());
    cargo.args(["build", "--release", "--locked", "--offline", "--quiet", "--package", "cnf-keyboard", "--target-dir"]).arg(out.join("keyboard")).current_dir(&from);
    let (target, its) = if std::env::var("CARGO_CFG_TARGET_OS").is_ok_and(|os| os == "windows") { ("", "keyboard/release") } else { ("x86_64-pc-windows-gnu", "keyboard/x86_64-pc-windows-gnu/release") };
    if !target.is_empty() {
        cargo.args(["--target", target]);
    }
    // (What cargo set for the launcher is not for the add-on.)
    for (name, _) in std::env::vars_os() {
        let n = name.to_string_lossy();
        if n.starts_with("CARGO_") && n != "CARGO_HOME" || n == "RUSTFLAGS" || n == "RUSTC_WORKSPACE_WRAPPER" {
            cargo.env_remove(&name);
        }
    }
    assert!(cargo.status().expect("cargo").success(), "the keyboard add-on could not be built. On Linux it needs mingw-w64, and: rustup target add x86_64-pc-windows-gnu");
    std::fs::copy(out.join(its).join("cnf_keyboard.dll"), out.join("keyboard.dll")).expect("the keyboard add-on");
}
