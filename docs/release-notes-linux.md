![CNF Launcher: Every Setting. Every Player. One Launcher.](https://raw.githubusercontent.com/ChampsDJ/cnf-launcher/main/docs/banner.png)

**[Linux Install](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/install.md#linux)** · **[Quick Start](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/quick-start.md)** · **[Troubleshooting](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/troubleshooting.md)** · **[FAQ](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/faq.md)**

## New in 1.0.1

**Pick your game's folder, not its `.exe`.** The launcher finds the right file inside, and tells you what's missing if it can't.
A game you've already picked keeps working.

Coming from 1.0? Click **Update** in the launcher. Your players, saves and settings stay.

## About This Download

The same launcher as on Windows, for Linux x64. It starts CNF with CNF's own `proton.sh`, keeps saves and settings in your CNF
folder, and only looks for Linux updates.

## How It Was Tested

- **850 checks in the real window,** the same as on Windows plus the Linux folder picker, on Ubuntu 24.04
- **29 checks under the real GE-Proton,** the same version CNF uses, with a stand-in for CNF: Play, saves, the folder link,
  a second start, Skip Intro Video and an update
- **19 code tests**

## Get Started

1. Install WebKitGTK 4.1 (`libwebkit2gtk-4.1-0` on Ubuntu, `webkit2gtk4.1` on Fedora, `webkit2gtk-4.1` on Arch).
2. Extract `cnf-launcher-linux-x64.tar.gz` into your CNF folder, next to `proton.sh`.
3. Run `./cnf-launcher`, pick your game, and press **Play**. The first Play downloads Proton, about 600 MB.

> **Bring Your Own Game Files.** CNF and the game aren't included. You need your own game files, from a copy of the game that
> you own.

Something wrong? Open an [issue](https://github.com/ChampsDJ/cnf-launcher/issues) and add `logs/launcher-proton.txt`.
