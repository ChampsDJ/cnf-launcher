//! The CNF launcher: cnf's settings, the console presets and PLAY. Everything it keeps is in its own folder, the play folder. cnf itself
//! always uses %LOCALAPPDATA%\cnf (on Linux the one in Proton's prefix), which is a folder link to data\ here; the launcher makes the
//! link if it is gone.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ini;
#[cfg(windows)]
mod keyboard;
mod keys;
#[cfg(windows)]
mod menyoo;
#[cfg(windows)]
mod mods;
mod os;
mod players;
mod playtime;
mod saves;
mod screens;
mod shaders;
mod skip;
mod update;
#[cfg(test)]
mod hammer;

use ini::Change;
use serde_json::{Value, json};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant, SystemTime};
use tauri::{Emitter, Manager};

const GAME_EXE: &str = "game_scarlett_master.exe";
static ROOT: OnceLock<PathBuf> = OnceLock::new();
/// The launcher's own file, as it was at the start.
static OWN: OnceLock<PathBuf> = OnceLock::new();
/// How the last run ended, for the page.
static LAST: Mutex<Option<String>> = Mutex::new(None);

fn root() -> &'static Path {
    ROOT.get().expect("root")
}
fn data() -> PathBuf {
    root().join("data")
}
fn logs() -> PathBuf {
    root().join("logs")
}
fn settings_ini() -> PathBuf {
    data().join("settings.ini")
}
fn launcher_ini() -> PathBuf {
    root().join("launcher.ini")
}

/// The game's executable: the one in cnf's game.txt, else the first one found in a folder beside this one.
fn game() -> Option<PathBuf> {
    let text = ini::read(&os::game_txt(&data())).unwrap_or_default();
    let named = text.trim_start_matches('\u{feff}').lines().map(|l| l.trim().trim_matches('"')).find(|l| !l.is_empty()).map(PathBuf::from);
    named.filter(|p| p.is_file()).or_else(|| {
        let beside = root().parent()?;
        std::fs::read_dir(beside).ok()?.flatten().map(|d| d.path().join(GAME_EXE)).find(|p| p.is_file())
    })
}

fn game_problem() -> Option<String> {
    let Some(g) = game() else { return Some(format!("Choose the game's folder first, the one with {GAME_EXE} in it.")) };
    if !g.is_file() {
        return Some(format!("{} is not there.", g.display()));
    }
    (!g.with_file_name("shaders.rpf").is_file()).then(|| "The game's folder doesn't have the whole game: shaders.rpf is missing.".to_owned())
}

/// Puts right what was interrupted: first a backup that was being put back, then a change of players.
fn settle() -> Result<(), String> {
    saves::settle(root())?;
    players::settle(root())
}

/// (section, key, value) of settings.ini, and the launcher's own options (wait_for_shaders kept its name from the first launcher).
#[tauri::command(async)]
fn state() -> Result<Value, String> {
    let running = os::cnf_runs();
    // What is wrong with the players is said, and the rest is shown all the same.
    let mut trouble = None;
    if !running {
        let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
        trouble = settle().err();
    }
    let players = players::read(root()).map_err(|e| trouble = Some(e)).ok();
    let settings = ini::parse(&ini::read(&settings_ini())?);
    let own = ini::parse(&ini::read(&launcher_ini())?);
    Ok(json!({
        "settings": settings, "own": own, "game": game(), "problem": game_problem(), "running": running, "players": players, "trouble": trouble, "played": playtime::read(root()).unwrap_or_default(), "root": root(), "mfg": cfg!(windows) && mfg_file().is_file(), "keyboard": cfg!(windows), "screens": screens::list(),
        "last": *LAST.lock().unwrap_or_else(|e| e.into_inner()), "stutter": cfg!(windows) && darner().is_file(), "version": env!("CARGO_PKG_VERSION"),
    }))
}

#[tauri::command(async)]
fn running() -> bool {
    os::cnf_runs()
}

