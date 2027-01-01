//! Skipping the intro video. cnf has no option for this, so the launcher does it from outside, for the run it
//! started. No file of the game or of cnf is changed.
//!
//! The intro: the game's own Bink2Scarlett.dll, once cnf has it in memory, gets a few bytes that say of the intro alone that it is one
//! picture long. The game then shows that one and goes on. They are written only if the library is exactly the one this was made for.
use std::time::{Duration, Instant};

/// The memory of a running cnf.
pub trait Memory {
    fn read(&self, from: usize, n: usize) -> Option<Vec<u8>>;
    /// Whether there is code at this address.
    fn code(&self, at: usize) -> bool;
    fn write(&self, to: usize, b: &[u8]) -> bool;
}

/// Where cnf puts the library: the address it was built for.
const LIBRARY: usize = 0x1_8000_0000;
/// The end of BinkOpen: call the opener, then return.
const OPEN: (usize, &[u8]) = (0x4503, &[0xe8, 0xb8, 0x22, 0, 0, 0x48, 0x83, 0xc4, 0x58, 0xc3]);
/// All of BinkOpenWithOptions: a jump to the opener.
const OPEN_WITH: (usize, &[u8]) = (0x4710, &[0xe9, 0xab, 0x20, 0, 0, 0xcc, 0xcc, 0xcc]);
const OPENER: usize = 0x67c0;
/// Unused room behind the library's code.
const ROOM: usize = 0x2b600;

/// Calls the opener; if it opened the intro (3840 x 2160, 450 pictures), the film's length becomes 1.
fn piece() -> Vec<u8> {
    let mut p = vec![0x48, 0x83, 0xec, 0x28, 0xe8];
    p.extend_from_slice(&relative(ROOM + 9, OPENER));
    p.extend_from_slice(&[0x48, 0x85, 0xc0, 0x74, 0x21]); // no film: out
    p.extend_from_slice(&[0x81, 0x38, 0x00, 0x0f, 0, 0, 0x75, 0x19]); // width
    p.extend_from_slice(&[0x81, 0x78, 0x04, 0x70, 0x08, 0, 0, 0x75, 0x10]); // height
    p.extend_from_slice(&[0x81, 0x78, 0x08, 0xc2, 0x01, 0, 0, 0x75, 0x07]); // pictures
    p.extend_from_slice(&[0xc7, 0x40, 0x08, 1, 0, 0, 0]);
    p.extend_from_slice(&[0x48, 0x83, 0xc4, 0x28, 0xc3]);
    p
}

fn relative(next: usize, to: usize) -> [u8; 4] {
    (to as i64 - next as i64).to_le_bytes()[..4].try_into().expect("4 bytes")
}

/// Waits for the library and shortens the intro. Says what came of it.
pub fn intro<M: Memory>(process: impl Fn() -> Option<M>, alive: impl Fn() -> bool) -> &'static str {
    let since = Instant::now();
    let piece = piece();
    let mut found = false;
    while alive() && since.elapsed() < Duration::from_secs(180) {
        let Some(p) = process() else {
            std::thread::sleep(Duration::from_millis(150));
            continue;
        };
        found = true;
        let there = |(at, want): (usize, &[u8])| p.read(LIBRARY + at, want.len()).is_some_and(|b| b == want);
        if p.code(LIBRARY + OPEN.0) && p.code(LIBRARY + ROOM) {
            if !there(OPEN) || !there(OPEN_WITH) || p.read(LIBRARY + ROOM, piece.len()).is_none_or(|b| b.iter().any(|&b| b != 0)) {
                return "another version of the video library, left alone";
            }
            let done = p.write(LIBRARY + ROOM, &piece) && p.write(LIBRARY + OPEN.0 + 1, &relative(OPEN.0 + 5, ROOM)) && p.write(LIBRARY + OPEN_WITH.0 + 1, &relative(OPEN_WITH.0 + 5, ROOM));
            return if done { "shortened" } else { "could not be changed" };
        }
        std::thread::sleep(Duration::from_millis(15));
    }
    if found { "the video library did not appear" } else { "cnf.exe was not found, or its memory can't be read" }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_piece_s_jumps_end_where_they_should() {
        let p = piece();
        let out = p.len() - 5;
        for at in [12, 20, 29, 38] {
            assert!(p[at] == 0x74 || p[at] == 0x75, "{at}");
            assert_eq!(at + 2 + p[at + 1] as usize, out, "{at}");
        }
        assert_eq!(&p[5..9], &(OPENER as i32 - (ROOM as i32 + 9)).to_le_bytes());
        // (The same way of counting gives the library's own jumps.)
        assert_eq!(relative(OPEN.0 + 5, OPENER), OPEN.1[1..5]);
        assert_eq!(relative(OPEN_WITH.0 + 5, OPENER), OPEN_WITH.1[1..5]);
    }

    /// The real library, put where cnf puts it, with its opener replaced by one that gives the film it is asked for.
    /// The library is the game's, so this runs only where CNF_TEST_BINK names one.
    #[cfg(windows)]
    #[test]
    fn the_intro_alone_is_shortened() {
        use windows::Win32::System::Memory::*;
        let Some(dll) = std::env::var_os("CNF_TEST_BINK").map(|f| std::fs::read(f).expect("CNF_TEST_BINK")) else { return };
        let word = |at: usize| u32::from_le_bytes(dll[at..at + 4].try_into().unwrap()) as usize;
        let pe = word(0x3c);
        let (count, table) = (word(pe + 6) & 0xffff, pe + 24 + (word(pe + 20) & 0xffff));
        // SAFETY: memory of this test's own, run as the library's code would be.
        unsafe {
            let base = VirtualAlloc(Some(LIBRARY as *const _), 0x50000, MEM_RESERVE | MEM_COMMIT, PAGE_READWRITE) as usize;
            assert_eq!(base, LIBRARY);
            for s in (0..count).map(|i| table + 40 * i) {
                let (va, size, from) = (word(s + 12), word(s + 16), word(s + 20));
                std::ptr::copy_nonoverlapping(dll[from..].as_ptr(), (base + va) as *mut u8, size);
            }
            // mov rax, rcx; ret
            std::ptr::copy_nonoverlapping([0x48u8, 0x89, 0xc8, 0xc3].as_ptr(), (base + OPENER) as *mut u8, 4);
            let mut old = PAGE_PROTECTION_FLAGS::default();
            VirtualProtect((base + 0x1000) as *const _, 0x2b000, PAGE_EXECUTE_READ, &mut old).unwrap();
            let me = windows::Win32::System::Threading::GetCurrentProcess().0 as isize;
            assert_eq!(intro(|| Some(crate::os::Process(me)), || true), "shortened");
            assert!(intro(|| Some(crate::os::Process(me)), || true).contains("left alone"));
            for open in [0x4470, OPEN_WITH.0] {
                let open: extern "system" fn(*mut u32, u32) -> *mut u32 = std::mem::transmute(base + open);
                for (film, length) in [([3840, 2160, 450, 1], 1), ([3840, 2160, 449, 1], 449), ([1920, 2160, 450, 1], 450), ([3840, 1080, 450, 1], 450)] {
                    let mut film: [u32; 4] = film;
                    let at = film.as_mut_ptr();
                    assert_eq!(open(at, 0), at);
                    assert_eq!(film[2], length);
                }
                assert!(open(std::ptr::null_mut(), 0).is_null());
            }
        }
    }
}
