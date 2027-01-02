# CNF Launcher: Project Notes

Notes for an agent that works on this repo. Read [docs/development.md](docs/development.md) first: it has the building and testing
commands and a table of what's where. This file has what isn't there: the rules, the history, the traps, and what's next.

## Where Things Stand

Version **1.1** is released for Windows and Linux. The next version is on the branch **`saves-and-play-time`**, not on `main`:

- Restoring backups, automatic backups, play time and the Photos button. Not tried with the real game on Linux yet.
- Menyoo in the Mods tab, for online co-op (Windows). [Mods and Multiplayer](docs/mods.md) says how it's used.
- A full review of the code, and stress tests that stay: `src-tauri/src/hammer.rs`, and "hammered" in `tests/run.mjs`.

**The baton is with Linux now.** The owner works on both systems in turn. Switch to that branch after cloning, and go on at
[Next: Linux](#next-linux).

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
- Menyoo DX12 (MIT, online co-op) is downloaded from its GitHub releases too: `dxgi.dll` from the `Menyoo-Online` zip, put in `mods\` as
  `Menyoo.asi`, which ViceHook loads. The launcher only allows it with Kerosene. Its usual key F7 and also F8 are Kerosene's, so the
  launcher sets F12 and moves its menu to the right. Version 4.3.2 was tried in the real game on Windows: its menu, a session and its
  own pretend player work. Two real PCs, the code servers, story co-op and Linux are not tried yet.
- TrueKeys is GPL version 3 only. Kerosene and ViceHook aren't in the repo. Kerosene is downloaded from its GitHub releases.
- The default keys are the same as in Darner. Keep them that way.

## Next: Linux

**Where to Work**

- Work only in a clone on Linux's own disk. The Windows drive is read-only from Linux, so nothing there can be edited, built or saved.
- To try a build, copy it into a CNF folder that is also on Linux's own disk. CNF and the launcher write their settings, saves and logs
  there. Ask the owner where that folder and the game's files are.
- Push finished work, as that is how it gets back to the Windows side. Pull before you start, on either side.

**Before You Change Anything**

- See that the newest Windows and Linux runs on GitHub pass for this branch. If one failed, fix that first.
- Run every test here too: [All of It on Linux](docs/development.md#all-of-it-on-linux) has the packages and commands. They passed on
  GitHub's Ubuntu, and haven't been tried on Arch or CachyOS.
- The owner wants each new part poked and prodded as on Windows: reviewed, hammered, tried in the real game, and with tests that stay.
- One check failed once on Windows and never again: "the two keys did not trade places in the file". It says more now if it does.

**What to Do**

The goal is the same settings on both systems. The owner wants this, in this order:

1. Keyboard and Mouse working on Linux, and Skip Start Screen Button with it
2. The display changes tested on a real PC
3. Mods working on Linux, Menyoo included

Nothing has been built or tried for the first and the last yet.

**What's Known About the Add-On**

Keyboard and Mouse, Skip Start Screen Button and Mods all need it, so the first one does most of the work for the others.

- CNF is a Windows program here too, under the GE-Proton that CNF's own `proton.sh` downloads. The same add-on should be usable.
- `build.rs` only builds the add-on on Windows. The Linux build needs the DLL from a cross-compile, or from the Windows job.
  `linux.yml` already cross-compiles the tests' stand-in with `mingw-w64` and the `x86_64-pc-windows-gnu` target.
- `proton.sh` passes the environment on. Folders given to the add-on must be Windows paths, such as `Z:\home\...`.
- Kerosene's own Linux installer (`release/install.sh` in its repo) supports CNF 2.0 under Proton. It puts a stand-in
  `xinput1_4.dll` in `bin/`, as the add-on is, and says to set `WINEDLLOVERRIDES="xinput1_4=n,b"` if Kerosene doesn't start.
- File names are case-sensitive. The add-on is `XINPUT1_4.dll` here and `xinput1_4.dll` in Kerosene's installer, so look for both.

**1. Keyboard and Mouse, and Skip Start Screen Button**

1. Copy a CNF folder that is only for tests, and back up the saves.
2. Get the add-on's DLL into the Linux build.
3. Let `keyboard.rs` build on Linux and put the DLL in `bin/`, with the override set. It and its uses in `main.rs` are behind
   `#[cfg(windows)]`. `keys.rs` already builds on Linux.
4. Start the game. `logs/launcher-keyboard.txt` has to say "Keyboard and mouse: on".
5. Show the option and the keys on the **Controls** tab. The page hides them on Linux, and `tests/run.mjs` checks that it does.
6. Show **Skip Start Screen Button** too, and see that the game gets past its start screen by itself: once with Keyboard and Mouse on, and
   once with only a controller. `start.rs` presses the button through the add-on. With neither there is no controller to press it on.
7. Let **Prepare Shaders** press it as well, as on Windows. On Linux the player still has to, and the page and the docs say so.
8. Have the owner play with real keys: walking, aiming, driving, menus, a changed key, and a controller plugged in meanwhile.

Questions to answer by testing:

- With the override set, does the add-on still reach the system's library, and not itself?
- Do raw keyboard and mouse input, the "game is in front" check, and controller swapping work under Wine?

TrueKeys has some Wine support already (`crates/host/src/os.rs`).

**2. The Display Changes**

The owner saw the 1.0 launcher on the right monitor while the game opened on a smaller second one. 1.1 should fix it: `screens.rs` uses
`xrandr` to make the picked screen the main one before the game starts (or the largest, if X has no main one), and puts it back
afterwards. The cause was a guess, and this was only tested on GitHub's virtual screen. Check it on a real PC with two monitors, under
both X11 and Wayland.

**3. Mods, Menyoo Included**

- There is no Linux version of Kerosene or Menyoo, and none is needed: both are Windows files that run under Proton.
- Kerosene's `src/wine.cpp` lists what differs under Wine, such as menu keys that don't arrive under Gamescope.
- ViceHook loads Menyoo from `mods/`, so Menyoo needs no override of its own. Its Linux notes say so, and that
  `controller_support = false` in its settings helps if a controller causes trouble.

1. Let `mods.rs` and `menyoo.rs` build on Linux. They use `tar` for zip files, which GNU tar can't open: use `unzip` or a crate there.
2. Show the **Mods** tab on Linux, and install Kerosene from it. Look for "Mods: on" in `logs/launcher-keyboard.txt`, and press **F7**.
   If it doesn't load, try Kerosene's own installer in another copy to see what differs.
3. Install Menyoo, press **F12**, and host a session. Then try it with a second PC, which may run Windows.
4. Change the tests and docs that say "Windows only".

**What Stays Different**

Fix Stutter and MFG Unlocker are for Windows' NVIDIA driver and DLLs. Ask the owner before spending time on them here.

Build and test it all locally first. Don't release it until the owner has tried it.

## Traps

- **Dates:** backups are put in order by the time in their names. A PC's clock can be wrong, so names from the future count as the oldest.
- **Player Names:** backups carry them, so a rename has to rename those too.
- **The Hidden Mods Tab:** `CATALOG` has no `@mods`, `@keyboard` or `@skip_start` on Linux. Code that asks for them must expect that.
- **Saves:** CNF keeps its data in `AppData/Local/cnf`, which the launcher links to the play folder's `data`. On Linux it's inside the
  Wine prefix, `~/.local/share/cnf/prefix`. Back up `data/GameSave` before any test with the real game, and use a separate copy.
- **Two at Once:** never start a second CNF. Both would use the same saves. Check that none is running before you test or swap files.
- **Window Tests:** close CNF and the launcher first. On Windows they open real windows, so don't use the PC meanwhile. On Linux, run them
  under `xvfb-run`. They expect one screen there.
- **Simulated Keys:** on Windows, CNF ignores simulated key presses. Simulated mouse input works. Real keys need a person.
- **Main Monitor:** CNF has no monitor setting. Its window opens on the main one, and fullscreen fills whichever monitor it's on.
- **Logs:** CNF can restart itself and begin a new log, so always follow the newest one.
- **Lists in the Window:** `draw()` rebuilds them, and a key that waits for its new one has to survive that.
- **Kerosene's Website:** Malwarebytes blocks it. The launcher only uses GitHub. Whether to allow the site is up to the player.

## Not Tested Yet

- Real key presses, including changed keys, in the released 1.1
- A DualSense with Keyboard and Mouse turned on
- The monitor fix on a real Linux PC
- Menyoo between two real PCs, its code servers, and story co-op

## Ideas for Later

- Browsing and installing other mods from the Mods tab
- Gyro aiming, controller button remapping, the touchpad and the light bar. Darner and vodka have them, and both are GPL version 3
- No Mac version is planned
