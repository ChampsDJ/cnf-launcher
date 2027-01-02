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
| **Proton could not be set up** (Linux) | See `logs/launcher-proton.txt`. It's often a lost connection or a full disk. |
| **players.json: ...** | The player list is damaged. Close the launcher and move `players\players.json` somewhere safe. The launcher then starts a new list with the saves in `data` as Player 1. The other players' files stay in `players`. |
| **Both ... and ... are there** | The same player's files are in `data` and `players`. Nothing was changed. Move one copy somewhere safe, then try again. |

## In the Game

- **The First Start Takes Forever:** let it finish. CNF converts about 815 MB of audio and builds shaders.
- **Stutter Every Few Seconds (NVIDIA):** give `cnf.exe` a bigger shader heap in NVIDIA Profile Inspector. If it
  doesn't stutter, leave it alone.
- **Low FPS:** see [If You Need More FPS](quick-start.md#if-you-need-more-fps).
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

## Still Stuck?

Open **Game > Logs**. The newest log says what happened, and there's a `.dmp` file if CNF crashed. Problems with the
game itself are for CNF's developer. For launcher problems, open an [issue](https://github.com/ChampsDJ/cnf-launcher/issues).
