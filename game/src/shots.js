// Deterministic demo states for reproducible screenshots:
//   ?shot=start  title screen
//   ?shot=play   kitchen chase — the cover (turkey mid-dash out of a haystack,
//                farmer lunging behind, lantern cone touching the turkey,
//                oven glowing, a carving knife mid-air)
//   ?shot=hide   turkey half-out of a haystack, lantern cone ~2px off its back,
//                stealth meter visible
//   ?shot=end    caught end screen + restart prompt
// The scene is frozen (demo mode): no updates, no time advance, so every
// render of the same shot is byte-identical.
import { TILE } from './config.js';

export const SHOT_NAMES = ['start', 'play', 'hide', 'end'];

export function applyShot(g, name) {
  g.demo = true;
  g.time = 1.0; // fixed so the oven glow and bobbing are identical every run
  g.banner = '';
  g.bannerT = 0; // no stage banner over a frozen shot
  if (name === 'start') {
    g.state = 'title';
    return;
  }
  if (name === 'play') {
    // Stage 3, the kitchen. Turkey mid-dash across the open kitchen floor
    // just under the glowing ovens, dashing up-right toward the gate; the
    // farmer chases from the open floor to the left (fully visible, not
    // behind the wall), lantern cone touching the turkey, a carving knife
    // mid-flight over open floor between them. Zoomed in so the chase
    // reads at thumbnail size.
    g.loadStage(2);
    g.banner = '';
    g.bannerT = 0;
    g.state = 'play';
    g.score = 1250;
    g.lives = 3;
    g.cornLeft = 2;
    g.detection = 1;
    g.turkey.x = 6.5 * TILE;
    g.turkey.y = 4.5 * TILE;
    g.turkey.angle = -0.9;
    g.turkey.dashTime = 0.12;
    g.turkey.dashCooldown = 0;
    g.turkey.moving = true;
    const f = g.farmers[0];
    f.x = 2.5 * TILE;
    f.y = 4.5 * TILE;
    f.angle = Math.atan2(g.turkey.y - f.y, g.turkey.x - f.x);
    f.state = 'CHASE';
    f.lungeTimer = 0.35;
    f.lastSeen = { x: g.turkey.x, y: g.turkey.y };
    // A carving knife mid-flight between farmer and turkey, over open floor.
    g.knives.push({
      x: 5.5 * TILE,
      y: 4.5 * TILE,
      vx: 0, vy: 0,
      angle: Math.atan2(g.turkey.y - 4.5 * TILE, g.turkey.x - 5.5 * TILE),
      spin: 0.6,
      life: 1.6,
    });
    g.zoom = 1.5;
    g.zoomX = g.turkey.x;
    g.zoomY = g.turkey.y;
    g.updateDistances();
    return;
  }
  if (name === 'hide') {
    // Stage 1, farmyard. Turkey half-out of the haystack at (14,6), tail
    // feathers toward the farmer; the farmer patrols in from the right and
    // his lantern cone stops ~2px short of the turkey's back.
    g.loadStage(0);
    g.state = 'play';
    g.score = 640;
    g.lives = 3;
    g.cornLeft = 3;
    g.detection = 0;
    g.turkey.x = 14.5 * TILE;
    g.turkey.y = 6.5 * TILE;
    g.turkey.angle = Math.PI; // facing away from the farmer, tail toward him
    g.turkey.hidden = true;
    g.turkey.stealth = 0.7;
    const f = g.farmers[0];
    f.x = 19.8 * TILE;
    f.y = 6.5 * TILE;
    f.angle = Math.PI; // facing left, straight at the turkey
    f.state = 'PATROL';
    // Zoomed in so the half-hidden turkey and the cone edge read at thumbnail size.
    g.zoom = 1.8;
    g.zoomX = g.turkey.x;
    g.zoomY = g.turkey.y;
    g.banner = '';
    g.bannerT = 0;
    g.updateDistances();
    return;
  }
  if (name === 'end') {
    g.loadStage(0);
    g.banner = '';
    g.bannerT = 0;
    g.state = 'caught';
    g.caughtReason = 'farmer';
    g.score = 1840;
    g.lives = 0;
    g.stageIdx = 2;
    g.updateDistances();
  }
}
