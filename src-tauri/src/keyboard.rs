//! Keyboard and Mouse: TrueKeys, in an add-on that the launcher carries in itself (its source is in keyboard/). cnf loads it in the
//! place of XINPUT1_4.dll, the library it reads controllers with; the add-on passes controllers on to Windows' own, or Wine's.
use crate::{keys, os};
use std::path::{Path, PathBuf};

const ADDON: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/keyboard.dll"));
/// In every version of the add-on, and in no other file.
const MARK: &[u8] = b"cnf-launcher keyboard add-on";
/// What the add-on says, in logs\.
const SAID: &str = "launcher-keyboard.txt";
/// As cnf asks for it.
const NAME: &str = "XINPUT1_4.dll";

/// The files cnf would take for that library. (On Linux there can be more than one, as names there differ by their capitals too, which
/// Wine doesn't mind.)
fn beside(root: &Path) -> Vec<PathBuf> {
    let all = std::fs::read_dir(root.join("bin")).into_iter().flatten().flatten();
    all.filter(|e| e.file_name().eq_ignore_ascii_case(NAME)).map(|e| e.path()).collect()
}

/// ViceHook's own loader, which Kerosene's installer puts where the add-on goes, is moved aside: the add-on loads mods too. Whether it
/// was there.
pub fn take_over(root: &Path) -> Result<bool, String> {
    let its: Vec<u8> = "ViceHookLoader.log".encode_utf16().flat_map(u16::to_le_bytes).collect();
    let mut any = false;
    for at in beside(root) {
        if !std::fs::read(&at).is_ok_and(|b| b.windows(its.len()).any(|w| w == its)) {
            continue;
        }
        let aside = at.with_extension("dll.vicehook");
        let _ = std::fs::remove_file(&aside);
        crate::ini::rename(&at, &aside).map_err(|e| format!("Mods: {}: {e}", at.display()))?;
        any = true;
    }
    Ok(any)
}

/// Puts the add-on beside cnf.exe, or takes it away. Another program's file of that name is left alone. What cnf is then given in its
/// environment for Keyboard and Mouse: the folder with the keys.
pub fn place(root: &Path, logs: &Path, wanted: bool, keyboard: bool) -> Result<Option<PathBuf>, String> {
    let at = root.join("bin").join(NAME);
    let _ = std::fs::remove_file(logs.join(SAID));
    let _ = std::fs::remove_file(logs.join(os::CLOSE));
    let failed = |e: std::io::Error| format!("Keyboard and Mouse: {}: {e}", at.display());
    for file in beside(root) {
        let there = std::fs::read(&file).map_err(|e| format!("{}: {e}", file.display()))?;
        let ours = there.windows(MARK.len()).any(|w| w == MARK);
        if !ours && wanted {
            return Err(format!("{} is another program's. Move it away, or turn off Keyboard and Mouse, Skip Start Screen Button and Load Mods.", file.display()));
        }
        if ours && !(wanted && file == at && there == ADDON) {
            std::fs::remove_file(&file).map_err(failed)?;
        }
    }
    if !wanted {
        return Ok(None);
    }
    if !at.exists() {
        // (Through a second file: half of one would not be known as the launcher's own.)
        let part = at.with_extension("dll.launcher-part");
        std::fs::write(&part, ADDON).and_then(|_| crate::ini::rename(&part, &at)).inspect_err(|_| drop(std::fs::remove_file(&part))).map_err(failed)?;
    }
    if !keyboard {
        return Ok(None);
    }
    Ok(keys::file(root)?.parent().map(Path::to_owned))
}

