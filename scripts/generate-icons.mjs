/* ============================================================================
   DungeonMaster — Gerador de Ícones (Passo 49/50)
   Converte assets-src/app-icon.svg para todos os formatos exigidos pelo
   Windows e Tauri em src-tauri/icons/.
   ============================================================================ */

/* global console, process */

import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';

const SVG_PATH = path.resolve('assets-src/app-icon.svg');
const ICONS_DIR = path.resolve('src-tauri/icons');

const SIZES_PNG = [
  { size: 32, name: '32x32.png' },
  { size: 128, name: '128x128.png' },
  { size: 256, name: '128x128@2x.png' },
  { size: 512, name: 'icon.png' },
];

async function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function generatePngs() {
  await ensureDir(ICONS_DIR);
  const svgBuffer = fs.readFileSync(SVG_PATH);

  for (const { size, name } of SIZES_PNG) {
    await sharp(svgBuffer)
      .resize(size, size, { fit: 'inside', withoutEnlargement: true })
      .png()
      .toFile(path.join(ICONS_DIR, name));
    console.log(`✓ Gerado: ${name} (${size}x${size})`);
  }
}

async function generateIco() {
  const svgBuffer = fs.readFileSync(SVG_PATH);
  const icoPath = path.join(ICONS_DIR, 'icon.ico');

  // Gera camadas ICO embutidas: 16, 24, 32, 48, 64, 256
  const icoSizes = [16, 24, 32, 48, 64, 256];
  void icoSizes; // reservado para geração ICO multi-resolução futura

  // sharp não suporta ICO nativamente; salvamos o maior como icon.ico
  // O ICO verdadeiro será gerado pelo `npx tauri icon` quando cargo estiver disponível
  await sharp(svgBuffer)
    .resize(256, 256, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toFile(icoPath);
  console.log(`✓ Gerado: icon.ico (placeholder 256x256 PNG)`);
  console.log(`  ⚠️  ICO multi-resolução real deve ser gerado com: npx tauri icon ${SVG_PATH}`);
}

async function main() {
  console.log('🎨 Gerando ícones do DungeonMaster...\n');
  await generatePngs();
  await generateIco();
  console.log(`\n✓ Ícones gerados em: ${ICONS_DIR}`);
}

main().catch((err) => {
  console.error('❌ Erro ao gerar ícones:', err);
  process.exit(1);
});
