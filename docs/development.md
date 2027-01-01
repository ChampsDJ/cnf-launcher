# Development

[Home](../README.md) · [Changelog](changelog.md)

The launcher is my own personal project. It went from an idea to version 1.0 on January 1, 2027, the day CNF 2.0 came out.
It uses [Tauri 2](https://tauri.app) (Rust) with plain HTML, CSS and JavaScript.

![New Year's theme](launcher-party.png)

## Building It

- **Windows:** install [Rust](https://rustup.rs) and run `build.cmd`. It puts `cnf-launcher.exe` in this folder.
- **Linux:** install Rust and the WebKitGTK 4.1 development files (`libwebkit2gtk-4.1-dev` on Ubuntu), then run
  `cargo build --release --locked --manifest-path src-tauri/Cargo.toml`.

Copy the launcher into your CNF folder to use it.

## Testing It

```powershell
cargo test --locked --manifest-path src-tauri/Cargo.toml
node tests/run.mjs cnf-launcher.exe
```

The first command tests the code. The second needs [Node.js](https://nodejs.org) 22 or later. It opens the real launcher
on a temporary folder, with a stand-in for CNF, and checks that:

- every value of every setting, and every preset, is saved correctly
- players keep their own saves and settings
- fast clicks, undo, damaged files and saves in two places lose nothing
- nothing is cut off at any window size, in all three themes
- an update replaces the launcher, and a wrong download is refused
- Play, backups and the "already running" checks work, and animation stops during the game

Close CNF and the launcher before you run it.

GitHub runs both on Windows and Linux for every change. On Linux it also starts a stand-in for CNF under the real GE-Proton.
A `v1.0` tag makes a Windows release and a `linux-v1.0` tag makes a Linux one, only if that system's tests pass. Each launcher
only looks for its own system's releases. Two things aren't covered there, because
they need files that can't be shared: running the real game, and Skip Intro Video on the game's own video library.

## What's Where

| File or Folder | What It Does |
| --- | --- |
| `src/` | The window: page, styles, scenes, settings list |
| `src-tauri/src/main.rs` | Starting CNF, folders, backups |
| `src-tauri/src/players.rs` | Switching players |
| `src-tauri/src/ini.rs` | Reading and writing settings files |
| `src-tauri/src/skip.rs` | Skip Intro Video |
| `src-tauri/src/update.rs` | Updates |
| `src-tauri/src/os/` | What Windows and Linux do differently |
| `tests/` | The tests that drive the real window |
| `tools/vodka2cnf.py` | Converts vodka saves |
| `icon/` | The icon and the banner, and what draws them |

## When a New CNF Build Comes Out

- Compare its `bin\settings.md` with `src/catalog.js`.
- Skip Intro Video needs to be matched to the new build. Until then, it turns itself off.
