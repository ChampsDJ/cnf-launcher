//! Linux: cnf runs under GE-Proton, which cnf's own proton.sh fetches and starts. Its folder is in the Wine prefix proton.sh uses.
use crate::skip::Memory;
use gtk::gio;
use gtk::glib::variant::ToVariant;
use std::cell::Cell;
use std::hash::{DefaultHasher, Hash, Hasher};
use std::io::Write;
use std::os::linux::net::SocketAddrExt;
use std::os::unix::fs::FileExt;
use std::os::unix::net::{SocketAddr, UnixListener, UnixStream};
use std::os::unix::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::Duration;
use tauri::Manager;

pub const LINE: &str = "\n";
/// The launcher in a release.
pub const ASSET: &str = "cnf-launcher-linux-x64.tar.gz";
/// What proton.sh and Proton say, in logs/.
const SAID: &str = "launcher-proton.txt";

/// Before anything else, while there is one thread.
pub fn prepare() {
    // WebKit's faster way of drawing leaves the window empty with many NVIDIA drivers.
    if Path::new("/proc/driver/nvidia").exists() && std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        // SAFETY: no other thread runs yet.
        unsafe { std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1") };
    }
    // Wine lets go of the programs it starts. They become the launcher's then, which Linux asks for before one program may change
    // another's memory (Skip Intro Video).
    // SAFETY: plain numbers.
    unsafe { libc::prctl(libc::PR_SET_CHILD_SUBREAPER, 1, 0, 0, 0) };
}

pub fn tool(name: &str) -> Command {
    Command::new(name)
}

/// The running programs: number, name, arguments.
fn programs() -> impl Iterator<Item = (u32, String, Vec<String>)> {
    std::fs::read_dir("/proc").into_iter().flatten().flatten().filter_map(|d| {
        let id = d.file_name().to_str()?.parse().ok()?;
        // (One that has ended and waits to be let go has no arguments.)
        let line = std::fs::read(d.path().join("cmdline")).ok().filter(|l| !l.is_empty())?;
        let args = line.split(|&b| b == 0).filter(|a| !a.is_empty()).map(|a| String::from_utf8_lossy(a).into_owned()).collect();
        Some((id, std::fs::read_to_string(d.path().join("comm")).ok()?.trim().to_owned(), args))
    })
}

/// The last part of a path of either system.
fn last(path: &str) -> &str {
    path.rsplit(['/', '\\']).next().unwrap_or(path)
}

/// Whether this is cnf.exe itself. (Wine's own name may come first; the first Windows program after it is the one it runs, which can
/// be Proton's steam.exe with cnf.exe as its argument.)
fn is_cnf(name: &str, args: &[String]) -> bool {
    let wine = args.iter().take_while(|a| last(a).starts_with("wine")).count();
    name.eq_ignore_ascii_case("cnf.exe") || args.get(wine).is_some_and(|a| last(a).eq_ignore_ascii_case("cnf.exe"))
}

/// Whether this is cnf.exe, or what starts it: proton.sh, Proton, or Proton's steam.exe.
fn is_cnf_or_its_start(name: &str, args: &[String]) -> bool {
    is_cnf(name, args) || args.iter().any(|a| last(a).eq_ignore_ascii_case("cnf.exe")) && args.iter().any(|a| matches!(last(a), "proton.sh" | "proton" | "steam.exe"))
}

/// Whether a cnf.exe runs, of this folder or another: two at once would share the same saves.
pub fn cnf_runs() -> bool {
    programs().any(|(_, name, args)| is_cnf_or_its_start(&name, &args))
}

/// Where cnf's scripts keep the game's name, Proton and the prefix.
fn shared() -> Result<PathBuf, String> {
    let set = |k: &str| std::env::var_os(k).filter(|v| !v.is_empty()).map(PathBuf::from);
    set("XDG_DATA_HOME").or_else(|| Some(set("HOME")?.join(".local/share"))).map(|d| d.join("cnf")).ok_or_else(|| "HOME is not set.".into())
}

pub fn cnf_folder() -> Result<PathBuf, String> {
    Ok(shared()?.join("prefix/pfx/drive_c/users/steamuser/AppData/Local/cnf"))
}

