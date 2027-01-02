![CNF Launcher: Every Setting. Every Player. One Launcher.](https://raw.githubusercontent.com/ChampsDJ/cnf-launcher/main/docs/banner.png)

**[Quick Start](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/quick-start.md)** · **[Install](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/install.md)** · **[Troubleshooting](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/troubleshooting.md)** · **[FAQ](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/faq.md)** · **[Development](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/development.md)**

## New in 1.0.1

**Pick your game's folder, not its `.exe`.** The launcher finds the right file inside, and tells you what's missing if it can't.
A game you've already picked keeps working.

Coming from 1.0? Click **Update** in the launcher. Your players, saves and settings stay.

## Starting From Zero

On the morning of January 1, 2027, CNF 2.0 came out and this launcher didn't exist. By the end of the day it was 1.0. Best New Year's Day ever.

It began as one small window with a few settings and a Play button. More than a dozen builds later, it has every tab, three themes, its own art deco skyline, and a player for everyone who shares the PC.

## What's in It

- **Settings:** 126 CNF settings in tabs, with search, undo and reset
- **Console Presets:** Series S, Series X and PS5 Pro
- **Players:** everyone has their own saves and settings on the same PC
- **Saves:** one-click backups that are complete or not there at all
- **All in One Folder:** CNF's saves, settings and caches stay next to the launcher
- **Built-In Updates:** an Update button shows up when there's a new version, and nothing installs without a click
- **Skip Intro Video:** straight to the start screen
- **Themes:** Day, Night and New Year's, with a ball drop and fireworks
- **Light on Your PC:** every animation stops while the game runs

## Tested Hard

A full code review came before this release, and its fixes are in here. GitHub then built this exact file from the source and had to pass all of this before it could publish:

| Test | What It Proves |
| --- | --- |
| **848 checks in the real window** | The launcher is opened and clicked through, not just its code |
| **631 setting values** | Each one is set by its own control and read back from the file |
| **9 window sizes in 3 themes** | Nothing is cut off, from small laptops to ultrawide |
| **400 rapid changes in a row** | Fast clicking loses nothing |
| **Players switched back and forth** | Everyone's saves stay their own |
| **Damaged files and interrupted switches** | Nothing is overwritten, and you're told what's wrong |
| **A full update, and a bad one** | The launcher replaces itself and reopens, and refuses a download that doesn't match |
| **19 code tests** | Settings files, finding the game, players, backups, updates and the folder link |

Running the real game isn't part of GitHub's tests, because its files can't be shared. That part was done by hand with 1.0. 1.0.1 only changes how you pick the game.

## Get Started

1. Get the official CNF 2.0 build from the CNF **Announcements** channel on the [modding Fluxer server](https://fluxer.com/invite/MuJHg9H3).
2. Put `cnf-launcher.exe` in your CNF folder, next to `launch.cmd`.
3. Open it, pick your game, and press **Play**.

> **Bring Your Own Game Files.** CNF and the game aren't included. You need your own game files, from a copy of the game that you own.

This download is for Windows x64. Linux has its own [release](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/install.md#linux). The file isn't signed, so Windows may warn about it. You can [check that it came from here](https://github.com/ChampsDJ/cnf-launcher/blob/main/docs/faq.md#is-my-download-the-real-one).

This is my own personal project. It isn't an official part of CNF, and it isn't affiliated with the CNF developer, or with the game's developer or publisher.