/// One after the other, as each reads the file, changes it and writes it.
static WRITING: Mutex<()> = Mutex::new(());
/// The game is not started while the player changes.
static STARTING: Mutex<()> = Mutex::new(());

#[tauri::command(async)]
fn set_values(changes: Vec<Change>) -> Result<(), String> {
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    let (own, cnf): (Vec<Change>, Vec<Change>) = changes.into_iter().partition(|c| c.section == "@");
    let own: Vec<Change> = own.into_iter().map(|c| Change { section: String::new(), ..c }).collect();
    if !own.is_empty() {
        ini::apply(&launcher_ini(), &own)?;
    }
    if cnf.is_empty() {
        return Ok(());
    }
    // (The player's own file may still be in their folder, if a change of players was cut off. A new one here would be in its way.)
    if !settings_ini().exists() {
        players::settle(root())?;
    }
    ini::apply(&settings_ini(), &cnf)
}

/// Chooses a player. Not while the game runs, as it writes saves and settings where the next player's would be.
#[tauri::command(async)]
fn player_choose(id: u32) -> Result<(), String> {
    let _start = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    if os::cnf_runs() {
        return Err("Close the game first, then change the player.".into());
    }
    players::choose(root(), id).map(|_| ())
}

#[tauri::command(async)]
fn player_add(name: String) -> Result<u32, String> {
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    players::add(root(), &name)
}

#[tauri::command(async)]
fn player_rename(id: u32, name: String) -> Result<(), String> {
    let _start = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    rename_player(root(), id, &name)
}

#[tauri::command(async)]
fn sizes() -> Value {
    fn size(dir: &Path) -> u64 {
        let Ok(rd) = std::fs::read_dir(dir) else { return 0 };
        rd.flatten().map(|e| if e.file_type().is_ok_and(|t| t.is_dir()) { size(&e.path()) } else { e.metadata().map_or(0, |m| m.len()) }).sum()
    }
    json!({ "texture": size(&data().join("texture_cache")), "data": size(&data().join("zlib_cache")), "saves": size(&data().join("GameSave")), "shaders": shaders::size(&data()) })
}

/// The game's executable in the folder the user chose, if the game is really there.
fn game_in(folder: &Path) -> Result<PathBuf, String> {
    let exe = folder.join(GAME_EXE);
    if !exe.is_file() {
        return Err(format!("{GAME_EXE} is not in that folder. Choose the folder it's in."));
    }
    if !folder.join("shaders.rpf").is_file() {
        return Err("That folder doesn't have the whole game: shaders.rpf is missing.".into());
    }
    Ok(exe)
}

/// Lets the user choose the game's folder. None: it was cancelled.
#[tauri::command(async)]
fn pick_game(window: tauri::WebviewWindow) -> Result<Option<PathBuf>, String> {
    let start = game().and_then(|g| g.parent().map(Path::to_owned)).filter(|d| d.is_dir());
    let Some(folder) = os::pick(&window, start)? else { return Ok(None) };
    let path = game_in(&folder)?;
    ini::write(&os::game_txt(&data()), &format!("{}{}", path.display(), os::LINE))?;
    Ok(Some(path))
}

/// Makes `link` lead to `target`. Never moves or deletes anything.
fn ensure_link(link: &Path, target: &Path) -> Result<(), String> {
    std::fs::create_dir_all(target).map_err(|e| format!("{}: {e}", target.display()))?;
    if std::fs::symlink_metadata(link).is_err() {
        os::make_link(link, target);
    }
    match (std::fs::canonicalize(link), std::fs::canonicalize(target)) {
        (Ok(a), Ok(b)) if a == b => Ok(()),
        (Err(_), _) => Err(format!("The folder link {} could not be made or leads nowhere.", link.display())),
        _ => Err(format!("{} is not linked to {}, so saves and caches would go to the wrong place. Move what is in it into the data folder, delete the empty folder, then press Play again.", link.display(), target.display())),
    }
}

