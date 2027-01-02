//! Backups of the saves, and putting one back. Those made by Back Up are in save-backups\, and stay. Those made by themselves before the
//! game starts are in save-backups\automatic\, and only the newest few of each player are kept.
use crate::{ini, os, players};
use serde::Serialize;
use std::path::{Component, Path, PathBuf};
use std::time::Duration;

/// How many of a player's automatic backups are kept.
const KEPT: usize = 10;
/// The saves that are about to be put in place, and those they took the place of. Both only for a moment.
const COMING: &str = "GameSave-coming";
const GOING: &str = "GameSave-going";

fn saves(root: &Path) -> PathBuf {
    root.join("data").join("GameSave")
}
fn folder(root: &Path, automatic: bool) -> PathBuf {
    let all = root.join("save-backups");
    if automatic { all.join("automatic") } else { all }
}

fn copy_dir(from: &Path, to: &Path) -> std::io::Result<u32> {
    std::fs::create_dir_all(to)?;
    let mut n = 0;
    for e in std::fs::read_dir(from)? {
        let e = e?;
        let t = to.join(e.file_name());
        if e.file_type()?.is_dir() {
            n += copy_dir(&e.path(), &t)?;
        } else {
            std::fs::copy(e.path(), t)?;
            n += 1;
        }
    }
    Ok(n)
}

/// The copy gets its name once it is complete, so that half of one is never taken for a backup.
fn copy_whole(from: &Path, to: &Path) -> std::io::Result<u32> {
    let part = to.with_file_name("unfinished");
    if part.exists() {
        std::fs::remove_dir_all(&part)?;
    }
    // (What there is of one that failed goes, as the disk may be full.)
    copy_dir(from, &part).and_then(|n| ini::rename(&part, to).map(|_| n)).inspect_err(|_| drop(std::fs::remove_dir_all(&part)))
}

/// Whether two folders have the same files with the same contents.
fn alike(a: &Path, b: &Path) -> std::io::Result<bool> {
    let names = |d: &Path| -> std::io::Result<Vec<(std::ffi::OsString, bool)>> {
        let mut all = std::fs::read_dir(d)?.map(|e| e.and_then(|e| Ok((e.file_name(), e.file_type()?.is_dir())))).collect::<Result<Vec<_>, _>>()?;
        all.sort();
        Ok(all)
    };
    let all = names(a)?;
    if all != names(b)? {
        return Ok(false);
    }
    for (name, dir) in all {
        let (x, y) = (a.join(&name), b.join(&name));
        let same = if dir { alike(&x, &y)? } else { std::fs::metadata(&x)?.len() == std::fs::metadata(&y)?.len() && std::fs::read(&x)? == std::fs::read(&y)? };
        if !same {
            return Ok(false);
        }
    }
    Ok(true)
}

/// (date and time, the rest) of a backup's name. None: the launcher gave no such name.
fn named(name: &str) -> Option<(&str, &str)> {
    let (when, rest) = name.split_at_checked(19)?;
    let fits = when.bytes().zip(b"0000-00-00 00.00.00").all(|(c, like)| if *like == b'0' { c.is_ascii_digit() } else { c == *like });
    (fits && (rest.is_empty() || rest.starts_with(' '))).then(|| (when, rest.trim()))
}

/// A name that isn't taken, from the time it is. (Two in the same second: the second one waits for the next.)
fn new_name(at: &Path, who: &str) -> PathBuf {
    loop {
        let to = at.join(format!("{} {who}", os::stamp()).trim());
        if !to.exists() {
            return to;
        }
        std::thread::sleep(Duration::from_millis(200));
    }
}

/// Copies the chosen player's saves to save-backups\<date and time>.
pub fn back_up(root: &Path) -> Result<String, String> {
    let from = saves(root);
    if !from.is_dir() {
        return Err("There are no saves yet.".into());
    }
    let who = players::read(root)?;
    let to = new_name(&folder(root, false), if who.list.len() > 1 { who.now() } else { "" });
    let n = copy_whole(&from, &to).map_err(|e| format!("The saves could not be copied: {e}"))?;
    Ok(format!("{n} files copied to save-backups{}{}.", std::path::MAIN_SEPARATOR, to.file_name().unwrap_or_default().to_string_lossy()))
}

