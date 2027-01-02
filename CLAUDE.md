# CNF Launcher: Project Notes

Notes for an agent that works on this repo. Read [docs/development.md](docs/development.md) first: it has the building and testing
commands and a table of what's where. This file has what isn't there: the rules, the history, the traps, and what's next.

## Where Things Stand

Version **1.1** is released for Windows and Linux. Restoring backups, automatic backups, play time and the Photos button are built for
the next version, but not released. They haven't been tried with the real game on Linux yet.

| Version | What Came With It |
| --- | --- |
| **1.0** | Every CNF setting, console presets, players with their own saves, backups, Skip Intro Video, themes, updates. Linux followed the same day |
| **1.0.1** | The picker asks for the game's folder instead of its `.exe` |
| **1.1** | Keyboard and Mouse, Mods, Screen, Prepare and Clear Shaders, Skip Start Screen Button, six bigger tabs, release notes in the launcher, one release for both systems |

**Keyboard and Mouse, Mods and Skip Start Screen Button are Windows only.** See [Next: Linux](#next-linux).

## Rules

These come from the owner. Keep to them.

**Git and Releases**

- Commits, pull requests, docs and release notes carry no AI attribution: no co-author lines, no "generated with", no session links.
- Commit with the same name and GitHub no-reply address as the rest of `git log`. Set both in a new clone before the first commit.
- Don't release, tag or force-push unless the owner asks for it. All tests must pass on both systems first.
- Never upload a launcher built on someone's PC, as it can contain their paths. GitHub builds the releases.

**What Goes in the Repo**

- Never name the game, its maker, or any console or console maker in the README, docs, release notes or descriptions. "The game" is enough.
  (Preset names in the launcher, and names inside TrueKeys' code and assets, are the exception.)
- The "bring your own game files" disclaimer stays.
- Never include or link to `cnf.exe`. Point to the CNF **Announcements** channel on the modding Fluxer server.
- Nothing about anyone's PC, family, folders or email.
- Nothing that unlocks paid content.

**Writing**

- US spelling, plain words, short pages. Titles, headings and labels are in Title Case.
- Release notes: "New in X", "Fixed", Get Started, disclaimer, hashes. Only 1.0 tells the story and lists every feature.

**The Launcher Itself**

- Nothing moves when the pointer is over it.
- The theme is only ever the player's choice.
- No animation and no GPU use while the game runs.
- Nothing may be cut off at any window size.
- Updates and mods are installed only by a click, and only if the SHA-256 from GitHub matches.
- Saves come first: back up before anything that could touch them.

## How a Release Works

1. Set the version in `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `src-tauri/tauri.conf.json` and `src/index.html`.
2. Add it to `docs/changelog.md`, and replace the "New in" and "Fixed" parts of `docs/release-notes.md`.
3. Push, and wait until the Windows and Linux workflows pass.
4. Push the tag `vX.Y`. `release.yml` runs every test again, then `.github/publish.sh` makes one release with both files.

The file names `cnf-launcher.exe` and `cnf-launcher-linux-x64.tar.gz` must stay: each launcher finds its update by name. The `linux-v1.1`
release must stay too, because Linux 1.0 and 1.0.1 only look for `linux-v` tags.

## How the Add-On Works on Windows

- CNF loads `bin\XINPUT1_4.dll` to read controllers. `keyboard/addon` stands in for it and passes every call on to the system's own.
- The launcher carries the add-on inside itself (`src-tauri/build.rs` builds it), and `src-tauri/src/keyboard.rs` puts it in place or takes it away.
- The launcher tells it what to do through `CNF_LAUNCHER_*` environment variables, set in `src-tauri/src/main.rs`.
- It starts TrueKeys, presses the start screen's button while the game is in front, and loads `mods\ViceHook.dll`, in that order:
  TrueKeys checks the game's bytes, which ViceHook changes.
- TrueKeys and Skip Intro Video only start with the CNF build they were matched to (`ee424ca0e9`).
- `logs\launcher-keyboard.txt` says "Keyboard and mouse: on" and "Mods: on", or why not.
- TrueKeys is GPL version 3 only. Kerosene and ViceHook aren't in the repo. Kerosene is downloaded from its GitHub releases.
- The default keys are the same as in Darner. Keep them that way.

## Next: Linux

**Where to Work**

- Work only in a clone on Linux's own disk. The Windows drive is read-only from Linux, so nothing there can be edited, built or saved.
- To try a build, copy it into a CNF folder that is also on Linux's own disk. CNF and the launcher write their settings, saves and logs
  there. Ask the owner where that folder and the game's files are.
- Push finished work, as that is how it gets back to the Windows side. Pull before you start, on either side.

**Check First: The Wrong Monitor**

The owner saw the 1.0 launcher on the right monitor while the game opened on a smaller second one. 1.1 should fix it: `screens.rs` uses
`xrandr` to make the picked screen the main one before the game starts (or the largest, if X has no main one), and puts it back
afterwards. The cause was a guess, and this was only tested on GitHub's virtual screen. Check it on a real PC with two monitors, under
both X11 and Wayland, before building on it.

**Then, if the Owner Agrees: Keyboard and Mouse, and Mods**

Nothing has been built or tried for this yet. What's known from the code:

- CNF is a Windows program here too, under the GE-Proton that CNF's own `proton.sh` downloads. The same add-on should be usable.
- `build.rs` only builds the add-on on Windows. The Linux build needs the DLL from a cross-compile, or from the Windows job.
  `linux.yml` already cross-compiles the tests' stand-in with `mingw-w64` and the `x86_64-pc-windows-gnu` target.
- `keyboard.rs` and `mods.rs`, and what uses them, are behind `#[cfg(windows)]` in `main.rs`. `keys.rs` already builds on Linux. The page hides them on Linux, and
  `tests/run.mjs` checks that it does.
- `proton.sh` passes the environment on. Folders given to the add-on must be Windows paths, such as `Z:\home\...`.
- TrueKeys has some Wine support already (`crates/host/src/os.rs`).

Questions to answer by testing:

- Does Wine take the add-on over its own library? It probably needs `WINEDLLOVERRIDES=xinput1_4=n,b`.
- With that set, does the add-on still reach the system's library, and not itself?
- Do raw keyboard and mouse input, the "game is in front" check, and controller swapping work under Wine?
- Does ViceHook load? Kerosene also has its own Linux installer, which may show how.

Build and test it locally first. Don't release it until the owner has tried it.

## Traps

- **Saves:** CNF keeps its data in `AppData/Local/cnf`, which the launcher links to the play folder's `data`. On Linux it's inside the
  Wine prefix, `~/.local/share/cnf/prefix`. Back up `data/GameSave` before any test with the real game, and use a separate copy.
- **Two at Once:** never start a second CNF. Both would use the same saves. Check that none is running before you test or swap files.
- **Window Tests:** close CNF and the launcher first. They open real windows, so don't use the PC meanwhile.
- **Simulated Keys:** on Windows, CNF ignores simulated key presses. Simulated mouse input works. Real keys need a person.
- **Main Monitor:** CNF has no monitor setting. Its window opens on the main one, and fullscreen fills whichever monitor it's on.
- **Logs:** CNF can restart itself and begin a new log, so always follow the newest one.
- **Lists in the Window:** `draw()` rebuilds them, and a key that waits for its new one has to survive that.
- **Kerosene's Website:** Malwarebytes blocks it. The launcher only uses GitHub. Whether to allow the site is up to the player.

## Not Tested Yet

- Real key presses, including changed keys, in the released 1.1
- A DualSense with Keyboard and Mouse turned on
- The monitor fix on a real Linux PC

## Ideas for Later

- Browsing and installing other mods from the Mods tab
- Gyro aiming, controller button remapping, the touchpad and the light bar. Darner and vodka have them, and both are GPL version 3
- Multiplayer: the co-op of [Menyoo DX12](https://github.com/joeplenty/menyoo-dx12) (MIT; Darner's is a copy of it). Version 4.3.2 was
  tried on Windows, unchanged: `dxgi.dll` from its `Menyoo-Online` zip, put in `mods\` as `Menyoo.asi`, is loaded by ViceHook next to
  Kerosene and TrueKeys. Its menu, a session and its own pretend player work. Two PCs and Linux are not tried yet. To know:
  - Its key is F7, like Kerosene's, and F8 is Kerosene's too. F12 is free. Set `open_key = 123` in `mods\menyooStuff\menyooConfig.ini`
    while the game is closed. `menuPosX` moves its menu, which otherwise lies under Kerosene's
  - Opening its Online page makes Windows Firewall ask about `cnf.exe`. Only the player may answer that
- No Mac version is planned