/// The file that names the game, as configure.sh keeps it.
pub fn game_txt(data: &Path) -> PathBuf {
    shared().unwrap_or_else(|_| data.to_owned()).join("game.txt")
}

pub fn make_link(link: &Path, target: &Path) {
    if let Some(d) = link.parent() {
        let _ = std::fs::create_dir_all(d);
    }
    let _ = std::os::unix::fs::symlink(target, link);
}

/// A path as cnf understands it: Wine has all of Linux as its drive Z.
pub fn for_cnf(path: &Path) -> std::ffi::OsString {
    format!("Z:{}", path.to_string_lossy().replace('/', "\\")).into()
}

/// Wine takes its own library before the add-on beside cnf.exe, unless it is told. What the player tells it of other libraries stays.
pub fn take_addon(cmd: &mut Command) {
    let theirs = std::env::var("WINEDLLOVERRIDES").map(|o| o + ";").unwrap_or_default();
    cmd.env("WINEDLLOVERRIDES", theirs + "xinput1_4=n,b");
}

/// Unpacks these files and folders of a zip, without the first `less` parts of their names. False: that didn't work. (Linux' own tar
/// can't read a zip. Python can, and Proton needs that anyway.)
pub fn unzip(zip: &Path, to: &Path, what: &[&str], less: u32) -> Result<bool, String> {
    const HOW: &str = "
import sys, zipfile
z, to, less, what = zipfile.ZipFile(sys.argv[1]), sys.argv[2], int(sys.argv[3]), sys.argv[4:]
for i in z.infolist():
    if not i.is_dir() and any(i.filename == w or i.filename.startswith(w + '/') for w in what):
        i.filename = '/'.join(i.filename.split('/')[less:])
        z.extract(i, to)
";
    let out = tool("python3").args(["-I", "-c", HOW]).arg(zip).arg(to).arg(less.to_string()).args(what).output().map_err(|e| format!("python3: {e}"))?;
    Ok(out.status.success())
}

const SAVER: (&str, &str, &str) = ("org.freedesktop.ScreenSaver", "/org/freedesktop/ScreenSaver", "org.freedesktop.ScreenSaver");

/// The screen stays on and the system awake until this is dropped.
pub struct Awake(Option<(gio::DBusConnection, u32)>);

/// A controller doesn't count as somebody being there, so the system would go to sleep during the game. Two are asked: the desktop, for
/// as long as the launcher is open, and systemd, which goes on with the game if the launcher is closed. Where one of them isn't there,
/// the other does.
pub fn stay_awake(child: &Child) -> Awake {
    const WHO: &str = "CNF Launcher";
    const WHY: &str = "The game is running";
    let mut c = Command::new("systemd-inhibit");
    c.args(["--what=idle", "--mode=block"]).arg(format!("--who={WHO}")).arg(format!("--why={WHY}"));
    c.args(["tail", "-f", "/dev/null"]).arg(format!("--pid={}", child.id()));
    if let Ok(mut c) = c.stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).process_group(0).spawn() {
        std::thread::spawn(move || c.wait());
    }
    let ask = || {
        let bus = gio::bus_get_sync(gio::BusType::Session, gio::Cancellable::NONE).ok()?;
        let said = bus.call_sync(Some(SAVER.0), SAVER.1, SAVER.2, "Inhibit", Some(&(WHO, WHY).to_variant()), None, gio::DBusCallFlags::NONE, 3000, gio::Cancellable::NONE).ok()?;
        Some((bus, said.get::<(u32,)>()?.0))
    };
    Awake(ask())
}

impl Drop for Awake {
    fn drop(&mut self) {
        if let Some((bus, cookie)) = self.0.take() {
            let _ = bus.call_sync(Some(SAVER.0), SAVER.1, SAVER.2, "UnInhibit", Some(&(cookie,).to_variant()), None, gio::DBusCallFlags::NONE, 3000, gio::Cancellable::NONE);
        }
    }
}

