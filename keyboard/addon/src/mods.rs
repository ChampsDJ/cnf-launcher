//! Mods: loads ViceHook, which loads the mods beside it (Kerosene is one), from the folder the launcher names (CNF_LAUNCHER_MODS).
//! ViceHook's own loader stands in for the same library as this add-on, so there is only room for one of them.
use crate::says;
use std::os::windows::ffi::OsStrExt;
use std::path::PathBuf;

#[link(name = "kernel32")]
unsafe extern "system" {
    fn LoadLibraryExW(name: *const u16, nothing: usize, how: u32) -> usize;
}

/// To be called once, after TrueKeys: that looks for the game's own code, and mods change it.
pub fn begin() {
    let Some(folder) = std::env::var_os("CNF_LAUNCHER_MODS").filter(|f| !f.is_empty()) else { return };
    std::thread::spawn(move || {
        let path: Vec<u16> = PathBuf::from(folder).join("ViceHook.dll").as_os_str().encode_wide().chain([0]).collect();
        const ITS_FOLDER_TOO: u32 = 8;
        // SAFETY: the path ends with a zero.
        let on = unsafe { LoadLibraryExW(path.as_ptr(), 0, ITS_FOLDER_TOO) } != 0;
        let why = std::io::Error::last_os_error();
        says(&if on { "Mods: on".to_owned() } else { format!("Mods: off, ViceHook could not be loaded: {why}") });
    });
}
