const fs = require('fs');

// Fix LayerManager.tsx - remove unused useCallback import
let f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/LayerManager.tsx';
let c = fs.readFileSync(f, 'utf8');
c = c.replace("import { useCallback } from 'react';", "");
fs.writeFileSync(f, c);
console.log('LayerManager.tsx fixed');

// Fix PinEditor.tsx - remove statusInfo from deps array
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/PinEditor.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace(
  `    ], [sheet, value, setValue, statusInfo]);`,
  `    ], [sheet, value, setValue]);`
);
fs.writeFileSync(f, c);
console.log('PinEditor.tsx fixed');

// Fix TerritoryTool.tsx - remove unused renderTerritory
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TerritoryTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace(
`  /* --------------------------------------------------------------------------
     Renderiza o território (polígono preenchido + vértices)
     -------------------------------------------------------------------------- */
  const renderTerritory = useCallback(() => {
    const app = appRef.current;
    const container = territoryContainerRef.current;
    if (!app || !container || !territoryTool.active) {
      container?.removeChildren();
      return;
    }

    container.removeChildren();

    const { vertices } = territoryTool;
    if (vertices.length === 0) return;

    // Polígono preenchido
    if (vertices.length >= 3) {
      const poly = new PIXI.Graphics();
      poly.beginFill(0x00ff00, TERRITORY_FILL_ALPHA);
      poly.lineStyle(TERRITORY_LINE_WIDTH, 0x00ff00, 0.8);
      const v0 = vertices[0];
      if (!v0) return;
      poly.moveTo(v0.x, v0.y);
      for (let i = 1; i < vertices.length; i++) {
        const vi = vertices[i];
        if (!vi) continue;
        poly.lineTo(vi.x, vi.y);
      }
      poly.closePath();
      container.addChild(poly);

      // Vértices
      vertices.forEach((v, i) => {
        const dot = new PIXI.Graphics();
        dot.circle(0, 0, VERTEX_RADIUS).fill(0xffd700);
        dot.stroke({ width: 2, color: 0x000000, alpha: 0.8 });
        dot.x = v.x;
        dot.y = v.y;
        dot.eventMode = 'static';
        dot.cursor = 'pointer';
        dot.on('pointerdown', () => {
          const newVertices = vertices.filter((_, idx) => idx !== i);
          clearTerritory();
          newVertices.forEach((v) => addTerritoryVertex(v.x, v.y));
        });
        container.addChild(dot);
      });
    }, [territoryTool, clearTerritory, addTerritoryVertex]);`,
  ``
);
fs.writeFileSync(f, c);
console.log('TerritoryTool.tsx fixed');

// Fix TravelRulerTool.tsx - remove unused renderRuler
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TravelRulerTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace('    const renderRuler = useCallback(() => {', '    const renderRuler = () => {');
c = c.replace(`  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel]);`, `  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel]);`);
fs.writeFileSync(f, c);
console.log('TravelRulerTool.tsx fixed');