/// What proton.sh and cnf say goes into a file, so that the game goes on if the launcher is closed.
pub fn cnf(root: &Path, game: &Path, logs: &Path) -> Result<Command, String> {
    let script = root.join("proton.sh");
    if !script.is_file() {
        return Err(format!("{} is missing. It comes with CNF.", script.display()));
    }
    let said = logs.join(SAID);
    let file = std::fs::File::create(&said).map_err(|e| format!("{}: {e}", said.display()))?;
    let too = file.try_clone().map_err(|e| e.to_string())?;
    let mut c = Command::new("bash");
    c.arg(script).arg("cnf.exe").arg(for_cnf(game));
    c.current_dir(root).stdin(Stdio::null()).stdout(file).stderr(too).process_group(0).env_remove("WEBKIT_DISABLE_DMABUF_RENDERER");
    Ok(c)
}

/// The first start downloads Proton. Says how far that is; gives back what went wrong if cnf was never started.
pub fn until_it_starts(child: &mut Child, logs: &Path, tell: impl Fn(&str)) -> Option<String> {
    let mut told = String::new();
    loop {
        let ended = !matches!(child.try_wait(), Ok(None));
        let said = String::from_utf8_lossy(&std::fs::read(logs.join(SAID)).unwrap_or_default()).into_owned();
        if said.split(['\r', '\n']).any(|l| l.starts_with("Running ")) {
            return None;
        }
        if ended {
            return Some(format!("Proton could not be set up. {SAID} in the logs says why."));
        }
        if said.contains("Downloading ") {
            // (curl draws a line of # with the percentage at its end.)
            let far = said.rsplit(['\r', '\n']).find_map(|l| l.trim().strip_suffix('%')?.rsplit([' ', '#']).next()?.parse::<f32>().ok());
            let now = match far {
                Some(n) if n >= 100.0 => "Unpacking Proton. This is only done once.".to_owned(),
                Some(n) => format!("Downloading Proton, about 600 MB: {n:.0}%. This is only done once."),
                None => "Downloading Proton, about 600 MB. This is only done once.".to_owned(),
            };
            if now != told {
                tell(&now);
                told = now;
            }
        }
        std::thread::sleep(Duration::from_millis(300));
    }
}

/// Lets go of Wine's programs that have ended; see `prepare`. Those the launcher or WebKit waits for itself are left alone.
pub fn tidy() {
    let me = std::process::id();
    for d in std::fs::read_dir("/proc").into_iter().flatten().flatten() {
        let Some(id) = d.file_name().to_str().and_then(|n| n.parse::<i32>().ok()) else { continue };
        let Ok(stat) = std::fs::read_to_string(d.path().join("stat")) else { continue };
        let Some((name, rest)) = stat.split_once('(').and_then(|(_, s)| s.rsplit_once(')')) else { continue };
        let mut rest = rest.split_whitespace();
        let (ended, parent) = (rest.next() == Some("Z"), rest.next().and_then(|p| p.parse::<u32>().ok()));
        if ended && parent == Some(me) && !["curl", "tar", "WebKit", "bwrap", "xdg-"].iter().any(|n| name.starts_with(n)) {
            // SAFETY: a child of this process that has ended; nothing is asked about it.
            unsafe { libc::waitpid(id, std::ptr::null_mut(), libc::WNOHANG) };
        }
    }
}

/// In logs/. The add-on in cnf takes it away and closes cnf's window.
pub const CLOSE: &str = "launcher-close.txt";

/// Asks cnf to close, as its window's X does. False: nobody took the message.
pub fn close(_: &Child, logs: &Path) -> bool {
    let file = logs.join(CLOSE);
    if std::fs::write(&file, "close").is_err() {
        return false;
    }
    for _ in 0..50 {
        std::thread::sleep(Duration::from_millis(100));
        if !file.exists() {
            return true;
        }
    }
    let _ = std::fs::remove_file(&file);
    false
}

/// Opens a folder, or a page in the browser.
pub fn show(what: &str) -> Result<(), String> {
    let mut c = Command::new("xdg-open").arg(what).stdin(Stdio::null()).spawn().map_err(|e| format!("xdg-open: {e}"))?;
    std::thread::spawn(move || c.wait());
    Ok(())
}

