// Gobblewood — Hide, Then Run. Main loop, game state, rules and scoring.
// The turkey flees Thanksgiving dinner across 5 stages: farmyard, barn,
// kitchen, woods edge, woods gate. Hide in cover, toss corn decoys, dash
// past the farmer, dodge the oven and his carving knives, reach the woods.
import {
  TILE, VIEW_W, VIEW_H, STAGES, START_LIVES, PLAYER_SPEED, DASH_SPEED,
  DASH_TIME, DASH_COOLDOWN, PLAYER_RADIUS, CORN_PER_STAGE, DECOY_RANGE,
  HIDE_FILL_TIME, BURN_TIME, STAGE_PAR_TIME,
} from './config.js';
import { parseLevel, isSolid, tileKey } from './levels.js';
import { makeFarmer, updateFarmer, sendToDecoy, slideMove } from './farmer.js';
import { makeFx, addShake, burst, floatText, trail, updateFx } from './particles.js';
import { draw } from './render.js';
import * as input from './input.js';
import * as audio from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');

const g = {
  state: 'title',
  time: 0,
  stageIdx: 0,
  stage: STAGES[0],
  level: null,
  turkey: null,
  farmers: [],
  knives: [],
  decoys: [],
  score: 0,
  lives: START_LIVES,
  cornLeft: CORN_PER_STAGE,
  detection: 0,
  anySeen: false,
  burn: 0,
  stageTime: 0,
  distanceToGate: 0,
  maxDistance: 1,
  banner: '',
  bannerSub: '',
  bannerT: 0,
  fx: makeFx(seed),
  mouse: { x: VIEW_W / 2, y: VIEW_H / 2, inside: false },
  caughtReason: '',
  demo: false,
  ghostAwarded: false,
};

function makeTurkey() {
  return {
    x: 0, y: 0,
    angle: -Math.PI / 2,
    moving: false,
    hidden: false,
    stealth: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashX: 0, dashY: 0,
    invuln: 0,
  };
}

function gateCenter() {
  const gate = g.level.gate;
  let x = 0;
  let y = 0;
  for (const p of gate) {
    x += (p.tx + 0.5) * TILE;
    y += (p.ty + 0.5) * TILE;
  }
  return { x: x / gate.length, y: y / gate.length };
}

g.updateDistances = function () {
  const gc = gateCenter();
  g.distanceToGate = Math.hypot(gc.x - g.turkey.x, gc.y - g.turkey.y);
};

g.loadStage = function (idx) {
  g.stageIdx = idx;
  g.stage = STAGES[idx];
  g.level = parseLevel(g.stage.layout);
  g.turkey = makeTurkey();
  g.turkey.x = g.level.turkeyStart.x;
  g.turkey.y = g.level.turkeyStart.y;
  g.farmers = [];
  const patrolPx = g.level.patrol.map(([tx, ty]) => [tx, ty]);
  for (let i = 0; i < g.stage.farmers; i++) {
    const start = g.level.farmerStarts[i] || g.level.farmerStarts[0];
    const patrol = i === 0 ? patrolPx : [...patrolPx].reverse();
    g.farmers.push(makeFarmer(start, patrol, g.stage));
  }
  g.knives = [];
  g.decoys = [];
  g.cornLeft = CORN_PER_STAGE;
  g.detection = 0;
  g.burn = 0;
  g.stageTime = 0;
  g.ghostAwarded = false;
  g.maxDistance = Math.hypot(gateCenter().x - g.turkey.x, gateCenter().y - g.turkey.y);
  g.updateDistances();
  g.banner = g.stage.name.toUpperCase();
  g.bannerSub = idx === 0
    ? 'Reach the woods gate — don\'t become dinner'
    : idx === 2 ? 'Careful: the oven burns, and he throws knives now'
    : idx === 4 ? 'Last stretch — the woods are right there'
    : 'The farmer is faster now';
  g.bannerT = 2.6;
};

function startGame() {
  g.score = 0;
  g.lives = START_LIVES;
  g.loadStage(0);
  g.state = 'play';
  audio.initAudio();
  audio.sfxGobble();
  input.clearPressed();
}

