//! Shaders: cnf keeps the ones it has built in data\pipelines.*. Clearing them is deleting those files. cnf builds the missing ones
//! while the game's loading screen stays, and its log says how far that is; Prepare Shaders starts cnf, follows that, and closes it.
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant, SystemTime};

/// (The index first: without it the rest is nothing to cnf.)
const FILES: [&str; 2] = ["pipelines.index", "pipelines.blobs"];

pub fn size(data: &Path) -> u64 {
    FILES.iter().filter_map(|f| std::fs::metadata(data.join(f)).ok()).map(|m| m.len()).sum()
}

pub fn clear(data: &Path) -> Result<(), String> {
    for f in FILES {
        match std::fs::remove_file(data.join(f)) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(format!("{f} could not be deleted: {e}")),
            _ => {}
        }
    }
    Ok(())
}

/// How far cnf is, by the lines of its log.
#[derive(Default)]
struct Progress {
    built: u64,
    /// At the loading screen: how many are to be built, and how many were before.
    hold: Option<(u64, u64)>,
    /// When the loading screen asked for them.
    asked: Option<Instant>,
    percent: u64,
    start_screen: bool,
    done: bool,
}

fn before<'a>(line: &'a str, what: &str) -> Option<&'a str> {
    line[..line.find(what)?].rsplit([' ', '(']).next()
}

impl Progress {
    fn line(&mut self, l: &str) {
        if l.contains(" front end: start screen") {
            self.start_screen = true;
        } else if l.contains(" the loading screen's hold: ") {
            self.asked.get_or_insert_with(Instant::now);
        } else if l.contains(" the loading screen stays for ") {
            self.hold = before(l, " pipelines").and_then(|n| n.parse().ok()).map(|n| (n, self.built));
        } else if l.contains(" the loading screen stayed ") {
            self.done = true;
        } else if let (true, Some((all, _))) = (l.contains(" the loading screen has stayed "), self.hold) {
            if let Some(left) = before(l, " pipelines left").and_then(|n| n.parse::<u64>().ok()) {
                self.percent = self.percent.max(100 * all.saturating_sub(left) / all.max(1));
            }
        } else if l.contains(" pipelines: ")
            && let (Some(Ok(made)), Some(Ok(loaded))) = (before(l, " made,").map(str::parse::<u64>), before(l, " loaded,").map(str::parse::<u64>))
        {
            self.built = made + loaded;
            if let Some((all, from)) = self.hold {
                self.percent = self.percent.max(100 * self.built.saturating_sub(from) / all.max(1));
            }
        }
    }

    /// (With nothing to build the loading screen asks and doesn't stay.)
    fn done(&self) -> bool {
        self.done || self.hold.is_none() && self.asked.is_some_and(|t| t.elapsed() > Duration::from_secs(5))
    }

    fn says(&self) -> String {
        match (self.asked, self.start_screen) {
            (Some(_), _) => format!("Building shaders: {}%", self.percent.min(99)),
            (None, true) => "On the game's start screen. If it stays there, press its button.".to_owned(),
            _ => "Starting the game…".to_owned(),
        }
    }
}

fn log_since(logs: &Path, since: SystemTime) -> Option<PathBuf> {
    let all = std::fs::read_dir(logs).ok()?.flatten().filter(|e| {
        let n = e.file_name();
        let n = n.to_string_lossy();
        n.starts_with("cnf-") && n.ends_with(".log")
    });
    all.filter_map(|e| Some((e.metadata().ok()?.modified().ok()?, e.path()))).filter(|(t, _)| *t >= since).max().map(|(_, p)| p)
}

