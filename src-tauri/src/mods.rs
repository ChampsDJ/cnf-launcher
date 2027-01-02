//! Mods: Kerosene, the story mode menu, with ViceHook, which loads it and the other .asi mods beside it (Menyoo is in menyoo.rs). They are in mods\ in the play
//! folder, where Kerosene's own installer puts them too. The launcher downloads Kerosene from its releases on GitHub; the add-on in
//! keyboard/ loads ViceHook into the game. Windows only.
use crate::{ini, menyoo, os, update};
use serde_json::{Value, json};
use std::collections::BTreeSet;
use std::path::{Component, Path, PathBuf};

const NEWEST: &str = "https://api.github.com/repos/ACDevkit/Kerosene/releases/latest";
const FILES: &str = "https://github.com/ACDevkit/Kerosene/releases/download/";
pub const PAGE: &str = "https://github.com/ACDevkit/Kerosene";
const HOOK: &str = "ViceHook.dll";
const MENU: &str = "Kerosene.asi";
/// The version the launcher put there, then its files, one on each line.
const RECORD: &str = "Kerosene/cnf-launcher.txt";

pub struct Release {
    pub version: String,
    url: String,
    sha256: String,
}

pub fn folder(root: &Path) -> PathBuf {
    root.join("mods")
}

pub fn there(root: &Path) -> bool {
    folder(root).join(HOOK).is_file()
}

/// The newest release's file for CNF. `file` is its name for a version.
fn release(said: &str, files: &str, what: &str, file: &dyn Fn(&str) -> String) -> Result<Release, String> {
    let odd = || format!("GitHub gave an answer about {what} that the launcher doesn't understand.");
    let r: Value = serde_json::from_str(said).map_err(|_| odd())?;
    let version = r["tag_name"].as_str().and_then(|t| t.strip_prefix('v')).ok_or_else(odd)?;
    if !version.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'-')) {
        return Err(odd());
    }
    let name = file(version);
    let file = r["assets"].as_array().and_then(|a| a.iter().find(|f| f["name"] == name.as_str())).ok_or_else(|| format!("The newest {what} has no file for CNF."))?;
    let url = file["browser_download_url"].as_str().filter(|u| u.starts_with(files)).ok_or_else(odd)?.to_owned();
    let sha256 = file["digest"].as_str().and_then(|d| d.strip_prefix("sha256:")).filter(|d| d.len() == 64).ok_or_else(odd)?.to_lowercase();
    Ok(Release { version: version.to_owned(), url, sha256 })
}

pub fn newest_of(newest: &str, files: &str, test: &str, what: &str, file: &dyn Fn(&str) -> String) -> Result<Release, String> {
    let (ask, files, rule) = match update::test_place() {
        Some(u) => (format!("{u}{test}"), u, "=http"),
        None => (newest.into(), files.into(), "=https"),
    };
    release(&String::from_utf8_lossy(&update::curl(&ask, rule, &["--max-time", "30"])?), &files, what, file)
}

fn larp(version: &str) -> String {
    format!("Kerosene-{version}-larp.zip")
}

pub fn newest() -> Result<Release, String> {
    newest_of(NEWEST, FILES, "kerosene", "Kerosene", &larp)
}

/// Whether Kerosene is there, with what loads the mods beside it.
pub fn with_kerosene(root: &Path) -> bool {
    there(root) && folder(root).join(MENU).is_file()
}

/// A file's place in mods\ as a record or a zip names it; None if that leads out of it.
fn inside(name: &str) -> Option<PathBuf> {
    let p = PathBuf::from(name);
    (!name.trim().is_empty() && p.components().all(|c| matches!(c, Component::Normal(_)))).then_some(p)
}

fn record(mods: &Path) -> Option<(String, BTreeSet<String>)> {
    let text = std::fs::read_to_string(mods.join(RECORD)).ok()?;
    let mut lines = text.lines().map(str::to_owned);
    Some((lines.next()?, lines.filter(|l| inside(l).is_some()).collect()))
}

/// (name without .asi, whether it is on) of the mods beside Kerosene and Menyoo.
fn others(mods: &Path) -> Vec<(String, bool)> {
    let Ok(all) = std::fs::read_dir(mods) else { return Vec::new() };
    let mut out: Vec<(String, bool)> = all
        .flatten()
        .filter(|e| e.path().is_file())
        .filter_map(|e| {
            let n = e.file_name().into_string().ok()?;
            let low = n.to_ascii_lowercase();
            let (cut, on) = if low.ends_with(".asi") { (4, true) } else if low.ends_with(".asi.off") { (8, false) } else { return None };
            (!low.starts_with("kerosene.asi") && !low.starts_with("menyoo.asi")).then(|| (n[..n.len() - cut].to_owned(), on))
        })
        .collect();
    out.sort_by_key(|m| m.0.to_lowercase());
    out
}

pub fn state(root: &Path) -> Value {
    let mods = folder(root);
    let installed = with_kerosene(root);
    json!({ "installed": installed, "version": record(&mods).filter(|_| installed).map(|r| r.0), "hook": there(root), "others": others(&mods), "menyoo": menyoo::state(root) })
}

