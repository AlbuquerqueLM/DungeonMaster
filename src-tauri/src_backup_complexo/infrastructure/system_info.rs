use crate::domain::health::SystemInfo;
use crate::error::AppError;

/// Busca a telemetria de saúde do sistema anfitrião (SO, memória, runtime Tokio).
pub async fn fetch_system_info() -> Result<SystemInfo, AppError> {
    let app_version = env!("CARGO_PKG_VERSION").to_string();
    let os_arch = std::env::consts::ARCH.to_string();
    let os_family = std::env::consts::OS.to_string();
    let available_memory_mb = fetch_available_memory_mb().await;
    let tokio_runtime = tokio::runtime::Handle::try_current().is_ok();

    Ok(SystemInfo {
        app_version,
        os_arch,
        os_family,
        available_memory_mb,
        tokio_runtime,
    })
}

async fn fetch_available_memory_mb() -> u64 {
    #[cfg(target_os = "windows")]
    {
        if let Ok(out) = std::process::Command::new("wmic")
            .args(["OS", "get", "FreePhysicalMemory", "/Format:value"])
            .output()
        {
            if let Some(value) = parse_wmic_memory(&String::from_utf8_lossy(&out.stdout)) {
                return value / 1024; // KB -> MB
            }
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        if let Ok(contents) = std::fs::read_to_string("/proc/meminfo") {
            if let Some(value) = parse_proc_meminfo(&contents) {
                return value / 1024; // kB -> MB
            }
        }
    }
    0
}

#[cfg(target_os = "windows")]
fn parse_wmic_memory(text: &str) -> Option<u64> {
    for line in text.lines() {
        let line = line.trim();
        if let Some(rest) = line.strip_prefix("FreePhysicalMemory=") {
            return rest.trim().parse::<u64>().ok();
        }
    }
    None
}

#[cfg(not(target_os = "windows"))]
fn parse_proc_meminfo(text: &str) -> Option<u64> {
    for line in text.lines() {
        if let Some(rest) = line.strip_prefix("MemAvailable:") {
            let digits: String = rest.chars().filter(|c| c.is_ascii_digit()).collect();
            return digits.parse::<u64>().ok();
        }
    }
    None
}