/// The MFG Unlocker mod. cnf loads it when it is bin\winmm.dll.
fn mfg_file() -> PathBuf {
    root().join("tools").join("mfg").join("MFGUnlocker.dll")
}

#[cfg(any(windows, test))]
/// Puts a copy of `mod_file` at `place`, or takes that copy away. A file of another kind there is left alone.
fn place_mod(mod_file: &Path, place: &Path, wanted: bool) -> Result<(), String> {
    let Ok(ours) = std::fs::read(mod_file) else { return Ok(()) };
    let there = std::fs::read(place).ok();
    let done = match (&there, wanted) {
        (None, true) if !place.exists() => std::fs::write(place, &ours),
        (Some(t), false) if *t == ours => std::fs::remove_file(place),
        _ => Ok(()),
    };
    done.map_err(|e| format!("MFG Unlocker: {}: {e}", place.display()))
}

/// The environment for cnf from the launcher's own options. (name, None): taken out if the launcher was started with it.
fn environment(own: &[(String, String, String)]) -> Vec<(&'static str, Option<String>)> {
    let get = |k: &str| own.iter().rev().find(|(s, key, _)| s.is_empty() && key == k).map(|(_, _, v)| v.as_str());
    let on = |k: &str, yes: &str| (get(k) == Some("on")).then(|| yes.to_owned());
    vec![
        ("CNF_PIPELINE_WAIT_MS", (get("wait_for_shaders") != Some("off")).then(|| "0".to_owned())),
        ("CNF_LOCAL_BUDGET_MIB", get("vram_cap").filter(|v| v.parse::<u32>().is_ok_and(|n| n >= 2048)).map(str::to_owned)),
        ("CNF_NO_FRAME_GENERATION", on("no_frame_generation", "1")),
        ("CNF_STREAMLINE_LOG", on("streamline_log", "verbose")),
        ("CNF_NO_TEXTURE_CACHE", on("no_texture_cache", "1")),
        ("CNF_NO_ZLIB_CACHE", on("no_data_cache", "1")),
    ]
}

#[tauri::command(async)]
fn play(app: tauri::AppHandle) -> Result<Option<String>, String> {
    start(app, false)
}

/// Starts the game, lets it build its shaders, and closes it.
#[tauri::command(async)]
fn shaders_prepare(app: tauri::AppHandle) -> Result<Option<String>, String> {
    start(app, true)
}

/// Deletes the shaders cnf has built. It builds them again.
#[tauri::command(async)]
fn shaders_clear() -> Result<(), String> {
    let _start = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    if os::cnf_runs() {
        return Err("Close the game first, then clear the shader cache.".into());
    }
    shaders::clear(&data())
}

