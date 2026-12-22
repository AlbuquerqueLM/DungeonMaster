const fs = require('fs');
const f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/CartographyCanvas.tsx';
let c = fs.readFileSync(f, 'utf8');

// Replace the entire renderTiles function
const old = `    const prefix = TILE_URL_PREFIX(map.id);
    const visible = new Set<string>();

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const key = \`\${col},\${row}\`;
        visible.add(key);
        let sprite = (container.children as unknown as PIXI.Sprite[]).find(
          (c) => c.userData.tileKey === key
        ) as TileSprite | undefined;
        if (!sprite) {
          const texture = PIXI.Texture.from(\`\${prefix}tile_\${col}_\${row}.webp\`);
          sprite = new PIXI.Sprite(texture);
          sprite.x = col * tileW;
          sprite.y = row * tileH;
          (sprite as TileSprite).userData = { tileKey: key };
          container.addChild(sprite);
        }
        container.addChild(sprite);
      }
    }

    (container.children as unknown as PIXI.Sprite[]).forEach((c) => {
      const key = (c as TileSprite).userData?.tileKey;
      if (key && !visible.has(key)) {
        c.texture.destroy(true);
        container.removeChild(c);
      }
    });`;

const newStr = `    const prefix = TILE_URL_PREFIX(map.id);
    // Clear existing tiles
    ;(container.children as unknown as PIXI.Sprite[]).forEach((c) => {
      c.texture.destroy(true);
      container.removeChild(c);
    });

    // Create tiles for visible area
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const key = \`\${col},\${row}\`;
        visible.add(key);
        const texture = PIXI.Texture.from(\`\${prefix}tile_\${col}_\${row}.webp\`);
        const sprite = new PIXI.Sprite(texture);
        sprite.x = col * tileW;
        sprite.y = row * tileH;
        container.addChild(sprite);
      }
    }`;

if (c.includes(old)) {
  c = c.replace(old, newStr);
  fs.writeFileSync(f, c);
  console.log('Fixed CartographyCanvas.tsx');
} else {
  console.log('Pattern not found');
  // Show what's around line 255
  const idx = c.indexOf('const visible = new Set<string>();');
  if (idx >= 0) {
    console.log('Found visible at', idx);
    console.log('Context:', c.substring(idx, idx + 500));
  }
}