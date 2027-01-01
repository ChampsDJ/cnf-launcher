@echo off
rem Builds cnf-launcher.exe and puts it in this folder. Needs Rust (https://rustup.rs).
cd /d "%~dp0src-tauri"
cargo build --release --locked || exit /b 1
copy /y target\release\cnf-launcher.exe "%~dp0cnf-launcher.exe"