/// The desktop's folder picker over the launcher's window. None: it was cancelled.
pub fn pick(window: &tauri::WebviewWindow, start: Option<PathBuf>) -> Result<Option<PathBuf>, String> {
    use gtk::prelude::*;
    let (give, take) = std::sync::mpsc::channel();
    let w = window.clone();
    let open = move || {
        let parent = w.gtk_window().ok();
        let d = gtk::FileChooserNative::new(Some("Choose the Game's Folder"), parent.as_ref(), gtk::FileChooserAction::SelectFolder, Some("Select"), Some("Cancel"));
        if let Some(s) = start {
            d.set_current_folder(s);
        }
        let picked = if d.run() == gtk::ResponseType::Accept { d.filename() } else { None };
        let _ = give.send(picked);
    };
    window.run_on_main_thread(open).map_err(|e| e.to_string())?;
    take.recv().map_err(|_| "The folder picker stopped.".to_owned())
}

/// The time here, for the name of a backup.
pub fn stamp() -> String {
    // SAFETY: both structures are this function's own; localtime_r fills the second one.
    let t = unsafe {
        let now = libc::time(std::ptr::null_mut());
        let mut t: libc::tm = std::mem::zeroed();
        libc::localtime_r(&now, &mut t);
        t
    };
    format!("{:04}-{:02}-{:02} {:02}.{:02}.{:02}", t.tm_year + 1900, t.tm_mon + 1, t.tm_mday, t.tm_hour, t.tm_min, t.tm_sec)
}

pub fn fix_stutter(_: &Path) -> Result<(), String> {
    Err("This is only for Windows.".into())
}

pub fn say(text: &str) {
    eprintln!("{text}");
    for (program, args) in [("zenity", vec!["--error", "--no-markup", "--title=CNF Launcher", "--text"]), ("kdialog", vec!["--title", "CNF Launcher", "--error"])] {
        if Command::new(program).args(args).arg(text).status().is_ok() {
            return;
        }
    }
}

static DOOR: Mutex<Option<UnixListener>> = Mutex::new(None);

/// Whether this folder's launcher is open already. With `show` it is asked to come to the front. (A socket that has a name but no
/// file: it is gone when the launcher is, however that ends.)
pub fn open_already(root: &Path, show: bool) -> bool {
    let mut h = DefaultHasher::new();
    std::fs::canonicalize(root).unwrap_or_else(|_| root.to_owned()).hash(&mut h);
    let Ok(name) = SocketAddr::from_abstract_name(format!("cnf-launcher:{:016x}", h.finish())) else { return false };
    match UnixListener::bind_addr(&name) {
        Ok(door) => {
            *DOOR.lock().unwrap_or_else(|e| e.into_inner()) = Some(door);
            false
        }
        Err(e) if e.kind() == std::io::ErrorKind::AddrInUse => {
            if show && let Ok(mut s) = UnixStream::connect_addr(&name) {
                let _ = s.write_all(b"show");
            }
            true
        }
        Err(_) => false,
    }
}

/// Comes to the front when a second launcher asks for it.
pub fn listen(app: &tauri::AppHandle) {
    let Some(door) = DOOR.lock().unwrap_or_else(|e| e.into_inner()).take() else { return };
    let app = app.clone();
    std::thread::spawn(move || {
        for _ in door.incoming().flatten() {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }
    });
}

/// cnf's memory, for Skip Intro Video.
pub struct Process(u32);

/// Looks for cnf.exe until it is there: the program the launcher starts is proton.sh.
pub fn finder(_: &Child) -> impl Fn() -> Option<Process> + Send + use<> {
    let found = Cell::new(None);
    move || {
        if found.get().is_none() {
            found.set(programs().find(|(_, name, args)| is_cnf(name, args)).map(|p| p.0));
        }
        found.get().filter(|id| std::fs::File::open(format!("/proc/{id}/mem")).is_ok()).map(Process)
    }
}

impl Memory for Process {
    fn read(&self, from: usize, n: usize) -> Option<Vec<u8>> {
        let mut b = vec![0; n];
        std::fs::File::open(format!("/proc/{}/mem", self.0)).ok()?.read_exact_at(&mut b, from as u64).ok()?;
        Some(b)
    }

