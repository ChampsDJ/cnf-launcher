//! Which screen the game opens on. cnf has no setting for it: it fills the screen its window is on, and the game opens that window on
//! the main one. On Windows the launcher moves the window over. On Linux, Wine takes the main screen from X, so the launcher says
//! there which one that is, before the game starts, and puts it back afterwards.
use serde::Serialize;

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Screen {
    /// What launcher.ini keeps. The same for as long as the screen is on the same plug.
    pub id: String,
    pub name: String,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
    pub main: bool,
}

/// The screen of launcher.ini's `screen`. None: the main one, also if the one that was picked isn't connected.
pub fn picked<'a>(all: &'a [Screen], id: Option<&str>) -> Option<&'a Screen> {
    all.iter().find(|s| Some(s.id.as_str()) == id)
}

#[cfg(windows)]
pub use windows_way::*;
#[cfg(target_os = "linux")]
pub use linux_way::*;

#[cfg(windows)]
mod windows_way {
    use super::Screen;
    use std::time::Duration;
    use windows::Win32::Devices::Display::*;
    use windows::Win32::Foundation::{HWND, LPARAM, RECT};
    use windows::Win32::Graphics::Gdi::{GetMonitorInfoW, MONITOR_DEFAULTTONEAREST, MONITORINFO, MonitorFromWindow};
    use windows::Win32::UI::WindowsAndMessaging::*;
    use windows::core::BOOL;

    fn text(t: &[u16]) -> String {
        String::from_utf16_lossy(&t[..t.iter().position(|&c| c == 0).unwrap_or(t.len())])
    }

    pub fn list() -> Vec<Screen> {
        let mut all: Vec<Screen> = Vec::new();
        // SAFETY: Windows is given the sizes of the lists it fills, and each packet says its own size and kind.
        unsafe {
            let (mut paths, mut modes) = (0, 0);
            if GetDisplayConfigBufferSizes(QDC_ONLY_ACTIVE_PATHS, &mut paths, &mut modes).is_err() {
                return all;
            }
            let (mut path, mut mode) = (vec![DISPLAYCONFIG_PATH_INFO::default(); paths as usize], vec![DISPLAYCONFIG_MODE_INFO::default(); modes as usize]);
            if QueryDisplayConfig(QDC_ONLY_ACTIVE_PATHS, &mut paths, path.as_mut_ptr(), &mut modes, mode.as_mut_ptr(), None).is_err() {
                return all;
            }
            for p in &path[..paths as usize] {
                let Some(m) = mode[..modes as usize].get(p.sourceInfo.Anonymous.modeInfoIdx as usize).filter(|m| m.infoType == DISPLAYCONFIG_MODE_INFO_TYPE_SOURCE) else { continue };
                let at = m.Anonymous.sourceMode;
                let mut d = DISPLAYCONFIG_TARGET_DEVICE_NAME::default();
                d.header = DISPLAYCONFIG_DEVICE_INFO_HEADER { r#type: DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME, size: size_of::<DISPLAYCONFIG_TARGET_DEVICE_NAME>() as u32, adapterId: p.targetInfo.adapterId, id: p.targetInfo.id };
                // (Screens that show the same picture count as one.)
                if DisplayConfigGetDeviceInfo(&mut d.header) != 0 || all.iter().any(|s| (s.x, s.y) == (at.position.x, at.position.y)) {
                    continue;
                }
                let (long, name) = (text(&d.monitorDevicePath), text(&d.monitorFriendlyDeviceName));
                // \\?\DISPLAY#model#plug#{what it is}: the two in the middle.
                let id = long.split('#').skip(1).take(2).collect::<Vec<_>>().join("#");
                let name = if name.trim().is_empty() { "Built-In Screen".into() } else { name.trim().to_owned() };
                all.push(Screen { id, name, x: at.position.x, y: at.position.y, width: at.width as i32, height: at.height as i32, main: (at.position.x, at.position.y) == (0, 0) });
            }
        }
        all.sort_by_key(|s| (!s.main, s.x, s.y));
        all
    }

    /// The game's windows: seen, of these programs, and none that belongs to another window.
    fn windows_of(ids: &[u32]) -> Vec<HWND> {
        struct Found<'a> {
            of: &'a [u32],
            all: Vec<HWND>,
        }
        extern "system" fn each(w: HWND, to: LPARAM) -> BOOL {
            // SAFETY: what `windows_of` gave, for as long as EnumWindows runs.
            unsafe {
                let f = &mut *(to.0 as *mut Found);
                let mut of = 0;
                GetWindowThreadProcessId(w, Some(&mut of));
                if f.of.contains(&of) && IsWindowVisible(w).as_bool() && GetWindow(w, GW_OWNER).is_err() {
                    f.all.push(w);
                }
            }
            true.into()
        }
        let mut f = Found { of: ids, all: Vec::new() };
        // SAFETY: `f` outlives the call.
        let _ = unsafe { EnumWindows(Some(each), LPARAM(&raw mut f as isize)) };
        f.all
    }

