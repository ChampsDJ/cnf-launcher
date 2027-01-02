//! The button of the game's start screen, pressed for the player (CNF_LAUNCHER_START). cnf's log says when that screen is there and
//! when the game loads; between the two, the first controller is said to press A now and then.
//!
//! Where no controller is connected one is made up, and it stays, as the game stops for a controller that goes. Only for Keyboard and
//! Mouse (there also in the place of one that is unplugged or falls asleep), or to build shaders (CNF_LAUNCHER_START=always): a player with a controller of another kind is not to get a second one.
use std::ffi::c_void;
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::sync::OnceLock;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::time::{Duration, Instant, SystemTime};

const A: u16 = 0x1000;
#[link(name = "user32")]
unsafe extern "system" {
    fn GetForegroundWindow() -> usize;
    fn GetWindowThreadProcessId(window: usize, process: *mut u32) -> u32;
    fn EnumWindows(each: extern "system" fn(usize, isize) -> i32, with: isize) -> i32;
    fn IsWindowVisible(window: usize) -> i32;
    fn PostMessageW(window: usize, message: u32, w: usize, l: isize) -> i32;
}

/// As the window's X does, for every window of the game.
extern "system" fn close(window: usize, _: isize) -> i32 {
    const WM_CLOSE: u32 = 0x10;
    let mut of = 0;
    // SAFETY: Windows checks the handle; a number is written to the place given.
    unsafe {
        GetWindowThreadProcessId(window, &mut of);
        if of == std::process::id() && IsWindowVisible(window) != 0 {
            PostMessageW(window, WM_CLOSE, 0, 0);
        }
    }
    1
}

/// On Linux the launcher can't reach the game's window. There it asks by a file, once the shaders are built.
fn close_when_asked(logs: &Path) {
    let asked = logs.join("launcher-close.txt");
    loop {
        if asked.exists() && std::fs::remove_file(&asked).is_ok() {
            // SAFETY: the function has the form EnumWindows calls.
            unsafe { EnumWindows(close, 0) };
        }
        std::thread::sleep(Duration::from_millis(500));
    }
}

/// Whether the game is in front. Else cnf doesn't listen to controllers.
fn in_front() -> bool {
    let mut of = 0;
    // SAFETY: a number is written to the place given.
    unsafe { GetWindowThreadProcessId(GetForegroundWindow(), &mut of) };
    of == std::process::id()
}

static PRESSING: AtomicBool = AtomicBool::new(false);
/// A controller may be made up.
static MAY: AtomicBool = AtomicBool::new(false);
/// One is made up once a real one is gone.
static KEEP: AtomicBool = AtomicBool::new(false);
/// It is, wherever Windows has none.
static MADE_UP: AtomicBool = AtomicBool::new(false);

fn log_since(logs: &Path, since: SystemTime) -> Option<PathBuf> {
    let all = std::fs::read_dir(logs).ok()?.flatten().filter(|e| {
        let n = e.file_name();
        let n = n.to_string_lossy();
        n.starts_with("cnf-") && n.ends_with(".log")
    });
    all.filter_map(|e| Some((e.metadata().ok()?.modified().ok()?, e.path()))).filter(|(t, _)| *t >= since).max().map(|(_, p)| p)
}

fn watch(logs: &Path) {
    // (The log is there some seconds before cnf asks for controllers.)
    let since = SystemTime::now() - Duration::from_secs(60);
    let (mut at, mut rest, mut shown, mut pressed) = (0, String::new(), false, Duration::ZERO);
    let Some(log) = log_since(logs, since) else { return };
    let begun = Instant::now();
    // No longer than this, whatever the log says: a minute of pressing, and half an hour for the game to come to the front.
    while begun.elapsed() < Duration::from_secs(1800) && pressed < Duration::from_secs(60) {
        if let Ok(mut f) = std::fs::File::open(&log) {
            let mut new = Vec::new();
            if f.seek(SeekFrom::Start(at)).is_ok() && f.read_to_end(&mut new).is_ok() {
                at += new.len() as u64;
                rest.push_str(&String::from_utf8_lossy(&new));
            }
        }
        while let Some(end) = rest.find('\n') {
            let line: String = rest.drain(..=end).collect();
            if line.contains(" front end: start screen") {
                shown = true;
            } else if line.contains(" the loading screen's hold: ") {
                PRESSING.store(false, Ordering::Release);
                return;
            }
        }
        let now = shown && in_front();
        PRESSING.store(now, Ordering::Release);
        std::thread::sleep(Duration::from_millis(100));
        if now {
            pressed += Duration::from_millis(100);
        }
    }
    PRESSING.store(false, Ordering::Release);
}

pub fn begin() {
    static ONCE: OnceLock<()> = OnceLock::new();
    ONCE.get_or_init(|| {
        let keyboard = std::env::var_os("CNF_LAUNCHER_KEYBOARD").is_some_and(|f| !f.is_empty());
        KEEP.store(keyboard, Ordering::Release);
        let how = std::env::var("CNF_LAUNCHER_START").unwrap_or_default();
        if matches!(how.as_str(), "1" | "always")
            && let Some(logs) = std::env::var_os("CNF_LOG_DIR")
        {
            MAY.store(keyboard || how == "always", Ordering::Release);
            if how == "always" {
                let logs = logs.clone();
                std::thread::spawn(move || close_when_asked(Path::new(&logs)));
            }
            std::thread::spawn(move || watch(Path::new(&logs)));
        }
    });
}

/// Windows' answer about a controller, with the button in it while it is to be pressed.
///
/// # Safety
/// `state` is what XInputGetState was given: room for its 16 bytes.
pub unsafe fn press(user: u32, state: *mut c_void, answer: u32) -> u32 {
    static PACKET: AtomicU32 = AtomicU32::new(0x4000_0000);
    static SINCE: OnceLock<Instant> = OnceLock::new();
    if user != 0 || state.is_null() {
        return answer;
    }
    let pressing = PRESSING.load(Ordering::Acquire);
    if answer == 0 {
        MADE_UP.store(KEEP.load(Ordering::Acquire), Ordering::Release);
        if !pressing {
            return 0;
        }
    } else if pressing && MAY.load(Ordering::Acquire) {
        MADE_UP.store(true, Ordering::Release);
    } else if !MADE_UP.load(Ordering::Acquire) {
        return answer;
    }
    // A tenth of a second, once a second.
    let down = pressing && SINCE.get_or_init(Instant::now).elapsed().as_millis() % 1000 >= 900;
    // SAFETY: as said above. The packet's number comes first, then the buttons.
    unsafe {
        if answer != 0 {
            std::ptr::write_bytes(state.cast::<u8>(), 0, 16);
        }
        state.cast::<u32>().write_unaligned(PACKET.fetch_add(1, Ordering::Relaxed));
        if down {
            let buttons = state.cast::<u16>().add(2);
            buttons.write_unaligned(buttons.read_unaligned() | A);
        }
    }
    0
}