/// What went wrong with the backup of the saves, if anything did: the game starts all the same.
fn start(app: tauri::AppHandle, prepare: bool) -> Result<Option<String>, String> {
    let _one = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    if os::cnf_runs() {
        return Err("CNF is already running.".into());
    }
    let exe = root().join("bin").join("cnf.exe");
    if !exe.is_file() {
        return Err(format!("{} is missing.", exe.display()));
    }
    if let Some(p) = game_problem() {
        return Err(p);
    }
    {
        let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
        settle()?;
    }
    let game = game().expect("checked");
    ensure_link(&os::cnf_folder()?, &data())?;
    std::fs::create_dir_all(logs()).map_err(|e| format!("{}: {e}", logs().display()))?;
    let mut cmd = os::cnf(root(), &game, &logs())?;
    let mut own = ini::parse(&ini::read(&launcher_ini())?);
    // Mods that were put in without the launcher are its own from now on, unless they were turned off here.
    #[cfg(windows)]
    if keyboard::take_over(root())? && !own.iter().any(|(_, key, _)| key == "mods") {
        set_values(vec![Change { section: "@".into(), key: "mods".into(), value: "on".into() }])?;
        own.push((String::new(), "mods".into(), "on".into()));
    }
    let on = |k: &str| is_on(&own, k);
    let no_backup = if own.iter().rev().any(|(_, key, v)| key == "backup_saves" && v == "off") { None } else { saves::back_up_by_itself(root()).err() };
    for (name, value) in environment(&own) {
        match value {
            Some(v) => cmd.env(name, v),
            None => cmd.env_remove(name),
        };
    }
    #[cfg(windows)]
    place_mod(&mfg_file(), &root().join("bin").join("winmm.dll"), on("mfg_unlocker"))?;
    #[cfg(windows)]
    let (keys, on_start) = (on("keyboard"), on("skip_start"));
    #[cfg(windows)]
    let press = if prepare { "always" } else if on_start { "1" } else { "0" };
    #[cfg(windows)]
    cmd.env("CNF_LAUNCHER_START", press);
    #[cfg(windows)]
    let mods_on = on("mods");
    #[cfg(windows)]
    let mods = mods_on && !prepare && mods::there(root());
    #[cfg(windows)]
    if mods {
        cmd.env("CNF_LAUNCHER_MODS", mods::folder(root()));
    } else {
        cmd.env_remove("CNF_LAUNCHER_MODS");
    }
    #[cfg(windows)]
    match keyboard::place(root(), &logs(), keys || press != "0" || mods, keys)? {
        Some(folder) => cmd.env("CNF_LAUNCHER_KEYBOARD", folder),
        None => cmd.env_remove("CNF_LAUNCHER_KEYBOARD"),
    };
    let screen = own.iter().rev().find(|(section, key, _)| section.is_empty() && key == "screen").map(|(_, _, v)| v.clone());
    #[cfg(target_os = "linux")]
    let was = screens::say(screen.as_deref());
    *LAST.lock().unwrap_or_else(|e| e.into_inner()) = None;
    let since = SystemTime::now();
    let mut child = cmd.spawn().map_err(|e| {
        #[cfg(target_os = "linux")]
        was.iter().for_each(|w| screens::back(w));
        format!("cnf.exe could not be started: {e}")
    })?;
    let (process, ended) = (os::finder(&child), Arc::new(AtomicBool::new(false)));
    // (The handle stays good: `child` is let go only after the intro's thread has ended.)
    let intro = on("skip_intro").then(|| {
        let ended = ended.clone();
        std::thread::spawn(move || skip::intro(process, || !ended.load(Ordering::Relaxed)))
    });
    #[cfg(windows)]
    if let Some(s) = screens::picked(&screens::list(), screen.as_deref()).filter(|s| !s.main).cloned() {
        let ended = ended.clone();
        std::thread::spawn(move || screens::keep_on(&s, os::cnf_ids, || !ended.load(Ordering::Relaxed) || os::cnf_runs()));
    }
    std::thread::spawn(move || {
        let w = app.get_webview_window("main");
        if let Some(w) = &w {
            let _ = w.emit("game", true);
        }
        let never = os::until_it_starts(&mut child, &logs(), |text| {
            let _ = app.emit("note", text);
        });
        // (Written down each minute too, as the launcher can be closed during the game.)
        let session = (!prepare && never.is_none()).then(|| players::read(root()).ok().and_then(|p| playtime::Session::new(root(), p.active))).flatten().map(Arc::new);
        let (begun, over) = (Instant::now(), Arc::new(AtomicBool::new(false)));
        let minutes = session.clone().map(|s| {
            let over = over.clone();
            std::thread::spawn(move || {
                let mut next = Duration::from_secs(60);
                while !over.load(Ordering::Relaxed) {
                    std::thread::sleep(Duration::from_millis(500));
                    if begun.elapsed() >= next {
                        let _ = s.so_far(begun.elapsed());
                        next += Duration::from_secs(60);
                    }
                }
            })
        });
        // None: it only plays. Else whether the shaders were built.
        let built = (prepare && never.is_none()).then(|| {
            let done = shaders::follow(&logs(), since, os::cnf_runs, |text| {
                let _ = app.emit("note", text);
            });
            if done && !os::close(&child) {
                let _ = app.emit("note", "The shaders are ready. Close the game, or keep playing.");
            }
            done
        });
        if never.is_none()
            && !prepare
            && let Some(w) = &w
        {
            std::thread::sleep(Duration::from_millis(900));
            let _ = w.minimize();
        }
        let code = child.wait().ok().and_then(|s| s.code());
        ended.store(true, Ordering::Relaxed);
        if let Some(what) = intro.and_then(|t| t.join().ok()) {
            let _ = std::fs::write(logs().join("launcher-intro.txt"), format!("{what}{}", os::LINE));
        }
        // (cnf can end and start itself again.)
        while os::cnf_runs() {
            std::thread::sleep(Duration::from_secs(1));
        }
        over.store(true, Ordering::Relaxed);
        let long = begun.elapsed();
        if let Some(t) = minutes {
            let _ = t.join();
        }
        if let Some(s) = session {
            let _ = s.so_far(long);
        }
        os::tidy();
        #[cfg(target_os = "linux")]
        was.iter().for_each(|w| screens::back(w));
        #[cfg(windows)]
        let off = keyboard::trouble(&logs(), keys, mods);
        #[cfg(windows)]
        if !keys && !on_start && !mods_on {
            // (It was there for Prepare Shaders alone.)
            let _ = keyboard::place(root(), &logs(), false, false);
        }
        #[cfg(not(windows))]
        let off: Option<String> = None;
        let text = match (never, code) {
            (Some(why), _) => why,
            (_, Some(0)) if built == Some(true) => "The shaders are ready.".to_owned(),
            (_, Some(0)) if built == Some(false) => "The game was closed before all shaders were built. Prepare Shaders goes on from there.".to_owned(),
            (_, Some(0)) if off.is_some() => off.unwrap_or_default(),
            (_, Some(0)) => "The game closed normally.".to_owned(),
            (_, c) => format!("CNF ended with exit code {}. {}", c.unwrap_or(-1), newest_log().map_or("It left no log.".to_owned(), |n| format!("Newest log: {n}"))),
        };
        *LAST.lock().unwrap_or_else(|e| e.into_inner()) = Some(text);
        if let Some(w) = &w {
            let _ = w.emit("game", false);
            let _ = w.unminimize();
            let _ = w.set_focus();
        }
    });
    Ok(no_backup)
}

