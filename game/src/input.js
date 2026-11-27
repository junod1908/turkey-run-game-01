// Keyboard + mouse input. Keys are tracked by code so WASD and arrows both work.
// The game reads a snapshot each frame; edge-triggered actions (dash, toss,
// hide, restart) are consumed by the main loop.
const keys = new Set();
const pressed = new Set(); // keys pressed since the last snapshot
let mouse = { x: 0, y: 0, clicked: false, inside: false };

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyH', 'KeyM', 'KeyR', 'Enter', 'Space',
]);

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => {
    keys.clear();
    pressed.clear();
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      mouse.clicked = true;
      const r = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    }
  });
  // Touch: tap = click, drag = virtual stick (moves toward the touch point).
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    mouse.x = ((t.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((t.clientY - r.top) / r.height) * canvas.height;
    mouse.clicked = true;
    mouse.touch = true;
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    mouse.x = ((t.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((t.clientY - r.top) / r.height) * canvas.height;
  }, { passive: false });
}

/** Movement vector from held keys, normalised. Touch drag steers toward the touch. */
export function moveVector(px, py) {
  let x = 0;
  let y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
  if (x === 0 && y === 0 && mouse.touch && mouse.inside) {
    const dx = mouse.x - px;
    const dy = mouse.y - py;
    const d = Math.hypot(dx, dy);
    if (d > 24) {
      x = dx / d;
      y = dy / d;
    }
  }
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { x, y };
}

export function dashHeld() {
  return keys.has('ShiftLeft') || keys.has('ShiftRight');
}

/** Consume one edge-triggered press; true only on the frame it happened. */
export function wasPressed(code) {
  if (pressed.has(code)) {
    pressed.delete(code);
    return true;
  }
  return false;
}

export function anyPressed(codes) {
  for (const c of codes) if (wasPressed(c)) return true;
  return false;
}

/** Consume a mouse click; true only on the frame it happened. */
export function wasClicked() {
  if (mouse.clicked) {
    mouse.clicked = false;
    return true;
  }
  return false;
}

export function mousePos() {
  return { x: mouse.x, y: mouse.y, inside: mouse.inside };
}

/** Clear edge state (used when switching screens so a stale keypress can't leak). */
export function clearPressed() {
  pressed.clear();
  mouse.clicked = false;
}
