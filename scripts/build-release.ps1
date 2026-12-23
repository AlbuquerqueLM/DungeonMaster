#!/usr/bin/env pwsh
# ============================================================================
# DungeonMaster — Script de Build de Release (Passo 49/50)
# Orquestra o pipeline completo de compilação para Windows:
#   1. Valida dependências (rustc, cargo, node)
#   2. Executa typecheck (tsc --noEmit)
#   3. Compila bundle web do live-client (dist-live/)
#   4. Compila frontend desktop React + TypeScript (dist/)
#   5. Compila executável .exe via Tauri (NSIS)
#   6. Exibe caminho e tamanho do instalador
#   7. Imprime hash SHA-256 para distribuição segura
# ============================================================================

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$ROOT = Resolve-Path "."
$DIST_LIVE = Join-Path $ROOT "dist-live"
$DIST_DESKTOP = Join-Path $ROOT "dist"
$TAURI_TARGET = Join-Path $ROOT "src-tauri/target/release"
$INSTALLER_NAME = "DungeonMaster_1.0.0_x64-setup.exe"

Write-Host "╔════════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  DungeonMaster — Build de Release v1.0.0 (Passo 49/50)            ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# --------------------------------------------------------------------------
# 1. Validação de dependências
# --------------------------------------------------------------------------
function Test-Dependency($cmd, $name) {
    if (Get-Command $cmd -ErrorAction SilentlyContinue) {
        $ver = & $cmd --version 2>$null | Select-Object -First 1
        Write-Host "  [OK] $name ($ver)" -ForegroundColor Green
        return $true
    } else {
        Write-Host "  [FALTA] $name não encontrado no PATH" -ForegroundColor Red
        return $false
    }
}

Write-Host "Validando dependências..." -ForegroundColor Yellow
$depsOk = $true
$depsOk &= Test-Dependency "node" "Node.js"
$depsOk &= Test-Dependency "npm" "npm"
$depsOk &= Test-Dependency "cargo" "Rust (cargo)"
$depsOk &= Test-Dependency "rustc" "Rust (rustc)"

if (-not $depsOk) {
    Write-Host ""
    Write-Host "❌ Dependências ausentes. Instale Rust (https://rustup.rs/) e Node.js antes de continuar." -ForegroundColor Red
    exit 1
}
Write-Host ""

# --------------------------------------------------------------------------
# 2. Typecheck
# --------------------------------------------------------------------------
Write-Host "Executando typecheck (tsc --noEmit)..." -ForegroundColor Yellow
npm run typecheck 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Falha no typecheck." -ForegroundColor Red
    exit 1
}
Write-Host "✓ Typecheck concluído com sucesso." -ForegroundColor Green
Write-Host ""

# --------------------------------------------------------------------------
# 3. Build do live-client (dist-live/)
# --------------------------------------------------------------------------
Write-Host "Compilando bundle web do live-client (dist-live/)..." -ForegroundColor Yellow
npm run build:live 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Falha na compilação do live-client." -ForegroundColor Red
    exit 1
}
Write-Host "✓ Live-client compilado em: $DIST_LIVE" -ForegroundColor Green
Write-Host ""

# --------------------------------------------------------------------------
# 4. Build do frontend desktop (dist/)
# --------------------------------------------------------------------------
Write-Host "Compilando frontend desktop (dist/)..." -ForegroundColor Yellow
npm run build:desktop 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Falha na compilação do frontend desktop." -ForegroundColor Red
    exit 1
}
Write-Host "✓ Frontend desktop compilado em: $DIST_DESKTOP" -ForegroundColor Green
Write-Host ""

# --------------------------------------------------------------------------
# 5. Build do executável .exe (Tauri NSIS)
# --------------------------------------------------------------------------
Write-Host "Compilando executável .exe via Tauri (NSIS)..." -ForegroundColor Yellow
npx tauri build --bundles nsis 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Falha na compilação do executável .exe." -ForegroundColor Red
    exit 1
}
Write-Host "✓ Executável .exe compilado com sucesso." -ForegroundColor Green
Write-Host ""

# --------------------------------------------------------------------------
# 6. Exibir caminho e tamanho do instalador
# --------------------------------------------------------------------------
$installerPaths = @(
    Join-Path $TAURI_TARGET "$INSTALLER_NAME",
    Join-Path $ROOT "src-tauri/target/release/bundle/nsis/$INSTALLER_NAME",
    Join-Path $ROOT "src-tauri/target/release/$INSTALLER_NAME"
)

$installerPath = $null
foreach ($p in $installerPaths) {
    if (Test-Path $p) {
        $installerPath = $p
        break
    }
}

if ($installerPath) {
    $fileInfo = Get-Item $installerPath
    $sizeMB = [Math]::Round($fileInfo.Length / 1MB, 2)
    Write-Host "╔════════════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
    Write-Host "║  INSTALADOR GERADO                                                   ║" -ForegroundColor Cyan
    Write-Host "╠════════════════════════════════════════════════════════════════════╣" -ForegroundColor Cyan
    Write-Host ("║  Caminho: " + $installerPath + " " * (74 - $installerPath.Length) + "║") -ForegroundColor Green
    Write-Host ("║  Tamanho: " + $sizeMB + " MB                                          ║") -ForegroundColor Green
    Write-Host "╚════════════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
    Write-Host ""
} else {
    Write-Host "⚠️  Instalador não encontrado nos caminhos esperados." -ForegroundColor Yellow
    Write-Host "    Verifique o diretório: $TAURI_TARGET" -ForegroundColor Yellow
    Write-Host ""
}

# --------------------------------------------------------------------------
# 7. Hash SHA-256 para distribuição segura
# --------------------------------------------------------------------------
if ($installerPath) {
    Write-Host "Calculando hash SHA-256 do instalador..." -ForegroundColor Yellow
    $sha = Get-FileHash -Path $installerPath -Algorithm SHA256
    Write-Host "  SHA-256: $($sha.Hash)" -ForegroundColor Green
    Write-Host "  Nome:    $($sha.FileName)" -ForegroundColor Green
    Write-Host ""
    Write-Host "🔐 Use este hash para verificar a integridade do instalador em distribuição." -ForegroundColor Cyan
}

Write-Host ""
Write-Host "✅ Build de release concluído com sucesso!" -ForegroundColor Green