/// Whether one of the launcher's own options is on.
fn is_on(own: &[(String, String, String)], k: &str) -> bool {
    own.iter().rev().find(|(section, key, _)| section.is_empty() && key == k).is_some_and(|(_, _, v)| v == "on")
}

fn rename_player(root: &Path, id: u32, name: &str) -> Result<(), String> {
    let of = |p: players::Players| p.list.into_iter().find(|p| p.id == id).map(|p| p.name);
    let old = of(players::read(root)?);
    let new = of(players::rename(root, id, name)?);
    if let (Some(old), Some(new)) = (old, new)
        && old != new
    {
        saves::rename_player(root, &old, &new);
    }
    Ok(())
}

fn newest_log() -> Option<String> {
    let all = std::fs::read_dir(logs()).ok()?.flatten().filter(|e| e.file_name().to_string_lossy().ends_with(".log"));
    all.max_by_key(|e| e.metadata().and_then(|m| m.modified()).unwrap_or(SystemTime::UNIX_EPOCH)).map(|e| e.file_name().to_string_lossy().into_owned())
}

fn keys_text() -> Result<(PathBuf, String), String> {
    let file = keys::file(root())?;
    let text = ini::read(&file)?;
    Ok((file, text))
}

/// The keys of Keyboard and Mouse, and the mouse's speeds.
#[tauri::command(async)]
fn keys_read() -> Result<Value, String> {
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    Ok(keys::list(&keys_text()?.1))
}

