const fs = require('fs');

// Fix TerritoryTool.tsx - remove unused imports
let f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TerritoryTool.tsx';
let c = fs.readFileSync(f, 'utf8');
c = c.replace("import { useCallback, useEffect, useRef } from 'react';", "import { useCallback, useEffect, useRef } from 'react';");
c = c.replace("const TERRITORY_FILL_ALPHA = 0.2;\n", "");
c = c.replace("const TERRITORY_LINE_WIDTH = 2;\n", "");
c = c.replace("const VERTEX_RADIUS = 5;\n", "");
fs.writeFileSync(f, c);
console.log('TerritoryTool.tsx fixed');

// Fix TravelRulerTool.tsx - remove unused imports
f = 'C:/Users/pcpes/Desktop/Inutilidades Desktop/Programação/DungeonMaster/src/modules/worldbuilding/world-map/components/TravelRulerTool.tsx';
c = fs.readFileSync(f, 'utf8');
c = c.replace("import { useCallback, useEffect, useRef } from 'react';", "import { useCallback, useEffect, useRef } from 'react';");
c = c.replace("const RULER_LINE_COLOR = 0x00ff00;\n", "");
c = c.replace("const RULER_LINE_ALPHA = 0.6;\n", "");
c = c.replace("const WAYPOINT_RADIUS = 6;\n", "");
c = c.replace("const WAYPOINT_COLOR = 0xffd700;\n", "");
fs.writeFileSync(f, c);
console.log('TravelRulerTool.tsx fixed');