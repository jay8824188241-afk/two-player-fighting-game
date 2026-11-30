// The fight simulation: two fighters, fixed 1/60 s steps, no rendering here.
// A round is best of three; a round ends by K.O. or by the 60 s timer.
// Moves are data in config.js: light is fast and short, heavy is slow and
// long, the lantern fireball costs meter and flies across the arena.

import {
  FIELD, STEP, ROUND_TIME, ROUNDS_TO_WIN, GRAVITY, JUMP_SPEED,
  MOVES, PROJECTILE, FIGHTERS,
} from './config.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const BODY_HALF = 26;
const BODY_HEIGHT = 118;
const SEPARATION = 54;

function makeFighter(def, x, facing) {
  return {
    def, x, y: FIELD.floorY, vx: 0, vy: 0, facing,
    hp: def.hp, maxHp: def.hp, meter: 0,
    state: 'idle', stateT: 0, attack: null, attackFrame: 0, hasHit: false,
    onGround: true, wins: 0, flash: 0, walkPhase: 0, buffer: null, bufferT: 0,
    prev: { jump: false, light: false, heavy: false, special: false },
  };
}

export function createWorld() {
  const world = {
    fighters: [
      makeFighter(FIGHTERS[0], 380, 1),
      makeFighter(FIGHTERS[1], 900, -1),
    ],
    projectiles: [],
    particles: [],
    phase: PHASE_INTRO,
    phaseT: 0,
    round: 1,
    timerFrames: ROUND_TIME * 60,
    winner: -1, // fighter index, or -1 for a drawn round
    endKind: null, // 'ko' | 'timeout' | 'draw' — how the round just ended
    hitstop: 0,
    shake: 0,
    events: [],
    time: 0,
  };
  return world;
}

export function resetPositions(world) {
  const [a, b] = world.fighters;
  a.x = 380; b.x = 900;
  for (const f of world.fighters) {
    f.y = FIELD.floorY; f.vx = 0; f.vy = 0;
    f.hp = f.def.hp; f.meter = Math.min(f.meter, 100);
    f.state = 'idle'; f.stateT = 0; f.attack = null; f.hasHit = false;
    f.onGround = true; f.flash = 0;
  }
  a.facing = 1; b.facing = -1;
  world.projectiles.length = 0;
  world.timerFrames = ROUND_TIME * 60;
  world.winner = -1;
  world.endKind = null;
}

export function resetMatch(world) {
  for (const f of world.fighters) { f.wins = 0; f.meter = 0; }
  world.round = 1;
  resetPositions(world);
  world.phase = PHASE_INTRO;
  world.phaseT = 0;
}

function spawnParticles(world, x, y, count, color, speed, kind) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.35 + Math.random() * 0.3, maxLife: 0.6, color, size: 3 + Math.random() * 4, kind,
    });
  }
  if (world.particles.length > 240) world.particles.splice(0, world.particles.length - 240);
}

function applyHit(world, attacker, defender, move, isProjectile) {
  const dmg = Math.round(move.damage * attacker.def.damageMul);
  const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - 1);
    defender.vx = attacker.facing * 90;
    defender.meter = Math.min(100, defender.meter + 2);
    attacker.meter = Math.min(100, attacker.meter + 2);
    world.events.push({ type: 'block' });
    spawnParticles(world, defender.x - attacker.facing * 30, defender.y - 70, 6, '#ffd76a', 160, 'spark');
    return;
  }
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.attack = null;
  defender.vx = attacker.facing * move.knockback;
  defender.vy = isProjectile ? 0 : -60;
  defender.flash = 6;
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + 3);
  world.hitstop = move === MOVES.heavy ? 5 : 3;
  world.shake = move === MOVES.heavy ? 7 : 4;
  world.events.push({ type: 'hit', heavy: move === MOVES.heavy });
  spawnParticles(world, defender.x - attacker.facing * 24, defender.y - 72, move === MOVES.heavy ? 16 : 10, '#ffe9a8', 320, 'spark');
  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateT = 0;
    world.events.push({ type: 'ko' });
    spawnParticles(world, defender.x, defender.y - 60, 26, attacker.def.color, 380, 'spark');
    endRound(world, attacker);
  }
}

function endRound(world, winnerFighter) {
  const index = world.fighters.indexOf(winnerFighter);
  world.winner = index;
  world.endKind = 'ko';
  if (index >= 0) world.fighters[index].wins += 1;
  world.phase = PHASE_ROUND_END;
  world.phaseT = 0;
  world.projectiles.length = 0;
}

function endRoundTimeout(world) {
  const [a, b] = world.fighters;
  world.projectiles.length = 0;
  if (a.hp === b.hp) {
    world.winner = -1;
    world.endKind = 'draw';
  } else {
    world.endKind = 'timeout';
    const winner = a.hp > b.hp ? a : b;
    world.winner = world.fighters.indexOf(winner);
    winner.wins += 1;
    winner.state = 'win';
    winner.stateT = 0;
  }
  for (const f of world.fighters) {
    if (f.state !== 'ko' && f.state !== 'win') { f.state = 'idle'; f.stateT = 0; }
  }
  world.phase = PHASE_ROUND_END;
  world.phaseT = 0;
}

