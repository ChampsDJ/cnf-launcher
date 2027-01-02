fn main() {
    if std::env::var("CARGO_CFG_TARGET_OS").is_ok_and(|os| os == "windows") {
        keyboard();
    }
    tauri_build::build()
}

/// Builds the keyboard and mouse add-on, which the launcher carries in itself.
fn keyboard() {
    let from = std::path::Path::new(&std::env::var_os("CARGO_MANIFEST_DIR").unwrap()).with_file_name("keyboard");
    let out = std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
    for what in ["addon", "truekeys", "Cargo.toml", "Cargo.lock"] {
        println!("cargo:rerun-if-changed={}", from.join(what).display());
    }
    let mut cargo = std::process::Command::new(std::env::var_os("CARGO").unwrap());
    cargo.args(["build", "--release", "--locked", "--offline", "--quiet", "--package", "cnf-keyboard", "--target-dir"]).arg(out.join("keyboard")).current_dir(&from);
    // (What cargo set for the launcher is not for the add-on.)
    for (name, _) in std::env::vars_os() {
        let n = name.to_string_lossy();
        if n.starts_with("CARGO_") && n != "CARGO_HOME" || n == "RUSTFLAGS" || n == "RUSTC_WORKSPACE_WRAPPER" {
            cargo.env_remove(&name);
        }
    }
    assert!(cargo.status().expect("cargo").success(), "the keyboard add-on could not be built");
    std::fs::copy(out.join("keyboard/release/cnf_keyboard.dll"), out.join("keyboard.dll")).expect("the keyboard add-on");
}
