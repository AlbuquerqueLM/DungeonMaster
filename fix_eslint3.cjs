const fs = require('fs');

// Fix LayerManager.tsx - remove unused toggle
let f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/LayerManager.tsx';
let c = fs.readFileSync(f, 'utf8');
c = c.replace('  const toggle = useCallback(\n    (layer: MapLayer) => {\n      toggleLayer(layer);\n    },\n    [toggleLayer]\n  );\n\n', '');
fs.writeFileSync(f, c);
console.log('LayerManager.tsx fixed');

// Fix PinEditor.tsx - move statusInfo inside useCallback
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/PinEditor.tsx';
c = fs.readFileSync(f, 'utf8');
// Move statusInfo computation inside the callback
c = c.replace(
  `    const statusInfo = DISCOVERY_STATUSES[discoveryStatus];
    const handleSave = useCallback(() => {`,
  `    const handleSave = useCallback(() => {
      const statusInfo = DISCOVERY_STATUSES[discoveryStatus];`
);
// Remove statusInfo from dependency array
c = c.replace(
  `    ], [sheet, value, setValue, statusInfo]);`,
  `    ], [sheet, value, setValue]);`
);
fs.writeFileSync(f, c);
console.log('PinEditor.tsx fixed');

// Fix TerritoryTool.tsx - remove unused renderTerritory
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TerritoryTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace('    const renderTerritory = () => {\n', '');
c = c.replace('    }, [territoryTool]);', '    });');
fs.writeFileSync(f, c);
console.log('TerritoryTool.tsx fixed');

// Fix TravelRulerTool.tsx - remove unused renderRuler
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TravelRulerTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace('    const renderRuler = useCallback(() => {', '    const renderRuler = () => {');
c = c.replace(`  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel]);`, `  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel]);`);
fs.writeFileSync(f, c);
console.log('TravelRulerTool.tsx fixed');