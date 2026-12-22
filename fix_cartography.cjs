const fs = require('fs');
const f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/CartographyCanvas.tsx';
let c = fs.readFileSync(f, 'utf8');

const old = `        const visible = new Set<string>();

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

const newStr = `        const visible = new Set<string>();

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
    }

    (container.children as unknown as PIXI.Sprite[]).forEach((c) => {
      c.texture.destroy(true);
      container.removeChild(c);
    });`;

if (c.includes(old)) {
  c = c.replace(old, new);
  fs.writeFileSync(f, c);
  console.log('Fixed CartographyCanvas.tsx');
} else {
  console.log('Could not find the exact pattern to replace');
  // Let's find what's actually there
  const idx = c.indexOf('const visible = new Set<string>();');
  if (idx >= 0) {
    console.log('Found at index', idx);
    console.log('Context:', c.substring(idx, idx + 200));
  }
}