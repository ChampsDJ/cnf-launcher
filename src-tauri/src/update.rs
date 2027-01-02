//! Updating the launcher: the newest release on GitHub is asked for, and put in the place of this one when the user says so.
//! Only the launcher's own file is changed. What is downloaded must be the file whose SHA-256 GitHub gives for that release.
use crate::os;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};

const RELEASES: &str = "https://api.github.com/repos/ChampsDJ/cnf-launcher/releases?per_page=50";
const FILES: &str = "https://github.com/ChampsDJ/cnf-launcher/releases/download/";

#[derive(Debug, PartialEq)]
pub struct Release {
    pub version: String,
    url: String,
    sha256: String,
}

/// The tests have a place of their own to ask, which can only be on this PC.
pub fn test_place() -> Option<String> {
    std::env::var("CNF_LAUNCHER_UPDATES").ok().filter(|u| u.starts_with("http://127.0.0.1:"))
}

/// Where to ask: (the releases, what its files' addresses begin with, curl's rule for both).
fn place() -> (String, String, &'static str) {
    match test_place() {
        Some(u) => (format!("{u}releases"), u, "=http"),
        None => (RELEASES.into(), FILES.into(), "=https"),
    }
}

fn numbers(v: &str) -> Option<[u32; 3]> {
    let mut n = [0; 3];
    let parts: Vec<&str> = v.split('.').collect();
    if parts.len() > 3 {
        return None;
    }
    for (to, p) in n.iter_mut().zip(parts) {
        *to = p.parse().ok()?;
    }
    Some(n)
}

/// The newest of GitHub's releases with this system's file (`asset`), if it is newer than this launcher. Windows and Linux share a
/// release, such as v1.1. (Up to 1.0.1 each had its own, and Linux launchers that old only look for tags such as linux-v1.0.)
fn release(said: &str, files: &str, asset: &str) -> Result<Option<Release>, String> {
    let odd = || "GitHub gave an answer the launcher doesn't understand.".to_owned();
    let all: Vec<Value> = serde_json::from_str(said).map_err(|_| odd())?;
    let ours = all.iter().filter_map(|r| {
        if r["draft"] == true || r["prerelease"] == true {
            return None;
        }
        let version = r["tag_name"].as_str()?.strip_prefix('v')?;
        let file = r["assets"].as_array()?.iter().find(|f| f["name"] == asset)?;
        Some((numbers(version)?, version, file))
    });
    let Some((newest, version, file)) = ours.max_by_key(|r| r.0) else { return Ok(None) };
    if newest <= numbers(env!("CARGO_PKG_VERSION")).expect("own version") {
        return Ok(None);
    }
    let url = file["browser_download_url"].as_str().filter(|u| u.starts_with(files)).ok_or_else(odd)?.to_owned();
    let sha256 = file["digest"].as_str().and_then(|d| d.strip_prefix("sha256:")).filter(|d| d.len() == 64).ok_or_else(odd)?.to_lowercase();
    Ok(Some(Release { version: version.to_owned(), url, sha256 }))
}

pub fn curl(url: &str, rule: &str, more: &[&str]) -> Result<Vec<u8>, String> {
    let mut c = os::tool("curl");
    // (-q: no options of the user's own.)
    c.args(["-q", "--fail", "--silent", "--show-error", "--location", "--proto", rule, "--user-agent", "cnf-launcher", "--connect-timeout", "15"]).args(more).arg(url);
    let out = c.output().map_err(|e| format!("curl could not be started: {e}"))?;
    if out.status.success() { Ok(out.stdout) } else { Err(format!("GitHub could not be reached. {}", String::from_utf8_lossy(&out.stderr).trim())) }
}

pub fn find() -> Result<Option<Release>, String> {
    let (releases, files, rule) = place();
    release(&String::from_utf8_lossy(&curl(&releases, rule, &["--max-time", "30"])?), &files, os::ASSET)
}

/// What GitHub says about each release with this system's file, newest first: (version, day, text). (Up to 1.0.1 Linux had its own.)
fn notes(said: &str, asset: &str) -> Result<Vec<(String, String, String)>, String> {
    let all: Vec<Value> = serde_json::from_str(said).map_err(|_| "GitHub gave an answer the launcher doesn't understand.".to_owned())?;
    let mut ours: Vec<_> = all.iter().filter_map(|r| {
        if r["draft"] == true || r["prerelease"] == true || !r["assets"].as_array()?.iter().any(|f| f["name"] == asset) {
            return None;
        }
        let tag = r["tag_name"].as_str()?;
        let version = tag.strip_prefix("linux-").unwrap_or(tag).strip_prefix('v')?;
        let day = r["published_at"].as_str().unwrap_or_default();
        Some((numbers(version)?, (version.to_owned(), day.to_owned(), r["body"].as_str().unwrap_or_default().to_owned())))
    }).collect();
    ours.sort_by_key(|r| std::cmp::Reverse(r.0));
    Ok(ours.into_iter().map(|r| r.1).collect())
}