/// Gives a row another key (Windows' number for it; none: the usual one). The names of both keys, if that changed anything.
#[tauri::command(async)]
fn keys_set(row: String, key: Option<u16>) -> Result<Option<[String; 2]>, String> {
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    let (file, text) = keys_text()?;
    let key = key.or_else(|| keys::usual(&row)).ok_or("There is no such key.")?;
    let Some((text, names)) = keys::changed(&text, &row, key)? else { return Ok(None) };
    ini::write(&file, &text)?;
    Ok(Some(names))
}

#[tauri::command(async)]
fn keys_mouse(what: String, value: String) -> Result<(), String> {
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    let (file, text) = keys_text()?;
    ini::write(&file, &keys::with_mouse(&text, &what, &value)?)
}

#[tauri::command(async)]
fn keys_reset() -> Result<(), String> {
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    keys::reset(root())
}

/// (version, day, text) of each release, newest first.
#[tauri::command(async)]
fn release_notes() -> Result<Vec<(String, String, String)>, String> {
    update::news()
}

/// Opens one of the play folder's folders.
#[tauri::command(async)]
fn open(what: String) -> Result<(), String> {
    let p = match what.as_str() {
        "root" => root().to_owned(),
        "logs" => logs(),
        "data" => data(),
        "saves" => data().join("GameSave"),
        "backups" => root().join("save-backups"),
        "photos" => {
            let p = data().join("photos");
            if !p.is_dir() {
                return Err("There are no photos yet. Save one on the phone in the game first.".into());
            }
            p
        }
        #[cfg(windows)]
        "kerosene" => return os::show(mods::PAGE),
        #[cfg(windows)]
        "menyoo" => return os::show(menyoo::PAGE),
        #[cfg(windows)]
        "mods" => {
            let p = mods::folder(root());
            std::fs::create_dir_all(&p).map_err(|e| format!("{}: {e}", p.display()))?;
            p
        }
        "keys" => return os::show(&keys::file(root())?.to_string_lossy()),
        _ => return Err("There is no such folder.".into()),
    };
    if !p.is_dir() {
        return Err(format!("{} is not there yet.", p.display()));
    }
    os::show(&p.to_string_lossy())
}

/// Copies data\GameSave to save-backups\<date and time>.
#[tauri::command(async)]
fn backup_saves() -> Result<String, String> {
    // (The game doesn't start and the player doesn't change until the copy is complete.)
    let _start = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    if os::cnf_runs() {
        return Err("Close the game first, so that no save is copied half-written.".into());
    }
    saves::back_up(root())
}

#[tauri::command(async)]
fn backups() -> Vec<saves::Backup> {
    saves::list(root())
}

/// Puts a backup in the place of the chosen player's saves, which are backed up first.
#[tauri::command(async)]
fn backup_restore(name: String, automatic: bool) -> Result<(), String> {
    let _start = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    if os::cnf_runs() {
        return Err("Close the game first, then restore a backup.".into());
    }
    settle()?;
    saves::restore(root(), &name, automatic)
}

/// Kerosene, Menyoo and the other mods, and the version that GitHub has (`newest`).
#[cfg(windows)]
#[tauri::command(async)]
fn mods_read() -> Value {
    mods::state(root())
}

#[cfg(windows)]
#[tauri::command(async)]
fn mods_newest(menyoo: bool) -> Result<String, String> {
    if menyoo { menyoo::newest() } else { mods::newest() }.map(|r| r.version)
}

/// One download of a mod at a time, as they share a folder.
#[cfg(windows)]
static MODDING: Mutex<()> = Mutex::new(());

#[cfg(windows)]
fn mods_rest() -> Result<std::sync::MutexGuard<'static, ()>, String> {
    let start = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    if os::cnf_runs() { Err("Close the game first, then change its mods.".into()) } else { Ok(start) }
}

/// Installs the newest Kerosene or Menyoo, or puts it in the place of an older one, after a copy of the saves.
#[cfg(windows)]
#[tauri::command(async)]
fn mods_install(menyoo: bool) -> Result<(), String> {
    let _one = MODDING.lock().unwrap_or_else(|e| e.into_inner());
    drop(mods_rest()?);
    let new = if menyoo { menyoo::fetch(root()) } else { mods::fetch(root()) }?;
    let _start = mods_rest()?;
    if data().join("GameSave").is_dir() {
        saves::back_up(root())?;
    }
    if menyoo { menyoo::install(root(), &new) } else { mods::install(root(), &new) }
}

