// The farmer: PATROL / CHASE / SEARCH / CORNER / DECOY, with a lantern vision
// cone, exaggerated lunges, and (from the kitchen on) thrown carving knives.
import { TILE, FARMER_RADIUS, DETECT_TIME } from './config.js';
import { isSolid, hasLineOfSight } from './levels.js';

const CONE_HALF_ANGLE = (38 * Math.PI) / 180;
const LOST_SIGHT_TIME = 2.5;

/** Circle-vs-tile sliding movement, axis separated so the walker glides along walls. */
export function slideMove(level, walker, x, y, dx, dy, radius) {
  const blocked = (px, py) => {
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    return isSolid(level, tx, ty, walker);
  };
  const collides = (px, py) => {
    for (const [ox, oy] of [[-radius, -radius], [radius, -radius], [-radius, radius], [radius, radius]]) {
      if (blocked(px + ox, py + oy)) return true;
    }
    return false;
  };
  let nx = x;
  let ny = y;
  if (!collides(x + dx, y)) nx = x + dx;
  if (!collides(nx, y + dy)) ny = y + dy;
  return { x: nx, y: ny };
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/** Is the turkey inside this farmer's lantern cone, in the open, line of sight clear? */
export function farmerSees(level, farmer, turkey, hidden) {
  if (hidden) return false;
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  const dist = Math.hypot(dx, dy);
  if (dist > farmer.vision) return false;
  if (dist > 30) {
    const want = Math.atan2(dy, dx);
    if (Math.abs(angleDiff(want, farmer.angle)) > CONE_HALF_ANGLE) return false;
  }
  // A turkey standing in cover (haystack, bush, corn rows) cannot be seen.
  const tx = Math.floor(turkey.x / TILE);
  const ty = Math.floor(turkey.y / TILE);
  if (level.cover.has(`${tx},${ty}`)) return false;
  return hasLineOfSight(level, farmer.x, farmer.y, turkey.x, turkey.y);
}

/** Is the turkey boxed in? Few open neighbours around its tile = a corner trap. */
function turkeyCornered(level, turkey) {
  const tx = Math.floor(turkey.x / TILE);
  const ty = Math.floor(turkey.y / TILE);
  let open = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (!isSolid(level, tx + dx, ty + dy, 'turkey')) open++;
    }
  }
  return open <= 3;
}

export function makeFarmer(start, patrol, stage) {
  return {
    x: start.x,
    y: start.y,
    angle: -Math.PI / 2,
    state: 'PATROL',
    speed: stage.speed,
    vision: stage.vision,
    patrol,
    patrolIdx: 0,
    lastSeen: { x: start.x, y: start.y },
    lostTimer: 0,
    stateTimer: 0,
    throwTimer: 1.5,
    lungeTimer: 0,
    lungeCooldown: 0,
    bob: Math.random() * 6.28,
    peckTimer: 0,
    decoy: null,
  };
}

/**
 * Step one farmer. `world` carries the level, the turkey, the shared detection
 * meter, the live knives list and callbacks. Returns nothing; mutates farmer.
 */
