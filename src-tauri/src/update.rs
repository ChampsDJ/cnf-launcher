//! Updating the launcher: the newest release on GitHub is asked for, and put in the place of this one when the user says so.
//! Only the launcher's own file is changed. What is downloaded must be the file whose SHA-256 GitHub gives for that release.
use crate::os;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};

const RELEASES: &str = "https://api.github.com/repos/ChampsDJ/cnf-launcher/releases?per_page=50";
const FILES: &str = "https://github.com/ChampsDJ/cnf-launcher/releases/download/";
pub const NEWS: &str = "https://github.com/ChampsDJ/cnf-launcher/releases";

#[derive(Debug, PartialEq)]
pub struct Release {
    pub version: String,
    url: String,
    sha256: String,
}

/// Where to ask: (the releases, what its files' addresses begin with, curl's rule for both). The tests have a place of their own,
/// which can only be on this PC.
fn place() -> (String, String, &'static str) {
    match std::env::var("CNF_LAUNCHER_UPDATES").ok().filter(|u| u.starts_with("http://127.0.0.1:")) {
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

/// The newest of GitHub's releases for this system, if it is newer than this launcher. Windows and Linux have releases of their own
/// (v1.0 and linux-v1.0); one without this system's file is not for it. Linux is offered pre-releases too, as it starts out as one.
fn release(said: &str, files: &str) -> Result<Option<Release>, String> {
    let odd = || "GitHub gave an answer the launcher doesn't understand.".to_owned();
    let all: Vec<Value> = serde_json::from_str(said).map_err(|_| odd())?;
    let ours = all.iter().filter_map(|r| {
        if r["draft"] == true || (cfg!(windows) && r["prerelease"] == true) {
            return None;
        }
        let version = r["tag_name"].as_str()?.strip_prefix(os::TAG)?;
        let file = r["assets"].as_array()?.iter().find(|f| f["name"] == os::ASSET)?;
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

fn curl(url: &str, rule: &str, more: &[&str]) -> Result<Vec<u8>, String> {
    let mut c = os::tool("curl");
    c.args(["--fail", "--silent", "--show-error", "--location", "--proto", rule, "--user-agent", "cnf-launcher", "--connect-timeout", "15"]).args(more).arg(url);
    let out = c.output().map_err(|e| format!("curl could not be started: {e}"))?;
    if out.status.success() { Ok(out.stdout) } else { Err(format!("GitHub could not be reached. {}", String::from_utf8_lossy(&out.stderr).trim())) }
}

pub fn find() -> Result<Option<Release>, String> {
    let (releases, files, rule) = place();
    release(&String::from_utf8_lossy(&curl(&releases, rule, &["--max-time", "30"])?), &files)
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

fn fetch(r: &Release, part: &Path) -> Result<PathBuf, String> {
    let file = part.join(os::ASSET);
    curl(&r.url, place().2, &["--max-time", "900", "--max-filesize", "200000000", "--output", &file.to_string_lossy()])?;
    let bytes = std::fs::read(&file).map_err(|e| format!("The download could not be read: {e}"))?;
    let is: String = Sha256::digest(&bytes).iter().map(|b| format!("{b:02x}")).collect();
    if is != r.sha256 {
        return Err("The download isn't the file GitHub describes, so it wasn't used. Try again later.".into());
    }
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

    fn said(tag: &str, name: &str, url: &str, digest: &str) -> Value {
        serde_json::json!({ "tag_name": tag, "assets": [{ "name": "other", "browser_download_url": "x" }, { "name": name, "browser_download_url": url, "digest": digest }] })
    }

    #[test]
    fn only_a_newer_release_for_this_system_is_taken() {
        let (url, sum) = (format!("{FILES}x/{}", os::ASSET), format!("sha256:{}", "A".repeat(64)));
        let good = |v: &str| said(&format!("{}{v}", os::TAG), os::ASSET, &url, &sum);
        let ask = |all: &[Value]| release(&Value::from(all).to_string(), FILES);
        // The newest one wins, in whatever order they come, and the other system's count for nothing.
        let r = ask(&[said("other-v99.0", "another", &url, &sum), good("9.1"), good("9.10"), good("1.0"), good("9.9.9")]).unwrap().unwrap();
        assert_eq!((r.version.as_str(), r.sha256), ("9.10", "a".repeat(64)));
        let mut draft = good("9.1");
        draft["draft"] = true.into();
        for none in [good("1.0"), good("0.9.9"), good(env!("CARGO_PKG_VERSION")), good("newest"), good("9.1.0.1"), said(&format!("{}9.1", os::TAG), "another", &url, &sum), draft] {
            assert_eq!(ask(&[none.clone()]), Ok(None), "{none}");
        }
        let mut early = good("9.1");
        early["prerelease"] = true.into();
        assert_eq!(ask(&[early]).unwrap().is_some(), cfg!(not(windows)));
        for (url, sum) in [("https://example.com/cnf-launcher.exe", sum.as_str()), (&url, ""), (&url, "sha256:12")] {
            assert!(ask(&[said(&format!("{}9.1", os::TAG), os::ASSET, url, sum)]).is_err(), "{url} {sum}");
        }
        assert_eq!(ask(&[]), Ok(None));
        assert!(release("<html>", FILES).is_err() && release("{}", FILES).is_err());
        assert!(numbers("1.10") > numbers("1.9.9") && numbers("2") > numbers("1.99"));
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
