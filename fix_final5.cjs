const fs = require('fs');

// Fix TerritoryTool.tsx - remove unused useCallback import
let f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TerritoryTool.tsx';
let c = fs.readFileSync(f, 'utf8');
if (!c.includes('useCallback(')) {
  c = c.replace("import { useCallback, useEffect, useRef } from 'react';", "import { useEffect, useRef } from 'react';");
  fs.writeFileSync(f, c);
  console.log('TerritoryTool.tsx - removed useCallback');
} else {
  console.log('TerritoryTool.tsx - useCallback still used');
}

// Fix TravelRulerTool.tsx - remove unused useCallback import
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TravelRulerTool.tsx';
c = fs.readFileSync(f, 'utf8');
if (!c.includes('useCallback(')) {
  c = c.replace("import { useCallback, useEffect, useRef } from 'react';", "import { useEffect, useRef } from 'react';");
  fs.writeFileSync(f, c);
  console.log('TravelRulerTool.tsx - removed useCallback');
} else {
  console.log('TravelRulerTool.tsx - useCallback still used');
}