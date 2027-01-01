//! Players: each has saves and cnf settings of their own. Those of the chosen player are in data\, where cnf looks for them; the others'
//! wait in players\<id>\. Choosing a player moves folders and nothing else: nothing is ever copied over or deleted. The caches are shared.
use crate::ini;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

/// What belongs to a player, by its name in data\.
const OWN: [&str; 2] = ["GameSave", "settings.ini"];
const MOST: usize = 6;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Player {
    pub id: u32,
    pub name: String,
}
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Players {
    pub active: u32,
    pub list: Vec<Player>,
}

impl Players {
    pub fn now(&self) -> &str {
        self.list.iter().find(|p| p.id == self.active).map_or("", |p| &p.name)
    }
}

fn file(root: &Path) -> PathBuf {
    root.join("players").join("players.json")
}
fn home(root: &Path, id: u32) -> PathBuf {
    root.join("players").join(id.to_string())
}

/// Without a list there is one player, whose saves are those in data\.
pub fn read(root: &Path) -> Result<Players, String> {
    let f = file(root);
    let text = ini::read(&f)?;
    if text.trim().is_empty() {
        return Ok(Players { active: 1, list: vec![Player { id: 1, name: "Player 1".into() }] });
    }
    let p: Players = serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|e| format!("{}: {e}", f.display()))?;
    if p.list.iter().any(|x| x.id == p.active) { Ok(p) } else { Err(format!("{}: the chosen player is not in the list.", f.display())) }
}

fn write(root: &Path, p: &Players) -> Result<(), String> {
    let f = file(root);
    std::fs::create_dir_all(root.join("players")).map_err(|e| format!("{}: {e}", f.display()))?;
    ini::write(&f, &serde_json::to_string_pretty(p).map_err(|e| e.to_string())?)
}

/// Moves what belongs to a player from one folder to the other. Something of the same name there stops it before anything is moved.
fn carry(from: &Path, to: &Path) -> Result<(), String> {
    // (Not being able to look is not the same as nothing being there.)
    let there = |p: &Path| p.try_exists().map_err(|e| format!("{}: {e}", p.display()));
    let mut all = Vec::new();
    for n in OWN {
        if there(&from.join(n))? {
            all.push((from.join(n), to.join(n)));
        }
    }
    let mut taken = Vec::new();
    for (a, b) in &all {
        if there(b)? {
            taken.push((a, b));
        }
    }
    if let Some((a, b)) = taken.first() {
        return Err(format!("Both {} and {} are there. Nothing was changed: move one of them elsewhere first.", a.display(), b.display()));
    }
    for (a, b) in all {
        std::fs::create_dir_all(to).map_err(|e| format!("{}: {e}", to.display()))?;
        ini::rename(&a, &b).map_err(|e| format!("{} could not be moved: {e}", a.display()))?;
    }
    Ok(())
}

/// Brings home what an interrupted change of players left in the chosen player's folder.
pub fn settle(root: &Path) -> Result<(), String> {
    carry(&home(root, read(root)?.active), &root.join("data"))
}

pub fn choose(root: &Path, id: u32) -> Result<Players, String> {
    settle(root)?;
    let mut p = read(root)?;
    if !p.list.iter().any(|x| x.id == id) {
        return Err("There is no such player.".into());
    }
    if p.active == id {
        return Ok(p);
    }
    let (data, old) = (root.join("data"), home(root, p.active));
    // (Until the list is written the old player is the chosen one, so settle() undoes a half-done move.)
    p.active = id;
    if let Err(e) = carry(&data, &old).and_then(|_| write(root, &p)) {
        let _ = settle(root);
        return Err(e);
    }
    settle(root)?;
    Ok(p)
}