/// Before the game starts: a copy of the saves, unless the newest one is the same, and the oldest ones go. Whether one was made.
pub fn back_up_by_itself(root: &Path) -> Result<bool, String> {
    let (from, at) = (saves(root), folder(root, true));
    if !std::fs::read_dir(&from).is_ok_and(|mut d| d.next().is_some()) {
        return Ok(false);
    }
    let who = players::read(root)?;
    let mine = || -> Vec<String> {
        let mut all: Vec<String> = names(&at).into_iter().filter(|n| named(n).is_some_and(|(_, of)| of == who.now())).collect();
        // (Oldest first. One from the future was made while the PC's clock was wrong, or it is now: those go before the others.)
        let now = os::stamp();
        all.sort_by(|a, b| (a[..19] <= now[..], a).cmp(&(b[..19] <= now[..], b)));
        all
    };
    let failed = |e: std::io::Error| format!("The saves could not be backed up: {e}");
    if mine().last().is_some_and(|n| alike(&from, &at.join(n)).unwrap_or(false)) {
        return Ok(false);
    }
    copy_whole(&from, &new_name(&at, who.now())).map_err(failed)?;
    let all = mine();
    for old in &all[..all.len().saturating_sub(KEPT)] {
        std::fs::remove_dir_all(at.join(old)).map_err(|e| format!("An old automatic backup could not be deleted: {e}"))?;
    }
    Ok(true)
}

fn names(at: &Path) -> Vec<String> {
    let Ok(all) = std::fs::read_dir(at) else { return Vec::new() };
    all.flatten().filter(|e| e.file_type().is_ok_and(|t| t.is_dir())).filter_map(|e| e.file_name().into_string().ok()).collect()
}

#[derive(Serialize, Debug, PartialEq)]
pub struct Backup {
    pub name: String,
    pub automatic: bool,
    /// As in the name: 2027-01-01 22.51.36
    pub when: String,
    /// What else the name says, which is the player if there was more than one.
    pub who: String,
}

/// The backups, newest first. Folders with other names aren't the launcher's, and are left out.
pub fn list(root: &Path) -> Vec<Backup> {
    let of = |automatic| {
        let all = names(&folder(root, automatic)).into_iter();
        all.filter_map(move |name| named(&name).map(|(when, who)| (when.to_owned(), who.to_owned())).map(|(when, who)| Backup { name, automatic, when, who }))
    };
    let mut all: Vec<Backup> = of(false).chain(of(true)).collect();
    all.sort_by(|a, b| b.when.cmp(&a.when).then(a.automatic.cmp(&b.automatic)));
    all
}

/// A player has another name now: their backups get it too. Else they would be nobody's, or those of the next player with the old name.
pub fn rename_player(root: &Path, old: &str, new: &str) {
    for at in [folder(root, false), folder(root, true)] {
        for name in names(&at) {
            if let Some((when, who)) = named(&name)
                && who == old
            {
                let _ = ini::rename(&at.join(&name), &at.join(format!("{when} {new}")));
            }
        }
    }
}

/// Puts right what an interrupted restore() left: the saves that were there come back if the new ones aren't in place.
pub fn settle(root: &Path) -> Result<(), String> {
    let (now, coming, going) = (saves(root), root.join("data").join(COMING), root.join("data").join(GOING));
    let failed = |p: &Path, e: std::io::Error| format!("{}: {e}", p.display());
    if going.is_dir() {
        if now.try_exists().map_err(|e| failed(&now, e))? {
            // (They are in a backup too, made before they were moved.)
            std::fs::remove_dir_all(&going).map_err(|e| failed(&going, e))?;
        } else {
            ini::rename(&going, &now).map_err(|e| failed(&going, e))?;
        }
    }
    if coming.is_dir() { std::fs::remove_dir_all(&coming).map_err(|e| failed(&coming, e)) } else { Ok(()) }
}

