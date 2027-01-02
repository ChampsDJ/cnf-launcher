<div align="center">

![CNF Launcher: Every Setting. Every Player. One Launcher.](docs/banner.png)

# CNF Launcher

An unofficial launcher for CNF 2.0: settings, console presets, players and saves in one window.

[![Windows Build and Tests](https://github.com/ChampsDJ/cnf-launcher/actions/workflows/windows.yml/badge.svg?branch=main)](https://github.com/ChampsDJ/cnf-launcher/actions/workflows/windows.yml)
[![Linux Build and Tests](https://github.com/ChampsDJ/cnf-launcher/actions/workflows/linux.yml/badge.svg?branch=main)](https://github.com/ChampsDJ/cnf-launcher/actions/workflows/linux.yml)

**[Download for Windows and Linux](https://github.com/ChampsDJ/cnf-launcher/releases/latest)** ·
**[Quick Start](docs/quick-start.md)** ·
**[Install](docs/install.md)** ·
**[Mods and Multiplayer](docs/mods.md)** ·
**[Troubleshooting](docs/troubleshooting.md)** ·
**[FAQ](docs/faq.md)** ·
**[Changelog](docs/changelog.md)** ·
**[Development](docs/development.md)**

</div>

> **Bring Your Own Game Files.** This project doesn't include, download or link to any game files. You need to supply your
> own, from a copy of the game that you own.

![CNF Launcher, Day theme](docs/launcher-day.png)

## Getting CNF

CNF (`cnf.exe`) isn't included here or in any release. Get the official build from the CNF **Announcements** channel on the
[modding Fluxer server](https://fluxer.com/invite/MuJHg9H3).

## Features

- **Settings:** 126 of CNF's settings in tabs, with search, undo and reset.
- **Keyboard and Mouse:** play without a controller, rebind any key with a click, and switch to a controller whenever you like.
  Windows only.
- **Mods:** install, update or remove Kerosene with one click, and turn other `.asi` mods on or off. Windows only.
- **Multiplayer:** install Menyoo, which needs Kerosene, and [play together](docs/mods.md#multiplayer), each on your own PC.
  Windows only.
- **Console Presets:** Series S, Series X and PS5 Pro.
- **Players:** everyone has their own saves and settings on the same PC.
- **Saves:** back them up with one click.
- **All in One Folder:** the launcher makes a [folder link](docs/install.md#the-folder-link), so CNF's saves, settings and
  caches stay next to it instead of in AppData.
- **Pick Your Screen:** choose which monitor the game opens on.
- **Shaders:** build them before you play, or clear them if graphics look wrong.
- **Skip the Intro and Start Screen:** straight into the game. Skipping the start screen is Windows only.
- **Updates:** an Update button shows up when there's a new launcher. Nothing installs without a click.
- **Themes:** Day, Night and New Year's.
- **Light on Your PC:** all animation stops while the game runs.

| Night | New Year's |
| --- | --- |
| ![Night theme](docs/launcher-night.png) | ![New Year's theme](docs/launcher-party.png) |

## Guides

| Page | What's in It |
| --- | --- |
| [Quick Start](docs/quick-start.md) | A tour of the launcher, from first Play to players and backups |
| [Install and Update](docs/install.md) | What you need, setting it up, updating, and where files go |
| [Mods and Multiplayer](docs/mods.md) | Setting up Kerosene and Menyoo, and playing together |
| [Troubleshooting](docs/troubleshooting.md) | Fixes for messages, stutter, sound and controllers |
| [FAQ](docs/faq.md) | Short answers about saves, safety and the launcher |
| [Changelog](docs/changelog.md) | What changed in each version |
| [Development](docs/development.md) | How the launcher is built and tested |

## About

This is my own personal project. It isn't an official part of CNF, and it isn't affiliated with or endorsed by the CNF
developer, or by the game's developer or publisher. All trademarks belong to their owners.

### Credits

- **CNF** is made by its developer, who goes by cnf. The setting names and descriptions are based on CNF's own menu.
- **Keyboard and Mouse** is [TrueKeys](https://github.com/FiveNine/truekeys) by FiveNine, under GPL-3.0. Its code is in
  [`keyboard/truekeys`](keyboard/truekeys), with its own [credits](keyboard/truekeys/THIRD-PARTY.md).
- **[Kerosene](https://github.com/ACDevkit/Kerosene)** by ACDevkit and **[ViceHook](https://github.com/0x000NULL/vicehook)** by
  0x000NULL are under the MIT license. They aren't included here. The launcher downloads them from Kerosene's releases when you
  click Install.
- **[Menyoo DX12](https://github.com/joeplenty/menyoo-dx12)** by joeplenty is under the MIT license. It isn't included either. The
  launcher downloads it from its own releases.

The launcher's code is licensed under GPL-3.0-or-later. See [LICENSE](LICENSE). TrueKeys is under version 3 only, so the
Windows launcher, which has it inside, is under version 3 as a whole.