function startAttack(f, key) {
  const move = MOVES[key];
  if (key === 'special' && f.meter < move.cost) return false;
  if (key === 'special') f.meter -= move.cost;
  f.state = 'attack';
  f.stateT = 0;
  f.attack = key;
  f.attackFrame = 0;
  f.hasHit = false;
  f.vx = 0;
  return true;
}

function updateFighter(world, f, foe, held) {
  const prev = f.prev;
  // Rising edges first — then remember this frame's held keys.
  const jumpEdge = held.jump && !prev.jump;
  const lightEdge = held.light && !prev.light;
  const heavyEdge = held.heavy && !prev.heavy;
  const specialEdge = held.special && !prev.special;
  prev.jump = held.jump; prev.light = held.light; prev.heavy = held.heavy; prev.special = held.special;

  f.stateT += 1;
  if (f.flash > 0) f.flash -= 1;

  if (f.state === 'ko') {
    f.vx *= 0.85;
    f.x += f.vx * STEP;
    return;
  }
  if (f.state === 'win') {
    f.vx = 0;
    return;
  }
  if (f.state === 'hit') {
    // Input buffering: an attack pressed during hitstun is remembered
    // briefly and comes out the moment the fighter recovers.
    if (lightEdge) { f.buffer = 'light'; f.bufferT = 24; }
    else if (heavyEdge) { f.buffer = 'heavy'; f.bufferT = 24; }
    else if (specialEdge) { f.buffer = 'special'; f.bufferT = 24; }
    f.x += f.vx * STEP;
    f.vx *= 0.86;
    if (f.stateT >= (f.hitstun ?? 14)) {
      f.state = 'idle'; f.stateT = 0; f.vx = 0;
    }
    return;
  }

  // Face the foe whenever free to act.
  if (f.state !== 'attack') f.facing = foe.x >= f.x ? 1 : -1;

  if (f.state === 'attack') {
    const move = MOVES[f.attack];
    f.attackFrame += 1;
    const total = move.startup + move.active + move.recovery;
    // Small forward step as the strike comes out.
    if (f.attackFrame <= move.startup) f.vx = f.facing * 46;
    else f.vx = 0;
    f.x += f.vx * STEP;
    // Spawn the fireball the moment the special becomes active.
    if (f.attack === 'special' && f.attackFrame === move.startup + 1 && !f.hasHit) {
      f.hasHit = true; // one fireball per special
      world.projectiles.push({
        x: f.x + f.facing * 44, y: f.y - 76, vx: f.facing * PROJECTILE.speed,
        owner: world.fighters.indexOf(f), life: PROJECTILE.life, radius: PROJECTILE.radius,
      });
      world.events.push({ type: 'special' });
      spawnParticles(world, f.x + f.facing * 44, f.y - 76, 8, '#ff9a3c', 200, 'flame');
    }
    // Strike frames: the hitbox lives in front of the attacker.
    if (f.attack !== 'special' && !f.hasHit
      && f.attackFrame > move.startup && f.attackFrame <= move.startup + move.active) {
      const reach = move.range + BODY_HALF;
      const dx = (foe.x - f.x) * f.facing;
      const dy = Math.abs(foe.y - f.y);
      if (dx > -10 && dx < reach && dy < 110 && foe.state !== 'ko') {
        f.hasHit = true;
        foe.hitstun = move.hitstun;
        applyHit(world, f, foe, move, false);
      }
    }
    if (f.attackFrame >= total) {
      f.state = 'idle'; f.stateT = 0; f.attack = null; f.vx = 0;
    }
    return;
  }

  // Free to act: walk, jump, block, or start an attack.
  const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  const wantBlock = held.block && f.onGround;
  if (wantBlock) {
    f.state = 'block';
    f.vx = 0;
  } else if (dir !== 0) {
    f.state = 'walk';
    f.vx = dir * f.def.walkSpeed;
    f.walkPhase += STEP * 11;
  } else {
    f.state = 'idle';
    f.vx = 0;
  }
  if (jumpEdge && f.onGround) {
    f.vy = -JUMP_SPEED;
    f.onGround = false;
    f.state = 'jump';
    world.events.push({ type: 'jump' });
    spawnParticles(world, f.x, f.y, 5, '#cbb8e8', 90, 'dust');
  }
  if (f.onGround) {
    if (f.bufferT > 0) {
      f.bufferT -= 1;
      const buffered = f.buffer;
      f.buffer = null;
      if (buffered && startAttack(f, buffered)) { f.bufferT = 0; return; }
    }
    if (lightEdge) startAttack(f, 'light');
    else if (heavyEdge) startAttack(f, 'heavy');
    else if (specialEdge) startAttack(f, 'special');
  }
}

