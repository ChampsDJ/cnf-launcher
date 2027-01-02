# Install and Update

[Home](../README.md) · Next: [Quick Start](quick-start.md)

> **Bring Your Own Game Files.** This project doesn't include, download or link to any game files. You need to supply your
> own, from a copy of the game that you own.

## What You Need

- Windows 10 or 11, x64. For Linux, see [Linux](#linux).
- A CPU with AVX2, BMI1/BMI2, FMA3, F16C, MOVBE, LZCNT, POPCNT and ADX: Intel Broadwell, AMD Zen or later.
- A D3D12 GPU with shader model 6.7, mesh shaders, ray tracing tier 1.1 and variable rate shading tier 2.
- Your own game files, from a copy you own, with `shaders.rpf` and `audio.rpf` next to `game_scarlett_master.exe`.
- The official CNF 2.0 build, from the CNF **Announcements** channel on the
  [modding Fluxer server](https://fluxer.com/invite/MuJHg9H3). It isn't included with the launcher.
- About 35 GB free for CNF and its caches, on a drive in this PC. A network folder won't work.

## Install

1. Extract CNF 2.0 into a folder of its own, such as `CNF-play`.
2. Download `cnf-launcher.exe` from [Releases](https://github.com/ChampsDJ/cnf-launcher/releases/latest) and put it in that
   folder, next to `launch.cmd`.
3. Open it. Windows may warn you because it isn't signed. You can
   [check the file](faq.md#is-my-download-the-real-one) first.
4. Pick the game if it asks, then press **Play**.

**Has CNF Already Run on This PC?** Do this before you press Play. Close CNF, move everything in `%LOCALAPPDATA%\cnf` to
`CNF-play\data`, and delete the empty `cnf` folder. The launcher needs that spot for its [folder link](#the-folder-link).

## Update

- **The Launcher:** click **Update** when it shows up at the top. Players, saves and settings stay. To do it by hand, close
  the launcher and the game, then replace `cnf-launcher.exe`.
- **CNF:** close both, then replace `bin` and the files that came with CNF. Keep `data`, `players`, `keyboard`, `mods`,
  `save-backups` and the launcher's files. Back up your saves first.

## Linux

The Linux launcher comes in the same release as the Windows one. GitHub tests it with the same Proton version CNF uses.

1. Install WebKitGTK 4.1 if you don't have it:
   - **Ubuntu, Debian, Mint:** `sudo apt install libwebkit2gtk-4.1-0`
   - **Fedora:** `sudo dnf install webkit2gtk4.1`
   - **Arch:** `sudo pacman -S webkit2gtk-4.1`
2. Download `cnf-launcher-linux-x64.tar.gz` from
   [Releases](https://github.com/ChampsDJ/cnf-launcher/releases/latest), and extract it into your CNF folder, next to
   `proton.sh`.
3. Run `./cnf-launcher` from that folder. Pick the game if it asks, then press **Play**.

Keyboard and Mouse, Mods and Skip Start Screen Button are only on Windows for now.

The first Play downloads Proton, about 600 MB, with CNF's own `proton.sh`. The launcher shows how far it is.

| | Where It Is |
| --- | --- |
| **The Folder Link** | `~/.local/share/cnf/prefix/pfx/drive_c/users/steamuser/AppData/Local/cnf` |
| **The Chosen Game** | `~/.local/share/cnf/game.txt`, the same file `configure.sh` uses |
| **What Proton Said** | `logs/launcher-proton.txt` |

**Has CNF Already Run on This PC?** Move everything in the folder link's spot to `data` first, and delete the empty `cnf`
folder there.

## The Folder Link

CNF always keeps its saves, settings and caches in `%LOCALAPPDATA%\cnf`. When you press Play, the launcher makes that a
link (a Windows junction) to the `data` folder next to it. CNF works as usual, but the files end up in your CNF folder.

- It's made once, and doesn't need admin rights.
- If something is already there, the launcher leaves it alone and tells you. It never moves or deletes it.
- Anything that opens `%LOCALAPPDATA%\cnf` sees the same files, so deleting files there deletes them from `data` too.
- **Moved your CNF folder?** The old link leads nowhere then. Delete the `cnf` link in `%LOCALAPPDATA%`, and press Play to
  make a new one.
- **To stop using the launcher,** delete only the `cnf` link. Your files stay in `data`.

## Where Things Are Kept

```
CNF-play\
  cnf-launcher.exe, launcher.ini
  launch.cmd, configure.cmd, bin\   CNF 2.0
  data\           the current player's saves and settings, and the shared caches
  keyboard\       your keys and mouse speeds
  mods\           Kerosene, Menyoo and other mods
  players\        the other players' saves and settings
  save-backups\   save backups, yours and the automatic ones
  logs\           one for each run
```

## Without the Launcher

Drop the game's executable onto `configure.cmd`, then run `launch.cmd`. On Linux, use `configure.sh` and `launch.sh`.
