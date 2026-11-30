// Canvas rendering for Duel of the Two Lanterns: a night rooftop, paper
// lanterns, two original fighters drawn from primitives, and the HUD
// (health bars, meter, timer, round pips, banners). All art is code.

import { FIELD, PALETTE, FONT, FIGHTERS, MOVES } from './config.js';
import { PHASE_INTRO, PHASE_FIGHT, PHASE_ROUND_END, PHASE_MATCH_END } from './world.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

// The Start / Rematch button, in logical coordinates (main.js hit-tests clicks).
export const START_BUTTON = { x: 490, y: 566, w: 300, h: 64 };

const rng = mulberry32(20261129);
const STARS = Array.from({ length: 90 }, () => ({
  x: rng() * FIELD.width, y: rng() * 300, r: 0.6 + rng() * 1.4, tw: rng() * Math.PI * 2,
}));
const WINDOWS_FAR = Array.from({ length: 46 }, () => ({
  x: rng() * FIELD.width, y: 300 + rng() * 180, w: 5 + rng() * 8, h: 6 + rng() * 10, lit: rng() < 0.5,
}));
const WINDOWS_NEAR = Array.from({ length: 34 }, () => ({
  x: rng() * FIELD.width, y: 380 + rng() * 140, w: 6 + rng() * 9, h: 7 + rng() * 11, lit: rng() < 0.45,
}));
const LANTERNS = Array.from({ length: 7 }, (_, i) => ({
  x: 110 + i * 180, len: 52 + ((i * 37) % 40), phase: i * 0.9, hue: i % 3,
}));

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.floorY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.floorY + 2);

  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.4 + s.tw);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // Moon with glow.
  ctx.save();
  ctx.fillStyle = PALETTE.moonGlow;
  ctx.beginPath(); ctx.arc(1050, 108, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath(); ctx.arc(1050, 108, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(214,178,110,0.5)';
  ctx.beginPath(); ctx.arc(1034, 96, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1066, 122, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Far skyline, then near skyline, each with lit windows.
  ctx.fillStyle = PALETTE.skylineFar;
  let x = 0;
  while (x < FIELD.width) {
    const w = 60 + ((x * 37) % 70);
    const h = 130 + ((x * 53) % 150);
    ctx.fillRect(x, FIELD.floorY - h, w, h);
    x += w + 14;
  }
  for (const win of WINDOWS_FAR) {
    if (!win.lit) continue;
    ctx.fillStyle = 'rgba(255,214,130,0.5)';
    ctx.fillRect(win.x, win.y, win.w, win.h);
  }
  ctx.fillStyle = PALETTE.skylineNear;
  x = -20;
  while (x < FIELD.width) {
    const w = 90 + ((x * 29) % 90);
    const h = 70 + ((x * 41) % 110);
    ctx.fillRect(x, FIELD.floorY - h, w, h);
    x += w + 26;
  }
  for (const win of WINDOWS_NEAR) {
    if (!win.lit) continue;
    ctx.fillStyle = 'rgba(255,190,110,0.55)';
    ctx.fillRect(win.x, win.y, win.w, win.h);
  }

  // Rooftop floor.
  ctx.fillStyle = PALETTE.roof;
  ctx.fillRect(0, FIELD.floorY, FIELD.width, FIELD.height - FIELD.floorY);
  ctx.fillStyle = PALETTE.roofEdge;
  ctx.fillRect(0, FIELD.floorY, FIELD.width, 6);
  ctx.fillStyle = PALETTE.tile;
  for (let i = 0; i < 16; i += 1) {
    ctx.fillRect(i * 80 + 40, FIELD.floorY + 34, 2, FIELD.height - FIELD.floorY - 34);
  }
  ctx.fillRect(0, FIELD.floorY + 34, FIELD.width, 2);

  // String of paper lanterns swaying over the arena.
  ctx.strokeStyle = 'rgba(20,12,34,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 108);
  ctx.quadraticCurveTo(FIELD.width / 2, 158, FIELD.width - 40, 108);
  ctx.stroke();
  for (const lan of LANTERNS) {
    const sway = Math.sin(time * 0.9 + lan.phase) * 7;
    const lx = lan.x + sway;
    const ly = 118 + Math.sin((lan.x / FIELD.width) * Math.PI) * 26 + lan.len;
    ctx.strokeStyle = 'rgba(20,12,34,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lan.x, 118 + Math.sin((lan.x / FIELD.width) * Math.PI) * 26); ctx.lineTo(lx, ly - 16); ctx.stroke();
    ctx.save();
    ctx.shadowColor = PALETTE.lanternGlow;
    ctx.shadowBlur = 26;
    ctx.fillStyle = lan.hue === 0 ? '#ff5a4e' : lan.hue === 1 ? '#ffb13c' : '#ff7a9e';
    ctx.beginPath(); ctx.ellipse(lx, ly, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(120,20,10,0.55)';
    ctx.fillRect(lx - 2, ly - 21, 4, 42);
  }
}

function drawShadow(ctx, f) {
  const h = Math.max(0.25, 1 - (FIELD.floorY - f.y) / 500);
  ctx.fillStyle = `rgba(0,0,0,${0.32 * h})`;
  ctx.beginPath();
  ctx.ellipse(f.x, FIELD.floorY + 12, 46 * h + 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function drawFighter(ctx, f, time) {
  const d = f.def;
  ctx.save();
  drawShadow(ctx, f);
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    // Lying flat, head toward the side they fell from.
    ctx.rotate(-f.facing * Math.PI / 2 * 0.94);
    ctx.translate(0, -14);
  } else if (f.state === 'hit') {
    ctx.rotate(-f.facing * 0.1);
  } else if (f.state === 'attack' && f.attack === 'heavy') {
    ctx.rotate(f.facing * 0.08);
  }
  ctx.scale(f.facing, 1);
  const bob = f.state === 'idle' ? Math.sin(time * 2.4 + f.x) * 2 : 0;
  const bounce = f.state === 'win' ? Math.abs(Math.sin(time * 5)) * -10 : 0;
  ctx.translate(0, bob + bounce);

  const hipY = -52;
  const shoulderY = -96;
  const headY = -122;
  const attacking = f.state === 'attack' && f.attack;
  const atk = attacking ? MOVES[f.attack] : null;
  const progress = attacking ? Math.min(1, f.attackFrame / (atk.startup + 1)) : 0;

  // Legs.
  const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  if (f.state === 'attack' && f.attack === 'heavy') {
    // Sweep kick: front leg stretched forward.
    limb(ctx, 0, hipY, -14, 0, 13, d.dark);
    limb(ctx, 0, hipY, 52 + progress * 26, -26, 13, d.dark);
    ctx.fillStyle = d.light;
    ctx.beginPath(); ctx.arc(56 + progress * 26, -26, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    limb(ctx, 0, hipY, -12 + swing, 0, 13, d.dark);
    limb(ctx, 0, hipY, 12 - swing, 0, 13, d.dark);
  }

  // Torso with sash.
  ctx.fillStyle = d.color;
  rr(ctx, -23, shoulderY - 6, 46, 58, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-23, -66, 46, 9);
  ctx.fillStyle = d.dark;
  ctx.fillRect(-23, -57, 46, 3);

  // Arms.
  if (f.state === 'block') {
    limb(ctx, 0, shoulderY, 26, shoulderY + 6, 11, d.skin);
    limb(ctx, 0, shoulderY, 24, shoulderY - 22, 11, d.skin);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, 20, shoulderY - 30, 8, 44, 4);
    ctx.fill();
  } else if (attacking && f.attack === 'light') {
    // Palm strike: arm snaps forward as the startup ends.
    const reach = 18 + progress * 44;
    limb(ctx, 0, shoulderY, -16, shoulderY + 14, 11, d.skin);
    limb(ctx, 0, shoulderY, reach, shoulderY - 2, 11, d.skin);
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(reach + 6, shoulderY - 2, 8, 0, Math.PI * 2); ctx.fill();
  } else if (attacking && f.attack === 'special') {
    // Both palms forward, flame gathering.
    const glow = 10 + progress * 14 + Math.sin(time * 9) * 3;
    limb(ctx, 0, shoulderY, 30, shoulderY - 4, 11, d.skin);
    limb(ctx, 0, shoulderY, 26, shoulderY + 16, 11, d.skin);
    ctx.save();
    ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffb13c';
    ctx.beginPath(); ctx.arc(44, shoulderY - 2, glow, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (f.state === 'win') {
    limb(ctx, 0, shoulderY, -18, shoulderY + 16, 11, d.skin);
    limb(ctx, 0, shoulderY, 20, shoulderY - 34, 11, d.skin);
  } else {
    // Guard: fists up.
    limb(ctx, 0, shoulderY, 22, shoulderY - 14, 11, d.skin);
    limb(ctx, 0, shoulderY, 16, shoulderY + 18, 11, d.skin);
  }

  // Head, hair, headband with fluttering tails.
  ctx.fillStyle = d.skin;
  ctx.beginPath(); ctx.arc(0, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.dark;
  ctx.beginPath(); ctx.arc(0, headY - 4, 17, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.color;
  ctx.fillRect(-17, headY - 8, 34, 6);
  const flutter = Math.sin(time * 6 + f.x) * 5;
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.moveTo(-14, headY - 6); ctx.lineTo(-30, headY + 2 + flutter); ctx.lineTo(-26, headY + 10 + flutter); ctx.lineTo(-12, headY + 2);
  ctx.closePath(); ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1226';
  ctx.beginPath(); ctx.arc(8, headY - 1, 2.4, 0, Math.PI * 2); ctx.fill();

  // Hit flash.
  if (f.flash > 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -23, shoulderY - 6, 46, 58, 12);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    ctx.save();
    ctx.shadowColor = '#ff9a3c';
    ctx.shadowBlur = 22;
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius + 6);
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(0.5, '#ff9a3c');
    grad.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#2c1206';
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = PALETTE.barBg;
  rr(ctx, x, y, w, h, 5); ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 0) {
    ctx.fillStyle = color;
    if (flip) { rr(ctx, x + w - fw, y, fw, h, 5); ctx.fill(); }
    else { rr(ctx, x, y, fw, h, 5); ctx.fill(); }
  }
  ctx.strokeStyle = 'rgba(245,239,228,0.55)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 5); ctx.stroke();
}

function drawHUD(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = `700 26px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText(`P1 · ${a.def.name}`, 60, 44);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} · P2`, 1220, 44);
  // Health bars.
  bar(ctx, 60, 54, 500, 24, a.hp / a.maxHp, PALETTE.barP1, false);
  bar(ctx, 720, 54, 500, 24, b.hp / b.maxHp, PALETTE.barP2, true);
  // Meter bars.
  bar(ctx, 60, 84, 500, 9, a.meter / 100, PALETTE.gold, false);
  bar(ctx, 720, 84, 500, 9, b.meter / 100, PALETTE.gold, true);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText('METER — H / L for flame', 60, 110);
  ctx.textAlign = 'right';
  ctx.fillText('METER — flame costs 30', 1220, 110);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.wins ? PALETTE.gold : 'rgba(245,239,228,0.25)';
    ctx.beginPath(); ctx.arc(76 + i * 26, 128, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.wins ? PALETTE.gold : 'rgba(245,239,228,0.25)';
    ctx.beginPath(); ctx.arc(1204 - i * 26, 128, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  const secs = Math.max(0, Math.ceil(world.timerFrames / 60));
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath(); ctx.arc(640, 66, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = secs <= 10 ? '#ff6b5e' : 'rgba(245,239,228,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 66, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = secs <= 10 ? '#ff8a7a' : PALETTE.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), 640, 77);
  ctx.restore();
  // Round label.
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${world.round}`, 640, 128);
}

function banner(ctx, main, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color || PALETTE.text;
  ctx.font = `900 92px ${FONT}`;
  ctx.fillText(main, 640, 330);
  if (sub) {
    ctx.shadowBlur = 8;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(sub, 640, 378);
  }
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(12,8,26,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('· A TWO-PLAYER FIGHTING GAME ·', 640, 96);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `900 74px ${FONT}`;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 16;
  ctx.fillText('DUEL OF THE', 640, 176);
  ctx.fillText('TWO LANTERNS', 640, 252);
  ctx.shadowBlur = 0;
  ctx.font = `400 21px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('One keyboard, two fighters, one rooftop. First to two rounds takes the night.', 640, 292);

  // Fighter cards.
  FIGHTERS.forEach((d, i) => {
    const x = 300 + i * 360;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, x, 330, 320, 150, 14); ctx.fill();
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 3;
    rr(ctx, x, 330, 320, 150, 14); ctx.stroke();
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.arc(x + 52, 382, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(d.name, x + 92, 378);
    ctx.font = `400 17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(d.title, x + 92, 404);
    ctx.font = `400 15px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(d.blurb, x + 24, 446);
    ctx.textAlign = 'center';
  });

  // Controls.
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('P1 — A / D move · W jump · S block · F palm · G sweep · H lantern flame', 640, 516);
  ctx.fillText('P2 — ← / → move · ↑ jump · ↓ block · J palm · K sweep · L lantern flame', 640, 542);

  // Start button (pulses gently).
  const pulse = 1 + Math.sin(time * 3) * 0.02;
  ctx.save();
  ctx.translate(640, START_BUTTON.y + START_BUTTON.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.gold;
  rr(ctx, -START_BUTTON.w / 2, -START_BUTTON.h / 2, START_BUTTON.w, START_BUTTON.h, 12);
  ctx.fill();
  ctx.fillStyle = '#241505';
  ctx.font = `900 28px ${FONT}`;
  ctx.fillText('START DUEL', 0, 10);
  ctx.restore();
  ctx.font = `400 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('or press Enter — click also works · R rematch · P pause', 640, 660);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(12,8,26,0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  banner(ctx, 'PAUSED', 'Press P to keep fighting', PALETTE.text);
}

/** Draw one frame in logical 1280x720 coordinates. `screen` is title / play / paused. */
export function drawScene(ctx, world, screen, time) {
  ctx.save();
  const sh = world.shake;
  if (sh > 0) ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  drawBackground(ctx, time);
  drawFighter(ctx, world.fighters[0], time);
  drawFighter(ctx, world.fighters[1], time);
  drawProjectiles(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();

  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, time);
    return;
  }
  drawHUD(ctx, world);
  if (screen === SCREEN_PAUSED) { drawPaused(ctx); return; }

  if (world.phase === PHASE_INTRO) {
    banner(ctx, `ROUND ${world.round}`, 'Get ready…', PALETTE.gold);
  } else if (world.phase === PHASE_ROUND_END) {
    if (world.endKind === 'ko') {
      const w = world.fighters[world.winner];
      banner(ctx, 'K.O.!', `${w.def.name} takes round ${world.round}`, w.def.color);
    } else if (world.endKind === 'timeout') {
      const w = world.fighters[world.winner];
      banner(ctx, 'TIME UP', `${w.def.name} leads and takes round ${world.round}`, w.def.color);
    } else {
      banner(ctx, 'DRAW', 'Nobody takes this round', PALETTE.text);
    }
  } else if (world.phase === PHASE_MATCH_END) {
    const w = world.fighters[world.winner >= 0 ? world.winner : 0];
    ctx.fillStyle = 'rgba(12,8,26,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    banner(ctx, `${w.def.name} WINS!`, 'First to two rounds — press R or click for a rematch', w.def.color);
  }
}
