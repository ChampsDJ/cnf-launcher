# CNF Launcher: Project Notes

Notes for an agent that works on this repo. Read [docs/development.md](docs/development.md) first: it has the building and testing
commands and a table of what's where. This file has what isn't there: the rules, the history, the traps, and what's next.

## Where Things Stand

Version **1.1** is released for Windows and Linux. The next version is on the branch **`saves-and-play-time`**, not on `main`:

- Restoring backups, automatic backups, play time and the Photos button. Not tried with the real game on Linux yet.
- Menyoo in the Mods tab, for online co-op. [Mods and Multiplayer](docs/mods.md) says how it's used.
- Linux has what only Windows had: Keyboard and Mouse, Mods, Skip Start Screen Button, and Prepare Shaders that closes the game.
- On Linux, the PC stays awake during the game.
- A full review of the code, and stress tests that stay: `src-tauri/src/hammer.rs`, and "hammered" in `tests/run.mjs`.

**The baton is with Linux now.** The owner works on both systems in turn. Switch to that branch after cloning, and go on at
[Next: Linux](#next-linux).

| Version | What Came With It |
| --- | --- |
| **1.0** | Every CNF setting, console presets, players with their own saves, backups, Skip Intro Video, themes, updates. Linux followed the same day |
| **1.0.1** | The picker asks for the game's folder instead of its `.exe` |
| **1.1** | Keyboard and Mouse, Mods, Screen, Prepare and Clear Shaders, Skip Start Screen Button, six bigger tabs, release notes in the launcher, one release for both systems |

**In 1.1, Keyboard and Mouse, Mods and Skip Start Screen Button are Windows only.** From the next version on, both systems have them.
Only Fix Stutter and MFG Unlocker stay Windows only: they are for Windows' NVIDIA driver and DLLs.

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

## How the Add-On Works

- CNF loads `bin\XINPUT1_4.dll` to read controllers. `keyboard/addon` stands in for it and passes every call on to the system's own.
- The launcher carries the add-on inside itself (`src-tauri/build.rs` builds it), and `src-tauri/src/keyboard.rs` puts it in place or takes it away.
- The launcher tells it what to do through `CNF_LAUNCHER_*` environment variables, set in `src-tauri/src/main.rs`.
- It starts TrueKeys, presses the start screen's button while the game is in front, and loads `mods\ViceHook.dll`, in that order:
  TrueKeys checks the game's bytes, which ViceHook changes.
- TrueKeys and Skip Intro Video only start with the CNF build they were matched to (`ee424ca0e9`).
- `logs\launcher-keyboard.txt` says "Keyboard and mouse: on" and "Mods: on", or why not.
- Menyoo DX12 (MIT, online co-op) is downloaded from its GitHub releases too: `dxgi.dll` from the `Menyoo-Online` zip, put in `mods\` as
  `Menyoo.asi`, which ViceHook loads. The launcher only allows it with Kerosene. Its usual key F7 and also F8 are Kerosene's, so the
  launcher sets F12 and moves its menu to the right. Version 4.3.2 was tried in the real game on Windows: its menu, a session and its
  own pretend player work. Two real PCs, the code servers, and story co-op are not tried yet.
- TrueKeys is GPL version 3 only. Kerosene and ViceHook aren't in the repo. Kerosene is downloaded from its GitHub releases.
- The default keys are the same as in Darner. Keep them that way.

### The Add-On on Linux

CNF is a Windows program there too, under the GE-Proton that CNF's own `proton.sh` downloads, so it's the same add-on.

- `build.rs` cross-compiles it with mingw-w64 for `x86_64-pc-windows-gnu`.
- Wine takes its own library first, unless `WINEDLLOVERRIDES` has `xinput1_4=n,b`. `os::take_addon` adds that. The add-on still reaches
  Wine's own library by its full path.
- Folders are given to it as Windows paths, such as `Z:\home\...` (`os::for_cnf`).
- Names differ by their capitals: Kerosene's Linux installer writes `xinput1_4.dll`. `keyboard.rs` looks for any spelling.
- The launcher can't reach the game's window. After Prepare Shaders it writes `logs/launcher-close.txt`, and the add-on closes the game.
- GNU tar can't open zip files, so mods are unpacked with Python, which Proton needs anyway.

**Staying Awake:** a controller doesn't count as activity on Linux, so PCs went to sleep during the game. `os::stay_awake` asks the
desktop (`org.freedesktop.ScreenSaver`) and systemd (`systemd-inhibit`, which goes on if the launcher is closed). KDE follows either one,
about 5 seconds later.

## Next: Linux

**Where to Work**

- Work only in a clone on Linux's own disk. The Windows drive is read-only from Linux, so nothing there can be edited, built or saved.
- To try a build, copy it into a CNF folder that is also on Linux's own disk. CNF and the launcher write their settings, saves and logs
  there. Ask the owner where that folder and the game's files are.
- Push finished work, as that is how it gets back to the Windows side. Pull before you start, on either side.

**Left for the Owner to Try**

- A Menyoo session with a second PC, which may run Windows
- A changed key, and a controller plugged in while playing with the keyboard

The owner has played with real keys, Kerosene and Menyoo on Linux, and they work. The PC stayed awake too: KDE listed
the launcher's block during the game, and it was gone afterward.
The display changes work on the owner's PC with two monitors, under KDE with Wayland. X11 isn't tried.

If a mod causes trouble: Kerosene's `src/wine.cpp` lists what differs under Wine, such as menu keys that don't arrive under Gamescope.
Menyoo's `controller_support = false` helps if a controller causes it.

The owner wants each new part poked and prodded: reviewed, hammered, tried in the real game, and with tests that stay.

**The Real Game Without a Window**

It runs in a session that isn't shown, so the owner can go on using the PC. Use a copy of the CNF folder, and its own `XDG_DATA_HOME`, so
that saves and the Wine prefix are separate:

```bash
dbus-run-session kwin_wayland --virtual --width 1280 --height 720 --xwayland --no-lockscreen --exit-with-session "<command>"
```

Unset `NoDefaultCurrentDirectoryInExePath` first, which some agents' shells set. With it, Wine can't find `cnf.exe`.

Don't release it until the owner has tried it.

## Traps

- **Dates:** backups are put in order by the time in their names. A PC's clock can be wrong, so names from the future count as the oldest.
- **Player Names:** backups carry them, so a rename has to rename those too.
- **Saves:** CNF keeps its data in `AppData/Local/cnf`, which the launcher links to the play folder's `data`. On Linux it's inside the
  Wine prefix, `~/.local/share/cnf/prefix`. Back up `data/GameSave` before any test with the real game, and use a separate copy.
- **Two at Once:** never start a second CNF. Both would use the same saves. Check that none is running before you test or swap files.
- **Window Tests:** close CNF and the launcher first. On Windows they open real windows, so don't use the PC meanwhile. On Linux, run them
  under `xvfb-run`. They expect one screen there.
- **Simulated Keys:** on Windows, CNF ignores simulated key presses. Simulated mouse input works. Real keys need a person.
- **Main Monitor:** CNF has no monitor setting. Its window opens on the main one, and fullscreen fills whichever monitor it's on.
- **Logs:** CNF can restart itself and begin a new log, so always follow the newest one.
- **Newer Xvfb (Arch):** its desktop starts larger than its screen, and the first `xrandr` call changes that.
- **Lists in the Window:** `draw()` rebuilds them, and a key that waits for its new one has to survive that.
- **Kerosene's Website:** Malwarebytes blocks it. The launcher only uses GitHub. Whether to allow the site is up to the player.

## Not Tested Yet

- Real key presses, including changed keys, in the released 1.1
- A DualSense with Keyboard and Mouse turned on
- The monitor fix under X11 on a real PC
- Menyoo between two real PCs, its code servers, and story co-op

## Ideas for Later

- Browsing and installing other mods from the Mods tab
- Gyro aiming, controller button remapping, the touchpad and the light bar. Darner and vodka have them, and both are GPL version 3
- No Mac version is planned
