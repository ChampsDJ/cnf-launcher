# Troubleshooting

[Home](../README.md) · [FAQ](faq.md)

## The Launcher Says

| Message | What to Do |
| --- | --- |
| **Find the Game** (on the big button) | Click it and pick your game's folder, the one with `game_scarlett_master.exe` in it. |
| **game_scarlett_master.exe is not in that folder** | Pick the folder that file is in, not one above or inside it. |
| **shaders.rpf is missing** | The game's files aren't all there. Copy the rest of the game into that folder. |
| **... is not linked to ...** | CNF already had its own folder, or the link leads to another one. See [Install](install.md#install). |
| **The folder link ... leads nowhere** | You probably moved your CNF folder. See [The Folder Link](install.md#the-folder-link). |
| **CNF is already running** | Close the game. If you can't see it, end `cnf.exe` in Task Manager. |
| **Close the game first** | You can't switch players or back up saves while it runs. |
| **GitHub could not be reached** | You're offline, or GitHub is busy. Try **Check Now** again later. |
| **The launcher could not be replaced** | The folder can't be written to, or a virus scanner is holding the file. Nothing was changed. |
| **Keyboard and Mouse did not start,** or **The mods did not load** | `logs/launcher-keyboard.txt` says why. Most often CNF was updated, and needs a new launcher version. The game still runs without them. |
| **This Kerosene isn't the file...** or **The download isn't the file GitHub describes** | The download went wrong. Nothing was changed. Try again later. |
| **Proton could not be set up** (Linux) | See `logs/launcher-proton.txt`. It's often a lost connection or a full disk. |
| **players.json: ...** | The player list is damaged. Close the launcher and move `players\players.json` somewhere safe. The launcher then starts a new list with the saves in `data` as Player 1. The other players' files stay in `players`. |
| **Both ... and ... are there** | The same player's files are in `data` and `players`. Nothing was changed. Move one copy somewhere safe, then try again. |

## In the Game

- **The First Start Takes Forever:** let it finish. CNF converts about 815 MB of audio and builds shaders.
- **Stutter Every Few Seconds (NVIDIA):** give `cnf.exe` a bigger shader heap in NVIDIA Profile Inspector. If it
  doesn't stutter, leave it alone.
- **Low FPS:** see [If You Need More FPS](quick-start.md#if-you-need-more-fps).
- **The Game Opens on the Wrong Monitor:** pick the right one under **Display > Screen**.
- **The Start Screen Isn't Skipped:** click the game's window. The button is only pressed while the game is in front.
- **A Virus Scanner Blocks kerosene.gg:** that's Kerosene's own website, where it gets its list of known bad files. Kerosene works
  without it.
- **Menyoo Doesn't Open:** it needs Kerosene installed, **Load Mods** on and its own switch on. <kbd>F12</kbd> opens it.
- **Friends Can't Join in Menyoo:** everyone should have the same version of Menyoo. In Windows' firewall settings, CNF has to be allowed
  on private networks. Your home network has to be set to private too.
- **The Game Crashes With Mods:** turn off **Mods > Load Mods**. If it runs then, turn the mods off one at a time.
- **No Sound After Plugging in a Controller:** Windows may have switched to the controller. Pick your speakers again in
  Windows' sound settings.
- **No Haptics on a DualSense:** haptics need USB. Over Bluetooth, the controller rumbles instead. To get rumble on
  USB too, set **Haptics Strength** to 0.
- **Wrong Button Icons, or Double Rumble:** close programs that make a DualShock or DualSense act as an XInput pad. CNF
  doesn't need them.
- **The Intro Video Plays Again After a CNF Update:** the skip only works with the build it was made for
  (`ee424ca0e9`). It needs a new launcher version.
- **The Game Won't Start with MFG Unlocker On:** turn it off under **Display > Frame Generation** and try again.

## On Linux

- **The Launcher Doesn't Open:** run `./cnf-launcher` in a terminal to see why. Usually WebKitGTK 4.1 is missing. See
  [Linux](install.md#linux).
- **An Empty Window:** try `WEBKIT_DISABLE_DMABUF_RENDERER=1 ./cnf-launcher`. With an NVIDIA driver, the launcher already
  does this by itself.
- **The Intro Video Still Plays:** `logs/launcher-intro.txt` says why it couldn't be skipped.

- **The Game Opens on the Wrong Monitor:** picking one under **Display > Screen** needs `xrandr`. If the list only says Main Display,
  install it: `x11-xserver-utils` on Ubuntu, `xrandr` on Fedora, `xorg-xrandr` on Arch.

## Still Stuck?

Open **Game > Logs**. The newest log says what happened, and there's a `.dmp` file if CNF crashed. Problems with the
game itself are for CNF's developer. For launcher problems, open an [issue](https://github.com/ChampsDJ/cnf-launcher/issues).
