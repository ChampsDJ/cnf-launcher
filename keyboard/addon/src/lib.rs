//! Stands in for XINPUT1_4.dll beside cnf.exe, the library cnf reads controllers with. Every call goes on to Windows' own. The first
//! time cnf asks for a controller the game is in memory and about to run; then TrueKeys is put into it.
//!
//! It does nothing but pass calls on unless the launcher started cnf with Keyboard and Mouse turned on (CNF_LAUNCHER_KEYBOARD: the
//! folder with truekeys.ini), or is to press the start screen's button (start.rs) or
//! to load mods (mods.rs). What became of it is in logs\launcher-keyboard.txt.
#![cfg(windows)]
mod mods;
mod places;
mod start;

use std::ffi::c_void;
use std::io::Write;
use std::os::windows::ffi::OsStrExt;
use std::path::PathBuf;
use std::sync::{Mutex, OnceLock, PoisonError};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};

/// By this the launcher knows the file as its own, of any version.
const MARK: &str = "cnf-launcher keyboard add-on";

/// Where cnf puts the game.
const BASE: usize = 0x1_4000_0000;

#[link(name = "kernel32")]
unsafe extern "system" {
    fn GetSystemDirectoryW(to: *mut u16, room: u32) -> u32;
    fn LoadLibraryW(name: *const u16) -> usize;
    fn GetProcAddress(library: usize, name: *const u8) -> usize;
    fn VirtualQuery(at: usize, about: *mut Region, size: usize) -> usize;
}

#[repr(C)]
#[derive(Default)]
struct Region {
    base: usize,
    made_at: usize,
    made_as: u32,
    partition: u32,
    size: usize,
    state: u32,
    rights: u32,
    kind: u32,
}

/// A function of Windows' own library by its number; 0 if it has none.
fn real(number: usize) -> usize {
    static LIBRARY: OnceLock<usize> = OnceLock::new();
    let library = *LIBRARY.get_or_init(|| {
        let mut path = [0u16; 320];
        // SAFETY: the buffer's own size is given; the name after it ends with a zero.
        unsafe {
            let n = GetSystemDirectoryW(path.as_mut_ptr(), 260) as usize;
            if n == 0 || n > 260 {
                return 0;
            }
            for (to, from) in path[n..].iter_mut().zip("\\XInput1_4.dll\0".encode_utf16()) {
                *to = from;
            }
            LoadLibraryW(path.as_ptr())
        }
    });
    // SAFETY: a library that stays loaded; a number in the place of a name is allowed.
    if library == 0 { 0 } else { unsafe { GetProcAddress(library, number as *const u8) } }
}

fn says(line: &str) {
    static FILE: Mutex<Option<(std::fs::File, Instant, u32)>> = Mutex::new(None);
    let mut file = FILE.lock().unwrap_or_else(PoisonError::into_inner);
    if file.is_none() {
        let Some(logs) = std::env::var_os("CNF_LOG_DIR") else { return };
        let Ok(f) = std::fs::File::create(PathBuf::from(logs).join("launcher-keyboard.txt")) else { return };
        *file = Some((f, Instant::now(), 0));
    }
    if let Some((f, since, lines)) = file.as_mut()
        && *lines < 400
    {
        *lines += 1;
        let _ = writeln!(f, "{:9.3} {}", since.elapsed().as_secs_f32(), line.trim_end());
    }
}

/// Whether all of it can be read and the last of it is there to run.
fn readable(at: usize) -> bool {
    let mut r = Region::default();
    // SAFETY: the structure's own size is given.
    let n = unsafe { VirtualQuery(at, &mut r, size_of::<Region>()) };
    const COMMITTED: u32 = 0x1000;
    const RUNS: u32 = 0x20 | 0x40 | 0x80;
    n != 0 && r.state == COMMITTED && r.rights & RUNS != 0 && at + 8 <= r.base + r.size
}

/// None: the game is not there yet.
fn as_expected() -> Option<bool> {
    let mut sum = 0xcbf2_9ce4_8422_2325u64;
    for &p in &places::PLACES {
        let at = BASE + p as usize;
        if !readable(at) {
            return None;
        }
        // SAFETY: just asked about.
        for b in unsafe { (at as *const [u8; 8]).read_unaligned() } {
            sum = (sum ^ u64::from(b)).wrapping_mul(0x100_0000_01b3);
        }
    }
    Some(sum == places::SUM)
}

fn begin() {
    start::begin();
    static DONE: AtomicBool = AtomicBool::new(false);
    static TRYING: Mutex<Option<Instant>> = Mutex::new(None);
    if DONE.load(Ordering::Acquire) {
        return;
    }
    let Ok(mut since) = TRYING.try_lock() else { return };
    if DONE.load(Ordering::Acquire) {
        return;
    }
    let Some(folder) = std::env::var_os("CNF_LAUNCHER_KEYBOARD").filter(|f| !f.is_empty()) else {
        DONE.store(true, Ordering::Release);
        mods::begin();
        return;
    };
    if since.is_none() {
        says(MARK);
    }
    let waited = since.get_or_insert_with(Instant::now).elapsed();
    match as_expected() {
        Some(true) => {
            let mut folder: Vec<u16> = folder.encode_wide().collect();
            folder.push(u16::from(b'\\'));
            // SAFETY: every place it uses is as it was made for.
            let on = unsafe { truekeys_runtime::truekeys_start(BASE, folder, || false, says) };
            says(if on { "Keyboard and mouse: on" } else { "Keyboard and mouse: off, TrueKeys could not start" });
        }
        // (Not for long: the game runs by then.)
        _ if waited < Duration::from_secs(3) => return,
        Some(false) => says("Keyboard and mouse: off, this version of CNF or the game is not the one it was made for"),
        None => says("Keyboard and mouse: off, the game was not where CNF puts it"),
    }
    DONE.store(true, Ordering::Release);
    mods::begin();
}

/// What Windows answers where no controller is connected.
const NOBODY: u32 = 1167;

macro_rules! pass_on {
    ($($(#[$also:meta])* $name:ident = $number:literal ($($arg:ident: $kind:ty),*) $(first $first:expr, then $then:expr)?;)*) => {$(
        $(#[$also])*
        #[unsafe(no_mangle)]
        pub unsafe extern "system" fn $name($($arg: $kind),*) -> u32 {
            $($first;)?
            let answer = match real($number) {
                0 => NOBODY,
                // SAFETY: the function of that number takes these arguments; they are the caller's.
                f => unsafe { std::mem::transmute::<usize, extern "system" fn($($kind),*) -> u32>(f)($($arg),*) },
            };
            $(let answer = $then(answer);)?
            answer
        }
    )*};
}

pass_on! {
    XInputGetState = 2(user: u32, state: *mut c_void) first begin(), then |n| unsafe { start::press(user, state, n) };
    XInputSetState = 3(user: u32, rumble: *mut c_void);
    XInputGetCapabilities = 4(user: u32, flags: u32, to: *mut c_void);
    /// (It returns nothing.)
    XInputEnable = 5(on: i32);
    XInputGetBatteryInformation = 7(user: u32, kind: u8, to: *mut c_void);
    XInputGetKeystroke = 8(user: u32, nothing: u32, to: *mut c_void);
    XInputGetAudioDeviceIds = 10(user: u32, out: *mut c_void, out_size: *mut u32, mic: *mut c_void, mic_size: *mut u32);
    XInputGetStateEx = 100(user: u32, state: *mut c_void) first begin(), then |n| unsafe { start::press(user, state, n) };
    XInputGetCapabilitiesEx = 108(one: u32, user: u32, flags: u32, to: *mut c_void);
}