fn clean(name: &str, p: &Players, but: u32) -> Result<String, String> {
    let n: String = name.chars().filter(|c| !c.is_control() && !r#"\/:*?"<>|"#.contains(*c)).collect();
    let n: String = n.split_whitespace().collect::<Vec<_>>().join(" ").chars().take(16).collect::<String>().trim_matches(['.', ' ']).to_owned();
    if n.is_empty() {
        return Err("Type a name first.".into());
    }
    if p.list.iter().any(|x| x.id != but && x.name.to_lowercase() == n.to_lowercase()) { Err(format!("There is a {n} already.")) } else { Ok(n) }
}

pub fn rename(root: &Path, id: u32, name: &str) -> Result<Players, String> {
    let mut p = read(root)?;
    let n = clean(name, &p, id)?;
    p.list.iter_mut().find(|x| x.id == id).ok_or("There is no such player.")?.name = n;
    write(root, &p)?;
    Ok(p)
}

/// A new player starts without saves and with a copy of the chosen player's settings, as those fit this PC.
pub fn add(root: &Path, name: &str) -> Result<u32, String> {
    let mut p = read(root)?;
    if p.list.len() >= MOST {
        return Err(format!("There is room for {MOST} players."));
    }
    let name = clean(name, &p, 0)?;
    let mut id = p.list.iter().map(|x| x.id).max().unwrap_or(0) + 1;
    while home(root, id).exists() {
        id += 1;
    }
    let (at, ini) = (home(root, id), root.join("data").join("settings.ini"));
    std::fs::create_dir_all(&at).map_err(|e| format!("{}: {e}", at.display()))?;
    if ini.is_file() {
        std::fs::copy(&ini, at.join("settings.ini")).map_err(|e| format!("The settings could not be copied: {e}"))?;
    }
    p.list.push(Player { id, name });
    write(root, &p)?;
    Ok(id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn place(name: &str) -> PathBuf {
        let t = std::env::temp_dir().join(format!("cnf-launcher-players-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&t);
        fs::create_dir_all(t.join("data/GameSave")).unwrap();
        fs::write(t.join("data/GameSave/save"), "one").unwrap();
        fs::write(t.join("data/settings.ini"), "hdr = on").unwrap();
        fs::write(t.join("data/pipelines.blobs"), "shared").unwrap();
        t
    }
    fn save(t: &Path) -> Option<String> {
        fs::read_to_string(t.join("data/GameSave/save")).ok()
    }

    #[test]
    fn each_player_has_their_own() {
        let t = place("own");
        assert_eq!(read(&t).unwrap().now(), "Player 1");
        let two = add(&t, "  Guest:  Two ").unwrap();
        assert_eq!(save(&t).unwrap(), "one");
        assert_eq!(choose(&t, two).unwrap().now(), "Guest Two");
        assert_eq!(save(&t), None);
        assert_eq!(fs::read_to_string(t.join("data/settings.ini")).unwrap(), "hdr = on");
        fs::create_dir(t.join("data/GameSave")).unwrap();
        fs::write(t.join("data/GameSave/save"), "two").unwrap();
        fs::write(t.join("data/settings.ini"), "hdr = off").unwrap();
        choose(&t, 1).unwrap();
        assert_eq!(save(&t).unwrap(), "one");
        assert_eq!(fs::read_to_string(t.join("data/settings.ini")).unwrap(), "hdr = on");
        choose(&t, two).unwrap();
        choose(&t, two).unwrap();
        assert_eq!(save(&t).unwrap(), "two");
        assert_eq!(fs::read_to_string(t.join("data/pipelines.blobs")).unwrap(), "shared");
        assert!(choose(&t, 9).is_err());
        assert!(add(&t, "guest two").is_err() && add(&t, " ?. ").is_err() && rename(&t, 1, "Guest Two").is_err());
        assert_eq!(rename(&t, 1, "One").unwrap().list[0].name, "One");
        fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn an_interrupted_change_is_put_right_and_nothing_is_written_over() {
        let t = place("cut");
        let two = add(&t, "Two").unwrap();
        // Cut off after the first move: the saves are out, the old player is still the chosen one.
        fs::create_dir_all(home(&t, 1)).unwrap();
        fs::rename(t.join("data/GameSave"), home(&t, 1).join("GameSave")).unwrap();
        settle(&t).unwrap();
        assert_eq!(save(&t).unwrap(), "one");
        // Cut off after the list was written: the new player's things are not home yet.
        choose(&t, two).unwrap();
        fs::rename(t.join("data/settings.ini"), home(&t, two).join("settings.ini")).unwrap();
        settle(&t).unwrap();
        assert!(t.join("data/settings.ini").is_file());
        // Saves in both places: refused, and both stay.
        fs::create_dir_all(t.join("data/GameSave")).unwrap();
        fs::create_dir_all(home(&t, two).join("GameSave")).unwrap();
        assert!(settle(&t).is_err() && choose(&t, 1).is_err());
        assert!(t.join("data/GameSave").is_dir() && home(&t, two).join("GameSave").is_dir());
        assert_eq!(fs::read_to_string(home(&t, 1).join("GameSave/save")).unwrap(), "one");
        fs::remove_dir_all(&t).unwrap();
    }

    // (Only Windows holds on to open files.)
    #[cfg(windows)]
    #[test]
    fn a_save_in_use_leaves_everything_as_it_was() {
        use std::os::windows::fs::OpenOptionsExt;
        let t = place("busy");
        let two = add(&t, "Two").unwrap();
        let held = fs::OpenOptions::new().read(true).share_mode(1).open(t.join("data/settings.ini")).unwrap();
        assert!(choose(&t, two).is_err());
        drop(held);
        assert_eq!(read(&t).unwrap().active, 1);
        assert_eq!(save(&t).unwrap(), "one");
        assert!(t.join("data/settings.ini").is_file());
        fs::remove_dir_all(&t).unwrap();
    }
}