/// Follows cnf's log until the shaders are built (true) or cnf has ended (false).
pub fn follow(logs: &Path, since: SystemTime, alive: impl Fn() -> bool, tell: impl Fn(&str)) -> bool {
    use std::io::{Read, Seek, SeekFrom};
    let (mut p, mut file, mut told) = (Progress::default(), None::<(PathBuf, u64, Vec<u8>)>, String::new());
    loop {
        let on = alive();
        // (Always the newest: cnf can end and start itself again, which begins another.)
        if let Some(newest) = log_since(logs, since)
            && file.as_ref().is_none_or(|f| f.0 != newest)
        {
            (p, file) = (Progress::default(), Some((newest, 0, Vec::new())));
        }
        if let Some((path, at, rest)) = &mut file
            && let Ok(mut f) = std::fs::File::open(path)
            && f.seek(SeekFrom::Start(*at)).is_ok()
            && let Ok(n) = f.read_to_end(rest)
        {
            *at += n as u64;
            // (A line that is still being written waits for its end.)
            if let Some(end) = rest.iter().rposition(|&b| b == b'\n') {
                let whole: Vec<u8> = rest.drain(..=end).collect();
                String::from_utf8_lossy(&whole).lines().for_each(|l| p.line(l));
            }
        }
        if p.done() {
            return true;
        }
        if !on {
            return false;
        }
        let now = p.says();
        if now != told {
            tell(&now);
            told = now;
        }
        std::thread::sleep(Duration::from_millis(400));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const LOG: [&str; 7] = [
        "   19.806367 INFO  title   [8352] front end: start screen",
        "  126.598550 INFO  d3d12x  [11332] pipelines: 81820 of 19983 programs (3695 made, 394 loaded, in 1240697 ms; queued 34515146 ms); 351 waits",
        "  132.196771 INFO  title   [10376] the loading screen's hold: 7104 pipelines of the world's materials, 2323 without a stored blob, queued in 1.9 ms",
        "  132.196803 INFO  title   [10376] the loading screen stays for 9497 pipelines, all that are queued or being made",
        "  216.658972 INFO  d3d12x  [11332] pipelines: 85098 of 20540 programs (6494 made, 394 loaded, in 2521367 ms; queued 158833578 ms); 585 waits",
        "  252.193617 INFO  title   [10376] the loading screen has stayed 120 s, 6511 pipelines left; being made: pipeline 52508 (compute: cs e0) 5 s",
        "  444.151165 INFO  title   [10376] the loading screen stayed 312.0 s for pipelines",
    ];

    #[test]
    fn the_log_says_how_far_it_is() {
        let mut p = Progress::default();
        let mut said = vec![p.says()];
        for l in LOG {
            assert!(!p.done());
            p.line(l);
            said.push(p.says());
        }
        assert!(p.done());
        assert_eq!(said[1], "On the game's start screen. If it stays there, press its button.");
        assert_eq!([&said[4], &said[5], &said[6]], ["Building shaders: 0%", "Building shaders: 29%", "Building shaders: 31%"]);
        // Odd lines are no trouble.
        for l in ["", " pipelines: ", " the loading screen stays for  pipelines", " the loading screen has stayed  pipelines left"] {
            Progress::default().line(l);
        }
    }

    #[test]
    fn a_log_is_followed_to_its_end() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-shaders-{}", std::process::id()));
        std::fs::create_dir_all(&t).unwrap();
        std::fs::write(t.join("cnf-old.log"), LOG.join("\n")).unwrap();
        std::thread::sleep(Duration::from_millis(50));
        let since = SystemTime::now();
        std::thread::sleep(Duration::from_millis(50));
        assert!(!follow(&t, since, || false, |_| {}));
        std::fs::write(t.join("cnf-new.log"), LOG[..5].join("\n")).unwrap();
        assert!(!follow(&t, since, || false, |_| {}));
        std::fs::write(t.join("cnf-new.log"), LOG.join("\n") + "\n").unwrap();
        assert!(follow(&t, since, || true, |_| {}));
        // cnf starts itself again: its newer log counts, from its beginning.
        std::fs::write(t.join("cnf-new.log"), LOG[..5].join("\n") + "\n").unwrap();
        let newer = t.join("cnf-newer.log");
        let writes = std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(900));
            std::fs::write(&newer, format!("{}\n", LOG[0])).unwrap();
            std::thread::sleep(Duration::from_millis(900));
            std::fs::write(&newer, LOG.join("\n") + "\n").unwrap();
        });
        let told = std::cell::RefCell::new(Vec::new());
        assert!(follow(&t, since, || true, |s| told.borrow_mut().push(s.to_owned())));
        writes.join().unwrap();
        assert_eq!(*told.borrow(), ["Building shaders: 29%", "On the game's start screen. If it stays there, press its button."]);
        std::fs::remove_dir_all(&t).unwrap();
    }

    #[test]
    fn clearing_takes_only_the_shaders() {
        let t = std::env::temp_dir().join(format!("cnf-launcher-clear-{}", std::process::id()));
        std::fs::create_dir_all(&t).unwrap();
        for f in ["pipelines.index", "pipelines.blobs", "settings.ini"] {
            std::fs::write(t.join(f), "12345").unwrap();
        }
        assert_eq!(size(&t), 10);
        clear(&t).unwrap();
        clear(&t).unwrap();
        assert!(size(&t) == 0 && t.join("settings.ini").exists());
        std::fs::remove_dir_all(&t).unwrap();
    }
}
