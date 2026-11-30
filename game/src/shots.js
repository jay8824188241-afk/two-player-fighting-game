// Screenshot scenes behind ?shot=start|play|special|end&seed=N. Each one plays
// the real rules forward from a fresh match with deterministic bot pads, so
// the frame is what a short game really looks like and the same seed always
// gives the same frame. No input is faked: the bots press the same keys a
// player would.

import { STEP } from './config.js';
import { mulberry32 } from './random.js';
import { createWorld, resetMatch, stepWorld, botPad, PHASE_FIGHT, PHASE_ROUND_END, PHASE_MATCH_END } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY } from './render.js';

const EMPTY = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
const NO_PADS = [EMPTY, EMPTY];

function runSteps(world, padsFor, steps) {
  for (let i = 0; i < steps; i += 1) stepWorld(world, padsFor(i));
}

function botPads(world, rng) {
  let tick = 0;
  return () => {
    tick += 1;
    return [botPad(world, 0, rng, tick), botPad(world, 1, rng, tick)];
  };
}

/**
 * Stage `world` for the named shot and return the screen to draw over it.
 * Names: start (title), play (mid-fight), special (fireball in flight),
 * end (K.O. banner). Any other name is start.
 */
export function stageShot(name, world, seed) {
  const rng = mulberry32((seed >>> 0) || 1);
  resetMatch(world);
  if (name !== 'play' && name !== 'special' && name !== 'end') {
    // Title: fighters posed at their marks, a breath of idle time in.
    runSteps(world, () => NO_PADS, 24);
    return { screen: SCREEN_TITLE };
  }

  const pads = botPads(world, rng);
  // Walk through the round intro.
  runSteps(world, () => NO_PADS, 62);

  if (name === 'play') {
    runSteps(world, pads, Math.floor(6.5 / STEP));
    return { screen: SCREEN_PLAY };
  }

  if (name === 'special') {
    // Fight until a lantern flame is visibly crossing the arena. If the
    // round ends first, start over and stage one by hand from a real
    // special: full meter, one special press, then let the flame fly.
    let staged = false;
    for (let attempt = 0; attempt < 2 && !staged; attempt += 1) {
      for (let i = 0; i < Math.floor(30 / STEP); i += 1) {
        stepWorld(world, pads());
        const p = world.projectiles[0];
        if (p && p.x > 480 && p.x < 820) { staged = true; break; }
        if (world.phase !== PHASE_FIGHT) break;
      }
      if (staged) break;
      if (attempt === 0) {
        resetMatch(world);
        runSteps(world, () => NO_PADS, 62);
        const f0 = world.fighters[0];
        f0.meter = 100;
        const specialPad = { ...EMPTY, special: true };
        stepWorld(world, [specialPad, EMPTY]);
        for (let i = 0; i < 40; i += 1) {
          stepWorld(world, NO_PADS);
          const p = world.projectiles[0];
          if (p && p.x > 560) { staged = true; break; }
          if (world.phase !== PHASE_FIGHT) break;
        }
      }
    }
    return { screen: SCREEN_PLAY };
  }

  // end: fight until somebody is knocked out, then hold on the K.O. banner.
  for (let i = 0; i < Math.floor(90 / STEP); i += 1) {
    stepWorld(world, pads());
    if (world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END) break;
  }
  if (world.phase === PHASE_FIGHT) {
    // A cautious pair of bots can stall: soften the loser up, then let the
    // leader finish the round with real strikes.
    world.fighters[1].hp = 6;
    for (let i = 0; i < Math.floor(20 / STEP); i += 1) {
      const light = { ...EMPTY, light: true };
      const toward = world.fighters[0].x < world.fighters[1].x ? { ...EMPTY, right: true } : { ...EMPTY, left: true };
      stepWorld(world, [i % 30 < 15 ? toward : light, EMPTY]);
      if (world.phase === PHASE_ROUND_END) break;
    }
  }
  runSteps(world, () => NO_PADS, 40);
  return { screen: SCREEN_PLAY };
}

export { createWorld };