function loseLife(reason) {
  g.lives -= 1;
  g.caughtReason = reason;
  addShake(g.fx, 12);
  burst(g.fx, g.turkey.x, g.turkey.y, '#ff5a28', 18, 180);
  audio.sfxCaught();
  if (g.lives <= 0) {
    g.state = 'caught';
    return;
  }
  // Respawn at the stage start; the farmer loses the trail.
  g.turkey.x = g.level.turkeyStart.x;
  g.turkey.y = g.level.turkeyStart.y;
  g.turkey.hidden = false;
  g.turkey.stealth = 0;
  g.turkey.invuln = 2;
  g.turkey.dashTime = 0;
  for (const f of g.farmers) {
    f.state = 'PATROL';
    f.stateTimer = 0;
    f.lostTimer = 0;
  }
  g.detection = 0;
  g.burn = 0;
  g.knives = [];
  g.decoys = [];
  g.banner = 'CAUGHT — ONE LIFE LOST';
  g.bannerSub = `${g.lives} ${g.lives === 1 ? 'life' : 'lives'} left`;
  g.bannerT = 2.0;
}

function stageClear() {
  const timeBonus = Math.max(0, Math.round((STAGE_PAR_TIME - g.stageTime) * 4));
  const gained = 200 + timeBonus;
  g.score += gained;
  floatText(g.fx, g.turkey.x, g.turkey.y - 24, `+${gained}`, '#ffb347');
  if (g.stageIdx >= STAGES.length - 1) {
    g.state = 'escaped';
    audio.sfxEscaped();
    burst(g.fx, g.turkey.x, g.turkey.y, '#9ed07a', 30, 200);
    return;
  }
  audio.sfxStageClear();
  g.loadStage(g.stageIdx + 1);
}

// Farmer callbacks, attached to the shared game object.
g.onSpotted = function () {
  audio.sfxSpotted();
  addShake(g.fx, 3);
};
g.onCaught = function (reason) {
  if (g.turkey.invuln <= 0) loseLife(reason);
};
g.onThrow = function () {
  // A thrown knife whistles; no separate sound file needed.
};

function onCoverTile() {
  const tx = Math.floor(g.turkey.x / TILE);
  const ty = Math.floor(g.turkey.y / TILE);
  return g.level.cover.has(tileKey(tx, ty));
}

