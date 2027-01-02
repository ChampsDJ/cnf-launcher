# Development

[Home](../README.md) · [Changelog](changelog.md)

The launcher is my own personal project. It went from an idea to version 1.0 on January 1, 2027, the day CNF 2.0 came out.
It uses [Tauri 2](https://tauri.app) (Rust) with plain HTML, CSS and JavaScript.

![New Year's theme](launcher-party.png)

## Building It

- **Windows:** install [Rust](https://rustup.rs) and run `build.cmd`. It puts `cnf-launcher.exe` in this folder.
- **Linux:** install Rust, the WebKitGTK 4.1 development files (`libwebkit2gtk-4.1-dev` on Ubuntu) and mingw-w64 (`mingw-w64`), then run
  `rustup target add x86_64-pc-windows-gnu` and `cargo build --release --locked --manifest-path src-tauri/Cargo.toml`. The add-on runs
  inside CNF, which is a Windows program, so it's a Windows library on Linux too.

Copy the launcher into your CNF folder to use it.

## Testing It

```powershell
cargo test --locked --manifest-path src-tauri/Cargo.toml
cargo test --locked --manifest-path keyboard/Cargo.toml
node tests/run.mjs cnf-launcher.exe
```

The first two commands test the code, the second one on Windows only. The third needs [Node.js](https://nodejs.org) 22 or later. It opens the real launcher
on a temporary folder, with a stand-in for CNF, and checks that:

- every value of every setting, and every preset, is saved correctly
- players keep their own saves and settings
- fast clicks, undo, damaged files and saves in two places lose nothing
- nothing is cut off at any window size, in all three themes
- an update replaces the launcher, and a wrong download is refused
- keys can be changed, and Kerosene and Menyoo can be installed, updated and removed, Menyoo only with Kerosene
- release notes are shown as text only
- 900 requests at once and hundreds of random clicks mix up no saves
- a backup comes back whole, and what was there before is kept
- Play, backups and the "already running" checks work, and animation stops during the game

The code tests also kill the launcher's work on saves at random moments. Set `HAMMER=5` to do that five times as long.

Close CNF and the launcher before you run it.

### All of It on Linux

What the tests need on Arch and CachyOS. (`WebKitWebDriver`, which drives the window, comes with `webkitgtk-6.0` there.) On Ubuntu, see
`.github/workflows/linux.yml`.

```bash
sudo pacman -S --needed base-devel rustup nodejs unzip webkit2gtk-4.1 webkitgtk-6.0 xorg-server-xvfb xorg-xrandr openbox xdotool noto-fonts mingw-w64-gcc
rustup default stable && rustup target add x86_64-pc-windows-gnu
```

Build it and test the code. `HAMMER=5` makes the stress tests five times as long:

```bash
cargo build --release --locked --manifest-path src-tauri/Cargo.toml
HAMMER=5 cargo test --locked --manifest-path src-tauri/Cargo.toml
```

Test the window, on a screen that isn't shown:

```bash
xvfb-run -a -s '-screen 0 3600x1600x24' bash -c 'openbox & sleep 1; dbus-run-session node tests/run.mjs src-tauri/target/release/cnf-launcher'
```

The same with the real GE-Proton, which is downloaded each time (about 600 MB). It also checks that Wine takes the add-on:

```bash
rustc tests/stand-in.rs --target x86_64-pc-windows-gnu -o /tmp/stand-in.exe
xvfb-run -a -s '-screen 0 3600x1600x24' bash -c 'openbox & sleep 1; dbus-run-session node tests/run.mjs src-tauri/target/release/cnf-launcher /tmp/stand-in.exe'
```

GitHub runs them on Windows and Linux for every change. On Linux it also starts a stand-in for CNF under the real GE-Proton.
A tag such as `v1.1` makes one release for both, only if every test passes on both. Each launcher finds its own file in it by
name. The tag must match the version in `Cargo.toml` and the **New in** heading in `docs/release-notes.md`.

Two things aren't covered there, because they need files that can't be shared: running the real game, and Skip Intro Video on the game's own
video library. Keyboard and Mouse, Mods and Screen are tried by hand in the real game.

## What's Where

| File or Folder | What It Does |
| --- | --- |
| `src/` | The window: page, styles, scenes, settings list |
| `src-tauri/src/main.rs` | Starting CNF and opening folders |
| `src-tauri/src/saves.rs` | Save backups, and putting one back |
| `src-tauri/src/playtime.rs` | Play time |
| `src-tauri/src/players.rs` | Switching players |
| `src-tauri/src/ini.rs` | Reading and writing settings files |
| `src-tauri/src/skip.rs` | Skip Intro Video |
| `src-tauri/src/screens.rs` | The monitor the game opens on |
| `src-tauri/src/shaders.rs` | Prepare Shaders and Clear Shader Cache |
| `src-tauri/src/keys.rs`, `keyboard.rs` | The key list, and putting the add-on in place |
| `src-tauri/src/mods.rs`, `menyoo.rs` | Kerosene and other mods, and Menyoo |
| `src-tauri/src/update.rs` | Updates and release notes |
| `src-tauri/src/os/` | What Windows and Linux do differently |
| `keyboard/addon/` | The add-on that runs inside CNF: TrueKeys, the start screen button, and loading mods |
| `keyboard/truekeys/` | TrueKeys, with a few changes. See its [README](../keyboard/truekeys/README.md) |
| `tests/` | The tests that drive the real window |
| `tools/vodka2cnf.py` | Converts vodka saves |
| `icon/` | The icon and the banner, and what draws them |

## When a New CNF Build Comes Out

- Compare its `bin\settings.md` with `src/catalog.js`.
- Skip Intro Video and Keyboard and Mouse need to be matched to the new build. Until then, they turn themselves off.
