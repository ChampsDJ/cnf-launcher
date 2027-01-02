//! Menyoo DX12's co-op for two or more PCs, as mods\Menyoo.asi. It needs Kerosene, whose ViceHook loads it, so it can only be put in and
//! turned on next to that. The launcher downloads it from its releases on GitHub. Its settings are in mods\menyooStuff. Windows only.
use crate::mods::{Ready, folder, newest_of, put_together, with_kerosene};
use crate::{ini, os};
use serde_json::{Value, json};
use std::path::{Path, PathBuf};

const NEWEST: &str = "https://api.github.com/repos/joeplenty/menyoo-dx12/releases/latest";
const FILES: &str = "https://github.com/joeplenty/menyoo-dx12/releases/download/";
pub const PAGE: &str = "https://github.com/joeplenty/menyoo-dx12";
pub const NAME: &str = "Menyoo";
const RECORD: &str = "menyooStuff/cnf-launcher.txt";
const SETTINGS: &str = "menyooStuff/menyooConfig.ini";
const NEEDS: &str = "Menyoo needs Kerosene. Install Kerosene first.";

pub fn newest() -> Result<crate::mods::Release, String> {
    newest_of(NEWEST, FILES, "menyoo", "Menyoo", &|v| format!("{}.zip", top(v)))
}

/// The zip's name, which is also that of the one folder in it. The other zip has the whole trainer.
fn top(version: &str) -> String {
    format!("Menyoo-Online-v{version}-Windows-x64")
}

fn on(mods: &Path) -> PathBuf {
    mods.join("Menyoo.asi")
}

fn off(mods: &Path) -> PathBuf {
    mods.join("Menyoo.asi.off")
}

pub fn state(root: &Path) -> Value {
    let mods = folder(root);
    let (on, off) = (on(&mods).is_file(), off(&mods).is_file());
    let version = std::fs::read_to_string(mods.join(RECORD)).ok().and_then(|t| t.lines().next().map(str::to_owned));
    json!({ "installed": on || off, "on": on, "version": version.filter(|_| on || off) })
}

pub fn fetch(root: &Path) -> Result<Ready, String> {
    if !with_kerosene(root) {
        return Err(NEEDS.into());
    }
    let r = newest()?;
    put_together(root, &r, |zip, part| {
        let top = top(&r.version);
        let out = os::tool("tar").arg("-xf").arg(zip).arg("-C").arg(part).args(["--strip-components", "1", &format!("{top}/bins/online/dxgi.dll"), &format!("{top}/LICENSE")]).output();
        Ok(out.map_err(|e| format!("tar: {e}"))?.status.success() && part.join("bins/online/dxgi.dll").is_file() && part.join("LICENSE").is_file())
    })
}

/// F12 opens its menu, on the right: F7 and F8 are Kerosene's, and so is the left. Another key that somebody chose stays.
fn settle(mods: &Path) -> Result<(), String> {
    let file = mods.join(SETTINGS);
    let Ok(text) = std::fs::read_to_string(&file) else {
        return if file.exists() { Ok(()) } else { ini::write(&file, "[settings]\r\nopen_key = 123\r\nmenuPosX = 0.6\r\n") };
    };
    let taken = |l: &str| l.split_once('=').is_some_and(|(k, v)| k.trim() == "open_key" && matches!(v.trim(), "118" | "119" | "F7" | "F8"));
    if !text.lines().any(taken) {
        return Ok(());
    }
    ini::write(&file, &text.lines().map(|l| if taken(l) { "open_key = 123\r\n".to_owned() } else { format!("{l}\r\n") }).collect::<String>())
}

