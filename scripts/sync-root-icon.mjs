/* ============================================================================
   DungeonMaster — Sincronização de Ícone Raiz (Passo 51/50)
   Garante que ./icon.ico (raiz do repositório) seja a Fonte Única da Verdade
   para todos os alvos de ícone do executável, instalador NSIS e favicons.
   Executado no pre-build antes de cada compilação.
   ============================================================================ */

/* global console, process */

import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';

const ROOT_DIR = path.resolve('.');
const ROOT_ICON = path.join(ROOT_DIR, 'icon.ico');
const ROOT_SVG = path.join(ROOT_DIR, 'assets-src/app-icon.svg');
const TAURI_ICONS_DIR = path.resolve('src-tauri/icons');
const PUBLIC_DIR = path.resolve('public');
const LIVE_CLIENT_PUBLIC_DIR = path.resolve('src/live-client/public');

const PNG_VARIANTS = [
  { size: 32, name: '32x32.png' },
  { size: 128, name: '128x128.png' },
  { size: 256, name: '128x128@2x.png' },
  { size: 512, name: 'icon.png' },
];

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

async function validateRootIcon() {
  if (!fs.existsSync(ROOT_ICON)) {
    console.error(`❌ ERRO: ./icon.ico não encontrado na raiz do repositório: ${ROOT_ICON}`);
    console.error('   Coloque o arquivo icon.ico na raiz e execute novamente.');
    process.exit(1);
  }
  const stat = fs.statSync(ROOT_ICON);
  if (stat.size === 0) {
    console.error(`❌ ERRO: ./icon.ico está vazio: ${ROOT_ICON}`);
    process.exit(1);
  }
  console.log(`✓ ./icon.ico validado na raiz (${Math.round(stat.size / 1024)} KB)`);
}

async function copyRootIconToTauri() {
  ensureDir(TAURI_ICONS_DIR);
  const target = path.join(TAURI_ICONS_DIR, 'icon.ico');
  fs.copyFileSync(ROOT_ICON, target);
  console.log(`✓ ./icon.ico copiado para src-tauri/icons/icon.ico`);
}

async function generatePngVariantsFromSvg() {
  ensureDir(TAURI_ICONS_DIR);
  for (const { size, name } of PNG_VARIANTS) {
    const target = path.join(TAURI_ICONS_DIR, name);
    await sharp(ROOT_SVG)
      .resize(size, size, { fit: 'inside', withoutEnlargement: true })
      .png()
      .toFile(target);
    console.log(`✓ Gerado: src-tauri/icons/${name} (${size}x${size})`);
  }
}

async function generateFavicons() {
  // public/ (desktop)
  ensureDir(PUBLIC_DIR);
  await sharp(ROOT_SVG)
    .resize(32, 32, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toFile(path.join(PUBLIC_DIR, 'favicon.png'));
  fs.copyFileSync(ROOT_ICON, path.join(PUBLIC_DIR, 'favicon.ico'));
  console.log('✓ Favicons gerados em public/ (favicon.ico, favicon.png)');

  // src/live-client/public/ (live-client dos jogadores)
  ensureDir(LIVE_CLIENT_PUBLIC_DIR);
  await sharp(ROOT_SVG)
    .resize(32, 32, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toFile(path.join(LIVE_CLIENT_PUBLIC_DIR, 'favicon.png'));
  fs.copyFileSync(ROOT_ICON, path.join(LIVE_CLIENT_PUBLIC_DIR, 'favicon.ico'));
  console.log('✓ Favicons gerados em src/live-client/public/ (favicon.ico, favicon.png)');
}

async function main() {
  console.log('🎨 DungeonMaster — Sincronização de Ícone Raiz (Passo 51/50)\n');
  await validateRootIcon();
  await copyRootIconToTauri();
  await generatePngVariantsFromSvg();
  await generateFavicons();
  console.log('\n✅ Sincronização de ícones concluída com sucesso!');
  console.log('   Fonte Única da Verdade: ./icon.ico → todos os alvos atualizados.');
}

main().catch((err) => {
  console.error('❌ Erro durante a sincronização de ícones:', err);
  process.exit(1);
});