#[cfg(windows)]
#[tauri::command(async)]
fn mods_remove(menyoo: bool) -> Result<(), String> {
    let _start = mods_rest()?;
    if menyoo { menyoo::remove(root()) } else { mods::remove(root()) }
}

#[cfg(windows)]
#[tauri::command(async)]
fn mods_switch(name: String, on: bool) -> Result<(), String> {
    let _start = mods_rest()?;
    mods::switch(root(), &name, on)
}

/// Darner's tool for the driver's profiles, if it is there.
fn darner() -> PathBuf {
    root().join("tools").join("darner.exe")
}

#[tauri::command(async)]
fn fix_stutter() -> Result<(), String> {
    if darner().is_file() { os::fix_stutter(&darner()) } else { Err(format!("{} is missing.", darner().display())) }
}

/// The version of a newer launcher, if there is one.
#[tauri::command(async)]
fn update_find() -> Result<Option<String>, String> {
    Ok(update::find()?.map(|r| r.version))
}

/// Replaces the launcher by the newest one and opens that. Not while the game runs, as the launcher waits for its end.
#[tauri::command(async)]
fn update_install(app: tauri::AppHandle) -> Result<(), String> {
    let _start = STARTING.lock().unwrap_or_else(|e| e.into_inner());
    if os::cnf_runs() {
        return Err("Close the game first, then update.".into());
    }
    let exe = OWN.get().expect("own path");
    if update::install(exe)?.is_none() {
        return Err("This is the newest version.".into());
    }
    let _one = WRITING.lock().unwrap_or_else(|e| e.into_inner());
    if let Err(e) = std::process::Command::new(exe).arg(UPDATED).spawn() {
        update::back(exe);
        return Err(format!("The new launcher could not be started, so this one stays: {e}"));
    }
    app.exit(0);
    Ok(())
}

/// Given to the new launcher after an update: it waits for the old one to end.
const UPDATED: &str = "--updated";