    /// Where a window of this size goes on the screen: all of it, or in its middle and no larger than it.
    pub(super) fn place(s: &Screen, window: bool, (w, h): (i32, i32)) -> (i32, i32, i32, i32) {
        if !window {
            return (s.x, s.y, s.width, s.height);
        }
        let (w, h) = (w.min(s.width), h.min(s.height));
        (s.x + (s.width - w) / 2, s.y + (s.height - h) / 2, w, h)
    }

    /// Whether it had to be moved.
    fn move_to(w: HWND, s: &Screen) -> bool {
        // SAFETY: Windows checks the handle; the structures are this function's own.
        unsafe {
            let mut m = MONITORINFO { cbSize: size_of::<MONITORINFO>() as u32, ..Default::default() };
            let mut r = RECT::default();
            if !GetMonitorInfoW(MonitorFromWindow(w, MONITOR_DEFAULTTONEAREST), &mut m).as_bool() || (m.rcMonitor.left, m.rcMonitor.top) == (s.x, s.y) || GetWindowRect(w, &mut r).is_err() {
                return false;
            }
            let window = GetWindowLongPtrW(w, GWL_STYLE) as u32 & WS_CAPTION.0 == WS_CAPTION.0;
            let (x, y, width, height) = place(s, window, (r.right - r.left, r.bottom - r.top));
            SetWindowPos(w, None, x, y, width, height, SWP_NOZORDER | SWP_NOACTIVATE | SWP_ASYNCWINDOWPOS).is_ok()
        }
    }

    /// Puts each window of the game on this screen when it opens, until the game has settled on it. After that the player can move it.
    /// Says how often a window was moved.
    pub fn keep_on(s: &Screen, ids: impl Fn() -> Vec<u32>, alive: impl Fn() -> bool) -> u32 {
        let (mut seen, mut moved): (Vec<(isize, u32)>, u32) = (Vec::new(), 0);
        while alive() {
            let mut settling = seen.is_empty();
            for w in windows_of(&ids()) {
                let i = seen.iter().position(|x| x.0 == w.0 as isize).unwrap_or_else(|| {
                    seen.push((w.0 as isize, 0));
                    seen.len() - 1
                });
                // (Five seconds.)
                if seen[i].1 < 50 {
                    settling = true;
                    seen[i].1 += 1;
                    moved += u32::from(move_to(w, s));
                }
            }
            std::thread::sleep(Duration::from_millis(if settling { 100 } else { 1000 }));
        }
        moved
    }
}

#[cfg(any(target_os = "linux", test))]
mod linux_way {
    use super::{Screen, picked};
    use std::process::{Command, Stdio};

    /// What `xrandr --current` says: "DP-1 connected primary 2560x1440+0+0 (normal left …) 597mm x 336mm".
    pub(super) fn read(said: &str) -> Vec<Screen> {
        let mut all: Vec<Screen> = said.lines().filter_map(|l| {
            let (id, rest) = l.split_once(" connected ")?;
            let (main, rest) = rest.strip_prefix("primary ").map_or((false, rest), |r| (true, r));
            let (size, at) = rest.split(' ').next()?.split_once('+')?;
            let ((w, h), (x, y)) = (size.split_once('x')?, at.split_once('+')?);
            Some(Screen { id: id.to_owned(), name: id.to_owned(), x: x.parse().ok()?, y: y.parse().ok()?, width: w.parse().ok()?, height: h.parse().ok()?, main })
        }).collect();
        all.sort_by_key(|s| (!s.main, s.x, s.y));
        all
    }

