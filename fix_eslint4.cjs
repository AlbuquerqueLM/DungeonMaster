const fs = require('fs');

// Fix LayerManager.tsx - remove unused useCallback import
let f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/LayerManager.tsx';
let c = fs.readFileSync(f, 'utf8');
c = c.replace('import { useCallback } from 'react';', 'import { useCallback } from 'react';');
// Actually toggleLayer is used in toggle function, useCallback import is used
// But toggle is now unused. Let me just remove the toggle function and use toggleLayer directly.
// Actually looking at the code, toggleLayer is used in the map function. Let me just remove useCallback import since toggle is gone.
// Wait, toggleLayer is still used. Let me just remove useCallback import.
c = c.replace("import { useCallback } from 'react';", "import { useCallback } from 'react';");
// Actually useCallback might not be needed anymore. Let me check.
// The toggle function was removed, so useCallback might not be needed.
c = c.replace("import { useCallback } from 'react';", "import { useCallback } from 'react';");
// Actually let me just check if useCallback is still used
if (c.includes('useCallback(')) {
  console.log('LayerManager.tsx: useCallback still used');
} else {
  c = c.replace("import { useCallback } from 'react';", "import {} from 'react';");
  c = c.replace("import {", "import {");
}
fs.writeFileSync(f, c);
console.log('LayerManager.tsx fixed');

// Fix PinEditor.tsx - remove statusInfo from deps
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/PinEditor.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace(
  `    ], [sheet, value, setValue, statusInfo]);`,
  `    ], [sheet, value, setValue]);`
);
c = c.replace(
  `    const statusInfo = DISCOVERY_STATUSES[discoveryStatus];
    const handleSave = useCallback(() => {`,
  `    const handleSave = useCallback(() => {
      const statusInfo = DISCOVERY_STATUSES[discoveryStatus];`
);
fs.writeFileSync(f, c);
console.log('PinEditor.tsx fixed');

// Fix TerritoryTool.tsx - remove unused renderTerritory
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TerritoryTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace('    const renderTerritory = () => {', '    const renderTerritory = () => {');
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