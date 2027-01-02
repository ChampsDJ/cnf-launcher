# TrueKeys in CNF Launcher

[TrueKeys](https://github.com/FiveNine/truekeys) by FiveNine, version 0.6.2, commit `4393c80`, under the GNU GPL version 3 only. See
[LICENSE](LICENSE). What it carries from others is in [THIRD-PARTY.md](THIRD-PARTY.md).

It turns the keyboard and the mouse into the game's own actions. The add-on in [`keyboard/addon`](../addon) loads it into the game that
CNF runs. The player's keys are in `truekeys.ini`, in the `keyboard` folder next to the launcher.

## Changes

This copy comes from Darner, another launcher for the same game, which changed it first. Those changes are marked with "Darner" in the
code:

- It is linked into a program instead of being a library of its own. Windows' functions come from Windows.
- `crates/host/src/darner.rs` says where its files are and where its log goes.
- `hooks.rs`, `lib.rs`: a button that is pressed for the player counts as the controller's.
- `crates/host/src/os.rs`: the pointer is right on screens wider than 16:9.
- `device.rs`: a mouse that lies still no longer keeps a controller waiting.
- `lib.rs`: a few lines about the device in use are always logged.
- `glyphs.rs`: the button pictures follow the kind of controller.
- The development keys F8 and F11 do nothing.

The icons in `assets/input_icons_truekeys.gfx` are made by
`python tools/build_icon_library.py --keycaps assets/keycaps --kenney assets/kenney --out <folder>`. No game files are in here.