    fn code(&self, at: usize) -> bool {
        // (First whether anything is there, as that is quick.)
        self.read(at, 1).is_some()
            && std::fs::read_to_string(format!("/proc/{}/maps", self.0)).is_ok_and(|maps| {
                maps.lines().any(|l| {
                    let mut parts = l.split_whitespace();
                    let Some((a, b)) = parts.next().and_then(|r| r.split_once('-')) else { return false };
                    let inside = usize::from_str_radix(a, 16).is_ok_and(|a| a <= at) && usize::from_str_radix(b, 16).is_ok_and(|b| at < b);
                    inside && parts.next().is_some_and(|rights| rights.contains('x'))
                })
            })
    }

    fn write(&self, to: usize, b: &[u8]) -> bool {
        // (Linux lets this through pages that cnf itself can't write to.)
        std::fs::OpenOptions::new().write(true).open(format!("/proc/{}/mem", self.0)).and_then(|f| f.write_all_at(b, to as u64)).is_ok()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(line: &str) -> Vec<String> {
        line.split(' ').map(str::to_owned).collect()
    }

    #[test]
    fn cnf_is_told_from_other_programs() {
        assert!(is_cnf("cnf.exe", &args("anything")));
        assert!(is_cnf("main", &args(r"Z:\play\bin\cnf.exe Z:\game\game.exe")));
        assert!(is_cnf("main", &args(r"/p/wine64-preloader /p/wine64 cnf.exe")));
        assert!(!is_cnf("wine64", &args(r"/p/wine64 c:\windows\system32\steam.exe cnf.exe Z:\g.exe")));
        for line in [r"bash /play/proton.sh cnf.exe Z:\g.exe", r"python3 /p/proton run cnf.exe Z:\g.exe", r"c:\windows\system32\steam.exe cnf.exe Z:\g.exe"] {
            assert!(!is_cnf("x", &args(line)) && is_cnf_or_its_start("x", &args(line)), "{line}");
        }
        for line in ["nano cnf.exe", "grep cnf.exe proton.md", "/play/cnf-launcher"] {
            assert!(!is_cnf_or_its_start("x", &args(line)), "{line}");
        }
    }

    #[test]
    fn a_path_is_cnf_s_and_a_zip_gives_only_the_folders_asked_for() {
        assert_eq!(for_cnf(Path::new("/home/me/play")), r"Z:\home\me\play");
        let t = std::env::temp_dir().join(format!("cnf-launcher-zip-{}", std::process::id()));
        std::fs::create_dir_all(&t).unwrap();
        let make = "import sys, zipfile\nz = zipfile.ZipFile(sys.argv[1], 'w')\nfor n in ['mods/a.txt', 'mods/b/c.txt', 'bin/x.dll', 'mods/../../out.txt']: z.writestr(n, 'x')\nz.close()";
        assert!(Command::new("python3").args(["-I", "-c", make]).arg(t.join("a.zip")).status().unwrap().success());
        assert!(unzip(&t.join("a.zip"), &t.join("to"), &["mods", "licenses"], 0).unwrap());
        assert!(t.join("to/mods/a.txt").exists() && t.join("to/mods/b/c.txt").exists() && !t.join("to/bin").exists() && !t.join("out.txt").exists());
        assert!(unzip(&t.join("a.zip"), &t.join("less"), &["mods/b/c.txt"], 1).unwrap() && t.join("less/b/c.txt").exists() && !t.join("less/a.txt").exists());
        std::fs::write(t.join("a.zip"), "no zip").unwrap();
        assert!(!unzip(&t.join("a.zip"), &t.join("to"), &["mods"], 0).unwrap());
        std::fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn it_reads_and_finds_code_in_a_program() {
        let me = Process(std::process::id());
        let word = *b"something";
        assert_eq!(me.read(word.as_ptr() as usize, word.len()).unwrap(), word);
        assert!(me.code(cnf_runs as usize) && !me.code(word.as_ptr() as usize) && !me.code(16));
    }
}
