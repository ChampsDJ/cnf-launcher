//! The keys of Keyboard and Mouse, as the launcher's list has them, and how one is changed. After Darner's own list
//! (darner-input, truekeys/rows.rs).
//!
//! A key has a line in nearly every section of truekeys.ini (on foot, at the wheel, in menus), and other lines press it by its name. So
//! a key is not moved alone: the two keys trade places in the whole file, and what each of them did, the other does. Nothing is lost by
//! that, and doing it again undoes it.
use serde_json::{Value, json};
use std::path::{Path, PathBuf};

/// The usual keys, which are Darner's.
pub const USUAL: &str = include_str!("../../keyboard/truekeys/config/truekeys.ini");

/// The player's keys. Made if it isn't there.
pub fn file(root: &Path) -> Result<PathBuf, String> {
    let file = root.join("keyboard").join("truekeys.ini");
    if !file.exists() {
        crate::ini::write(&file, USUAL)?;
    }
    Ok(file)
}

/// The usual keys again. What there was is kept beside them.
pub fn reset(root: &Path) -> Result<(), String> {
    let file = file(root)?;
    // (They are there already: else the player's own, kept by the last reset, would be lost.)
    if crate::ini::read(&file).is_ok_and(|t| t == USUAL) {
        return Ok(());
    }
    let old = file.with_file_name("truekeys-old.ini");
    std::fs::copy(&file, &old).map_err(|e| format!("{}: {e}", old.display()))?;
    crate::ini::write(&file, USUAL)
}

/// The list: a row's name, its words, and what tells its key: a section, and a word its line has there.
type Row = (&'static str, &'static str, &'static str, &'static str);
const ROWS: &[(&str, &[Row])] = &[
    ("On Foot", &[
        ("move_up", "Move Forward", "foot", "@LS_UP"),
        ("move_down", "Move Back", "foot", "@LS_DOWN"),
        ("move_left", "Move Left", "foot", "@LS_LEFT"),
        ("move_right", "Move Right", "foot", "@LS_RIGHT"),
        ("sprint", "Sprint", "native", "SPRINT"),
        ("jump", "Jump", "native", "JUMP"),
        ("crouch", "Crouch", "native", "DUCK"),
        ("cover", "Take Cover", "native", "COVER"),
        ("enter", "Enter or Leave a Vehicle", "native", "ENTER"),
        ("interact", "Interact", "common", "key:F22"),
        ("look_behind", "Look Behind", "native", "LOOK_BEHIND"),
        ("focus", "Focus", "native", "SPECIAL_ABILITY"),
    ]),
    ("Weapons", &[
        ("reload", "Reload", "native", "RELOAD"),
        ("wheel", "Weapon Wheel", "native", "OPEN_WHEEL_MENU"),
        ("throw", "Quick Throw", "native", "QUICK_THROW"),
    ]),
    ("Phone and Map", &[
        ("phone", "Phone", "native", "PHONE"),
        ("map", "Map", "native", "MAP"),
    ]),
    ("In Vehicles", &[
        ("headlights", "Headlights", "native", "VEH_HEADLIGHT_NEXT"),
        ("nitrous", "Nitrous", "native", "VEH_CAR_BOOST"),
        ("duck", "Duck", "native", "VEH_DUCK"),
        ("radio_previous", "Previous Radio Station", "vehicle", "tap(350-470):HUD_QUICK_SELECT_AUDIO_SELECTION_PREV"),
        ("radio_next", "Next Radio Station", "vehicle", "tap(350-470):HUD_QUICK_SELECT_AUDIO_SELECTION_NEXT"),
    ]),
    ("Flying", &[
        ("nose_down", "Nose Down", "heli", "@PITCH_DOWN"),
        ("nose_up", "Nose Up", "heli", "@PITCH_UP"),
        ("roll_left", "Roll Left", "heli", "@ROLL_LEFT"),
        ("roll_right", "Roll Right", "heli", "@ROLL_RIGHT"),
    ]),
    ("Controller Buttons", &[
        ("dpad_up", "D-Pad Up", "native", "PHONE_RESPOND"),
        ("dpad_down", "D-Pad Down", "native", "DROP_WEAPON"),
        ("dpad_left", "D-Pad Left", "native", "ITEM_HAND_SWAP"),
        ("dpad_right", "D-Pad Right", "native", "OPEN_PHOTO_MODE"),
        ("stick_up", "Right Stick Up", "common", "@RS_UP"),
        ("stick_down", "Right Stick Down", "common", "@RS_DOWN"),
        ("stick_left", "Right Stick Left", "common", "@RS_LEFT"),
        ("stick_right", "Right Stick Right", "common", "@RS_RIGHT"),
    ]),
];

