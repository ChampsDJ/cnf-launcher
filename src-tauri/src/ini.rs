//! `key = value` files with sections. A change touches only the lines of the keys it is for; every other line stays as it is.
use std::io::Write;
use std::path::Path;

/// One change: a key of a section ("" for the keys above the first section).
#[derive(serde::Deserialize, Clone, Debug)]
pub struct Change {
    pub section: String,
    pub key: String,
    pub value: String,
}

fn header(line: &str) -> Option<&str> {
    line.trim().strip_prefix('[')?.split(']').next().map(str::trim)
}

fn entry(line: &str) -> Option<(&str, &str)> {
    let t = line.trim();
    if t.starts_with([';', '#', '[']) {
        return None;
    }
    let (k, v) = t.split_once('=')?;
    Some((k.trim(), v.trim()))
}

/// Every (section, key, value), in the file's order.
pub fn parse(text: &str) -> Vec<(String, String, String)> {
    let mut section = String::new();
    let mut out = Vec::new();
    for line in text.trim_start_matches('\u{feff}').lines() {
        if let Some(h) = header(line) {
            section = h.to_owned();
        } else if let Some((k, v)) = entry(line) {
            out.push((section.clone(), k.to_owned(), v.to_owned()));
        }
    }
    out
}

pub fn change(text: &str, changes: &[Change]) -> String {
    // (Some editors begin a file with this mark. It is no part of the first line.)
    if let Some(rest) = text.strip_prefix('\u{feff}') {
        return format!("\u{feff}{}", change(rest, changes));
    }
    let newline = if text.contains("\r\n") { "\r\n" } else { "\n" };
    let mut lines: Vec<String> = text.lines().map(str::to_owned).collect();
    for c in changes {
        let line = format!("{} = {}", c.key, c.value);
        // The key's last line is the one that counts, also if its section is there twice.
        let mut section = "";
        let mut last = None;
        for (i, l) in lines.iter().enumerate() {
            if let Some(h) = header(l) {
                section = h;
            } else if section == c.section && entry(l).is_some_and(|(k, _)| k == c.key) {
                last = Some(i);
            }
        }
        if let Some(i) = last {
            lines[i] = line;
            continue;
        }
        // Where the section's lines are: [from, to).
        let found = if c.section.is_empty() { Some(0) } else { lines.iter().position(|l| header(l) == Some(&c.section)).map(|i| i + 1) };
        let Some(from) = found else {
            if lines.last().is_some_and(|l| !l.trim().is_empty()) {
                lines.push(String::new());
            }
            lines.push(format!("[{}]", c.section));
            lines.push(line);
            continue;
        };
        let to = (from..lines.len()).find(|&i| header(&lines[i]).is_some()).unwrap_or(lines.len());
        let at = (from..to).rev().find(|&i| !lines[i].trim().is_empty()).map_or(from, |i| i + 1);
        lines.insert(at, line);
    }
    let mut out = lines.join(newline);
    out.push_str(newline);
    out
}

/// What is in the file; none there is empty. One that can't be read is an error, so it is never written over as if it were empty.
pub fn read(path: &Path) -> Result<String, String> {
    match std::fs::read(path) {
        Ok(b) => String::from_utf8(b).map_err(|_| format!("{} is not a text file the launcher can read.", path.display())),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(String::new()),
        Err(e) => Err(format!("{} could not be read: {e}", path.display())),
    }
}

/// Writes through a second file that replaces the first, so a crash never leaves half of one.
pub fn write(path: &Path, text: &str) -> Result<(), String> {
    let part = path.with_extension("launcher-part");
    let fail = |e: std::io::Error| format!("{} could not be written: {e}", path.display());
    std::fs::create_dir_all(path.parent().unwrap_or(path)).map_err(fail)?;
    // (On the disk before it takes the other's place, so that a power cut doesn't leave an empty one.)
    std::fs::File::create(&part).and_then(|mut f| f.write_all(text.as_bytes()).and_then(|_| f.sync_all())).map_err(fail)?;
    rename(&part, path).map_err(|e| {
        let _ = std::fs::remove_file(&part);
        fail(e)
    })
}

