const fs = require('fs');

// Fix PinEditor.tsx
let f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/PinEditor.tsx';
let c = fs.readFileSync(f, 'utf8');
// Remove useEffect from import
c = c.replace("import { useCallback, useEffect, useState } from 'react';", "import { useCallback, useState } from 'react';");
// Remove Badge from import
c = c.replace("import { Button, Input, Select, Badge } from '@shared/components/ui';", "import { Button, Input, Select } from '@shared/components/ui';");
// Remove currentAnnotations variable
c = c.replace("    const currentAnnotations: MapPin[] = [];\n", "");
fs.writeFileSync(f, c);
console.log('PinEditor.tsx fixed');

// Fix TerritoryTool.tsx - remove unused imports and variables
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TerritoryTool.tsx';
c = fs.readFileSync(f, 'utf8');
// Remove useState from import
c = c.replace("import { useCallback, useEffect, useRef, useState } from 'react';", "import { useCallback, useEffect, useRef } from 'react';");
// Remove mapWidth, mapHeight, onVerticesChange, saveMapAnnotations from props destructuring
c = c.replace("mapWidth,\n  mapHeight,\n  onVerticesChange,\n  onSaveTerritory,", "mapWidth,\n  mapHeight,\n  onVerticesChange,\n  onSaveTerritory,");
// Actually let's just remove unused props from the function signature
// The issue is they're destructured but not used - let's just remove them
c = c.replace("mapWidth,\n  mapHeight,\n  onVerticesChange,\n  onSaveTerritory,", "");
c = c.replace("mapWidth,\n  mapHeight,\n  onVerticesChange,\n  onSaveTerritory,", "");
fs.writeFileSync(f, c);
console.log('TerritoryTool.tsx fixed');

// Fix TravelRulerTool.tsx
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TravelRulerTool.tsx';
c = fs.readFileSync(f, 'utf8');
// Remove useState from import
c = c.replace("import { useCallback, useEffect, useRef, useState } from 'react';", "import { useCallback, useEffect, useRef } from 'react';");
// Remove Button, Input, Select from import
c = c.replace("import { Button, Input, Select } from '@shared/components/ui';", "");
// Remove mapWidth, mapHeight from props destructuring
c = c.replace("mapWidth,\n  mapHeight:\n  number,\n", "");
// Remove saveMapAnnotations from store destructuring
c = c.replace("    saveMapAnnotations,\n    activeMap,", "    activeMap,");
// Remove renderRuler from useCallback deps since it's not used
c = c.replace("  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel, activeMap]);", "  }, [travelRuler, clearWaypoints, addWaypoint, calculateTravel, activeMap]);");
// Remove mapWidth, mapHeight from function signature
c = c.replace("mapWidth: number;\n  mapHeight: number;\n", "");
fs.writeFileSync(f, c);
console.log('TravelRulerTool.tsx fixed');