/// The lines of the file's section about the mouse that the launcher shows.
const MOUSE: [&str; 4] = ["sensitivity", "aim_sensitivity", "vehicle_sensitivity", "invert_y"];

/// TrueKeys' names for keys (its config.rs), with the numbers Windows has for them. Letters, digits and F keys are their own names.
const NAMES: &[(&str, u16)] = &[
    ("Mouse1", 0x01), ("Mouse2", 0x02), ("Mouse3", 0x04), ("Mouse4", 0x05), ("Mouse5", 0x06), ("Backspace", 0x08), ("Tab", 0x09), ("Enter", 0x0D), ("Pause", 0x13),
    ("CapsLock", 0x14), ("Esc", 0x1B), ("Escape", 0x1B), ("Space", 0x20), ("PageUp", 0x21), ("PageDown", 0x22), ("End", 0x23), ("Home", 0x24), ("Left", 0x25),
    ("Up", 0x26), ("Right", 0x27), ("Down", 0x28), ("Insert", 0x2D), ("Delete", 0x2E), ("Num0", 0x60), ("Num1", 0x61), ("Num2", 0x62), ("Num3", 0x63), ("Num4", 0x64),
    ("Num5", 0x65), ("Num6", 0x66), ("Num7", 0x67), ("Num8", 0x68), ("Num9", 0x69), ("NumMul", 0x6A), ("NumAdd", 0x6B), ("NumSub", 0x6D), ("NumDecimal", 0x6E),
    ("NumDiv", 0x6F), ("LShift", 0xA0), ("RShift", 0xA1), ("LCtrl", 0xA2), ("RCtrl", 0xA3), ("LAlt", 0xA4), ("RAlt", 0xA5), ("Semicolon", 0xBA), ("Equals", 0xBB),
    ("Comma", 0xBC), ("Minus", 0xBD), ("Period", 0xBE), ("Slash", 0xBF), ("Grave", 0xC0), ("LBracket", 0xDB), ("Backslash", 0xDC), ("RBracket", 0xDD), ("Quote", 0xDE),
];

fn code(name: &str) -> Option<u16> {
    let name = name.trim();
    if let [b] = name.as_bytes()
        && b.is_ascii_alphanumeric()
    {
        return Some(u16::from(b.to_ascii_uppercase()));
    }
    let f = name.strip_prefix(['F', 'f']).and_then(|n| n.parse::<u16>().ok()).filter(|n| (1..=24).contains(n));
    f.map(|n| 0x6F + n).or_else(|| NAMES.iter().find(|(n, _)| n.eq_ignore_ascii_case(name)).map(|n| n.1))
}

fn name(key: u16) -> Option<String> {
    match key {
        0x30..=0x39 | 0x41..=0x5A => Some(char::from(key as u8).to_string()),
        0x70..=0x87 => Some(format!("F{}", key - 0x6F)),
        _ => NAMES.iter().find(|n| n.1 == key).map(|n| n.0.to_owned()),
    }
}

/// F13 to F24, which no keyboard has: they stand for something inside the file.
fn inner(key: u16) -> bool {
    (0x7C..=0x87).contains(&key)
}

/// A line's section, if it begins one, without what stands behind it (`[aim : -]`).
fn section_of(line: &str) -> Option<String> {
    Some(line.trim().strip_prefix('[')?.split([']', ':']).next().unwrap_or("").trim().to_ascii_lowercase())
}

fn rows() -> impl Iterator<Item = &'static Row> {
    ROWS.iter().flat_map(|(_, rows)| rows.iter())
}

/// The key of a row in this file.
fn key_in(text: &str, row: &str) -> Option<u16> {
    let (_, _, section, word) = rows().find(|r| r.0 == row)?;
    let mut now = String::new();
    for line in text.lines() {
        if let Some(name) = section_of(line) {
            now = name;
        } else if now == *section
            && let Some((key, what)) = line.split('#').next().unwrap_or("").split_once('=')
            && what.split_whitespace().any(|w| w.eq_ignore_ascii_case(word))
            && let Some(key) = code(key).filter(|&key| !inner(key))
        {
            return Some(key);
        }
    }
    None
}

