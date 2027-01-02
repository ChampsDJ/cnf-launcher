//! Windows: cnf runs as it is, and its folder is %LOCALAPPDATA%\cnf.
use crate::skip::Memory;
use std::os::windows::io::AsRawHandle;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Child, Command};
use windows::Win32::Foundation::{CloseHandle, HANDLE, HWND};
use windows::core::{HSTRING, w};

const CREATE_NO_WINDOW: u32 = 0x0800_0000;
pub const LINE: &str = "\r\n";
/// The launcher in a release.
pub const ASSET: &str = "cnf-launcher.exe";

pub fn prepare() {}

/// A program of Windows' own, by its full path, so that none of the same name elsewhere is taken. No console shows.
pub fn tool(name: &str) -> Command {
    let windows = std::env::var_os("SystemRoot").map_or_else(|| PathBuf::from(r"C:\Windows"), PathBuf::from);
    let mut c = Command::new(windows.join("System32").join(format!("{name}.exe")));
    c.creation_flags(CREATE_NO_WINDOW);
    c
}

/// Whether a cnf.exe runs, of this folder or another: two at once would share the same saves.
pub fn cnf_runs() -> bool {
    !cnf_ids().is_empty()
}

/// Every cnf.exe that runs.
pub fn cnf_ids() -> Vec<u32> {
    use windows::Win32::System::Diagnostics::ToolHelp::*;
    // SAFETY: a snapshot walked with its size set, and closed.
    unsafe {
        let Ok(snap) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else { return Vec::new() };
        let mut e = PROCESSENTRY32W { dwSize: std::mem::size_of::<PROCESSENTRY32W>() as u32, ..Default::default() };
        let mut ok = Process32FirstW(snap, &mut e).is_ok();
        let mut found = Vec::new();
        while ok {
            let end = e.szExeFile.iter().position(|&c| c == 0).unwrap_or(e.szExeFile.len());
            if String::from_utf16_lossy(&e.szExeFile[..end]).eq_ignore_ascii_case("cnf.exe") {
                found.push(e.th32ProcessID);
            }
            ok = Process32NextW(snap, &mut e).is_ok();
        }
        let _ = CloseHandle(snap);
        found
    }
}

/// Where cnf keeps its things.
pub fn cnf_folder() -> Result<PathBuf, String> {
    std::env::var_os("LOCALAPPDATA").map(|p| PathBuf::from(p).join("cnf")).ok_or_else(|| "Windows did not say where AppData is.".into())
}

/// The file that names the game, as configure.cmd keeps it.
pub fn game_txt(data: &Path) -> PathBuf {
    data.join("game.txt")
}

pub fn make_link(link: &Path, target: &Path) {
    let _ = Command::new("cmd.exe").raw_arg(format!("/c mklink /J \"{}\" \"{}\"", link.display(), target.display())).creation_flags(CREATE_NO_WINDOW).output();
}

pub fn cnf(root: &Path, game: &Path, logs: &Path) -> Result<Command, String> {
    let bin = root.join("bin");
    let temp = root.join("temp");
    std::fs::create_dir_all(&temp).map_err(|e| format!("{}: {e}", temp.display()))?;
    let mut c = Command::new(bin.join("cnf.exe"));
    c.arg(game).current_dir(bin).env("CNF_LOG_DIR", logs).env("TEMP", &temp).env("TMP", &temp);
    Ok(c)
}

/// (On Linux there can be a download first.)
pub fn until_it_starts(_: &mut Child, _: &Path, _: impl Fn(&str)) -> Option<String> {
    None
}

pub fn tidy() {}

/// (Only Linux asks cnf to close by a file.)
pub const CLOSE: &str = "launcher-close.txt";

/// A path as cnf understands it.
pub fn for_cnf(path: &Path) -> std::ffi::OsString {
    path.into()
}

/// (Windows takes the library beside cnf.exe by itself.)
pub fn take_addon(_: &mut Command) {}

/// (Windows sees to that itself.)
pub fn stay_awake(_: &Child) -> Awake {
    Awake
}
pub struct Awake;

/// Unpacks these files and folders of a zip, without the first `less` parts of their names. False: that didn't work.
pub fn unzip(zip: &Path, to: &Path, what: &[&str], less: u32) -> Result<bool, String> {
    let out = tool("tar").arg("-xf").arg(zip).arg("-C").arg(to).arg("--strip-components").arg(less.to_string()).args(what).output().map_err(|e| format!("tar: {e}"))?;
    Ok(out.status.success())
}

