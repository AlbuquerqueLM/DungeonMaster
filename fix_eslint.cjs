const fs = require('fs');

// Fix CartographyCanvas.tsx - remove unused toggleLayer, territoryTool, partyMarker
let f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/CartographyCanvas.tsx';
let c = fs.readFileSync(f, 'utf8');
c = c.replace('    layerVisibility,\n    toggleLayer,', '    layerVisibility,');
c = c.replace('    travelRuler,\n    territoryTool,', '    travelRuler,');
c = c.replace('  const partyMarker = markers.find((m) => m.marker_type === "party");\n', '');
fs.writeFileSync(f, c);

// Fix PinEditor.tsx - remove unused imports and variables
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/PinEditor.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace("import { useCallback, useEffect, useState } from 'react';", "import { useCallback, useState } from 'react';");
c = c.replace("import { Button, Input, Select, Badge } from '@shared/components/ui';", "import { Button, Input, Select } from '@shared/components/ui';");
c = c.replace("    const currentAnnotations: MapPin[] = [];\n", "");
fs.writeFileSync(f, c);

// Fix TerritoryTool.tsx - remove unused imports and vars
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TerritoryTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace("import { useCallback, useEffect, useRef, useState } from 'react';", "import { useCallback, useEffect, useRef } from 'react';");
// Remove mapWidth, mapHeight, onVerticesChange, saveMapAnnotations from destructuring
c = c.replace("mapWidth,\n  mapHeight,\n  onVerticesChange,\n  onSaveTerritory,", "");
c = c.replace("    mapWidth,\n    mapHeight,\n    onVerticesChange,\n    onSaveTerritory,", "");
fs.writeFileSync(f, c);

// Fix TravelRulerTool.tsx
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TravelRulerTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace("import { useCallback, useEffect, useRef, useState } from 'react';", "import { useCallback, useEffect, useRef } from 'react';");
c = c.replace("import { Button, Input, Select } from '@shared/components/ui';", "");
c = c.replace("mapWidth,\n  mapHeight,\n  onVerticesChange,\n  onSaveTerritory,", "");
c = c.replace("    saveMapAnnotations,\n    activeMap,", "    activeMap,");
c = c.replace("mapWidth:\n  number;\n  mapHeight: number;\n", "");
c = c.replace("  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel, activeMap]);", "  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel, activeMap]);");
fs.writeFileSync(f, c);
console.log('All fixes applied');