// All drawing: flat-vector autumn art, the HUD, title and end screens.
// Everything is drawn from code — no images, no network, no fonts to fetch.
import { TILE, COLS, ROWS, VIEW_W, VIEW_H, PALETTE, SKINS } from './config.js';
import { shakeOffset } from './particles.js';

const C = PALETTE;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -4);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function text(ctx, s, x, y, size, color, font = 'Georgia, serif', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---------------------------------------------------------------- ground & props

function drawGround(ctx, g) {
  const skin = SKINS[g.stage.skin];
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      ctx.fillStyle = (tx + ty) % 2 === 0 ? skin.ground : skin.groundAlt;
      ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
    }
  }
  // Dirt patches for texture (seeded by stage so shots are stable).
  ctx.fillStyle = skin.dirt;
  const spots = [[3, 6], [11, 2], [17, 9], [8, 12], [20, 5], [14, 13], [5, 9], [21, 11]];
  for (const [tx, ty] of spots) {
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse((tx + 0.5) * TILE, (ty + 0.5) * TILE, 26, 16, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = skin.ambient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawWalls(ctx, g) {
  const skin = SKINS[g.stage.skin];
  for (const k of g.level.walls) {
    const [tx, ty] = k.split(',').map(Number);
    if (g.level.oven.has(k) || g.level.table.has(k)) continue;
    const x = tx * TILE;
    const y = ty * TILE;
    ctx.fillStyle = skin.fence;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = skin.wallTop;
    ctx.fillRect(x, y, TILE, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, y + TILE - 5, TILE, 5);
    // Fence posts on the outer border.
    if (tx === 0 || tx === COLS - 1 || ty === 0 || ty === ROWS - 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 4, y + 4, 4, TILE - 8);
    }
  }
}

function drawOven(ctx, g, t) {
  for (const k of g.level.oven) {
    const [tx, ty] = k.split(',').map(Number);
    const x = tx * TILE;
    const y = ty * TILE;
    const glow = 0.55 + 0.35 * Math.sin(t * 3 + tx + ty);
    ctx.fillStyle = '#33302e';
    ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
    ctx.fillStyle = `rgba(255, 123, 0, ${0.55 + glow * 0.4})`;
    ctx.fillRect(x + 7, y + 12, TILE - 14, TILE - 20);
    ctx.fillStyle = '#ffcf5e';
    ctx.fillRect(x + 11, y + 16, TILE - 22, 6);
    ctx.fillStyle = 'rgba(255, 207, 94, 0.25)';
    ctx.fillRect(x - 4, y - 4, TILE + 8, TILE + 8);
    ctx.fillStyle = '#1d1a18';
    ctx.fillRect(x + 4, y + 4, TILE - 8, 4);
  }
  // Heat shimmer over the heat zone.
  ctx.fillStyle = 'rgba(255, 110, 0, 0.10)';
  for (const k of g.level.heat) {
    const [tx, ty] = k.split(',').map(Number);
    ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
  }
  // "OVEN — HOT!" label so the hazard reads at a glance.
  const first = [...g.level.oven][0];
  if (first) {
    const [tx, ty] = first.split(',').map(Number);
    text(ctx, 'OVEN', (tx + 2) * TILE, (ty - 0.5) * TILE + 8, 13, '#ffb347', 'Arial, sans-serif', 'center');
  }
}

function drawTable(ctx, g) {
  for (const k of g.level.table) {
    const [tx, ty] = k.split(',').map(Number);
    const x = tx * TILE;
    const y = ty * TILE;
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = '#93714a';
    ctx.fillRect(x + 2, y + 2, TILE - 4, 8);
    // The carving knife, lying on the table.
    ctx.save();
    ctx.translate(x + TILE / 2, y + TILE / 2);
    ctx.rotate(-0.5);
    ctx.fillStyle = C.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-14, -3);
    ctx.lineTo(8, -3);
    ctx.lineTo(16, 0);
    ctx.lineTo(8, 3);
    ctx.lineTo(-14, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.knifeHandle;
    ctx.fillRect(-22, -3, 9, 6);
    ctx.restore();
  }
}

function drawGate(ctx, g) {
  for (const { tx, ty } of g.level.gate) {
    const x = tx * TILE;
    const y = ty * TILE;
    ctx.fillStyle = '#3f5a26';
    ctx.fillRect(x, y, TILE, TILE);
  }
  // Gate frame + sign, drawn once over the gate block.
  const gx = g.level.gate[0].tx * TILE;
  const gy = Math.min(...g.level.gate.map((p) => p.ty)) * TILE;
  ctx.fillStyle = '#5a4020';
  ctx.fillRect(gx - 4, gy - 6, 8, TILE * 2 + 12);
  ctx.fillStyle = '#6e4f2a';
  ctx.fillRect(gx - 10, gy - 14, 34, 16);
  text(ctx, 'WOODS →', gx + 7, gy - 6, 11, C.cream, 'Arial, sans-serif', 'center');
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', gx + TILE, gy + TILE + 14);
}

function drawCornPickup(ctx, g, t) {
  for (const p of g.level.pickups) {
    if (p.taken) continue;
    const x = (p.tx + 0.5) * TILE;
    const y = (p.ty + 0.5) * TILE + Math.sin(t * 2 + p.tx) * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.4);
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9971f';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * 2 - 0.5, -8, 1, 16);
    }
    ctx.fillStyle = C.leaf;
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.lineTo(0, 14);
    ctx.lineTo(4, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawDecoys(ctx, g, t) {
  for (const d of g.decoys) {
    const x = d.x;
    const y = d.y + Math.sin(t * 3) * 1.5;
    ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, 20 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(x + (i - 1) * 9, y + (i % 2) * 4 - 2);
      ctx.rotate((i - 1) * 0.5);
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------- cover

function drawCoverBase(ctx, g) {
  for (const k of g.level.cover) {
    const [tx, ty] = k.split(',').map(Number);
    const x = tx * TILE;
    const y = ty * TILE;
    const ch = g.level.rows[ty][tx];
    if (ch === 'H') {
      // Haystack: golden mound.
      ctx.fillStyle = C.hayDark;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + TILE - 3);
      ctx.quadraticCurveTo(x + TILE / 2, y - 2, x + TILE - 3, y + TILE - 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = C.hay;
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + TILE / 2 + i * 7, y + 12);
        ctx.quadraticCurveTo(x + TILE / 2 + i * 8, y + 24, x + TILE / 2 + i * 9, y + TILE - 4);
        ctx.stroke();
      }
    } else if (ch === 'B') {
      ctx.fillStyle = C.leafDark;
      for (const [ox, oy, r] of [[12, 26, 11], [26, 22, 12], [20, 12, 10]]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = C.leaf;
      for (const [ox, oy, r] of [[12, 26, 7], [26, 22, 8], [20, 12, 6]]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ch === 'C') {
      // Corn rows: tall green stalks.
      ctx.strokeStyle = C.leaf;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const sx = x + 6 + i * 9;
        ctx.beginPath();
        ctx.moveTo(sx, y + TILE - 2);
        ctx.quadraticCurveTo(sx + 3, y + 18, sx + 1, y + 4);
        ctx.stroke();
        ctx.fillStyle = C.gold;
        ctx.beginPath();
        ctx.ellipse(sx + 2, y + 16, 3, 6, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** The haystack front that overlaps a hiding turkey — the "half-out" look. */
function drawCoverFront(ctx, g) {
  const t = g.turkey;
  if (!t.hidden) return;
  const tx = Math.floor(t.x / TILE);
  const ty = Math.floor(t.y / TILE);
  const k = `${tx},${ty}`;
  if (!g.level.cover.has(k)) return;
  const ch = g.level.rows[ty][tx];
  const x = tx * TILE;
  const y = ty * TILE;
  if (ch === 'H') {
    ctx.fillStyle = 'rgba(217, 164, 65, 0.92)';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + TILE - 2);
    ctx.quadraticCurveTo(x + TILE / 2, y + TILE / 2 + 6, x + TILE - 2, y + TILE - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = C.hayDark;
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + TILE / 2 + i * 9, y + TILE - 12);
      ctx.lineTo(x + TILE / 2 + i * 11, y + TILE - 2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(93, 125, 58, 0.85)';
    ctx.beginPath();
    ctx.arc(x + 14, y + 28, 13, 0, Math.PI * 2);
    ctx.arc(x + 26, y + 30, 13, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- creatures

function drawTurkey(ctx, t, time) {
  ctx.save();
  ctx.translate(t.x, t.y);
  if (t.invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  const dashing = t.dashTime > 0;
  const stretch = dashing ? 1.25 : 1;
  ctx.rotate(t.angle);
  ctx.scale(stretch, 1 / Math.sqrt(stretch));
  // Tail fan: five feathers fanning behind.
  for (let i = -2; i <= 2; i++) {
    const a = Math.PI + i * 0.28;
    const fx = Math.cos(a) * 20;
    const fy = Math.sin(a) * 20;
    ctx.fillStyle = i % 2 === 0 ? C.featherMid : C.featherDark;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 13, 6, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.featherLight;
    ctx.beginPath();
    ctx.ellipse(fx * 1.05, fy * 1.05, 7, 3.5, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = C.turkeyBrown;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.ellipse(-2, -4, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle, eye.
  ctx.fillStyle = '#a8642e';
  ctx.beginPath();
  ctx.arc(16, -2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.gold;
  ctx.beginPath();
  ctx.moveTo(22, -4);
  ctx.lineTo(30, -1);
  ctx.lineTo(22, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(18, 5, 3, 5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1a18';
  ctx.beginPath();
  ctx.arc(18, -4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Feet, scrabbling when moving.
  const step = Math.sin(time * 18) * (t.moving ? 3 : 0);
  ctx.strokeStyle = '#e07b1f';
  ctx.lineWidth = 2.5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 5, 10);
    ctx.lineTo(s * 5 + step, 16);
    ctx.stroke();
  }
  ctx.restore();
  // Dash motion streaks.
  if (dashing) {
    ctx.strokeStyle = 'rgba(255, 243, 214, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const bx = t.x - Math.cos(t.angle) * (14 + i * 9);
      const by = t.y - Math.sin(t.angle) * (14 + i * 9) + (i - 1) * 8;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.cos(t.angle) * 12, by - Math.sin(t.angle) * 12);
      ctx.stroke();
    }
  }
}

function drawVisionCone(ctx, f) {
  const half = (38 * Math.PI) / 180;
  const grad = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.vision);
  const hot = f.state === 'CHASE' || f.state === 'CORNER';
  grad.addColorStop(0, hot ? 'rgba(255, 90, 40, 0.34)' : 'rgba(255, 215, 106, 0.30)');
  grad.addColorStop(1, 'rgba(255, 215, 106, 0.02)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.arc(f.x, f.y, f.vision, f.angle - half, f.angle + half);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = hot ? 'rgba(255, 90, 40, 0.5)' : 'rgba(255, 215, 106, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.arc(f.x, f.y, f.vision, f.angle - half, f.angle + half);
  ctx.closePath();
  ctx.stroke();
}

function drawFarmer(ctx, f, time) {
  const lunging = f.lungeTimer > 0 || f.state === 'CORNER';
  const slide = lunging ? 1.3 : 1;
  // Lantern glow on the ground.
  const glow = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, 46);
  glow.addColorStop(0, 'rgba(255, 215, 106, 0.5)');
  glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(f.x, f.y, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  ctx.scale(slide, 1 / Math.sqrt(slide));
  const bob = Math.sin(f.bob) * 1.5;
  // Body: blue overalls over a red shirt.
  ctx.fillStyle = C.farmerRed;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.farmerBlue;
  ctx.beginPath();
  ctx.ellipse(2, 0, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.gold;
  ctx.fillRect(-2, -3, 4, 6);
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(15, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.gold;
  ctx.beginPath();
  ctx.ellipse(15, -1, 13, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(15, -2, 6, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#1d1a18';
  ctx.beginPath();
  ctx.arc(18, -3, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Lantern in hand, swinging.
  ctx.strokeStyle = '#5a4020';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.lineTo(10 + bob, 18);
  ctx.stroke();
  ctx.fillStyle = C.lantern;
  ctx.beginPath();
  ctx.arc(11 + bob, 20, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // State badge: ! chasing, ? searching, Zzz patrolling is silent, corn = lured.
  if (f.state === 'CHASE' || f.state === 'CORNER') {
    text(ctx, '!', f.x, f.y - 30, 22, '#ff5a28', 'Arial, sans-serif', 'center');
  } else if (f.state === 'SEARCH') {
    text(ctx, '?', f.x, f.y - 30, 20, C.lantern, 'Arial, sans-serif', 'center');
  } else if (f.state === 'DECOY') {
    text(ctx, '🌽', f.x, f.y - 30, 16, C.cream, 'Arial, sans-serif', 'center');
  }
}

function drawKnives(ctx, g) {
  for (const k of g.knives) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle + k.spin);
    ctx.fillStyle = C.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(6, -3);
    ctx.lineTo(14, 0);
    ctx.lineTo(6, 3);
    ctx.lineTo(-12, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.knifeHandle;
    ctx.fillRect(-19, -3, 8, 6);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- fx, HUD, screens

function drawFx(ctx, g) {
  for (const p of g.fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of g.fx.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.text, f.x, f.y, 16, f.color, 'Arial, sans-serif', 'center');
  }
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, g) {
  ctx.fillStyle = C.hudBg;
  ctx.fillRect(0, 0, VIEW_W, 52);
  text(ctx, `SCORE ${g.score}`, 14, 18, 18, C.cream, 'Arial, sans-serif');
  text(ctx, g.stage.name.toUpperCase(), 14, 40, 13, C.amber, 'Arial, sans-serif');
  // Distance to the woods gate.
  const distM = Math.max(0, Math.ceil(g.distanceToGate / TILE));
  text(ctx, `WOODS ${distM}m`, VIEW_W / 2 - 60, 18, 18, C.cream, 'Arial, sans-serif');
  const prog = 1 - Math.min(1, g.distanceToGate / g.maxDistance);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, VIEW_W / 2 - 60, 32, 200, 8, 4);
  ctx.fill();
  ctx.fillStyle = C.leaf;
  rr(ctx, VIEW_W / 2 - 60, 32, 200 * prog, 8, 4);
  ctx.fill();
  // Lives.
  for (let i = 0; i < 3; i++) {
    heart(ctx, VIEW_W - 130 + i * 26, 18, i < g.lives ? 20 : 16, i < g.lives ? '#ff5a5a' : 'rgba(255,255,255,0.25)');
  }
  text(ctx, `CORN x${g.cornLeft}`, VIEW_W - 130, 42, 13, C.gold, 'Arial, sans-serif');
  // Dash cooldown pip.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, VIEW_W - 52, 32, 40, 8, 4);
  ctx.fill();
  const dashFrac = 1 - Math.max(0, g.turkey.dashCooldown) / 1.2;
  ctx.fillStyle = dashFrac >= 1 ? '#7dd87d' : C.amber;
  rr(ctx, VIEW_W - 52, 32, 40 * dashFrac, 8, 4);
  ctx.fill();
  text(ctx, 'DASH', VIEW_W - 52, 18, 10, C.cream, 'Arial, sans-serif');

  // Detection meter — the "!" bar while the farmer is locking on.
  if (g.detection > 0.02 && g.state === 'play') {
    const w = 220;
    const x = (VIEW_W - w) / 2;
    const y = 62;
    ctx.fillStyle = 'rgba(30,18,8,0.7)';
    rr(ctx, x - 8, y - 6, w + 16, 26, 6);
    ctx.fill();
    text(ctx, 'SPOTTED!', x - 2, y + 7, 13, '#ff8a5c', 'Arial, sans-serif', 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    rr(ctx, x + 64, y, w - 64, 10, 5);
    ctx.fill();
    ctx.fillStyle = g.detection >= 1 ? '#ff5a28' : C.amber;
    rr(ctx, x + 64, y, (w - 64) * g.detection, 10, 5);
    ctx.fill();
  }

  // Stealth meter — fills while hidden in cover. The explosive hide feedback.
  if (g.turkey.hidden || g.turkey.stealth > 0.02) {
    const w = 220;
    const x = (VIEW_W - w) / 2;
    const y = VIEW_H - 66;
    ctx.fillStyle = 'rgba(30,18,8,0.7)';
    rr(ctx, x - 8, y - 6, w + 16, 26, 6);
    ctx.fill();
    text(ctx, 'HIDDEN', x - 2, y + 7, 13, '#9ed07a', 'Arial, sans-serif', 'right');
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    rr(ctx, x + 64, y, w - 64, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#9ed07a';
    rr(ctx, x + 64, y, (w - 64) * g.turkey.stealth, 10, 5);
    ctx.fill();
    if (g.turkey.stealth >= 1) text(ctx, 'GHOST! +100', x + w + 24, y + 7, 13, '#9ed07a', 'Arial, sans-serif');
  }

  // Oven burn warning.
  if (g.burn > 0.02) {
    text(ctx, 'HOT! GET AWAY FROM THE OVEN!', VIEW_W / 2, 84, 16, '#ff8a3c', 'Arial, sans-serif', 'center');
  }

  // Controls hint.
  text(ctx, 'WASD move · SHIFT dash · H hide in hay/bush/corn · E toss corn (lures farmer) · M mute', VIEW_W / 2, VIEW_H - 12, 12, 'rgba(255,243,214,0.75)', 'Arial, sans-serif', 'center');

  // Decoy toss reticle.
  if (g.cornLeft > 0 && g.state === 'play') {
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(g.mouse.x, g.mouse.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(g.mouse.x - 14, g.mouse.y);
    ctx.lineTo(g.mouse.x - 6, g.mouse.y);
    ctx.moveTo(g.mouse.x + 6, g.mouse.y);
    ctx.lineTo(g.mouse.x + 14, g.mouse.y);
    ctx.moveTo(g.mouse.x, g.mouse.y - 14);
    ctx.lineTo(g.mouse.x, g.mouse.y - 6);
    ctx.moveTo(g.mouse.x, g.mouse.y + 6);
    ctx.lineTo(g.mouse.x, g.mouse.y + 14);
    ctx.stroke();
  }
}

function drawBanner(ctx, g) {
  if (!g.banner || g.bannerT <= 0) return;
  ctx.globalAlpha = Math.min(1, g.bannerT);
  ctx.fillStyle = 'rgba(30, 18, 8, 0.72)';
  ctx.fillRect(0, VIEW_H / 2 - 46, VIEW_W, 92);
  text(ctx, g.banner, VIEW_W / 2, VIEW_H / 2 - 12, 30, C.cream, 'Georgia, serif', 'center');
  if (g.bannerSub) text(ctx, g.bannerSub, VIEW_W / 2, VIEW_H / 2 + 22, 16, C.amber, 'Arial, sans-serif', 'center');
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, g, time) {
  // Warm dusk backdrop with a big turkey illustration.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#3a2410');
  grad.addColorStop(0.6, '#7a4a1e');
  grad.addColorStop(1, '#c97b2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Falling leaves.
  ctx.fillStyle = 'rgba(244, 164, 96, 0.5)';
  for (let i = 0; i < 14; i++) {
    const lx = ((i * 137 + time * 22) % (VIEW_W + 40)) - 20;
    const ly = ((i * 89 + time * 34) % (VIEW_H + 40)) - 20;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 7, 4, 0.6 + i, 0, Math.PI * 2);
    ctx.fill();
  }
  // Big turkey, centre stage.
  ctx.save();
  ctx.translate(VIEW_W / 2, 310);
  ctx.scale(2.2, 2.2);
  drawTurkey(ctx, { x: 0, y: 0, angle: -Math.PI / 2, dashTime: 0, invuln: 0, moving: false }, time);
  ctx.restore();
  text(ctx, 'GOBBLEWOOD', VIEW_W / 2, 108, 64, C.cream, 'Georgia, serif', 'center');
  text(ctx, 'HIDE, THEN RUN', VIEW_W / 2, 158, 26, C.amber, 'Arial, sans-serif', 'center');
  text(ctx, 'Thanksgiving is coming. You are the dinner. Don\'t be.', VIEW_W / 2, 420, 18, C.cream, 'Arial, sans-serif', 'center');
  text(ctx, 'Sneak past the farmer, hide in the hay, toss corn to lure him away,', VIEW_W / 2, 448, 15, 'rgba(255,243,214,0.85)', 'Arial, sans-serif', 'center');
  text(ctx, 'dodge the oven and his carving knives — and reach the woods.', VIEW_W / 2, 470, 15, 'rgba(255,243,214,0.85)', 'Arial, sans-serif', 'center');
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO PLAY', VIEW_W / 2, 520, 20, '#ffffff', 'Arial, sans-serif', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'WASD / arrows move · SHIFT dash · H hide · E toss corn · 5 stages · 3 lives', VIEW_W / 2, 556, 13, 'rgba(255,243,214,0.7)', 'Arial, sans-serif', 'center');
}

function drawEnd(ctx, g) {
  const escaped = g.state === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(20, 50, 20, 0.82)' : 'rgba(60, 10, 5, 0.85)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (escaped) {
    text(ctx, 'ESCAPED!', VIEW_W / 2, 190, 64, '#9ed07a', 'Georgia, serif', 'center');
    text(ctx, 'You made it to the woods. No turkey dinner tonight.', VIEW_W / 2, 250, 18, C.cream, 'Arial, sans-serif', 'center');
    text(ctx, 'Gobble gobble — freedom tastes like corn.', VIEW_W / 2, 278, 15, 'rgba(255,243,214,0.85)', 'Arial, sans-serif', 'center');
  } else {
    text(ctx, 'CAUGHT!', VIEW_W / 2, 190, 64, '#ff8a5c', 'Georgia, serif', 'center');
    text(ctx, g.caughtReason === 'oven' ? 'You got too close to the oven. Dinner is served…' : g.caughtReason === 'knife' ? 'A carving knife found its mark. Dinner is served…' : 'The farmer caught you. Dinner is served…', VIEW_W / 2, 250, 18, C.cream, 'Arial, sans-serif', 'center');
  }
  text(ctx, `FINAL SCORE  ${g.score}`, VIEW_W / 2, 330, 26, C.amber, 'Arial, sans-serif', 'center');
  text(ctx, `Stages cleared: ${g.stageIdx} / 5`, VIEW_W / 2, 366, 16, C.cream, 'Arial, sans-serif', 'center');
  const pulse = 0.65 + 0.35 * Math.sin(g.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR CLICK TO PLAY AGAIN', VIEW_W / 2, 430, 18, '#ffffff', 'Arial, sans-serif', 'center');
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- main draw

export function draw(ctx, g) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (g.state === 'title') {
    drawTitle(ctx, g, g.time);
    return;
  }
  if (g.state === 'caught' || g.state === 'escaped') {
    // Keep the last playfield faintly visible behind the end screen.
    drawScene(ctx, g);
    drawEnd(ctx, g);
    return;
  }
  drawScene(ctx, g);
}

function drawScene(ctx, g) {
  const off = shakeOffset(g.fx);
  ctx.save();
  ctx.translate(off.x, off.y);
  // Demo shots zoom in on the action so it reads at thumbnail size.
  // (HUD and banner are drawn after the restore, unscaled.)
  if (g.zoom && g.zoom !== 1) {
    const z = g.zoom;
    const halfW = VIEW_W / (2 * z);
    const halfH = VIEW_H / (2 * z);
    const cx = Math.max(halfW, Math.min(VIEW_W - halfW, g.zoomX ?? g.turkey.x));
    const cy = Math.max(halfH, Math.min(VIEW_H - halfH, g.zoomY ?? g.turkey.y));
    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    ctx.scale(z, z);
    ctx.translate(-cx, -cy);
  }
  drawGround(ctx, g);
  drawGate(ctx, g);
  drawOven(ctx, g, g.time);
  drawTable(ctx, g);
  drawCornPickup(ctx, g, g.time);
  drawDecoys(ctx, g, g.time);
  drawCoverBase(ctx, g);
  // Vision cones under the creatures.
  for (const f of g.farmers) drawVisionCone(ctx, f);
  drawTurkey(ctx, g.turkey, g.time);
  for (const f of g.farmers) drawFarmer(ctx, f, g.time);
  drawCoverFront(ctx, g);
  drawFx(ctx, g);
  drawWalls(ctx, g);
  drawKnives(ctx, g); // thrown knives fly above the walls, mid-air
  ctx.restore();
  drawHUD(ctx, g);
  drawBanner(ctx, g);
}