/// Asks cnf to close, as its window's X does. False: there is no window to ask.
pub fn close(child: &Child, _: &Path) -> bool {
    use windows::Win32::Foundation::{LPARAM, WPARAM};
    use windows::Win32::UI::WindowsAndMessaging::{EnumWindows, GetWindowThreadProcessId, IsWindowVisible, PostMessageW, WM_CLOSE};
    use windows::core::BOOL;
    struct Asked {
        of: u32,
        any: bool,
    }
    extern "system" fn each(w: HWND, to: LPARAM) -> BOOL {
        // SAFETY: what `close` gave, for as long as EnumWindows runs.
        unsafe {
            let a = &mut *(to.0 as *mut Asked);
            let mut of = 0;
            GetWindowThreadProcessId(w, Some(&mut of));
            if of == a.of && IsWindowVisible(w).as_bool() {
                a.any |= PostMessageW(Some(w), WM_CLOSE, WPARAM(0), LPARAM(0)).is_ok();
            }
        }
        true.into()
    }
    let mut a = Asked { of: child.id(), any: false };
    // SAFETY: `a` outlives the call.
    let _ = unsafe { EnumWindows(Some(each), LPARAM(&raw mut a as isize)) };
    a.any
}

/// Opens a folder, or a page in the browser.
pub fn show(what: &str) -> Result<(), String> {
    Command::new("explorer.exe").raw_arg(format!("\"{what}\"")).spawn().map(|_| ()).map_err(|e| e.to_string())
}

/// Windows' folder picker over the launcher's window. None: it was cancelled.
pub fn pick(window: &tauri::WebviewWindow, start: Option<PathBuf>) -> Result<Option<PathBuf>, String> {
    use windows::Win32::System::Com::*;
    use windows::Win32::UI::Shell::{FOS_FORCEFILESYSTEM, FOS_PATHMUSTEXIST, FOS_PICKFOLDERS, FileOpenDialog, IFileOpenDialog, IShellItem, SHCreateItemFromParsingName, SIGDN_FILESYSPATH};
    let owner = window.hwnd().map_err(|e| e.to_string())?.0 as isize;
    std::thread::spawn(move || {
        // SAFETY: COM is set up on this thread for as long as its objects live; the path is freed after it was copied.
        unsafe {
            CoInitializeEx(None, COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE).ok()?;
            let picked = (|| {
                let d: IFileOpenDialog = CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER)?;
                d.SetOptions(d.GetOptions()? | FOS_FORCEFILESYSTEM | FOS_PATHMUSTEXIST | FOS_PICKFOLDERS)?;
                d.SetTitle(w!("Choose the Game's Folder"))?;
                if let Some(s) = &start
                    && let Ok(item) = SHCreateItemFromParsingName::<_, _, IShellItem>(&HSTRING::from(s.as_os_str()), None)
                {
                    let _ = d.SetFolder(&item);
                }
                if let Err(e) = d.Show(Some(HWND(owner as *mut _))) {
                    // ERROR_CANCELLED
                    return if e.code().0 as u32 == 0x8007_04C7 { Ok(None) } else { Err(e) };
                }
                let name = d.GetResult()?.GetDisplayName(SIGDN_FILESYSPATH)?;
                let path = name.to_string().ok();
                CoTaskMemFree(Some(name.0 as *const _));
                Ok(path.map(PathBuf::from))
            })();
            CoUninitialize();
            picked
        }
    })
    .join()
    .map_err(|_| "The folder picker stopped.".to_owned())?
    .map_err(|e: windows::core::Error| format!("The file picker could not be opened: {e}"))
}

/// The time here, for the name of a backup.
pub fn stamp() -> String {
    // SAFETY: no arguments.
    let t = unsafe { windows::Win32::System::SystemInformation::GetLocalTime() };
    format!("{:04}-{:02}-{:02} {:02}.{:02}.{:02}", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond)
}

