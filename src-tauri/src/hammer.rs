//! Tests that try to break things: the launcher is killed at any moment, files are damaged, and everything is asked for at once.
//! HAMMER=n makes them n times as long.
use crate::ini::{self, Change};
use crate::{keys, players, playtime, saves};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;

/// Numbers that are all over the place but the same in each run.
struct Dice(u64);
impl Dice {
    fn roll(&mut self, below: usize) -> usize {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 % below.max(1) as u64) as usize
    }
}

fn times(n: usize) -> usize {
    n * std::env::var("HAMMER").ok().and_then(|h| h.parse().ok()).unwrap_or(1)
}

fn place(name: &str) -> PathBuf {
    let t = std::env::temp_dir().join(format!("cnf-launcher-hammer-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&t);
    fs::create_dir_all(&t).unwrap();
    t
}

const FILES: usize = 12;
fn put(at: &Path, text: &str) {
    for i in 0..FILES {
        let d = at.join(format!("slot{}", i % 3));
        fs::create_dir_all(&d).unwrap();
        fs::write(d.join(i.to_string()), format!("{text} {i} {}", "x".repeat(3000))).unwrap();
    }
}
/// The one text that all files of a save have. Panics if one is missing, cut off, or from another save.
fn whole(at: &Path) -> String {
    let mut all: Vec<String> = (0..FILES).map(|i| {
        let t = fs::read_to_string(at.join(format!("slot{}", i % 3)).join(i.to_string())).unwrap_or_else(|e| panic!("{} {i}: {e}", at.display()));
        t.strip_suffix(&format!(" {i} {}", "x".repeat(3000))).unwrap_or_else(|| panic!("{} {i} is cut off", at.display())).to_owned()
    }).collect();
    all.dedup();
    assert_eq!(all.len(), 1, "{}: mixed {all:?}", at.display());
    all.remove(0)
}

/// Not a test of its own: what the next one starts and kills. It changes players and puts backups back, as fast as it can.
#[test]
fn worker() {
    let Some(root) = std::env::var_os("HAMMER_ROOT").map(PathBuf::from) else { return };
    let mut d = Dice(u64::from(std::process::id()) | 1);
    loop {
        saves::settle(&root).unwrap();
        players::settle(&root).unwrap();
        match d.roll(4) {
            0 => drop(saves::back_up_by_itself(&root).unwrap()),
            1 => {
                let who = players::read(&root).unwrap().now().to_owned();
                let mine: Vec<_> = saves::list(&root).into_iter().filter(|b| b.who == who).collect();
                if !mine.is_empty() {
                    let b = &mine[d.roll(mine.len())];
                    saves::restore(&root, &b.name, b.automatic).unwrap();
                }
            }
            _ => drop(players::choose(&root, 1 + d.roll(2) as u32).unwrap()),
        }
    }
}

#[test]
fn killed_at_any_moment_no_save_is_lost_or_mixed() {
    let t = place("kill");
    put(&t.join("data/GameSave"), "one");
    fs::write(t.join("data/settings.ini"), "who = one\n").unwrap();
    let two = players::add(&t, "Two").unwrap();
    players::choose(&t, two).unwrap();
    put(&t.join("data/GameSave"), "two");
    fs::write(t.join("data/settings.ini"), "who = two\n").unwrap();
    for id in [1, two] {
        players::choose(&t, id).unwrap();
        saves::back_up(&t).unwrap();
    }
    let mut d = Dice(7);
    for round in 0..times(40) {
        let mut c = std::process::Command::new(std::env::current_exe().unwrap()).args(["--exact", "hammer::worker"]).env("HAMMER_ROOT", &t).stdout(std::process::Stdio::null()).stderr(std::process::Stdio::piped()).spawn().unwrap();
        std::thread::sleep(Duration::from_millis(40 + d.roll(260) as u64));
        let ended = c.try_wait().unwrap();
        let _ = c.kill();
        let out = c.wait_with_output().unwrap();
        assert!(ended.is_none(), "round {round}: it stopped by itself: {}", String::from_utf8_lossy(&out.stderr));
        // What the launcher does when it is opened again.
        saves::settle(&t).unwrap();
        players::settle(&t).unwrap();
        for id in [1, two, 1] {
            players::choose(&t, id).unwrap();
            let who = if id == 1 { "one" } else { "two" };
            assert_eq!(whole(&t.join("data/GameSave")), who, "round {round}");
            assert_eq!(fs::read_to_string(t.join("data/settings.ini")).unwrap(), format!("who = {who}\n"));
        }
        for b in saves::list(&t) {
            let at = t.join("save-backups").join(if b.automatic { "automatic" } else { "" }).join(&b.name);
            assert_eq!(whole(&at), if b.who == "Two" { "two" } else { "one" }, "{}", b.name);
        }
    }
    fs::remove_dir_all(&t).unwrap();
}

/// Words that matter to the files, in any order, with rubbish between them.
fn rubbish(d: &mut Dice) -> String {
    const WORDS: [&str; 30] = ["[", "]", "=", "\n", "\r\n", "\r", " ", "\t", ";", "#", "|", "a", "b_1", "[x]", "[mouse]", "[native]", "[options]", "[groups]", "aim_key", "sensitivity", "Space", "W", "key:", "key:Space", "@LS_UP", "SPRINT", "é", "\u{feff}", "𝄞", "\0"];
    (0..d.roll(60)).map(|_| WORDS[d.roll(WORDS.len())]).collect()
}

#[test]
fn no_file_however_odd_stops_it() {
    let mut d = Dice(99);
    for i in 0..times(20_000) {
        let text = rubbish(&mut d);
        let c = Change { section: ["", "x", "mouse"][d.roll(3)].into(), key: "a".into(), value: "9".into() };
        let new = ini::change(&text, std::slice::from_ref(&c));
        let last = ini::parse(&new).into_iter().rev().find(|(s, k, _)| *s == c.section && *k == c.key);
        assert_eq!(last.map(|l| l.2).as_deref(), Some("9"), "{text:?} [{}]", c.section);
        assert_eq!(ini::parse(&ini::change(&new, std::slice::from_ref(&c))), ini::parse(&new), "{text:?} twice");
        // (This one reads the whole list of keys each time.)
        if i % 40 == 0 {
            keys::list(&text);
        }
        for row in ["sprint", "move_up", "jump"] {
            if let Ok(Some((new, _))) = keys::changed(&text, row, 0x20 + d.roll(0x60) as u16) {
                assert_eq!(new.lines().count(), text.lines().count(), "{text:?}");
            }
        }
        let _ = keys::with_mouse(&text, "sensitivity", "2");
    }
}

#[test]
fn any_keys_in_any_order_lose_nothing() {
    let (mut d, mut text) = (Dice(5), keys::USUAL.to_owned());
    let rows: Vec<String> = keys::list(&text)["groups"].as_array().unwrap().iter().flat_map(|g| g[1].as_array().unwrap().iter().map(|r| r["row"].as_str().unwrap().to_owned())).collect();
    let sorted = |t: &str| {
        let mut all: Vec<String> = t.lines().filter_map(|l| Some(l.split('#').next()?.split_once('=')?.0.trim().to_lowercase())).collect();
        all.sort();
        all
    };
    let begun = sorted(&text);
    let mut undo = Vec::new();
    for _ in 0..times(600) {
        let (row, key) = (&rows[d.roll(rows.len())], d.roll(0xE0) as u16);
        if let Ok(Some((new, names))) = keys::changed(&text, row, key) {
            let of = |t: &str| keys::list(t)["groups"].as_array().unwrap().iter().flat_map(|g| g[1].as_array().unwrap().clone()).find(|r| r["row"] == row.as_str()).unwrap()["key"].clone();
            assert_eq!((of(&text), of(&new)), (names[0].clone().into(), names[1].clone().into()));
            undo.push((row.clone(), names[0].clone(), text));
            text = new;
        }
    }
    assert!(undo.len() > times(200));
    assert_eq!(sorted(&text).len(), begun.len());
}

#[test]
fn a_clock_that_went_back_costs_no_backup() {
    let t = place("clock");
    put(&t.join("data/GameSave"), "now");
    for i in 10..30 {
        fs::create_dir_all(t.join(format!("save-backups/automatic/2999-01-{i} 10.00.00 Player 1"))).unwrap();
    }
    assert!(saves::back_up_by_itself(&t).unwrap());
    let made: Vec<_> = saves::list(&t).into_iter().filter(|b| !b.when.starts_with("2999")).collect();
    assert_eq!(made.len(), 1, "the new backup was deleted");
    assert_eq!(whole(&t.join("save-backups/automatic").join(&made[0].name)), "now");
    assert!(saves::list(&t).len() <= 10);
    // The same saves again: no second one.
    assert!(!saves::back_up_by_itself(&t).unwrap());
    fs::remove_dir_all(&t).unwrap();
}

#[test]
fn backups_follow_a_player_s_new_name() {
    let t = place("names");
    put(&t.join("data/GameSave"), "one");
    let two = players::add(&t, "Two").unwrap();
    saves::back_up(&t).unwrap();
    saves::back_up_by_itself(&t).unwrap();
    crate::rename_player(&t, 1, "Sam").unwrap();
    crate::rename_player(&t, two, "Player 1").unwrap();
    let who: Vec<String> = saves::list(&t).into_iter().map(|b| b.who).collect();
    assert_eq!(who, ["Sam", "Sam"]);
    crate::rename_player(&t, 1, "SAM").unwrap();
    assert!(saves::list(&t).iter().all(|b| b.who == "SAM"));
    fs::remove_dir_all(&t).unwrap();
}

#[test]
fn a_damaged_play_time_file_is_set_aside() {
    let t = place("time");
    let file = t.join("players/playtime.json");
    for bad in ["{ \"1\": ", "[]", "\0\0\0\0", "{\"1\":{\"total\":-1,\"last\":0}}"] {
        fs::create_dir_all(t.join("players")).unwrap();
        fs::write(&file, bad).unwrap();
        playtime::Session::new(&t, 1).expect("it goes on counting").so_far(Duration::from_secs(5)).unwrap();
        assert_eq!(playtime::read(&t).unwrap()[&1].total, 5);
        assert_eq!(fs::read_to_string(t.join("players/playtime-damaged.json")).unwrap(), bad);
    }
    fs::write(&file, format!("{{\"1\":{{\"total\":{},\"last\":0}}}}", u64::MAX)).unwrap();
    playtime::Session::new(&t, 1).unwrap().so_far(Duration::from_secs(5)).unwrap();
    fs::remove_dir_all(&t).unwrap();
}

#[test]
fn resetting_the_keys_twice_keeps_the_player_s() {
    let t = place("keys");
    ini::write(&keys::file(&t).unwrap(), "mine").unwrap();
    keys::reset(&t).unwrap();
    keys::reset(&t).unwrap();
    assert_eq!(fs::read_to_string(t.join("keyboard/truekeys-old.ini")).unwrap(), "mine");
    fs::remove_dir_all(&t).unwrap();
}

#[test]
fn the_last_of_two_lines_counts() {
    let own = ini::parse("mods = on\nmods = off\nkeyboard = off\n[x]\nkeyboard = on\n");
    assert!(!crate::is_on(&own, "mods") && !crate::is_on(&own, "keyboard"));
}

#[test]
fn a_thousand_backups_are_listed_quickly() {
    let t = place("many");
    for i in 0..1000 {
        fs::create_dir_all(t.join(format!("save-backups/2026-{:02}-{:02} 10.00.{:02}", 1 + i % 12, 1 + i % 28, i % 60))).unwrap();
    }
    let begun = std::time::Instant::now();
    let n = saves::list(&t).len();
    assert!(n > 400 && begun.elapsed() < Duration::from_secs(2), "{n} in {:?}", begun.elapsed());
    fs::remove_dir_all(&t).unwrap();
}