pub fn switch(root: &Path, name: &str, on: bool) -> Result<(), String> {
    if name == menyoo::NAME {
        return menyoo::switch(root, on);
    }
    let mods = folder(root);
    if !others(&mods).iter().any(|m| m.0 == name) {
        return Err(format!("{name} is not in the mods folder any more."));
    }
    let (is, was) = (mods.join(format!("{name}.asi")), mods.join(format!("{name}.asi.off")));
    let (from, to) = if on { (was, is) } else { (is, was) };
    if !from.exists() {
        return Ok(());
    }
    if to.exists() {
        return Err(format!("{} is there twice, on and off. Delete one of them.", name));
    }
    ini::rename(&from, &to).map_err(|e| format!("{name}: {e}"))
}

/// What was downloaded, unpacked and checked, until it is put in its place.
pub struct Ready {
    pub version: String,
    pub part: PathBuf,
}

impl Drop for Ready {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.part);
    }
}

/// Where a download waits. One that was cut off is deleted when the launcher starts.
pub fn download_folder(root: &Path) -> PathBuf {
    root.join("mods-download")
}

/// Downloads a release and checks it. `unpack` gets the zip and the folder it goes to, and says whether all is there.
pub fn put_together(root: &Path, r: &Release, unpack: impl FnOnce(&Path, &Path) -> Result<bool, String>) -> Result<Ready, String> {
    let part = download_folder(root);
    let _ = std::fs::remove_dir_all(&part);
    std::fs::create_dir(&part).map_err(|e| format!("{}: {e}", part.display()))?;
    let ready = Ready { version: r.version.clone(), part };
    let zip = ready.part.join("mod.zip");
    update::download(&r.url, &r.sha256, &zip)?;
    if unpack(&zip, &ready.part)? { Ok(ready) } else { Err("The download could not be unpacked.".into()) }
}

pub fn fetch(root: &Path) -> Result<Ready, String> {
    put_together(root, &newest()?, |zip, part| {
        let out = os::tool("tar").arg("-xf").arg(zip).arg("-C").arg(part).args(["mods", "licenses"]).output().map_err(|e| format!("tar: {e}"))?;
        Ok(out.status.success() && [HOOK, MENU].iter().all(|f| part.join("mods").join(f).is_file()))
    })
}

fn files(at: &Path, below: &str, out: &mut BTreeSet<String>) -> std::io::Result<()> {
    for e in std::fs::read_dir(at)? {
        let e = e?;
        let name = e.file_name().into_string().map_err(|_| std::io::Error::other("a name that can't be read"))?;
        let name = if below.is_empty() { name } else { format!("{below}/{name}") };
        let kind = e.file_type()?;
        if kind.is_dir() {
            files(&e.path(), &name, out)?;
        } else if kind.is_file() {
            out.insert(name);
        }
    }
    Ok(())
}

/// Puts Kerosene in its place. Its settings are files of its own, which are in no release, so they stay.
pub fn install(root: &Path, new: &Ready) -> Result<(), String> {
    let (from, to) = (new.part.join("mods"), folder(root));
    let fail = |e: std::io::Error| format!("Kerosene could not be installed: {e}");
    ini::rename(&new.part.join("licenses"), &from.join("Kerosene").join("licenses")).map_err(fail)?;
    let mut all = BTreeSet::new();
    files(&from, "", &mut all).map_err(fail)?;
    let old = record(&to).map(|r| r.1).unwrap_or_default();
    // (Written first: if this stops halfway, Remove still knows every file.)
    let lines = |files: &mut dyn Iterator<Item = &String>, version: &str| files.fold(format!("{version}\n"), |t, f| t + f + "\n");
    ini::write(&to.join(RECORD), &lines(&mut old.union(&all), "unfinished"))?;
    for f in &all {
        let (from, to) = (from.join(f), to.join(f));
        std::fs::create_dir_all(to.parent().unwrap_or(&to)).map_err(fail)?;
        ini::rename(&from, &to).map_err(|e| format!("Kerosene could not be installed: {}: {e}", to.display()))?;
    }
    for f in old.difference(&all) {
        let _ = std::fs::remove_file(to.join(f));
    }
    ini::write(&to.join(RECORD), &lines(&mut all.iter(), &new.version))
}

