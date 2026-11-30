// Tuning numbers, fighters and colours for Duel of the Two Lanterns.
// The arena is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, floorY: 606, left: 56, right: 1224 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const GRAVITY = 2300;
export const JUMP_SPEED = 820;

// Moves: every attack has a reach (range), damage, startup / active / recovery
// frames, knockback and the meter it builds. Light is fast and short, heavy is
// slow and long, the lantern fireball flies across the whole arena.
export const MOVES = {
  light:   { name: 'Palm Strike',  range: 82,  damage: 6,  startup: 6,  active: 4,  recovery: 11, knockback: 120, hitstun: 13, meter: 7 },
  heavy:   { name: 'Sweep Kick',   range: 124, damage: 11, startup: 13, active: 5,  recovery: 19, knockback: 320, hitstun: 20, meter: 11 },
  special: { name: 'Lantern Flame', range: 0,  damage: 9,  startup: 15, active: 3,  recovery: 22, knockback: 200, hitstun: 16, meter: 0, cost: 30 },
};

export const PROJECTILE = { speed: 560, radius: 16, life: 2.4 };

export const FIGHTERS = [
  {
    id: 'mina', name: 'MINA', title: 'the Swift Lantern',
    color: '#e5484d', dark: '#8f1f26', light: '#ffb199', skin: '#f2c9a0',
    walkSpeed: 330, hp: 100, damageMul: 1.0,
    blurb: 'Fast palms, quick feet.',
  },
  {
    id: 'toru', name: 'TORU', title: 'the Heavy Lantern',
    color: '#2fb8a6', dark: '#14584f', light: '#a7f3ea', skin: '#e8b98a',
    walkSpeed: 265, hp: 112, damageMul: 1.15,
    blurb: 'Slow steps, heavy kicks.',
  },
];

export const PALETTE = {
  skyTop: '#171029', skyMid: '#2c1846', skyLow: '#4a2547',
  moon: '#ffe9b8', moonGlow: 'rgba(255,233,184,0.35)',
  skylineFar: '#241a3d', skylineNear: '#1a1230',
  roof: '#3a2b52', roofEdge: '#5a4178', tile: '#463360',
  lantern: '#ff5a4e', lanternGlow: 'rgba(255,120,80,0.45)',
  text: '#f5efe4', muted: '#b9a8cc', panel: 'rgba(16,10,32,0.72)',
  gold: '#f2c94c', barBg: '#241a33', barP1: '#ff6b5e', barP2: '#37c8b4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
