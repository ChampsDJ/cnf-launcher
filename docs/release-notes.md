![CNF Launcher: Every Setting. Every Player. One Launcher.](https://raw.githubusercontent.com/ChampsDJ/cnf-launcher/main/docs/banner.png)

**[Quick Start](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/quick-start.md)** · **[Install](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/install.md)** · **[Troubleshooting](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/troubleshooting.md)** · **[FAQ](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/faq.md)** · **[Development](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/development.md)**

## New in 1.2

- **Restore Your Saves:** pick any backup on the **Game** tab and put it back. Your current saves are backed up first.
- **Automatic Backups:** your saves are backed up when you press **Play**, if they changed. The newest 10 of each player are kept.
- **Play Time:** see how long each player has played, on the **Game** tab.
- **Photos:** one button opens the photos you saved on the phone in the game.
- **Menyoo:** online co-op, each on your own PC. Install it on the **Mods** tab, next to Kerosene, which it needs, and press **F12** in the
  game. It's new, and hasn't been tried much between two PCs yet.
  [Mods and Multiplayer](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/mods.md) shows how.
- **Linux Catches Up:** Keyboard and Mouse, Mods and Skip Start Screen Button now work on Linux too. Prepare Shaders starts and closes the
  game by itself there.

## Fixed

- **Going to Sleep on Linux:** the PC no longer goes to sleep while you play with a controller.
- **Reset All Keys:** using it twice in a row no longer loses the copy of your own keys.
- **Stuck Options:** an option that was in `launcher.ini` twice can be turned off again.

Coming from an earlier version? Click **Update** in the launcher. Your players, saves and settings stay.

## Thank You

Keyboard and Mouse is [TrueKeys](https://github.com/FiveNine/truekeys) by FiveNine. [Kerosene](https://github.com/ACDevkit/Kerosene)
is by ACDevkit, and runs on [ViceHook](https://github.com/0x000NULL/vicehook) by 0x000NULL.
[Menyoo DX12](https://github.com/joeplenty/menyoo-dx12) is by joeplenty.

## Get Started

1. Get the official CNF 2.0 build from the CNF **Announcements** channel on the [modding Fluxer server](https://fluxer.com/invite/MuJHg9H3).
2. Download the launcher for your system from **Assets** below, and put it in your CNF folder:

| System | File | What to Do |
| --- | --- | --- |
| **Windows** | `cnf-launcher.exe` | Open it, pick your game, and press **Play** |
| **Linux** | `cnf-launcher-linux-x64.tar.gz` | Install [WebKitGTK 4.1](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/install.md#linux), extract the file next to `proton.sh`, and run `./cnf-launcher` |

> **Bring Your Own Game Files.** CNF and the game aren't included. You need your own game files, from a copy of the game that you own.

Both downloads are for x64 PCs. The Windows file isn't signed, so Windows may warn about it. You can [check that it came from here](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/faq.md#is-my-download-the-real-one).

This is my own personal project. It isn't an official part of CNF, and it isn't affiliated with the CNF developer, or with the game's developer or publisher.