/// After the game: what was off though it was wanted, and why.
pub fn trouble(logs: &Path, keyboard: bool, mods: bool) -> Option<String> {
    let said = std::fs::read_to_string(logs.join(SAID)).ok();
    if mods && !said.as_ref().is_some_and(|s| s.contains("Mods: on")) {
        return Some("The mods did not load. Logs has the reason, in launcher-keyboard.txt.".into());
    }
    if !keyboard {
        return None;
    }
    let Some(said) = said else { return Some("Keyboard and Mouse did not start.".into()) };
    let why = said.lines().find_map(|l| l.split_once("Keyboard and mouse: ").map(|(_, s)| s.to_owned()));
    match why.as_deref() {
        Some("on") => None,
        Some(off) => Some(format!("Keyboard and Mouse was {off}.")),
        None => Some("Keyboard and Mouse did not start.".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_comes_and_goes_and_others_stay() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-keyboard-{}", std::process::id()));
        let (at, logs, own) = (t.join("bin/XINPUT1_4.dll"), t.join("logs"), t.join("keyboard/truekeys.ini"));
        std::fs::create_dir_all(t.join("bin")).unwrap();
        std::fs::create_dir_all(&logs).unwrap();
        assert_eq!(place(&t, &logs, false, false).unwrap(), None);
        assert!(!own.exists());
        // For the start screen alone it is there without keys.
        assert_eq!(place(&t, &logs, true, false).unwrap(), None);
        assert!(at.exists() && !own.exists());
        assert_eq!(place(&t, &logs, true, true).unwrap(), Some(t.join("keyboard")));
        assert!(std::fs::read(&at).unwrap() == ADDON && std::fs::read_to_string(&own).unwrap() == keys::USUAL);
        // An older one of ours is replaced, and the player's keys stay.
        std::fs::write(&at, [b"older ", MARK].concat()).unwrap();
        std::fs::write(&own, "mine").unwrap();
        place(&t, &logs, true, true).unwrap();
        assert!(std::fs::read(&at).unwrap() == ADDON && std::fs::read_to_string(&own).unwrap() == "mine");
        place(&t, &logs, false, false).unwrap();
        assert!(!at.exists() && own.exists());
        std::fs::write(&at, "other").unwrap();
        assert!(place(&t, &logs, true, true).is_err());
        place(&t, &logs, false, false).unwrap();
        assert_eq!(std::fs::read(&at).unwrap(), b"other");
        // ViceHook's loader is moved aside, and nothing else is.
        assert!(!take_over(&t).unwrap() && at.exists());
        std::fs::write(&at, "xViceHookLoader.log".encode_utf16().flat_map(u16::to_le_bytes).collect::<Vec<u8>>()).unwrap();
        assert!(take_over(&t).unwrap() && !at.exists() && !take_over(&t).unwrap());
        // So is the one Kerosene's installer for Linux writes in small letters; and another program's of that name is not overlooked.
        let small = t.join("bin/xinput1_4.dll");
        std::fs::write(&small, "xViceHookLoader.log".encode_utf16().flat_map(u16::to_le_bytes).collect::<Vec<u8>>()).unwrap();
        assert!(take_over(&t).unwrap() && !small.exists());
        std::fs::write(&small, "other").unwrap();
        assert!(place(&t, &logs, true, false).is_err());
        std::fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn why_it_was_off_is_told() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-keyboard-said-{}", std::process::id()));
        std::fs::create_dir_all(&t).unwrap();
        assert!(trouble(&t, true, false).is_some() && trouble(&t, false, true).is_some() && trouble(&t, false, false).is_none());
        for (said, off) in [("  0.000 Keyboard and mouse: on\n  8.1 more", false), ("  0.000 Keyboard and mouse: off, this is another version", true), ("  0.000 TrueKeys", true)] {
            std::fs::write(t.join(SAID), said).unwrap();
            assert_eq!(trouble(&t, true, false).is_some(), off, "{said}");
            assert!(trouble(&t, false, false).is_none() && trouble(&t, true, true).is_some());
        }
        std::fs::write(t.join(SAID), "0 Keyboard and mouse: on\n0 Mods: on").unwrap();
        assert_eq!(trouble(&t, true, true), None);
        std::fs::remove_dir_all(&t).unwrap();
    }
}
