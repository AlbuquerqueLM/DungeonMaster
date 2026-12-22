const fs = require('fs');

// Fix CartographyCanvas.tsx - remove unused TileSprite interface
let f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/CartographyCanvas.tsx';
let c = fs.readFileSync(f, 'utf8');
c = c.replace(`interface TileSprite extends PIXI.Sprite {
  userData: { tileKey: string };
}

`, '');
fs.writeFileSync(f, c);
console.log('CartographyCanvas.tsx fixed');

// Fix LayerManager.tsx - remove unused toggle
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/LayerManager.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace('    const toggle = useCallback(\n    (layer: MapLayer) => {\n      toggleLayer(layer);\n    },\n    [toggleLayer]\n  );\n\n', '');
fs.writeFileSync(f, c);
console.log('LayerManager.tsx fixed');

// Fix PinEditor.tsx - remove statusInfo dependency issue
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/PinEditor.tsx';
c = fs.readFileSync(f, 'utf8');
// Move statusInfo computation inside useCallback
c = c.replace(
  `    const statusInfo = DISCOVERY_STATUSES[discoveryStatus];
    const handleSave = useCallback(() => {`,
  `    const handleSave = useCallback(() => {
      const statusInfo = DISCOVERY_STATUSES[discoveryStatus];`
);
c = c.replace(
  `      discovery_status: statusInfo.label,`,
  `      discovery_status: DISCOVERY_STATUSES[discoveryStatus].label,`
);
// Remove the statusColor and statusInfo usages that reference the old variable
c = c.replace(`    const statusInfo = DISCOVERY_STATUSES[discoveryStatus];
    const handleSave = useCallback(() => {`, `    const handleSave = useCallback(() => {`);
c = c.replace(`      discovery_status: discoveryStatus,\n      ...(linkedLocationId ? { linked_location_id: linkedLocationId } : {}),`,
  `      discovery_status: DISCOVERY_STATUSES[discoveryStatus].label,\n      ...(linkedLocationId ? { linked_location_id: linkedLocationId } : {}),`);
fs.writeFileSync(f, c);
console.log('PinEditor.tsx fixed');

// Fix TerritoryTool.tsx - remove unused vars
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TerritoryTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace("    saveMapAnnotations,\n    activeMap,\n  } = useWorldMapStore((s) => ({\n    territoryTool: s.territoryTool,\n    setTerritoryTool: s.setTerritoryTool,\n    addTerritoryVertex: s.addTerritoryVertex,\n    clearTerritory: s.clearTerritory,\n    saveMapAnnotations: s.saveMapAnnotations,\n    activeMap: s.activeMap,\n  }));", `    territoryTool,\n    setTerritoryTool,\n    addTerritoryVertex,\n    clearTerritory,\n    activeMap,\n  } = useWorldMapStore((s) => ({\n    territoryTool: s.territoryTool,\n    setTerritoryTool: s.setTerritoryTool,\n    addTerritoryVertex: s.addTerritoryVertex,\n    clearTerritory: s.clearTerritory,\n    activeMap: s.activeMap,\n  }));`);
c = c.replace(`    const renderTerritory = useCallback(() => {`, `    const renderTerritory = () => {`);
fs.writeFileSync(f, c);
console.log('TerritoryTool.tsx fixed');

// Fix TravelRulerTool.tsx - remove unused props and vars
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TravelRulerTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace("mapWidth,\n  mapHeight,\n  onWaypointsChange,\n  onSaveRoute,", "onWaypointsChange,\n  onSaveRoute,");
c = c.replace("mapWidth,\n  mapHeight,\n", "");
c = c.replace("  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel, activeMap]);", "  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel]);");
fs.writeFileSync(f, c);
console.log('TravelRulerTool.tsx fixed');