/// Renames, and tries again for a moment if it can't: virus scanners and the search index hold files now and then.
pub fn rename(from: &Path, to: &Path) -> std::io::Result<()> {
    for wait in [50, 100, 200] {
        if std::fs::rename(from, to).is_ok() {
            return Ok(());
        }
        std::thread::sleep(std::time::Duration::from_millis(wait));
    }
    std::fs::rename(from, to)
}

pub fn apply(path: &Path, changes: &[Change]) -> Result<(), String> {
    let plain = |s: &str| !s.is_empty() && s.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_');
    for c in changes {
        if !plain(&c.key) || !(c.section.is_empty() || plain(&c.section)) || c.value.contains(['\r', '\n']) || c.value.trim().is_empty() {
            return Err(format!("\"{}\" can't be set to \"{}\".", c.key, c.value));
        }
    }
    let old = read(path)?;
    let new = change(&old, changes);
    if new == old { Ok(()) } else { write(path, &new) }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn c(s: &str, k: &str, v: &str) -> Change {
        Change { section: s.into(), key: k.into(), value: v.into() }
    }

    #[test]
    fn other_lines_stay() {
        let old = "; mine\r\nupscaler = dlss\r\nstick_calibration = a|b = c\r\n\r\n[picture]\r\nbloom = 1\r\n\r\n[other]\r\nbloom = 7\r\n";
        let new = change(old, &[c("", "upscaler", "fsr"), c("", "hdr", "off"), c("picture", "bloom", "0.5"), c("picture", "mirage", "off"), c("experimental", "lean_post", "off")]);
        assert_eq!(new, "; mine\r\nupscaler = fsr\r\nstick_calibration = a|b = c\r\nhdr = off\r\n\r\n[picture]\r\nbloom = 0.5\r\nmirage = off\r\n\r\n[other]\r\nbloom = 7\r\n\r\n[experimental]\r\nlean_post = off\r\n");
    }

    #[test]
    fn empty_file() {
        assert_eq!(change("", &[c("picture", "bloom", "0"), c("", "hdr", "off")]), "hdr = off\n[picture]\nbloom = 0\n");
    }

    #[test]
    fn a_mark_at_the_start_changes_nothing() {
        assert_eq!(change("\u{feff}[picture]\nbloom = 1\n", &[c("picture", "bloom", "0"), c("", "hdr", "off")]), "\u{feff}hdr = off\n[picture]\nbloom = 0\n");
        assert_eq!(change("\u{feff}hdr = on\n", &[c("", "hdr", "off")]), "\u{feff}hdr = off\n");
    }

    #[test]
    fn what_is_written_is_what_is_read() {
        for old in ["", "a = 1", "[x]\na = 1\n[y]\n[x]\na = 2\n", "a = 1\na = 2\n[x]", "\u{feff}[x]\r\na = 1", "junk\n=\n[\n[]\n; a = 3\n"] {
            for s in ["", "x", "y"] {
                let new = change(old, &[c(s, "a", "9")]);
                assert_eq!(parse(&new).iter().rev().find(|(sec, k, _)| sec == s && k == "a").map(|e| e.2.as_str()), Some("9"), "{old:?} [{s}]");
                let others = |t: &str| parse(t).into_iter().filter(|(sec, k, _)| !(sec == s && k == "a")).collect::<Vec<_>>();
                assert_eq!(others(&new), others(old), "{old:?} [{s}]");
            }
        }
    }

    #[test]
    fn same_key_in_two_sections() {
        let v = parse("a = 1\n[x]\na = 2\n");
        assert_eq!(v, [("".into(), "a".into(), "1".into()), ("x".into(), "a".into(), "2".into())]);
    }

    #[test]
    fn nothing_odd_is_written() {
        let p = std::env::temp_dir().join("cnf-launcher-never.ini");
        assert!(apply(&p, &[c("", "a", "1\nb = 2")]).is_err());
        assert!(apply(&p, &[c("", "a b", "1")]).is_err());
        assert!(!p.exists());
    }
}