function applyPhysics(f) {
  if (!f.onGround) {
    f.vy += GRAVITY * STEP;
    f.y += f.vy * STEP;
    if (f.y >= FIELD.floorY) {
      f.y = FIELD.floorY; f.vy = 0; f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }
  f.x += f.vx * STEP;
  if (f.x < FIELD.left) f.x = FIELD.left;
  if (f.x > FIELD.right) f.x = FIELD.right;
}

function updateProjectiles(world) {
  const [a, b] = world.fighters;
  for (let i = world.projectiles.length - 1; i >= 0; i -= 1) {
    const p = world.projectiles[i];
    p.x += p.vx * STEP;
    p.life -= STEP;
    const foe = world.fighters[1 - p.owner];
    const dx = Math.abs(foe.x - p.x);
    const dy = Math.abs((foe.y - 62) - p.y);
    if (foe.state !== 'ko' && dx < p.radius + BODY_HALF && dy < 90) {
      applyHit(world, world.fighters[p.owner], foe, MOVES.special, true);
      world.projectiles.splice(i, 1);
      continue;
    }
    if (p.life <= 0 || p.x < FIELD.left - 40 || p.x > FIELD.right + 40) {
      spawnParticles(world, p.x, p.y, 5, '#ff9a3c', 140, 'flame');
      world.projectiles.splice(i, 1);
    }
  }
  void a; void b;
}

function updateParticles(world) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= STEP;
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.vy += 500 * STEP;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
}

/** One fixed step. `held` is [pad0, pad1] of held-key objects from input.js. */
export function stepWorld(world, held) {
  world.time += STEP;
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return;
  }
  if (world.shake > 0) world.shake -= 1;
  world.phaseT += 1;

  if (world.phase === PHASE_INTRO) {
    if (world.phaseT >= 60) {
      world.phase = PHASE_FIGHT;
      world.phaseT = 0;
      world.events.push({ type: 'bell' });
    }
    return;
  }
  if (world.phase === PHASE_ROUND_END) {
    updateParticles(world);
    if (world.phaseT >= 150) {
      const leader = world.fighters.find((f) => f.wins >= ROUNDS_TO_WIN);
      if (leader) {
        world.phase = PHASE_MATCH_END;
        world.phaseT = 0;
        leader.state = 'win';
        leader.stateT = 0;
      } else {
        world.round += 1;
        resetPositions(world);
        world.phase = PHASE_INTRO;
        world.phaseT = 0;
      }
    }
    return;
  }
  if (world.phase === PHASE_MATCH_END) {
    updateParticles(world);
    return;
  }

  // PHASE_FIGHT
  if (world.timerFrames > 0) world.timerFrames -= 1;
  updateFighter(world, world.fighters[0], world.fighters[1], held[0]);
  updateFighter(world, world.fighters[1], world.fighters[0], held[1]);
  // Fighters cannot walk through each other.
  const [a, b] = world.fighters;
  const gap = b.x - a.x;
  if (Math.abs(gap) < SEPARATION && Math.abs(a.y - b.y) < 120) {
    const push = (SEPARATION - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
  }
  applyPhysics(a);
  applyPhysics(b);
  updateProjectiles(world);
  updateParticles(world);
  if (world.phase === PHASE_FIGHT && world.timerFrames <= 0) endRoundTimeout(world);
}

/** Body box for rendering / hit tests: {x (centre), top, w, h}. */
export function fighterBody(f) {
  return { x: f.x, top: f.y - BODY_HEIGHT, w: BODY_HALF * 2, h: BODY_HEIGHT };
}

/** A simple deterministic bot pad for screenshot staging and demo play. */
export function botPad(world, index, rng, tick) {
  const me = world.fighters[index];
  const foe = world.fighters[1 - index];
  const pad = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
  if (me.state === 'ko' || me.state === 'hit' || world.phase !== PHASE_FIGHT) return pad;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const decision = Math.floor(tick / 14) % 2 === 0 ? index : 1 - index;
  void decision;
  if (foe.state === 'attack' && dist < 150 && rng() < 0.5) { pad.block = true; return pad; }
  if (dist > MOVES.light.range + 20) {
    pad[toward] = true;
    if (me.meter >= MOVES.special.cost && dist > 260 && rng() < 0.25) pad.special = true;
    if (rng() < 0.03) pad.jump = true;
  } else if (dist > MOVES.heavy.range - 10) {
    pad[toward] = true;
    if (rng() < 0.35) pad.heavy = true;
  } else {
    const roll = rng();
    if (roll < 0.45) pad.light = true;
    else if (roll < 0.62) pad.heavy = true;
    else if (roll < 0.7 && me.meter >= MOVES.special.cost) pad.special = true;
    else if (roll < 0.76) pad[toward === 'right' ? 'left' : 'right'] = true;
  }
  return pad;
}