    /// The screen X has to be told of: the picked one; and if X knows of no main screen, where Wine takes any, the largest.
    pub(super) fn wanted<'a>(all: &'a [Screen], id: Option<&str>) -> Option<&'a Screen> {
        let large = || if all.iter().any(|s| s.main) { None } else { all.iter().max_by_key(|s| s.width * s.height) };
        picked(all, id).or_else(large).filter(|s| !s.main)
    }

    fn xrandr(args: &[&str]) -> Option<String> {
        let out = Command::new("xrandr").args(args).stdin(Stdio::null()).stderr(Stdio::null()).output().ok()?;
        out.status.success().then(|| String::from_utf8_lossy(&out.stdout).into_owned())
    }

    #[allow(dead_code)]
    pub fn list() -> Vec<Screen> {
        xrandr(&["--current"]).map(|s| read(&s)).unwrap_or_default()
    }

    /// Before the game starts. Gives back what `back` needs when it has ended.
    #[allow(dead_code)]
    pub fn say(id: Option<&str>) -> Option<Vec<String>> {
        let all = list();
        let s = wanted(&all, id)?;
        xrandr(&["--output", &s.id, "--primary"])?;
        Some(match all.iter().find(|s| s.main) {
            Some(was) => vec!["--output".into(), was.id.clone(), "--primary".into()],
            None => vec!["--noprimary".into()],
        })
    }

    #[allow(dead_code)]
    pub fn back(was: &[String]) {
        xrandr(&was.iter().map(String::as_str).collect::<Vec<_>>());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAID: &str = "Screen 0: minimum 16 x 16, current 4480 x 1440, maximum 32767 x 32767\nDP-2 connected 1920x1080+0+349 (normal left inverted right x axis y axis) 527mm x 296mm\n   1920x1080     60.00*+\nDP-1 connected primary 2560x1440+1920+0 (normal left) 597mm x 336mm\n   2560x1440    164.96*+\nHDMI-1 disconnected (normal left inverted right x axis y axis)\nDP-3 connected (normal left inverted right x axis y axis)\n";

    #[test]
    fn xrandr_is_read() {
        let all = linux_way::read(SAID);
        assert_eq!(all.iter().map(|s| (s.id.as_str(), s.x, s.y, s.width, s.height, s.main)).collect::<Vec<_>>(), [("DP-1", 1920, 0, 2560, 1440, true), ("DP-2", 0, 349, 1920, 1080, false)]);
        assert!(linux_way::read("").is_empty());
    }

    #[test]
    fn x_is_told_only_what_it_needs() {
        let all = linux_way::read(SAID);
        let id = |all: &[Screen], id| linux_way::wanted(all, id).map(|s| s.id.clone());
        // With a main screen: only for another one that was picked and is there.
        assert_eq!([id(&all, None), id(&all, Some("main")), id(&all, Some("DP-1")), id(&all, Some("gone")), id(&all, Some("DP-2"))], [None, None, None, None, Some("DP-2".into())]);
        // With none: the picked one, else the largest.
        let none = linux_way::read(&SAID.replace("primary ", ""));
        assert_eq!([id(&none, None), id(&none, Some("gone")), id(&none, Some("DP-2"))], [Some("DP-1".into()), Some("DP-1".into()), Some("DP-2".into())]);
        assert_eq!(id(&[], None), None);
    }

    #[cfg(windows)]
    #[test]
    fn windows_screens_and_places() {
        // (A PC without a screen, as GitHub's may be, has none to tell of.)
        let all = list();
        if !all.is_empty() {
            assert_eq!(all.iter().filter(|s| s.main).count(), 1);
            assert!(all[0].main && all.iter().all(|s| !s.id.is_empty() && !s.name.is_empty() && s.width > 0 && s.height > 0));
        }
        let s = &linux_way::read(SAID)[1];
        assert_eq!(windows_way::place(s, false, (2560, 1440)), (0, 349, 1920, 1080));
        assert_eq!(windows_way::place(s, true, (1280, 720)), (320, 529, 1280, 720));
        assert_eq!(windows_way::place(s, true, (2560, 1440)), (0, 349, 1920, 1080));
    }
}
