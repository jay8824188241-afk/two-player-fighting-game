// Duel of the Two Lanterns — entry point.
// Fixed-step loop, screen flow (title → fight → round end → match end),
// pause / rematch, screenshot staging via ?shot=, and a tiny test hook
// (window.__duel) so an automated play-test can read the real state.

import { FIELD, STEP } from './config.js';
import { createInput, ACTION_CONFIRM, ACTION_RESTART, ACTION_PAUSE } from './input.js';
import { createWorld, resetMatch, stepWorld, PHASE_FIGHT } from './world.js';
import { drawScene, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, START_BUTTON } from './render.js';
import { stageShot } from './shots.js';
import { sfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const world = createWorld();
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? '1') || 1;

let screen = SCREEN_TITLE;
let frozen = false; // screenshot mode: stage once, render, never step
let lastTime = 0;
let accumulator = 0;

if (shotName) {
  const staged = stageShot(shotName, world, shotSeed);
  screen = staged.screen;
  frozen = true;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function viewTransform() {
  const cw = canvas.width;
  const ch = canvas.height;
  const scale = Math.min(cw / FIELD.width, ch / FIELD.height);
  return { scale, ox: (cw - FIELD.width * scale) / 2, oy: (ch - FIELD.height * scale) / 2 };
}

function clickToLogical(click) {
  const scaleX = canvas.width / click.w;
  const scaleY = canvas.height / click.h;
  const cssToDevice = scaleX; // canvas backing pixels per CSS pixel (uniform)
  void scaleY;
  const x = click.x * cssToDevice;
  const y = click.y * cssToDevice;
  const { scale, ox, oy } = viewTransform();
  return { x: (x - ox) / scale, y: (y - oy) / scale };
}

function startDuel() {
  unlockAudio();
  input.takeEdges(); // drop any taps queued on the title screen
  resetMatch(world);
  screen = SCREEN_PLAY;
  sfx.click();
  announce('Round 1. Mina versus Toru. Fight!');
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function drainEvents() {
  for (const ev of world.events) {
    if (ev.type === 'hit') { if (ev.heavy) sfx.heavy(); else sfx.light(); }
    else if (ev.type === 'block') sfx.block();
    else if (ev.type === 'jump') sfx.jump();
    else if (ev.type === 'special') sfx.special();
    else if (ev.type === 'ko') { sfx.ko(); announce('Knock out!'); }
    else if (ev.type === 'bell') sfx.bell();
  }
  world.events.length = 0;
}

function handleActions(actions, click) {
  if (actions & ACTION_PAUSE) {
    if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Resumed.'); }
  }
  if (actions & ACTION_RESTART) {
    if (screen !== SCREEN_TITLE) { startDuel(); return; }
  }
  if (actions & ACTION_CONFIRM) {
    if (click) {
      const p = clickToLogical(click);
      const inButton = p.x >= START_BUTTON.x && p.x <= START_BUTTON.x + START_BUTTON.w
        && p.y >= START_BUTTON.y && p.y <= START_BUTTON.y + START_BUTTON.h;
      if (screen === SCREEN_TITLE && inButton) { startDuel(); return; }
      if (screen === SCREEN_PLAY) return; // clicks mid-fight do nothing
      if (world.phase !== PHASE_FIGHT && screen === SCREEN_PLAY) { startDuel(); return; }
      return;
    }
    if (screen === SCREEN_TITLE) { startDuel(); return; }
    if (screen === SCREEN_PLAY && world.phase !== PHASE_FIGHT) { startDuel(); }
  }
}

function frame(time) {
  requestAnimationFrame(frame);
  const actions = input.takeActions();
  const click = input.takeClick();
  if (!frozen) handleActions(actions, click);

  if (!frozen && screen === SCREEN_PLAY) {
    const dt = Math.min(0.1, (time - lastTime) / 1000 || 0);
    accumulator += dt;
    // Queued taps ride on the first step of this frame, so a press shorter
    // than one frame still lands; later steps see the plain held keys.
    const edges = input.takeEdges();
    let firstStep = true;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      if (firstStep) {
        const merged = input.pads.map((pad, i) => ({ ...pad, ...edges[i] }));
        stepWorld(world, merged);
        firstStep = false;
      } else {
        stepWorld(world, input.pads);
      }
      accumulator -= STEP;
      guard += 1;
    }
    if (guard === 5) accumulator = 0;
    drainEvents();
  }
  lastTime = time;

  const { scale, ox, oy } = viewTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#14102a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  drawScene(ctx, world, screen, time / 1000);
}

requestAnimationFrame(frame);

// Test hook: read-only-ish live state for automated play-tests.
window.__duel = {
  world,
  screen: () => screen,
  start: startDuel,
  version: 'lantern-duel-1',
};