/// `text` with the two keys in each other's place: where a line begins with one, where a line presses one (`key:`), and in the options
/// that name one.
fn traded(text: &str, one: u16, two: u16) -> String {
    // One word in its place, with the blanks around it.
    let put = |word: &str| {
        let other = match code(word) {
            Some(k) if k == one => name(two),
            Some(k) if k == two => name(one),
            _ => None,
        };
        other.map_or_else(|| word.to_owned(), |n| word.replacen(word.trim(), &n, 1))
    };
    let mut section = String::new();
    let mut out = String::with_capacity(text.len() + 64);
    for line in text.split_inclusive('\n') {
        if let Some(name) = section_of(line) {
            section = name;
        }
        let (says, remark) = line.split_at(line.find('#').unwrap_or(line.len()));
        let Some((key, what)) = says.split_once('=').filter(|_| !matches!(section.as_str(), "" | "mouse")) else {
            out.push_str(line);
            continue;
        };
        if section == "options" {
            let names_one = matches!(key.trim().to_ascii_lowercase().as_str(), "aim_key" | "pressure_key");
            out.extend([key, "=", &if names_one { put(what) } else { what.to_owned() }, remark]);
            continue;
        }
        out.push_str(&if section == "groups" { key.to_owned() } else { put(key) });
        out.push('=');
        for word in what.split_inclusive(char::is_whitespace) {
            match word.rfind("key:").map(|at| word.split_at(at + 4)) {
                Some((before, name)) => out.extend([before, &put(name)]),
                None => out.push_str(word),
            }
        }
        out.push_str(remark);
    }
    out
}

/// A line of the section about the mouse.
fn mouse_in<'a>(text: &'a str, what: &str) -> Option<&'a str> {
    let within = text.lines().skip_while(|l| section_of(l).as_deref() != Some("mouse")).skip(1).take_while(|l| section_of(l).is_none());
    within.filter_map(|l| l.split('#').next()?.split_once('=')).find(|(k, _)| k.trim().eq_ignore_ascii_case(what)).map(|(_, v)| v.trim())
}

/// What the page shows.
pub fn list(text: &str) -> Value {
    let row = |&(row, label, ..): &Row| json!({ "row": row, "label": label, "key": key_in(text, row).and_then(name), "usual": key_in(USUAL, row).and_then(name) });
    json!({
        "groups": ROWS.iter().map(|(title, rows)| json!([title, rows.iter().map(row).collect::<Vec<_>>()])).collect::<Vec<_>>(),
        "mouse": MOUSE.iter().map(|&m| (m.to_owned(), json!([mouse_in(text, m).or_else(|| mouse_in(USUAL, m)), mouse_in(USUAL, m)]))).collect::<serde_json::Map<_, _>>(),
        "changed": text.lines().ne(USUAL.lines()),
    })
}

/// The text with another key for a row, and the two keys' names; None: it has that key already.
pub fn changed(text: &str, row: &str, key: u16) -> Result<Option<(String, [String; 2])>, String> {
    let named = name(key).filter(|_| !inner(key)).ok_or("That key can't be used.")?;
    match key {
        0x01 | 0x02 => return Err("The left and right mouse buttons stay as they are. They shoot, aim and click in menus.".into()),
        0x1B => return Err("Esc stays the key for the pause menu.".into()),
        _ => {}
    }
    let now = key_in(text, row).ok_or("This key was changed by hand. Change it in the file.")?;
    if now == key {
        return Ok(None);
    }
    Ok(Some((traded(text, now, key), [name(now).unwrap_or_default(), named])))
}

/// The row's usual key.
pub fn usual(row: &str) -> Option<u16> {
    key_in(USUAL, row)
}

