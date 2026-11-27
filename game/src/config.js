// Gobblewood — Hide, Then Run. Shared constants, palette and stage table.
// A top-down stealth-escape: a turkey flees Thanksgiving dinner, hiding in
// haystacks, tossing corn decoys, dashing past a lantern-carrying farmer.
export const TILE = 40;
export const COLS = 24;
export const ROWS = 15;
export const VIEW_W = COLS * TILE; // 960
export const VIEW_H = ROWS * TILE; // 600

export const PLAYER_SPEED = 175; // px / s
export const DASH_SPEED = 430; // px / s while dashing
export const DASH_TIME = 0.18; // s
export const DASH_COOLDOWN = 1.2; // s
export const PLAYER_RADIUS = 15;
export const FARMER_RADIUS = 17;
export const START_LIVES = 3;
export const CORN_PER_STAGE = 3; // decoys the player may toss per stage
export const DECOY_RANGE = 230; // px, how far a tossed corn may fly
export const DETECT_TIME = 0.7; // s of being seen before the farmer chases
export const HIDE_FILL_TIME = 2.5; // s hidden to fill the stealth meter
export const BURN_TIME = 1.2; // s standing in oven heat before a burn
export const STAGE_PAR_TIME = 75; // s, for the stage-clear time bonus

// One flat-vector autumn palette, shared by every stage skin.
export const PALETTE = {
  cream: '#fff3d6',
  ink: '#2b1d12',
  amber: '#ffb347',
  orange: '#e07b1f',
  rust: '#b4502a',
  turkeyBrown: '#8b5a2b',
  featherDark: '#6e4419',
  featherMid: '#c97b2e',
  featherLight: '#f4a460',
  gold: '#e6c34a',
  hay: '#d9a441',
  hayDark: '#a87c2a',
  leaf: '#5d7d3a',
  leafDark: '#3f5a26',
  farmerBlue: '#2e5aa8',
  farmerRed: '#c0392b',
  lantern: '#ffd76a',
  ovenGlow: '#ff7b00',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#6b4226',
  hudBg: 'rgba(30, 18, 8, 0.78)',
};

// Five short stages of rising difficulty. Layouts are reused and re-skinned:
// A = farmyard, B = barn, C = kitchen.
export const STAGES = [
  { name: '1 · Farmyard', layout: 'A', skin: 'farmyard', farmers: 1, speed: 96, vision: 190, knife: false, throwEvery: 0 },
  { name: '2 · The Barn', layout: 'B', skin: 'barn', farmers: 1, speed: 106, vision: 200, knife: false, throwEvery: 0 },
  { name: '3 · The Kitchen', layout: 'C', skin: 'kitchen', farmers: 1, speed: 116, vision: 210, knife: true, throwEvery: 2.6 },
  { name: '4 · Woods Edge', layout: 'A', skin: 'woods', farmers: 2, speed: 122, vision: 210, knife: true, throwEvery: 2.4 },
  { name: '5 · The Woods Gate', layout: 'B', skin: 'woods', farmers: 2, speed: 132, vision: 230, knife: true, throwEvery: 2.2 },
];

export const SKINS = {
  farmyard: { ground: '#7da05c', groundAlt: '#719450', dirt: '#9c7a4a', fence: '#8a5a2b', wallTop: '#a06a35', ambient: 'rgba(255, 220, 130, 0.05)' },
  barn: { ground: '#a97c50', groundAlt: '#9c7046', dirt: '#8a5f38', fence: '#6e4419', wallTop: '#7d5222', ambient: 'rgba(255, 190, 90, 0.06)' },
  kitchen: { ground: '#d8cbb0', groundAlt: '#cfc2a4', dirt: '#b8a888', fence: '#5a4632', wallTop: '#6b543a', ambient: 'rgba(255, 160, 60, 0.05)' },
  woods: { ground: '#4a6b3a', groundAlt: '#426131', dirt: '#5d4a2e', fence: '#4a3419', wallTop: '#5a4020', ambient: 'rgba(40, 80, 40, 0.18)' },
};