/// Takes Kerosene away. Its settings stay, and ViceHook too if other mods need it. Menyoo needs Kerosene, so it is turned off.
pub fn remove(root: &Path) -> Result<(), String> {
    menyoo::switch(root, false)?;
    let mods = folder(root);
    let needed = !others(&mods).is_empty();
    let mut all = record(&mods).map(|r| r.1).unwrap_or_default();
    all.extend([HOOK.to_owned(), MENU.to_owned()]);
    let mut folders = BTreeSet::new();
    // (The menu first: without it the rest does nothing.)
    for f in std::iter::once(MENU).chain(all.iter().map(String::as_str).filter(|f| *f != MENU)) {
        if f == HOOK && needed {
            continue;
        }
        match std::fs::remove_file(mods.join(f)) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(format!("{f} could not be deleted: {e}")),
            _ => {}
        }
        folders.extend(Path::new(f).ancestors().skip(1).filter(|p| !p.as_os_str().is_empty()).map(Path::to_owned));
    }
    let _ = std::fs::remove_file(mods.join(RECORD));
    // (The deepest first, and only those that are empty.)
    for f in folders.iter().rev() {
        let _ = std::fs::remove_dir(mods.join(f));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn said(tag: &str, name: &str, url: &str) -> String {
        json!({ "tag_name": tag, "assets": [{ "name": "other.zip" }, { "name": name, "browser_download_url": url, "digest": format!("sha256:{}", "A".repeat(64)) }] }).to_string()
    }

    #[test]
    fn the_file_for_cnf_is_taken_and_no_other() {
        let good = format!("{FILES}v1.2-alpha/Kerosene-1.2-alpha-larp.zip");
        let r = release(&said("v1.2-alpha", "Kerosene-1.2-alpha-larp.zip", &good), FILES, "Kerosene", &larp).unwrap();
        assert_eq!((r.version.as_str(), r.url, r.sha256), ("1.2-alpha", good.clone(), "a".repeat(64)));
        assert!(release(&said("v1.2", "Kerosene-1.1-larp.zip", &good), FILES, "Kerosene", &larp).is_err());
        assert!(release(&said("v1.2", "Kerosene-1.2-larp.zip", "https://elsewhere/x.zip"), FILES, "Kerosene", &larp).is_err());
        assert!(release(&said("v../x", "Kerosene-../x-larp.zip", &good), FILES, "Kerosene", &larp).is_err());
        assert!(release("no", FILES, "Kerosene", &larp).is_err());
    }

    fn put(at: &Path, files: &[(&str, &str)]) {
        for (f, what) in files {
            let f = at.join(f);
            std::fs::create_dir_all(f.parent().unwrap()).unwrap();
            std::fs::write(f, what).unwrap();
        }
    }

    #[test]
    fn it_comes_is_renewed_and_goes_and_what_is_the_player_s_stays() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-mods-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&t);
        let mods = folder(&t);
        let read = |f: &str| std::fs::read_to_string(mods.join(f)).ok();
        let ready = |version: &str, files: &[(&str, &str)]| {
            let part = t.join("part");
            put(&part, files);
            put(&part, &[("licenses/a.txt", "a")]);
            Ready { version: version.into(), part }
        };
        std::fs::create_dir_all(&t).unwrap();
        let none = json!({ "installed": false, "on": false, "version": null });
        assert_eq!(state(&t), json!({ "menyoo": none.clone(), "installed": false, "version": null, "hook": false, "others": [] }));
        install(&t, &ready("1", &[("mods/ViceHook.dll", "h1"), ("mods/Kerosene.asi", "k1"), ("mods/Kerosene/old/x.txt", "x")])).unwrap();
        assert_eq!(state(&t), json!({ "menyoo": none.clone(), "installed": true, "version": "1", "hook": true, "others": [] }));
        assert!(!t.join("part").exists() && read("Kerosene/licenses/a.txt").is_some());
        put(&mods, &[("Kerosene/settings.ini", "mine"), ("Other.asi", "o")]);
        install(&t, &ready("2", &[("mods/ViceHook.dll", "h2"), ("mods/Kerosene.asi", "k2"), ("mods/Kerosene/new.txt", "n")])).unwrap();
        assert_eq!((read("Kerosene.asi").as_deref(), read("Kerosene/settings.ini").as_deref(), read("Kerosene/old/x.txt")), (Some("k2"), Some("mine"), None));
        // Another mod, off and on.
        switch(&t, "Other", false).unwrap();
        assert_eq!(state(&t)["others"], json!([["Other", false]]));
        assert!(!mods.join("Other.asi").exists() && switch(&t, "..\\x", true).is_err() && switch(&t, "Kerosene", false).is_err());
        switch(&t, "Other", true).unwrap();
        // It needs ViceHook, so that stays as long as it is there.
        remove(&t).unwrap();
        assert_eq!((read("Kerosene.asi"), read("ViceHook.dll").as_deref(), read("Kerosene/settings.ini").as_deref(), read("Kerosene/new.txt")), (None, Some("h2"), Some("mine"), None));
        assert!(!mods.join("Kerosene/licenses").exists());
        std::fs::remove_file(mods.join("Other.asi")).unwrap();
        remove(&t).unwrap();
        assert!(read("ViceHook.dll").is_none() && read("Kerosene/settings.ini").is_some());
        // A record that leads elsewhere deletes nothing there.
        put(&t, &[("keep.txt", "keep")]);
        put(&mods, &[(RECORD, "1\n../keep.txt\nC:\\keep.txt\n")]);
        remove(&t).unwrap();
        assert!(t.join("keep.txt").exists());
        std::fs::remove_dir_all(&t).unwrap();
    }
}