/// Puts it in its place, on or off as it was.
pub fn install(root: &Path, new: &Ready) -> Result<(), String> {
    let mods = folder(root);
    if !with_kerosene(root) {
        return Err(NEEDS.into());
    }
    let fail = |e: std::io::Error| format!("Menyoo could not be installed: {e}");
    let to = if off(&mods).is_file() && !on(&mods).is_file() { off(&mods) } else { on(&mods) };
    settle(&mods)?;
    ini::rename(&new.part.join("LICENSE"), &mods.join("menyooStuff/LICENSE.txt")).map_err(fail)?;
    ini::rename(&new.part.join("bins/online/dxgi.dll"), &to).map_err(fail)?;
    ini::write(&mods.join(RECORD), &format!("{}\n", new.version))
}

pub fn switch(root: &Path, to_on: bool) -> Result<(), String> {
    let mods = folder(root);
    if to_on && !with_kerosene(root) {
        return Err(NEEDS.into());
    }
    let (from, to) = if to_on { (off(&mods), on(&mods)) } else { (on(&mods), off(&mods)) };
    if from.is_file() { ini::rename(&from, &to).map_err(|e| format!("Menyoo: {e}")) } else { Ok(()) }
}

/// Takes it away. Its settings stay.
pub fn remove(root: &Path) -> Result<(), String> {
    let mods = folder(root);
    for f in [on(&mods), off(&mods), mods.join("menyooStuff/LICENSE.txt"), mods.join(RECORD)] {
        match std::fs::remove_file(&f) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(format!("{} could not be deleted: {e}", f.display())),
            _ => {}
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn its_zip_has_this_name() {
        assert_eq!(top("4.3.2"), "Menyoo-Online-v4.3.2-Windows-x64");
    }

    #[test]
    fn it_needs_kerosene_and_keeps_its_settings_and_its_switch() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-menyoo-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&t);
        let mods = folder(&t);
        let read = |f: &str| std::fs::read_to_string(mods.join(f)).ok();
        let ready = |version: &str| {
            let part = t.join("part");
            std::fs::create_dir_all(part.join("bins/online")).unwrap();
            std::fs::write(part.join("bins/online/dxgi.dll"), version).unwrap();
            std::fs::write(part.join("LICENSE"), "l").unwrap();
            Ready { version: version.into(), part }
        };
        std::fs::create_dir_all(&mods).unwrap();
        assert_eq!(install(&t, &ready("1")).unwrap_err(), NEEDS);
        assert_eq!(state(&t), json!({ "installed": false, "on": false, "version": null }));
        for f in ["ViceHook.dll", "Kerosene.asi"] {
            std::fs::write(mods.join(f), "k").unwrap();
        }
        install(&t, &ready("1")).unwrap();
        assert_eq!(state(&t), json!({ "installed": true, "on": true, "version": "1" }));
        assert!(read(SETTINGS).unwrap().contains("open_key = 123"));
        // Kerosene's keys are changed, any other stays, and so does the rest.
        for (was, is) in [("open_key = 118", "open_key = 123"), ("open_key = 121", "open_key = 121")] {
            std::fs::write(mods.join(SETTINGS), format!("[settings]\r\n{was}\r\nwaypoint_key = 118\r\n")).unwrap();
            install(&t, &ready("2")).unwrap();
            assert_eq!(read(SETTINGS).unwrap(), format!("[settings]\r\n{is}\r\nwaypoint_key = 118\r\n"));
        }
        // Off stays off when it is renewed. Without Kerosene it goes off and can't be turned on.
        switch(&t, false).unwrap();
        install(&t, &ready("3")).unwrap();
        assert_eq!(state(&t), json!({ "installed": true, "on": false, "version": "3" }));
        switch(&t, true).unwrap();
        crate::mods::remove(&t).unwrap();
        assert_eq!((state(&t)["on"].clone(), read("Menyoo.asi.off").as_deref(), read("ViceHook.dll")), (json!(false), Some("3"), None));
        assert_eq!(switch(&t, true).unwrap_err(), NEEDS);
        remove(&t).unwrap();
        assert!(read("Menyoo.asi.off").is_none() && read(SETTINGS).is_some() && state(&t)["installed"] == false);
        std::fs::remove_dir_all(&t).unwrap();
    }
}