export function updateFarmer(f, dt, world) {
  const { level, turkey, stage } = world;
  f.bob += dt * 6;
  f.lungeCooldown = Math.max(0, f.lungeCooldown - dt);
  f.throwTimer = Math.max(0, f.throwTimer - dt);

  const sees = farmerSees(level, f, turkey, turkey.hidden);
  if (sees) world.anySeen = true;
  const dist = Math.hypot(turkey.x - f.x, turkey.y - f.y);

  // The shared detection meter rises while any farmer sees the turkey.
  if (sees) {
    world.detection = Math.min(1, world.detection + dt / DETECT_TIME);
    f.lastSeen = { x: turkey.x, y: turkey.y };
    f.lostTimer = 0;
    if (world.detection >= 1 && f.state !== 'CHASE' && f.state !== 'CORNER') {
      f.state = 'CHASE';
      f.stateTimer = 0;
      world.onSpotted();
    }
  } else if (f.state === 'CHASE' || f.state === 'CORNER') {
    f.lostTimer += dt;
    if (f.lostTimer > LOST_SIGHT_TIME) {
      f.state = 'SEARCH';
      f.stateTimer = 0;
    }
  }

  let speed = 0;
  let tx = f.x;
  let ty = f.y;

  if (f.state === 'PATROL') {
    const wp = f.patrol[f.patrolIdx];
    tx = (wp[0] + 0.5) * TILE;
    ty = (wp[1] + 0.5) * TILE;
    speed = f.speed;
    if (Math.hypot(tx - f.x, ty - f.y) < 14) {
      f.patrolIdx = (f.patrolIdx + 1) % f.patrol.length;
    }
  } else if (f.state === 'CHASE') {
    tx = turkey.x;
    ty = turkey.y;
    speed = f.speed * 1.35;
    // Corner the turkey: when it is boxed in and close, lunge hard.
    if (dist < 120 && dist > 30 && f.lungeCooldown <= 0 && turkeyCornered(level, turkey)) {
      f.state = 'CORNER';
      f.stateTimer = 0;
      f.lungeTimer = 0.55;
      f.lungeCooldown = 2.5;
    } else if (dist < 110 && dist > 40 && f.lungeCooldown <= 0) {
      // Exaggerated chase lunge even in the open: a slide, not a calm walk.
      f.lungeTimer = 0.4;
      f.lungeCooldown = 1.8;
    }
    // Thrown carving knife, kitchen stages onward.
    if (stage.knife && f.throwTimer <= 0 && dist > 70 && dist < 340) {
      f.throwTimer = stage.throwEvery;
      const a = Math.atan2(turkey.y - f.y, turkey.x - f.x);
      world.knives.push({
        x: f.x,
        y: f.y,
        vx: Math.cos(a) * 340,
        vy: Math.sin(a) * 340,
        angle: a,
        spin: 0,
        life: 1.6,
      });
      world.onThrow();
    }
    if (dist < 26 && !turkey.invuln) world.onCaught('farmer');
  } else if (f.state === 'CORNER') {
    tx = turkey.x;
    ty = turkey.y;
    speed = f.speed * 1.95;
    f.stateTimer += dt;
    if (f.stateTimer > 0.7) {
      f.state = 'CHASE';
      f.stateTimer = 0;
    }
    if (dist < 26 && !turkey.invuln) world.onCaught('farmer');
  } else if (f.state === 'SEARCH') {
    tx = f.lastSeen.x;
    ty = f.lastSeen.y;
    speed = f.speed * 0.9;
    f.stateTimer += dt;
    if (Math.hypot(tx - f.x, ty - f.y) < 16) {
      // Arrived: scan the area, turning slowly, then give up.
      f.angle += dt * 1.6;
      if (f.stateTimer > 3.2) {
        f.state = 'PATROL';
        f.stateTimer = 0;
        world.detection = 0;
      }
    }
  } else if (f.state === 'DECOY') {
    tx = f.decoy.x;
    ty = f.decoy.y;
    speed = f.speed * 1.15;
    if (Math.hypot(tx - f.x, ty - f.y) < 18) {
      // Peck at the corn for a while, then resume the hunt.
      f.peckTimer += dt;
      f.angle += Math.sin(f.peckTimer * 9) * 0.12;
      if (f.peckTimer > 2.0) {
        f.state = 'SEARCH';
        f.stateTimer = 0;
        f.peckTimer = 0;
        f.lastSeen = { x: f.decoy.x, y: f.decoy.y };
        world.detection = 0;
      }
    }
  }

  // Move toward the target, facing it; a lunge is a burst in the facing direction.
  const dx = tx - f.x;
  const dy = ty - f.y;
  const d = Math.hypot(dx, dy);
  if (d > 4) {
    const want = Math.atan2(dy, dx);
    let diff = angleDiff(want, f.angle);
    const turn = Math.max(-6 * dt, Math.min(6 * dt, diff));
    f.angle += turn;
    let sp = speed;
    if (f.lungeTimer > 0) {
      f.lungeTimer -= dt;
      sp = f.speed * 1.9;
    }
    const step = sp * dt;
    const moved = slideMove(level, 'farmer', f.x, f.y, (dx / d) * step, (dy / d) * step, FARMER_RADIUS);
    f.x = moved.x;
    f.y = moved.y;
  }
}

/** Send a farmer to investigate a tossed corn decoy. */
export function sendToDecoy(f, x, y) {
  if (f.state === 'CHASE' || f.state === 'CORNER') return false;
  f.state = 'DECOY';
  f.decoy = { x, y };
  f.peckTimer = 0;
  return true;
}
