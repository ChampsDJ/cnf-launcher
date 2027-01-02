# Mods and Multiplayer

[Home](../README.md) · [Quick Start](quick-start.md) · [Troubleshooting](troubleshooting.md)

Everything here is set up in the launcher's **Mods** tab, on Windows and Linux.

| Part | What It Does |
| --- | --- |
| **[Kerosene](#kerosene)** | A menu for story mode: vehicles, weapons, teleport, weather, outfits and more |
| **[Multiplayer](#multiplayer)** | Play together with Menyoo, each on your own PC. Needs Kerosene |
| **[Other Mods](#other-mods)** | Anything that ends in `.asi` |

## Kerosene

### Set It Up

1. Close the game, and open the **Mods** tab.
2. Click **Install** next to Kerosene. Your saves are backed up first, and **Load Mods** turns on.
3. Press **Play** and load your game.
4. Press <kbd>F7</kbd> to open its menu, or <kbd>RB</kbd>+<kbd>Left</kbd> (R1+Left) on a controller.

### Use Its Menu

| Press | For | On a Controller |
| --- | --- | --- |
| <kbd>F7</kbd> | Open or close | <kbd>RB</kbd>+<kbd>Left</kbd> (R1+Left) |
| Arrow keys | Move, or change a value | D-Pad |
| <kbd>Enter</kbd> | Select | <kbd>A</kbd> (Cross) |
| <kbd>Backspace</kbd> | Back | <kbd>B</kbd> (Circle) |
| <kbd>/</kbd> | Search everything | |

- **Other Keys It Uses:** <kbd>F5</kbd>, <kbd>F8</kbd>, <kbd>F9</kbd> and <kbd>Home</kbd>. Change them in its menu, under
  **Settings > Hotkeys**.
- **Before You Try Big Changes:** make a backup on the **Game** tab. **Restore** puts it back.
- **Everything It Can Do:** see [Kerosene's page](https://github.com/ACDevkit/Kerosene).

### Update or Remove It

The **Mods** tab shows **Update** when there's a new version. **Remove** keeps Kerosene's settings, and turns Menyoo off.

## Multiplayer

[Menyoo](https://github.com/joeplenty/menyoo-dx12) lets you play together in the same home or over the internet. It isn't split
screen.

> **Menyoo needs Kerosene.** It only works while Kerosene is installed and **Load Mods** is on.

### What Every Player Needs

- Their own PC, with their own game files and CNF
- This launcher, with Kerosene and Menyoo installed
- The same version of Menyoo. The **Mods** tab shows it

### Set It Up

Do this on every PC:

1. Install [Kerosene](#kerosene).
2. Click **Install** next to Menyoo in the **Mods** tab.
3. Press **Play**, and load your game until you can walk around.
4. Press <kbd>F12</kbd> to open Menyoo's menu, or <kbd>RB</kbd>+<kbd>Down</kbd> (R1+Down) on a controller. Open **Online**.
5. On Windows, you're asked whether CNF may use your network. Allow it on **private networks**. If you can't see the question, press
   <kbd>Alt</kbd>+<kbd>Tab</kbd>.

### Start a Session

One player hosts. In Menyoo's **Online** page, pick one:

| Choice | For |
| --- | --- |
| **Host Story Co-Op** | The story together, with the host's missions. **Story Party Size** sets 2 or 4 players |
| **Host Free Roam** | The open world, for up to 8 players. Change that in **Session Options** |

Sessions are private unless you turn on **Public Lobby** in **Session Options**. A private session still shows up for others on
your own network.

### Join a Session

- **In the Same Home:** open **Public & LAN Lobbies** and pick the host. It shows up after a few seconds.
- **Over the Internet:** the host picks **Copy Invite Code** and sends you the code. Pick **Join by Code** and enter it.

To stop, pick **Leave Session**.

### Once You're Together

- **Players & Teleport** brings you to a friend.
- To ride along, walk up to a friend's car and press your usual key for getting in.
- Menyoo syncs players, cars, traffic, missions, time and weather. Money, weapons and wanted level stay your own.

### Good to Know

- **It's Still Being Worked On:** people report players or cars that are out of step, and some crashes. Back up your saves first.
- **Play With People You Trust:** others in a session may see your internet address. Codes go through servers that are run for
  Menyoo, not by this launcher.
- **Virus Scanners:** some have flagged Menyoo's full version. The launcher installs the smaller online one. If your scanner blocks
  it, don't turn the scanner off for it. Leave Menyoo out, or ask on its page.

### If It Doesn't Work

| Problem | Try This |
| --- | --- |
| **<kbd>F12</kbd> Does Nothing** | Kerosene has to be installed, and **Load Mods** and Menyoo's own switch have to be on. Then start the game again. |
| **Install Is Gray** | Install Kerosene first. |
| **The Host Isn't in the List** | Both PCs have to be on the same network. In Windows, your network has to be set to **Private**, and CNF has to be allowed through the firewall on both PCs. On Linux, a firewall has to let CNF through too. Then pick **Scan / Refresh Lobbies**. |
| **The Code Doesn't Work** | Check that both have the same version of Menyoo, and that the host is still in the session. |
| **The Game Crashes** | Turn Menyoo off in the **Mods** tab, and see whether it still does. |

## Other Mods

1. In the **Mods** tab, click **Open Folder** next to **Mods Folder**.
2. Put the mod's `.asi` file there. It needs Kerosene, which brings what loads it.
3. Open the **Mods** tab again. Each mod has its own switch.

To play without any mods, turn off **Load Mods**. Nothing is deleted. Only use mods you trust, as a mod can do anything a program can.