fn main() {
    std::panic::set_hook(Box::new(|why| os::say(&format!("The launcher had to stop.\n\n{why}"))));
    os::prepare();
    let exe = OWN.get_or_init(|| std::env::current_exe().expect("own path"));
    // (CNF_LAUNCHER_ROOT: another play folder, for tests.)
    let _ = ROOT.set(std::env::var_os("CNF_LAUNCHER_ROOT").map(PathBuf::from).unwrap_or_else(|| exe.parent().expect("own folder").to_owned()));
    if std::env::args().any(|a| a == UPDATED) {
        for _ in 0..50 {
            if !os::open_already(root(), false) {
                break;
            }
            std::thread::sleep(Duration::from_millis(200));
        }
    } else if os::open_already(root(), true) {
        return;
    }
    tauri::Builder::default()
        .setup(|app| {
            let w = tauri::WebviewWindowBuilder::new(app, "main", tauri::WebviewUrl::App("index.html".into()))
                .title("CNF Launcher")
                .inner_size(1180.0, 740.0)
                .min_inner_size(1020.0, 540.0)
                .center()
                .decorations(false)
                .data_directory(root().join("webview"))
                .visible(false)
                .build()?;
            // On a small or strongly scaled screen it fills the screen, as its usual size would reach beyond it. (48: the taskbar.)
            if let Ok(Some(m)) = w.current_monitor() {
                let s = m.size().to_logical::<f64>(m.scale_factor());
                if s.width < 1180.0 || s.height - 48.0 < 740.0 {
                    w.maximize()?;
                }
            }
            w.show()?;
            os::listen(app.handle());
            std::thread::spawn(|| {
                #[cfg(windows)]
                {
                    let _one = MODDING.lock().unwrap_or_else(|e| e.into_inner());
                    let _ = std::fs::remove_dir_all(mods::download_folder(root()));
                }
                update::tidy(OWN.get().expect("own path"));
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![state, running, player_choose, player_add, player_rename, set_values, sizes, pick_game, play, shaders_prepare, shaders_clear, keys_read, keys_set, keys_mouse, keys_reset, open, backup_saves, backups, backup_restore, fix_stutter, update_find, update_install, release_notes, #[cfg(windows)] mods_read, #[cfg(windows)] mods_newest, #[cfg(windows)] mods_install, #[cfg(windows)] mods_remove, #[cfg(windows)] mods_switch])
        .run(tauri::generate_context!())
        .expect("the launcher could not start");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn own(text: &str) -> Vec<(&'static str, Option<String>)> {
        environment(&ini::parse(text)).into_iter().filter(|(_, v)| v.is_some()).collect()
    }

    #[test]
    fn the_page_shows_this_version() {
        let v = env!("CARGO_PKG_VERSION");
        assert!(include_str!("../../src/index.html").contains(&format!("Launcher <b>v{}</b>", v.strip_suffix(".0").unwrap_or(v))));
        assert!(include_str!("../tauri.conf.json").contains(&format!("\"version\": \"{v}\"")));
    }

    #[test]
    fn the_game_is_found_in_its_folder() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-game-{}", std::process::id()));
        std::fs::create_dir_all(&t).unwrap();
        assert!(game_in(&t).unwrap_err().contains(GAME_EXE));
        std::fs::write(t.join(GAME_EXE), "").unwrap();
        assert!(game_in(&t).unwrap_err().contains("shaders.rpf"));
        std::fs::write(t.join("shaders.rpf"), "").unwrap();
        assert_eq!(game_in(&t).unwrap(), t.join(GAME_EXE));
        std::fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn options_become_the_environment() {
        assert_eq!(own(""), [("CNF_PIPELINE_WAIT_MS", Some("0".into()))]);
        assert_eq!(own("wait_for_shaders = off\nvram_cap = off"), []);
        let all = own("wait_for_shaders = on\nvram_cap = 6144\nno_frame_generation = on\nstreamline_log = on\nno_texture_cache = on\nno_data_cache = on");
        assert_eq!(all.len(), 6);
        assert!(all.contains(&("CNF_LOCAL_BUDGET_MIB", Some("6144".into()))));
        assert!(all.contains(&("CNF_STREAMLINE_LOG", Some("verbose".into()))));
    }

    #[test]
    fn the_mod_comes_and_goes_and_others_stay() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-mod-{}", std::process::id()));
        std::fs::create_dir_all(&t).unwrap();
        let (from, to) = (t.join("mod.dll"), t.join("winmm.dll"));
        place_mod(&from, &to, true).unwrap();
        assert!(!to.exists());
        std::fs::write(&from, "mod").unwrap();
        for (wanted, there) in [(false, false), (true, true), (true, true), (false, false)] {
            place_mod(&from, &to, wanted).unwrap();
            assert_eq!(to.exists(), there);
        }
        std::fs::write(&to, "other").unwrap();
        place_mod(&from, &to, true).unwrap();
        place_mod(&from, &to, false).unwrap();
        assert_eq!(std::fs::read(&to).unwrap(), b"other");
        std::fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn the_link_is_made_and_a_wrong_one_is_refused() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-test-{}", std::process::id()));
        let (link, data) = (t.join("link"), t.join("data"));
        std::fs::create_dir_all(&t).unwrap();
        ensure_link(&link, &data).unwrap();
        ensure_link(&link, &data).unwrap();
        assert!(ensure_link(&link, &t.join("other")).is_err());
        #[cfg(windows)]
        std::fs::remove_dir(&link).unwrap();
        #[cfg(unix)]
        std::fs::remove_file(&link).unwrap();
        std::fs::create_dir(&link).unwrap();
        assert!(ensure_link(&link, &data).is_err());
        std::fs::remove_dir_all(&t).unwrap();
    }
}