/// Puts a backup in the place of the chosen player's saves. Those are backed up first. The backup stays.
pub fn restore(root: &Path, name: &str, automatic: bool) -> Result<(), String> {
    let only = matches!(Path::new(name).components().collect::<Vec<_>>()[..], [Component::Normal(_)]);
    let from = folder(root, automatic).join(name);
    if !only || named(name).is_none() || !from.is_dir() {
        return Err("That backup is not there any more.".into());
    }
    settle(root)?;
    let (now, coming, going) = (saves(root), root.join("data").join(COMING), root.join("data").join(GOING));
    let failed = |e: std::io::Error| format!("The backup could not be put back, and nothing was changed: {e}");
    // (All that can fail for long comes first: then two folders change their names.)
    let copied = copy_dir(&from, &coming).map_err(failed);
    if !matches!(copied, Ok(1..)) {
        let _ = std::fs::remove_dir_all(&coming);
        return Err(copied.err().unwrap_or_else(|| "That backup is empty, so nothing was changed.".into()));
    }
    if now.is_dir() {
        if let Err(e) = back_up(root).and_then(|_| ini::rename(&now, &going).map_err(failed)) {
            let _ = std::fs::remove_dir_all(&coming);
            return Err(e);
        }
    }
    if let Err(e) = ini::rename(&coming, &now) {
        let _ = settle(root);
        return Err(failed(e));
    }
    // (If the old ones can't be deleted now, they are the next time.)
    let _ = settle(root);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn place(name: &str) -> PathBuf {
        let t = std::env::temp_dir().join(format!("cnf-launcher-saves-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&t);
        put(&t, "one");
        t
    }
    fn put(t: &Path, text: &str) {
        fs::create_dir_all(t.join("data/GameSave/a")).unwrap();
        fs::write(t.join("data/GameSave/a/0"), text).unwrap();
    }
    fn save(t: &Path) -> String {
        fs::read_to_string(t.join("data/GameSave/a/0")).unwrap_or_default()
    }

    #[test]
    fn a_backup_is_whole_or_not_there() {
        let t = place("whole");
        let (from, to) = (t.join("data/GameSave"), t.join("backups"));
        fs::create_dir_all(to.join("unfinished/old")).unwrap();
        assert_eq!(copy_whole(&from, &to.join("one")).unwrap(), 1);
        assert_eq!(fs::read_to_string(to.join("one/a/0")).unwrap(), "one");
        assert!(!to.join("one/old").exists() && !to.join("unfinished").exists());
        // A file that can't be read: no backup by that name.
        #[cfg(windows)]
        let held = std::os::windows::fs::OpenOptionsExt::share_mode(fs::OpenOptions::new().write(true), 0).open(from.join("a/0")).unwrap();
        #[cfg(unix)]
        std::os::unix::fs::symlink(t.join("nowhere"), from.join("a/1")).unwrap();
        assert!(copy_whole(&from, &to.join("two")).is_err());
        #[cfg(windows)]
        drop(held);
        assert!(!to.join("two").exists());
        fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn only_the_launchers_names_are_backups() {
        assert_eq!(named("2027-01-01 22.51.36"), Some(("2027-01-01 22.51.36", "")));
        assert_eq!(named("2027-01-01 22.51.36 Zoë 2"), Some(("2027-01-01 22.51.36", "Zoë 2")));
        for no in ["", "automatic", "unfinished", "2027-01-01 before players", "2027-01-01 22.51.36x", "2027-01-01 22:51:36", "ééééééééééé"] {
            assert_eq!(named(no), None, "{no}");
        }
    }

    #[test]
    fn automatic_ones_are_few_and_never_twice_the_same() {
        let t = place("auto");
        let at = t.join("save-backups/automatic");
        assert!(back_up_by_itself(&t).unwrap() && !back_up_by_itself(&t).unwrap());
        for i in 0..KEPT + 3 {
            fs::create_dir_all(at.join(format!("2020-01-{:02} 10.00.00 Player 1", i + 1))).unwrap();
        }
        // Another player's, one of the user's own, and those made by Back Up stay.
        for other in ["automatic/2019-01-01 10.00.00 Guest", "automatic/mine", "2019-01-01 10.00.00"] {
            fs::create_dir_all(t.join("save-backups").join(other)).unwrap();
        }
        put(&t, "two");
        assert!(back_up_by_itself(&t).unwrap());
        let mut left = names(&at);
        left.sort();
        assert_eq!(left.len(), KEPT + 2);
        assert!(left[0].ends_with("Guest") && left[1] == "2020-01-06 10.00.00 Player 1" && left.contains(&"mine".to_owned()));
        assert!(t.join("save-backups/2019-01-01 10.00.00").is_dir());
        // The same size, other contents.
        put(&t, "owt");
        assert!(back_up_by_itself(&t).unwrap());
        // No saves: no backup.
        fs::remove_dir_all(t.join("data/GameSave")).unwrap();
        assert!(!back_up_by_itself(&t).unwrap() && back_up(&t).is_err());
        fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn a_backup_comes_back_and_what_was_there_is_kept() {
        let t = place("back");
        back_up(&t).unwrap();
        let first = list(&t).remove(0);
        assert!(!first.automatic && first.who.is_empty());
        put(&t, "two");
        fs::write(t.join("data/GameSave/later"), "x").unwrap();
        restore(&t, &first.name, false).unwrap();
        assert_eq!(save(&t), "one");
        assert!(!t.join("data/GameSave/later").exists() && !t.join("data").join(COMING).exists() && !t.join("data").join(GOING).exists());
        let all = list(&t);
        assert_eq!(all.len(), 2);
        assert!(all[0].when > first.when && all[1] == first);
        restore(&t, &all[0].name, false).unwrap();
        assert_eq!((save(&t).as_str(), t.join("data/GameSave/later").exists()), ("two", true));
        // Also where there are no saves.
        fs::remove_dir_all(t.join("data/GameSave")).unwrap();
        restore(&t, &first.name, false).unwrap();
        assert_eq!(save(&t), "one");
        // Nothing of that name, a way out of the folder, an empty one: refused, and the saves stay.
        fs::create_dir_all(t.join("save-backups/2020-01-01 10.00.00")).unwrap();
        for no in ["2020-01-02 10.00.00", "..", "../data", "", "automatic", "2020-01-01 10.00.00"] {
            assert!(restore(&t, no, false).is_err(), "{no}");
        }
        assert!(restore(&t, &first.name, true).is_err());
        assert_eq!(save(&t), "one");
        assert!(!t.join("data").join(COMING).exists());
        fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn an_interrupted_restore_is_put_right() {
        let t = place("cut");
        let (now, coming, going) = (t.join("data/GameSave"), t.join("data").join(COMING), t.join("data").join(GOING));
        // Cut off while copying.
        fs::create_dir_all(&coming).unwrap();
        settle(&t).unwrap();
        assert!(save(&t) == "one" && !coming.exists());
        // Between the two names.
        fs::rename(&now, &going).unwrap();
        fs::create_dir_all(&coming).unwrap();
        settle(&t).unwrap();
        assert!(save(&t) == "one" && !coming.exists() && !going.exists());
        // Before the old ones were deleted.
        fs::create_dir_all(&going).unwrap();
        settle(&t).unwrap();
        assert!(save(&t) == "one" && !going.exists());
        fs::remove_dir_all(&t).unwrap();
    }

    // (Only Windows holds on to open files.)
    #[cfg(windows)]
    #[test]
    fn a_save_in_use_leaves_everything_as_it_was() {
        use std::os::windows::fs::OpenOptionsExt;
        let t = place("busy");
        back_up(&t).unwrap();
        let first = list(&t).remove(0);
        put(&t, "two");
        let held = fs::OpenOptions::new().read(true).share_mode(1).open(t.join("data/GameSave/a/0")).unwrap();
        assert!(restore(&t, &first.name, false).is_err());
        drop(held);
        assert_eq!(save(&t), "two");
        assert!(!t.join("data").join(COMING).exists() && !t.join("data").join(GOING).exists());
        fs::remove_dir_all(&t).unwrap();
    }
}