pub fn news() -> Result<Vec<(String, String, String)>, String> {
    let (releases, _, rule) = place();
    notes(&String::from_utf8_lossy(&curl(&releases, rule, &["--max-time", "30"])?), os::ASSET)
}

/// The launcher before the last update, until the new one has opened.
fn old(exe: &Path) -> PathBuf {
    exe.with_file_name(format!("cnf-launcher-old{}", std::env::consts::EXE_SUFFIX))
}

/// Downloads the newest release and puts it in the place of `exe`. Gives back the version, or None if there is none newer.
pub fn install(exe: &Path) -> Result<Option<String>, String> {
    let Some(r) = find()? else { return Ok(None) };
    let part = exe.with_file_name("cnf-launcher-update");
    let _ = std::fs::remove_dir_all(&part);
    std::fs::create_dir(&part).map_err(|e| format!("{} can't be written to: {e}", exe.parent().unwrap_or(exe).display()))?;
    let done = fetch(&r, &part).and_then(|new| swap(exe, &new));
    let _ = std::fs::remove_dir_all(&part);
    done.map(|_| Some(r.version))
}

/// Downloads a file of a release on GitHub, which must be the one GitHub gave the SHA-256 of.
pub fn download(url: &str, sha256: &str, file: &Path) -> Result<(), String> {
    curl(url, place().2, &["--max-time", "900", "--max-filesize", "200000000", "--output", &file.to_string_lossy()])?;
    let bytes = std::fs::read(file).map_err(|e| format!("The download could not be read: {e}"))?;
    let is: String = Sha256::digest(&bytes).iter().map(|b| format!("{b:02x}")).collect();
    if is == sha256 { Ok(()) } else { Err("The download isn't the file GitHub describes, so it wasn't used. Try again later.".into()) }
}

fn fetch(r: &Release, part: &Path) -> Result<PathBuf, String> {
    let file = part.join(os::ASSET);
    download(&r.url, &r.sha256, &file)?;
    if !os::ASSET.ends_with(".tar.gz") {
        return Ok(file);
    }
    let out = os::tool("tar").arg("-xzf").arg(&file).arg("-C").arg(part).arg("cnf-launcher").output().map_err(|e| format!("tar: {e}"))?;
    let new = part.join("cnf-launcher");
    if out.status.success() && new.is_file() { Ok(new) } else { Err("The download could not be unpacked.".into()) }
}

/// A program that runs can be renamed but not written over. If the new one can't take its place, the old one goes back.
fn swap(exe: &Path, new: &Path) -> Result<(), String> {
    let old = old(exe);
    let fail = |e: std::io::Error| format!("The launcher could not be replaced: {e}");
    if old.exists() {
        std::fs::remove_file(&old).map_err(fail)?;
    }
    std::fs::rename(exe, &old).map_err(fail)?;
    std::fs::rename(new, exe).map_err(|e| {
        let _ = std::fs::rename(&old, exe);
        fail(e)
    })
}

/// Undoes `install`, for when the new launcher can't be started.
pub fn back(exe: &Path) {
    if old(exe).is_file() && std::fs::remove_file(exe).is_ok() {
        let _ = std::fs::rename(old(exe), exe);
    }
}

