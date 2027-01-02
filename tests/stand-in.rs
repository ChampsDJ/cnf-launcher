//! Takes the place of cnf.exe in the tests: writes down how it was started, leaves a log and a save, puts a stand-in for the game's
//! video library where cnf has the real one, runs for a while and ends with code 7.
use std::{env, fs, path::Path, thread::sleep, time::Duration};

const LIBRARY: usize = 0x1_8000_0000;
const SIZE: usize = 0x50000;

#[cfg(windows)]
fn memory(make: bool) -> bool {
    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn VirtualAlloc(at: usize, size: usize, kind: u32, rights: u32) -> usize;
        fn VirtualProtect(at: usize, size: usize, rights: u32, old: *mut u32) -> i32;
    }
    let mut old = 0;
    unsafe { if make { VirtualAlloc(LIBRARY, SIZE, 0x3000, 4) == LIBRARY } else { VirtualProtect(LIBRARY, SIZE, 0x20, &mut old) != 0 } }
}
#[cfg(unix)]
fn memory(make: bool) -> bool {
    unsafe extern "C" {
        fn mmap(at: usize, size: usize, rights: i32, flags: i32, file: i32, from: i64) -> usize;
        fn mprotect(at: usize, size: usize, rights: i32) -> i32;
    }
    unsafe { if make { mmap(LIBRARY, SIZE, 3, 0x100022, -1, 0) == LIBRARY } else { mprotect(LIBRARY, SIZE, 5) == 0 } }
}

fn main() {
    let mut seen = vec![format!("args={}", env::args().skip(1).collect::<Vec<_>>().join("|"))];
    for k in ["CNF_LOG_DIR", "TEMP", "CNF_PIPELINE_WAIT_MS", "CNF_LOCAL_BUDGET_MIB", "CNF_NO_FRAME_GENERATION", "CNF_STREAMLINE_LOG", "CNF_LAUNCHER_KEYBOARD", "CNF_LAUNCHER_START", "CNF_LAUNCHER_MODS", "WINEDLLOVERRIDES"] {
        seen.push(format!("{k}={}", env::var(k).unwrap_or_default()));
    }
    fs::write(Path::new(&env::var("CNF_LOG_DIR").unwrap()).join("cnf-x.log"), "x").unwrap();
    // (Under Proton and on Windows: a save where cnf keeps its own.)
    if let Ok(local) = env::var("LOCALAPPDATA") {
        fs::create_dir_all(format!("{local}\\cnf\\GameSave\\from-cnf")).unwrap();
        fs::write(format!("{local}\\cnf\\GameSave\\from-cnf\\save"), "cnf").unwrap();
    }
    // Only the few bytes the launcher looks for.
    let there = memory(true);
    if there {
        for (at, b) in [(0x4503, &[0xe8u8, 0xb8, 0x22, 0, 0, 0x48, 0x83, 0xc4, 0x58, 0xc3][..]), (0x4710, &[0xe9, 0xab, 0x20, 0, 0, 0xcc, 0xcc, 0xcc])] {
            unsafe { std::ptr::copy_nonoverlapping(b.as_ptr(), (LIBRARY + at) as *mut u8, b.len()) };
        }
        memory(false);
    }
    fs::write("seen.txt", seen.join("\n")).unwrap();
    // (A test's file: build shaders as cnf says it in its log, or only end well.)
    if let Ok(what) = fs::read_to_string("quick.txt") {
        // (Later than the other log, also by a clock that is not exact.)
        sleep(Duration::from_millis(50));
        let log = Path::new(&env::var("CNF_LOG_DIR").unwrap()).join("cnf-quick.log");
        let mut said = String::new();
        let lines = [
            "front end: start screen",
            "the loading screen's hold: 10 pipelines of the world's materials, 9 without a stored blob, queued in 1.9 ms",
            "the loading screen stays for 10 pipelines, all that are queued or being made",
            "pipelines: 20 of 9 programs (5 made, 0 loaded, in 1 ms; queued 1 ms); 0 waits",
            "the loading screen stayed 3.0 s for pipelines",
        ];
        for l in &lines[..if what == "half" { 4 } else { 5 }] {
            said += &format!("    1.000000 INFO  title   [1] {l}\n");
            fs::write(&log, &said).unwrap();
            sleep(Duration::from_millis(900));
        }
        std::process::exit(0);
    }
    // (Another: ask for controllers as cnf does, for as long as the add-on waits for a game.)
    #[cfg(windows)]
    if Path::new("xinput.txt").exists() {
        #[link(name = "kernel32")]
        unsafe extern "system" {
            fn LoadLibraryA(name: *const u8) -> usize;
            fn GetProcAddress(library: usize, name: *const u8) -> usize;
        }
        let mut answer = u32::MAX;
        unsafe {
            let ask = GetProcAddress(LoadLibraryA(b"XINPUT1_4.dll\0".as_ptr()), b"XInputGetState\0".as_ptr());
            for _ in 0..if ask == 0 { 0 } else { 40 } {
                answer = std::mem::transmute::<usize, extern "system" fn(u32, *mut [u8; 16]) -> u32>(ask)(0, &mut [0; 16]);
                sleep(Duration::from_millis(100));
            }
        }
        fs::write("xinput.txt", format!("answer={answer}")).unwrap();
    }
    sleep(Duration::from_secs(8));
    let now = there.then(|| unsafe { (std::ptr::read_volatile((LIBRARY + 0x4504) as *const u8), std::ptr::read_volatile((LIBRARY + 0x2b600) as *const u8)) });
    fs::write("after.txt", format!("intro={}", match now { None => "no memory", Some((0xb8, 0)) => "untouched", Some((_, 0x48)) => "shortened", _ => "odd" })).unwrap();
    std::process::exit(7);
}
