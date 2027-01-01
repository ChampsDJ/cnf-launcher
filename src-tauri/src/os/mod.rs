//! What Windows and Linux do differently. Both files offer the same functions.
#[cfg(windows)]
#[path = "windows.rs"]
mod system;
#[cfg(target_os = "linux")]
#[path = "linux.rs"]
mod system;
pub use system::*;