/// Sets NVIDIA's shader heap for cnf.exe to 1024 MB in the driver's profiles, with Darner's tool. Windows asks for admin rights.
pub fn fix_stutter(tool: &Path) -> Result<(), String> {
    use windows::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};
    let line = HSTRING::from(format!("/c \"\"{}\" nv-profile --mb 1024 --exe cnf.exe & pause\"", tool.display()));
    // SAFETY: plain strings that outlive the call.
    let r = unsafe { ShellExecuteW(None, w!("runas"), w!("cmd.exe"), &line, None, SW_SHOWNORMAL) };
    if r.0 as usize > 32 { Ok(()) } else { Err("Nothing was changed.".into()) }
}

pub fn say(text: &str) {
    use windows::Win32::UI::WindowsAndMessaging::{MB_ICONERROR, MessageBoxW};
    let text = format!("{text}\n\nIf it never opens, install the WebView2 Runtime.");
    // SAFETY: plain strings.
    unsafe { MessageBoxW(None, &HSTRING::from(text), w!("CNF Launcher"), MB_ICONERROR) };
}

/// Whether this folder's launcher is open already. With `show` its window is brought to the front then.
pub fn open_already(root: &Path, show: bool) -> bool {
    use windows::Win32::Foundation::{ERROR_ALREADY_EXISTS, GetLastError};
    use windows::Win32::System::Threading::CreateMutexW;
    use windows::Win32::UI::WindowsAndMessaging::{FindWindowW, SW_RESTORE, SetForegroundWindow, ShowWindow};
    let name = format!("cnf-launcher:{}", root.to_string_lossy().to_lowercase().replace('\\', "/"));
    // SAFETY: plain strings; the mutex is kept until the launcher ends, which is what it is for. One that was there is let go.
    unsafe {
        let made = CreateMutexW(None, false, &HSTRING::from(name));
        let there = GetLastError() == ERROR_ALREADY_EXISTS;
        let Ok(mutex) = made else { return false };
        if !there {
            return false;
        }
        let _ = CloseHandle(mutex);
        if show && let Ok(h) = FindWindowW(w!("Tauri Window"), w!("CNF Launcher")) {
            let _ = ShowWindow(h, SW_RESTORE);
            let _ = SetForegroundWindow(h);
        }
        true
    }
}

/// (On Linux the open launcher is asked to show itself; here it is simply done.)
pub fn listen(_: &tauri::AppHandle) {}

/// cnf's memory, for Skip Intro Video. The handle is good for as long as the `Child` is.
pub struct Process(pub isize);

pub fn finder(child: &Child) -> impl Fn() -> Option<Process> + Send + use<> {
    let p = child.as_raw_handle() as isize;
    move || Some(Process(p))
}

impl Memory for Process {
    fn read(&self, from: usize, n: usize) -> Option<Vec<u8>> {
        let mut b = vec![0; n];
        let mut got = 0;
        // SAFETY: the buffer has room for n bytes.
        unsafe { windows::Win32::System::Diagnostics::Debug::ReadProcessMemory(HANDLE(self.0 as *mut _), from as *const _, b.as_mut_ptr().cast(), n, Some(&mut got)) }.ok()?;
        (got == n).then_some(b)
    }

    fn code(&self, at: usize) -> bool {
        use windows::Win32::System::Memory::*;
        let mut m = MEMORY_BASIC_INFORMATION::default();
        // SAFETY: the structure's own size is given.
        let n = unsafe { VirtualQueryEx(HANDLE(self.0 as *mut _), Some(at as *const _), &mut m, size_of_val(&m)) };
        n != 0 && m.State == MEM_COMMIT && (m.Protect & (PAGE_EXECUTE_READ | PAGE_EXECUTE_READWRITE | PAGE_EXECUTE_WRITECOPY)).0 != 0
    }

    fn write(&self, to: usize, b: &[u8]) -> bool {
        use windows::Win32::System::Diagnostics::Debug::{FlushInstructionCache, WriteProcessMemory};
        use windows::Win32::System::Memory::*;
        let (p, to) = (HANDLE(self.0 as *mut _), to as *const _);
        let mut old = PAGE_PROTECTION_FLAGS::default();
        // SAFETY: the caller has checked that these bytes are there; the protection is put back.
        unsafe {
            if VirtualProtectEx(p, to, b.len(), PAGE_EXECUTE_READWRITE, &mut old).is_err() {
                return false;
            }
            let done = WriteProcessMemory(p, to, b.as_ptr().cast(), b.len(), None).is_ok();
            let _ = VirtualProtectEx(p, to, b.len(), old, &mut old);
            let _ = FlushInstructionCache(p, Some(to), b.len());
            done
        }
    }
}
