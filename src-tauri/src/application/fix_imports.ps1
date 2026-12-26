$dirs = "campaign", "cartography", "combat", "combat_asset", "dashboard", "dice", "live", "live_session", "location", "npc", "pack_manager", "quest", "rule_system", "settings", "spreadsheet"
foreach ($d in $dirs) {
    $file = Join-Path $d "dto.rs"
    if (Test-Path $file) {
        $content = Get-Content $file
        if ($content -match "use crate::domain::' + $d + '::") {
            Write-Host ("$d: HAS use crate::domain::$d::*")
        } else {
            Write-Host ("$d: MISSING use crate::domain::$d::*")
        }
    } else {
        Write-Host ("$d: NO dto.rs")
    }
}