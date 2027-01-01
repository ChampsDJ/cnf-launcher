# FAQ

[Home](../README.md) · [Quick Start](quick-start.md) · [Troubleshooting](troubleshooting.md)

| Topic | Questions |
| --- | --- |
| **[The Launcher](#the-launcher)** | [Official?](#is-it-official) · [Safe Download?](#is-my-download-the-real-one) · [Updates?](#how-do-i-update-it) · [Online?](#does-it-go-online) · [Linux?](#does-it-run-on-linux) |
| **[CNF and the Game](#cnf-and-the-game)** | [Where's CNF?](#where-do-i-get-cnf) · [Safe?](#is-cnf-safe) · [Changed Files?](#does-the-launcher-change-my-files) |
| **[Saves and Players](#saves-and-players)** | [Older Saves?](#can-i-bring-over-older-saves) · [What's Shared?](#what-do-players-share) |
| **[Performance and Hardware](#performance-and-hardware)** | [Slower?](#does-it-slow-the-game-down) · [Upscalers?](#which-upscaler-will-i-get) · [Controllers?](#which-controllers-work) · [Disk Space?](#how-much-space-does-it-use) |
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

**Only to GitHub, for updates.** It looks for a new version when it opens. To stop that, turn off **Game > Updates > Check
for Launcher Updates**. There's no account and no tracking.

#### Does It Run on Linux?

**Yes, as a pre-release.** It has its own download and its own updates. See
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
- **Skip Intro Video:** only changes the running game's memory. It's off until you turn it on.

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

**No.** It never worked reliably, so it was taken out.