/// The new launcher is open, so the one before it can go. (It may still be ending.)
pub fn tidy(exe: &Path) {
    let old = old(exe);
    for _ in 0..40 {
        if !old.exists() || std::fs::remove_file(&old).is_ok() {
            return;
        }
        std::thread::sleep(std::time::Duration::from_millis(250));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const WINDOWS: &str = "cnf-launcher.exe";
    const LINUX: &str = "cnf-launcher-linux-x64.tar.gz";

    /// A release with these files, each with an address and a digest of its own.
    fn said(tag: &str, files: &[&str]) -> Value {
        let files: Vec<Value> = files.iter().map(|f| serde_json::json!({ "name": f, "browser_download_url": format!("{FILES}{tag}/{f}"), "digest": sum(f) })).collect();
        serde_json::json!({ "tag_name": tag, "assets": files })
    }

    fn sum(file: &str) -> String {
        format!("sha256:{}", if file == WINDOWS { "A" } else { "B" }.repeat(64))
    }

    #[test]
    fn each_system_takes_its_own_file_from_a_newer_release() {
        assert!([WINDOWS, LINUX].contains(&os::ASSET));
        for (mine, other) in [(WINDOWS, LINUX), (LINUX, WINDOWS)] {
            let ask = |all: &[Value]| release(&Value::from(all).to_string(), FILES, mine);
            let both = |v: &str| said(&format!("v{v}"), &[other, mine]);
            // The newest one wins, in whatever order they come. One without this system's file, or with a tag of the old kind, counts for nothing.
            let r = ask(&[said("v99.0", &[other]), said("linux-v98.0", &[LINUX]), both("9.1"), both("9.10"), both("1.0"), both("9.9.9")]).unwrap().unwrap();
            assert_eq!((r.version.as_str(), r.url, r.sha256), ("9.10", format!("{FILES}v9.10/{mine}"), sum(mine)[7..].to_lowercase()));
            let (mut draft, mut early) = (both("9.1"), both("9.1"));
            draft["draft"] = true.into();
            early["prerelease"] = true.into();
            for none in [both("1.0"), both("0.9.9"), both(env!("CARGO_PKG_VERSION")), both("newest"), both("9.1.0.1"), said("v9.1", &[other]), said("v9.1", &[]), draft, early] {
                assert_eq!(ask(&[none.clone()]), Ok(None), "{none}");
            }
            for (key, odd) in [("browser_download_url", "https://example.com/cnf-launcher.exe"), ("digest", ""), ("digest", "sha256:12")] {
                let mut r = both("9.1");
                r["assets"][1][key] = odd.into();
                assert!(ask(&[r]).is_err(), "{key} {odd}");
            }
            assert_eq!(ask(&[]), Ok(None));
        }
        assert!(release("<html>", FILES, WINDOWS).is_err() && release("{}", FILES, WINDOWS).is_err());
        assert!(numbers("1.10") > numbers("1.9.9") && numbers("2") > numbers("1.99"));
    }

    #[test]
    fn notes_are_this_systems_newest_first() {
        let with = |tag: &str, file: &str, key: &str, v: Value| {
            let mut r = said(tag, &[file]);
            r["published_at"] = "2027-01-02T02:02:17Z".into();
            r["body"] = tag.into();
            r[key] = v;
            r
        };
        let all = Value::from(vec![with("v1.0", WINDOWS, "x", 1.into()), with("linux-v1.0", LINUX, "x", 1.into()), with("v1.10", WINDOWS, "body", Value::Null), with("v1.9", WINDOWS, "x", 1.into()), with("v3.0", WINDOWS, "draft", true.into()), with("v2.0", WINDOWS, "prerelease", true.into()), with("odd", WINDOWS, "x", 1.into())]).to_string();
        let got = |asset| notes(&all, asset).unwrap().into_iter().map(|(v, d, t)| { assert!(d.starts_with("2027")); (v, t) }).collect::<Vec<_>>();
        let say = |v: &str, t: &str| (v.to_owned(), t.to_owned());
        assert_eq!(got(WINDOWS), [say("1.10", ""), say("1.9", "v1.9"), say("1.0", "v1.0")]);
        assert_eq!(got(LINUX), [say("1.0", "linux-v1.0")]);
        assert!(notes("<html>", WINDOWS).is_err());
    }

    #[test]
    fn the_old_launcher_goes_back_if_the_new_one_fails() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-update-{}", std::process::id()));
        std::fs::create_dir_all(&t).unwrap();
        let (exe, new) = (t.join("cnf-launcher.exe"), t.join("new"));
        let text = |p: &Path| std::fs::read_to_string(p).unwrap_or_default();
        std::fs::write(&exe, "1").unwrap();
        assert!(swap(&exe, &new).is_err());
        assert_eq!(text(&exe), "1");
        std::fs::write(&new, "2").unwrap();
        swap(&exe, &new).unwrap();
        assert_eq!((text(&exe), text(&old(&exe))), ("2".into(), "1".into()));
        back(&exe);
        assert_eq!(text(&exe), "1");
        std::fs::write(&new, "3").unwrap();
        swap(&exe, &new).unwrap();
        tidy(&exe);
        assert!(text(&exe) == "3" && !old(&exe).exists());
        std::fs::remove_dir_all(&t).unwrap();
    }
}
