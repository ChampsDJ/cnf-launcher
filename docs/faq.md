# FAQ

[Home](../README.md) · [Quick Start](quick-start.md) · [Troubleshooting](troubleshooting.md)

| Topic | Questions |
| --- | --- |
| **[The Launcher](#the-launcher)** | [Official?](#is-it-official) · [Safe Download?](#is-my-download-the-real-one) · [Updates?](#how-do-i-update-it) · [Online?](#does-it-go-online) · [Multiplayer?](#can-we-play-together) · [Linux?](#does-it-run-on-linux) |
| **[CNF and the Game](#cnf-and-the-game)** | [Where's CNF?](#where-do-i-get-cnf) · [Safe?](#is-cnf-safe) · [Changed Files?](#does-the-launcher-change-my-files) · [Mods?](#are-mods-safe) |
| **[Saves and Players](#saves-and-players)** | [Older Saves?](#can-i-bring-over-older-saves) · [What's Shared?](#what-do-players-share) |
| **[Performance and Hardware](#performance-and-hardware)** | [Slower?](#does-it-slow-the-game-down) · [Upscalers?](#which-upscaler-will-i-get) · [Controllers?](#which-controllers-work) · [Keyboard?](#can-i-play-with-a-keyboard-and-mouse) · [Disk Space?](#how-much-space-does-it-use) |
| **[Missing Options](#missing-options)** | [MFG Unlocker?](#where-are-mfg-unlocker-and-stutter-fix) · [Start Screen?](#can-it-skip-the-start-screen-button) |

---

## The Launcher

#### Is It Official?

**No.** It's my own personal project. It starts CNF and edits its settings.

#### Is My Download the Real One?

GitHub builds and tests every release from the source in this repo.

- **Quick check:** compare the file's SHA-256 with the one on its release page.
- **Full check:** run this with the [GitHub CLI](https://cli.github.com).

```powershell
gh attestation verify cnf-launcher.exe --repo ChampsDJ/cnf-launcher
```

#### How Do I Update It?

**Click Update when it shows up at the top.** The launcher downloads the new version, checks it, and reopens. Your saves,
settings and players stay as they are.

Nothing installs without a click. To look for one yourself, go to **Game > This Launcher > Check Now**.

#### Does It Go Online?

**Only to GitHub.** It looks for a new version when it opens, and for a new Kerosene or Menyoo when you open the **Mods** tab with
them installed. To stop that, turn off **Game > Updates > Check for Launcher Updates**. It also goes there when you click Update,
Install or Release Notes. There's no account and no tracking.

Kerosene goes online by itself while you play. It asks GitHub and its own website for updates and a list of known bad files.

Menyoo goes online when you open its **Online** page. Sessions with a code go through servers that are run for Menyoo. Players who
connect directly can see each other's internet address.

#### Can We Play Together?

**Yes, with Menyoo, on Windows.** Each player needs their own PC, game files and CNF, and Menyoo needs Kerosene. See
[Multiplayer](mods.md#multiplayer).

#### Does It Run on Linux?

**Yes.** Every release has a file for Windows and one for Linux, and the launcher always updates to the right one. See
[Linux](install.md#linux).

---

## CNF and the Game

#### Where Do I Get CNF?

From the **Announcements** channel on the [modding Fluxer server](https://fluxer.com/invite/MuJHg9H3). It isn't included here.

#### Is CNF Safe?

**I can't promise that.** It's a separate program, and its source is closed for now. Get the official build, and scan it
before you run it.

#### Does the Launcher Change My Files?

- **Game files:** never.
- **CNF's settings file:** yes, that's how it changes settings.
- **Skip Intro Video, Keyboard and Mouse, Skip Start Screen Button:** only change the running game's memory. They're off
  until you turn them on.
- **CNF's `bin` folder:** the last two and Mods put one small file there, `XINPUT1_4.dll`. It's taken away when they're all off.

#### Are Mods Safe?

**Only use mods you trust.** A mod can do anything a program can. The launcher downloads Kerosene and Menyoo from their own GitHub
pages and checks the files, but it doesn't check other mods. Your saves are backed up before either is installed. See [Mods and
Multiplayer](mods.md).

---

## Saves and Players

#### Can I Bring Over Older Saves?

**Yes.** Back up first.

| From | How |
| --- | --- |
| **PengVIn** | In the game, press <kbd>F11</kbd> and go to **System > Import saves** |
| **Vodka** | Run [`tools/vodka2cnf.py`](../tools/vodka2cnf.py). It makes CNF copies and leaves the originals alone. It needs Python |

#### What Do Players Share?

| Shared | Separate |
| --- | --- |
| The game and the caches | Saves and settings |

---

## Performance and Hardware

#### Does It Slow the Game Down?

**No.** All animation stops while the game runs. It used 0% of the GPU when that was tested on Windows.

#### Which Upscaler Will I Get?

| Graphics Card | Upscaler | Frame Generation |
| --- | --- | --- |
| **NVIDIA** | DLSS | DLSS or FSR |
| **Everything Else** | FSR | FSR |

#### Which Controllers Work?

XInput, DualShock 4 and DualSense, over USB or Bluetooth.

#### Can I Play With a Keyboard and Mouse?

**Yes, on Windows.** Turn on **Controls > Keyboard and Mouse**. You can change every key there. See
[Keyboard and Mouse](quick-start.md#keyboard-and-mouse).

#### How Much Space Does It Use?

| Cache | Grows Up To |
| --- | --- |
| Textures | 18 GB |
| Other game data | 10 GB |

You can change both on the **Advanced** tab.

---

## Missing Options

#### Where Are MFG Unlocker and Stutter Fix?

They're Windows extras that need other people's files, which aren't part of this project. They show up once those files are
in the `tools` folder: `mfg\MFGUnlocker.dll` and `darner.exe`.

#### Can It Skip the Start Screen Button?

**Yes, on Windows.** Turn on **Game > Starting the Game > Skip Start Screen Button**. It presses the button once the game is the
window in front.