function updatePlay(dt) {
  const t = g.turkey;
  g.stageTime += dt;
  t.invuln = Math.max(0, t.invuln - dt);
  t.dashCooldown = Math.max(0, t.dashCooldown - dt);
  if (g.bannerT > 0) g.bannerT -= dt;

  const mv = input.moveVector(t.x, t.y);
  const wantMove = mv.x !== 0 || mv.y !== 0;

  // Hiding: only inside cover, and only while still. Moving breaks cover.
  if (input.wasPressed('KeyH')) {
    if (!t.hidden && onCoverTile()) {
      t.hidden = true;
      t.stealth = Math.max(t.stealth, 0.01);
    } else if (t.hidden) {
      t.hidden = false;
    }
  }
  if (t.hidden) {
    if (wantMove) {
      t.hidden = false;
    } else {
      t.stealth = Math.min(1, t.stealth + dt / HIDE_FILL_TIME);
      if (t.stealth >= 1 && !g.ghostAwarded) {
        g.ghostAwarded = true;
        g.score += 100;
        floatText(g.fx, t.x, t.y - 26, 'GHOST! +100', '#9ed07a');
        burst(g.fx, t.x, t.y, '#9ed07a', 12, 90);
        for (const f of g.farmers) {
          if (f.state === 'CHASE' || f.state === 'SEARCH' || f.state === 'CORNER') {
            f.state = 'PATROL';
            f.stateTimer = 0;
          }
        }
        g.detection = 0;
      }
    }
  } else {
    t.stealth = Math.max(0, t.stealth - dt / 2);
  }

  // Dash.
  if (input.dashHeld() && t.dashCooldown <= 0 && t.dashTime <= 0 && wantMove && !t.hidden) {
    t.dashTime = DASH_TIME;
    t.dashCooldown = DASH_COOLDOWN;
    t.dashX = mv.x;
    t.dashY = mv.y;
    t.angle = Math.atan2(mv.y, mv.x);
    audio.sfxDash();
    addShake(g.fx, 2.5);
  }

  // Movement.
  if (!t.hidden) {
    let speed = PLAYER_SPEED;
    let dx = mv.x;
    let dy = mv.y;
    if (t.dashTime > 0) {
      t.dashTime -= dt;
      speed = DASH_SPEED;
      dx = t.dashX;
      dy = t.dashY;
      trail(g.fx, t.x - dx * 16, t.y - dy * 16, 'rgba(255,243,214,0.8)');
    }
    if (wantMove || t.dashTime > 0) {
      t.moving = true;
      if (!(t.dashTime > 0)) t.angle = Math.atan2(mv.y, mv.x);
      const moved = slideMove(g.level, 'turkey', t.x, t.y, dx * speed * dt, dy * speed * dt, PLAYER_RADIUS);
      t.x = moved.x;
      t.y = moved.y;
    } else {
      t.moving = false;
    }
  } else {
    t.moving = false;
  }

  // Corn decoy toss, toward the mouse, clamped to range.
  if (input.wasPressed('KeyE') && g.cornLeft > 0 && !t.hidden) {
    const m = input.mousePos();
    const dx = m.x - t.x;
    const dy = m.y - t.y;
    const d = Math.hypot(dx, dy) || 1;
    const range = Math.min(d, DECOY_RANGE);
    const lx = t.x + (dx / d) * range;
    const ly = t.y + (dy / d) * range;
    g.decoys.push({ x: lx, y: ly });
    g.cornLeft -= 1;
    audio.sfxToss();
    let lured = false;
    for (const f of g.farmers) if (sendToDecoy(f, lx, ly)) lured = true;
    if (lured) {
      g.score += 25;
      floatText(g.fx, lx, ly - 20, '+25 LURED!', '#ffb347');
    }
  }

  // Corn pickups.
  const ptx = Math.floor(t.x / TILE);
  const pty = Math.floor(t.y / TILE);
  for (const p of g.level.pickups) {
    if (!p.taken && p.tx === ptx && p.ty === pty) {
      p.taken = true;
      g.score += 50;
      floatText(g.fx, t.x, t.y - 22, '+50', '#ffd76a');
      audio.sfxPickup();
    }
  }

  // Oven heat: standing next to a glowing oven burns.
  const inHeat = g.level.heat.has(tileKey(ptx, pty));
  if (inHeat && t.invuln <= 0) {
    g.burn += dt;
    if (Math.random() < dt * 8) addShake(g.fx, 1.5);
    if (g.burn >= BURN_TIME) {
      g.burn = 0;
      loseLife('oven');
      return;
    }
  } else {
    g.burn = Math.max(0, g.burn - dt * 2);
  }

  // Farmers.
  g.anySeen = false;
  for (const f of g.farmers) updateFarmer(f, dt, g);
  if (!g.anySeen) g.detection = Math.max(0, g.detection - dt / 1.2);

  // Thrown knives.
  for (const k of g.knives) {
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.spin += dt * 14;
    k.life -= dt;
    const ktx = Math.floor(k.x / TILE);
    const kty = Math.floor(k.y / TILE);
    if (isSolid(g.level, ktx, kty, 'turkey') || k.life <= 0) {
      burst(g.fx, k.x, k.y, '#dfe6ea', 6, 80);
      k.life = 0;
      continue;
    }
    if (t.invuln <= 0 && Math.hypot(k.x - t.x, k.y - t.y) < 22) {
      k.life = 0;
      loseLife('knife');
      return;
    }
  }
  g.knives = g.knives.filter((k) => k.life > 0);

  // Reached the woods gate?
  for (const gate of g.level.gate) {
    const gx = (gate.tx + 0.5) * TILE;
    const gy = (gate.ty + 0.5) * TILE;
    if (Math.hypot(gx - t.x, gy - t.y) < 30) {
      stageClear();
      return;
    }
  }

  g.updateDistances();
  updateFx(g.fx, dt);
}

// ---------------------------------------------------------------- loop

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const m = input.mousePos();
  g.mouse.x = m.x;
  g.mouse.y = m.y;
  g.mouse.inside = m.inside;

  if (!g.demo) {
    g.time += dt;
    if (g.state === 'play') {
      updatePlay(dt);
    } else {
      updateFx(g.fx, dt);
      if (g.bannerT > 0) g.bannerT -= dt;
    }
    if (input.wasPressed('KeyM')) audio.setMuted(!audio.isMuted());
    if (g.state === 'title' && (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasClicked())) {
      startGame();
    } else if ((g.state === 'caught' || g.state === 'escaped') && (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasClicked())) {
      startGame();
    }
  }

  draw(ctx, g);
  requestAnimationFrame(frame);
}

input.initInput(canvas);
g.loadStage(0);
if (shot) {
  applyShot(g, shot);
  window.__shotReady = true;
}
window.__game = g;
requestAnimationFrame(frame);