/// The text with another value for a line about the mouse.
pub fn with_mouse(text: &str, what: &str, value: &str) -> Result<String, String> {
    let good = match what {
        "invert_y" => matches!(value, "true" | "false"),
        _ => MOUSE.contains(&what) && value.parse::<f32>().is_ok_and(|v| (0.05..=20.0).contains(&v)),
    };
    if !good {
        return Err(format!("{what} can't be {value}."));
    }
    let end = if text.contains("\r\n") { "\r\n" } else { "\n" };
    let (mut out, mut inside, mut done) = (String::with_capacity(text.len() + 32), false, false);
    for line in text.split_inclusive('\n') {
        if let Some(name) = section_of(line) {
            inside = name == "mouse";
            out.push_str(line);
            if inside && !done && mouse_in(text, what).is_none() {
                if !line.ends_with('\n') {
                    out.push_str(end);
                }
                out.push_str(&format!("{what} = {value}{end}"));
                done = true;
            }
            continue;
        }
        if inside && !done && line.split('#').next().and_then(|l| l.split_once('=')).is_some_and(|(k, _)| k.trim().eq_ignore_ascii_case(what)) {
            out.push_str(&format!("{what} = {value}{end}"));
            done = true;
            continue;
        }
        out.push_str(line);
    }
    if !done {
        if !out.is_empty() && !out.ends_with('\n') {
            out.push_str(end);
        }
        out.push_str(&format!("[mouse]{end}{what} = {value}{end}"));
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    const R: u16 = b'R' as u16;
    const T: u16 = b'T' as u16;

    #[test]
    fn every_row_has_a_key_of_its_own_in_the_usual_file() {
        let mut keys: Vec<u16> = rows().map(|r| usual(r.0).unwrap_or_else(|| panic!("{} has no key", r.0))).collect();
        assert_eq!(["move_up", "reload", "interact", "focus", "radio_next", "sprint"].map(|r| usual(r).and_then(name).unwrap()), ["W", "R", "E", "CapsLock", "Period", "LShift"]);
        assert_eq!(keys.len(), 34);
        keys.sort_unstable();
        keys.dedup();
        assert_eq!(keys.len(), 34);
        for m in MOUSE {
            assert!(mouse_in(USUAL, m).is_some(), "{m}");
        }
        assert_eq!(list(USUAL)["changed"], false);
    }

    #[test]
    fn two_keys_trade_places_wherever_they_stand() {
        let text = "[options]\r\naim_key = Mouse3 # R\r\nhost_pad = r\r\n[native]\r\nR = RELOAD   # R\r\nT = DETONATE\r\n[groups]\r\n@R = R T key:R\r\n[foot]\r\nt = short(0-80):key:R hold:key:F23 @R\r\n";
        let after = traded(text, R, T);
        assert_eq!(after, "[options]\r\naim_key = Mouse3 # R\r\nhost_pad = r\r\n[native]\r\nT = RELOAD   # R\r\nR = DETONATE\r\n[groups]\r\n@R = R T key:T\r\n[foot]\r\nR = short(0-80):key:T hold:key:F23 @R\r\n");
        assert!(traded(text, 0x04, T).contains("aim_key = T # R"));
    }

    /// Any key for any row: the row has it, every other row still has one of its own, and the way back leaves nothing.
    #[test]
    fn every_change_loses_nothing_and_can_be_undone() {
        for r in rows() {
            for key in (0x03..0xE0).filter(|&k| name(k).is_some() && !inner(k) && k != 0x1B) {
                let Some((after, [old, new])) = changed(USUAL, r.0, key).unwrap() else { continue };
                assert_eq!(key_in(&after, r.0), Some(key), "{} on {new}", r.0);
                let mut keys: Vec<u16> = rows().map(|o| key_in(&after, o.0).unwrap_or_else(|| panic!("{} lost its key: {old} and {new}", o.0))).collect();
                keys.sort_unstable();
                keys.dedup();
                assert_eq!(keys.len(), 34, "{old} and {new}");
                assert_eq!(changed(&after, r.0, usual(r.0).unwrap()).unwrap().unwrap().0, USUAL);
            }
        }
    }

    #[test]
    fn some_keys_are_refused() {
        for key in [0x01, 0x02, 0x1B, 0x7C, 0x87, 0x5B, 0xFF, 0] {
            assert!(changed(USUAL, "reload", key).is_err(), "{key:#x}");
        }
        assert!(changed(USUAL, "reload", R).unwrap().is_none());
        assert!(changed("[native]\nR = PHONE\n", "reload", T).is_err() && changed(USUAL, "nothing", T).is_err());
    }

    #[test]
    fn the_mouse_s_lines_are_changed_alone() {
        let after = with_mouse(USUAL, "sensitivity", "1.5").unwrap();
        assert_eq!((mouse_in(&after, "sensitivity"), mouse_in(&after, "aim_sensitivity")), (Some("1.5"), mouse_in(USUAL, "aim_sensitivity")));
        assert_eq!(after.lines().count(), USUAL.lines().count());
        assert_eq!(with_mouse("[mouse]\r\na = 1\r\n", "invert_y", "true").unwrap(), "[mouse]\r\ninvert_y = true\r\na = 1\r\n");
        assert_eq!(with_mouse("x", "invert_y", "true").unwrap(), "x\n[mouse]\ninvert_y = true\n");
        assert!(with_mouse("", "sensitivity", "1\nEsc = x").is_err() && with_mouse("", "host_pad", "1").is_err() && with_mouse("", "invert_y", "1").is_err());
    }
}
