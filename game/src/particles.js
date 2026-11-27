// Particles, floating score text and the screen shake that sells a dash or a hit.
import { mulberry32 } from './rng.js';

export function makeFx(seed = 1) {
  return {
    particles: [], // {x, y, vx, vy, life, maxLife, size, color}
    floats: [], // {x, y, text, life, color}
    shake: 0, // px, decays every frame
    rng: mulberry32(seed),
  };
}

export function addShake(fx, amount) {
  fx.shake = Math.max(fx.shake, amount);
}

export function burst(fx, x, y, color, n = 10, speed = 120) {
  for (let i = 0; i < n; i++) {
    const a = fx.rng() * Math.PI * 2;
    const s = speed * (0.4 + fx.rng() * 0.8);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 40,
      life: 0.5 + fx.rng() * 0.4,
      maxLife: 0.9,
      size: 2 + fx.rng() * 3,
      color,
    });
  }
}

export function floatText(fx, x, y, text, color = '#fff3d6') {
  fx.floats.push({ x, y, text, life: 1.1, color });
}

export function trail(fx, x, y, color) {
  fx.particles.push({
    x, y,
    vx: 0, vy: -12,
    life: 0.3, maxLife: 0.3,
    size: 5, color,
  });
}

export function updateFx(fx, dt) {
  fx.shake = Math.max(0, fx.shake - dt * 26);
  for (const p of fx.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const f of fx.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  fx.floats = fx.floats.filter((f) => f.life > 0);
}

/** Current shake offset, in px — call once per frame and apply to the whole scene. */
export function shakeOffset(fx) {
  if (fx.shake <= 0.2) return { x: 0, y: 0 };
  const s = fx.shake;
  return {
    x: (fx.rng() - 0.5) * 2 * s,
    y: (fx.rng() - 0.5) * 2 * s,
  };
}
