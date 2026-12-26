$path = "mod.rs"
try {
    $content = Get-Content $path -Encoding UTF8 -ErrorAction Stop
} catch {
    $content = Get-Content $path -Encoding Default
}
$utf8Bytes = [System.Text.Encoding]::UTF8.GetBytes(($content -join "`n"))
[System.IO.File]::WriteAllBytes($path, $utf8Bytes)
Write-Output "Converted mod.rs to UTF-8"
