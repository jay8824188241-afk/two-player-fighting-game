// Keyboard (two players on one keyboard) and mouse input.
// Held keys steer; edge presses (jump, attacks, confirm, restart) are queued
// as one-shot flags and taken once by the loop, so a press between frames is
// never lost and never counted twice. Clicking the on-screen Start / Rematch
// button does the same as pressing Enter.

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_PAUSE = 4;

const P1 = {
  left: new Set(['KeyA']), right: new Set(['KeyD']),
  jump: new Set(['KeyW']), block: new Set(['KeyS']),
  light: new Set(['KeyF']), heavy: new Set(['KeyG']), special: new Set(['KeyH']),
};
const P2 = {
  left: new Set(['ArrowLeft']), right: new Set(['ArrowRight']),
  jump: new Set(['ArrowUp']), block: new Set(['ArrowDown']),
  light: new Set(['KeyJ']), heavy: new Set(['KeyK']), special: new Set(['KeyL']),
};
const CONFIRM = new Set(['Enter', 'Space', 'NumpadEnter']);
const RESTART = new Set(['KeyR']);
const PAUSE = new Set(['KeyP', 'Escape']);

function emptyPad() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
}

function emptyEdges() {
  return { jump: false, light: false, heavy: false, special: false };
}

export function createInput(canvas) {
  const pads = [emptyPad(), emptyPad()];
  // One-shot presses queued on keydown: a tap shorter than one frame is
  // still delivered to the next simulation step, never lost.
  const edges = [emptyEdges(), emptyEdges()];
  let actions = 0;
  let click = null; // {x, y} in CSS pixels, taken once by the loop

  function padFor(code) {
    for (let i = 0; i < 2; i += 1) {
      const map = i === 0 ? P1 : P2;
      for (const key of Object.keys(map)) {
        if (map[key].has(code)) return { index: i, pad: pads[i], field: key };
      }
    }
    return null;
  }

  window.addEventListener('keydown', (event) => {
    const hit = padFor(event.code);
    if (hit) {
      if (event.repeat) { event.preventDefault(); return; }
      hit.pad[hit.field] = true;
      if (hit.field === 'jump' || hit.field === 'light' || hit.field === 'heavy' || hit.field === 'special') {
        edges[hit.index][hit.field] = true;
      }
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const hit = padFor(event.code);
    if (hit) hit.pad[hit.field] = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    pads[0] = emptyPad();
    pads[1] = emptyPad();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top, w: rect.width, h: rect.height };
    actions |= ACTION_CONFIRM;
  });

  return {
    pads,
    /** -1 left, 1 right, 0 neither/both, for player index 0 or 1. */
    move(index) {
      const p = pads[index];
      return (p.right ? 1 : 0) - (p.left ? 1 : 0);
    },
    /** Queued one-shot presses (jump / attacks) since the last call. */
    takeEdges() {
      // Copy the queued flags out first: the returned array must keep the
      // old objects while the live queue is reset to fresh ones.
      const taken = [edges[0], edges[1]];
      edges[0] = emptyEdges();
      edges[1] = emptyEdges();
      return taken;
    },
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click since the last call, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
