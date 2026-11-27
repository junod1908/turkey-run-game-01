// Level layouts and parsing. Three hand-drawn 24x15 maps, re-skinned per stage.
// Legend: # fence/wall · . open · H haystack · B bush · C corn rows (H/B/C are
// cover: the turkey can slip inside, the farmer cannot enter or see through)
// O oven (solid + heat hazard) · K kitchen table with a carving knife (solid)
// G woods gate (goal, on the right edge) · T turkey start · F farmer 1 start
// f farmer 2 start (only used on 2-farmer stages) · c corn pickup (+50 score).
import { COLS, ROWS } from './config.js';

export const LAYOUTS = {
  A: [
    '########################',
    '#......HH....cc........#',
    '#.T....HH....cc...F....#',
    '#......HH......##......#',
    '#..BBB.......cc........#',
    '#..BBB..cc.....c....c..#',
    '#.......cc....HH.......#',
    '#..cc......HH..HH..c..GG',
    '#..cc......HH..HH.....GG',
    '#......c.....####......#',
    '#..HH........####......#',
    '#..HH....c...####..cc..#',
    '#......cc....####......#',
    '#..c.........cc...fc...#',
    '########################',
  ],
  B: [
    '########################',
    '#..HHHH......cc........#',
    '#.T.HHHH....cc....F....#',
    '#..HHHH......##........#',
    '#......cc..........c...#',
    '#..####....cc....####..#',
    '#..####..........####..#',
    '#.......c....HH.......GG',
    '#..cc.......HHH.......GG',
    '#..cc....c..HHH....c...#',
    '#......####....####....#',
    '#..c...####....####.f..#',
    '#.......cc........cc...#',
    '#..HH.......c......c...#',
    '########################',
  ],
  C: [
    '########################',
    '#..OOOO....KK....cc....#',
    '#.T.OOOO...KK....cc.F..#',
    '#..OOOO....KK......#...#',
    '#..HH..cc.....c........#',
    '#..####....cc....####..#',
    '#..####..........####..#',
    '#.......c....cc.......GG',
    '#..cc......cc......c..GG',
    '#..cc....c....####.....#',
    '#......####..####..c...#',
    '#..c...####..####..f...#',
    '#.......cc.....cc..c...#',
    '#..HH.......c......c...#',
    '########################',
  ],
};

// Farmer patrol loops, in tile coords (all open tiles, verified by the build).
export const PATROLS = {
  A: [[20, 2], [20, 12], [4, 12], [7, 4]],
  B: [[20, 2], [20, 12], [4, 12], [4, 4]],
  C: [[20, 2], [20, 12], [4, 12], [4, 4]],
};

const SOLID = new Set(['#', 'O', 'K']);
const COVER = new Set(['H', 'B', 'C']);

/** Parse a layout letter into a level object of tile sets and spawn points. */
export function parseLevel(letter) {
  const rows = LAYOUTS[letter];
  const level = {
    letter,
    walls: new Set(), // solid for everyone
    cover: new Set(), // cover tiles: turkey-only, block sight + farmer
    oven: new Set(),
    table: new Set(),
    heat: new Set(), // open tiles next to an oven: standing here burns
    gate: [], // {tx, ty} goal tiles
    pickups: [], // {tx, ty, taken}
    turkeyStart: null, // {x, y} px
    farmerStarts: [], // [{x, y}] px, F first, f second
    patrol: PATROLS[letter],
    rows,
  };
  const key = (tx, ty) => `${tx},${ty}`;
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const ch = rows[ty][tx];
      const k = key(tx, ty);
      if (SOLID.has(ch)) level.walls.add(k);
      if (COVER.has(ch)) level.cover.add(k);
      if (ch === 'O') level.oven.add(k);
      if (ch === 'K') level.table.add(k);
      if (ch === 'G') level.gate.push({ tx, ty });
      if (ch === 'c') level.pickups.push({ tx, ty, taken: false });
      if (ch === 'T') {
        level.turkeyStart = { x: (tx + 0.5) * 40, y: (ty + 0.5) * 40 };
        level.spawnKey = k; // the turkey's start tile: never a burn tile
      }
      if (ch === 'F' || ch === 'f') level.farmerStarts.push({ x: (tx + 0.5) * 40, y: (ty + 0.5) * 40 });
    }
  }
  // Heat zone: every open tile touching an oven tile (8-neighbourhood),
  // except the turkey's spawn tile — a player must not lose a life for
  // standing still while the stage banner is up (stage 3 spawn is diagonal
  // to two ovens, so without this it burns on load).
  for (const k of level.oven) {
    const [tx, ty] = k.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nk = key(tx + dx, ty + dy);
        if (nk === level.spawnKey) continue;
        if (!level.walls.has(nk) && !level.cover.has(nk)) level.heat.add(nk);
      }
    }
  }
  return level;
}

export function tileKey(tx, ty) {
  return `${tx},${ty}`;
}

/** Is this tile solid for the given walker ('turkey' may enter cover, 'farmer' may not)? */
export function isSolid(level, tx, ty, walker) {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
  const k = tileKey(tx, ty);
  if (level.walls.has(k)) return true;
  if (walker === 'farmer' && level.cover.has(k)) return true;
  return false;
}

/** Does this tile block the farmer's line of sight? Walls, ovens, tables and cover do. */
export function blocksSight(level, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
  const k = tileKey(tx, ty);
  return level.walls.has(k) || level.cover.has(k);
}

/** Bresenham line of sight between two pixel points, over tiles. */
export function hasLineOfSight(level, x0, y0, x1, y1) {
  let tx0 = Math.floor(x0 / 40);
  let ty0 = Math.floor(y0 / 40);
  const tx1 = Math.floor(x1 / 40);
  const ty1 = Math.floor(y1 / 40);
  const dx = Math.abs(tx1 - tx0);
  const dy = Math.abs(ty1 - ty0);
  const sx = tx0 < tx1 ? 1 : -1;
  const sy = ty0 < ty1 ? 1 : -1;
  let err = dx - dy;
  for (;;) {
    // Skip the two endpoints: standing in cover is handled by the caller.
    if (!((tx0 === Math.floor(x0 / 40) && ty0 === Math.floor(y0 / 40)) || (tx0 === tx1 && ty0 === ty1))) {
      if (blocksSight(level, tx0, ty0)) return false;
    }
    if (tx0 === tx1 && ty0 === ty1) return true;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      tx0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      ty0 += sy;
    }
  }
}
