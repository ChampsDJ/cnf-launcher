//! How long each player has played, in players\playtime.json. Counted while the launcher is open, which it is unless it is closed during
//! the game.
use crate::ini;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::time::Duration;

/// In seconds.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, Default, PartialEq)]
pub struct Played {
    pub total: u64,
    pub last: u64,
}
/// By the player's number.
type All = BTreeMap<u32, Played>;

fn file(root: &Path) -> PathBuf {
    root.join("players").join("playtime.json")
}

pub fn read(root: &Path) -> Result<All, String> {
    let text = ini::read(&file(root))?;
    if text.trim().is_empty() {
        return Ok(All::new());
    }
    serde_json::from_str(&text).map_err(|e| format!("{}: {e}", file(root).display()))
}

/// A damaged file is kept under another name, so that the time is counted again.
fn set_damaged_aside(root: &Path) {
    if ini::read(&file(root)).is_ok() && read(root).is_err() {
        let _ = ini::rename(&file(root), &file(root).with_file_name("playtime-damaged.json"));
    }
}

/// One run of the game.
pub struct Session {
    root: PathBuf,
    player: u32,
    before: u64,
}

impl Session {
    /// None: the file can't be read. It is left as it is then.
    pub fn new(root: &Path, player: u32) -> Option<Session> {
        set_damaged_aside(root);
        let before = read(root).ok()?.get(&player).map_or(0, |p| p.total);
        Some(Session { root: root.to_owned(), player, before })
    }

    /// Writes down how long it has been so far.
    pub fn so_far(&self, long: Duration) -> Result<(), String> {
        let mut all = read(&self.root)?;
        all.insert(self.player, Played { total: self.before.saturating_add(long.as_secs()), last: long.as_secs() });
        ini::write(&file(&self.root), &serde_json::to_string_pretty(&all).map_err(|e| e.to_string())?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_player_has_their_own_time() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-playtime-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&t);
        assert!(read(&t).unwrap().is_empty());
        let s = Session::new(&t, 1).unwrap();
        // (Each time it is written it counts from the start of this run.)
        s.so_far(Duration::from_secs(60)).unwrap();
        s.so_far(Duration::from_secs(95)).unwrap();
        Session::new(&t, 2).unwrap().so_far(Duration::from_secs(5)).unwrap();
        Session::new(&t, 1).unwrap().so_far(Duration::from_secs(10)).unwrap();
        let all = read(&t).unwrap();
        assert_eq!((all[&1], all[&2]), (Played { total: 105, last: 10 }, Played { total: 5, last: 5 }));
        // A file that is damaged meanwhile is not written over.
        std::fs::write(file(&t), "{ \"1\": ").unwrap();
        assert!(s.so_far(Duration::from_secs(1)).is_err());
        assert_eq!(std::fs::read_to_string(file(&t)).unwrap(), "{ \"1\": ");
        std::fs::remove_dir_all(&t).unwrap();
    }
}
