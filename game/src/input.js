// Input: keyboard, mouse and touch, reduced to three questions the game
// asks every frame — where is the pointer, was something clicked, was a key
// pressed. Clicks and key presses queue up and are consumed once, so a fast
// click never falls between frames. Holding is tracked separately for the
// reel (hold mouse or Space to reel in).

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  Space: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas) {
  const state = {
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    clicks: [],
    keys: [],
    held: new Set(),
  };

  function pointerFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 720;
    return { x, y };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = pointerFromEvent(e);
    state.mouseX = p.x;
    state.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = pointerFromEvent(e);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseDown = true;
    state.clicks.push({ x: p.x, y: p.y, button: e.button });
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const p = pointerFromEvent(t);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseDown = true;
    state.clicks.push({ x: p.x, y: p.y, button: 0 });
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    state.mouseDown = false;
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    state.held.add(e.code);
    const action = KEY_ACTIONS[e.code];
    if (action) {
      state.keys.push(action);
      e.preventDefault();
    } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
      state.keys.push(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    state.held.delete(e.code);
  });
  window.addEventListener('blur', () => {
    state.held.clear();
    state.mouseDown = false;
  });

  return {
    get mouseX() { return state.mouseX; },
    get mouseY() { return state.mouseY; },
    get mouseDown() { return state.mouseDown; },
    // Is the reel held right now (mouse button or Space)?
    get reelHeld() {
      return state.mouseDown || state.held.has('Space');
    },
    // Take the oldest unconsumed click, or null.
    consumeClick() {
      return state.clicks.shift() ?? null;
    },
    // Take the oldest unconsumed key action, or null.
    consumeKey() {
      return state.keys.shift() ?? null;
    },
    // True once if this action key was pressed since the last frame.
    wasPressed(action) {
      const i = state.keys.indexOf(action);
      if (i === -1) return false;
      state.keys.splice(i, 1);
      return true;
    },
    // True once if a number key (1/2/3) was pressed; returns the digit.
    consumeDigit() {
      const i = state.keys.findIndex((k) => k === 'Digit1' || k === 'Digit2' || k === 'Digit3');
      if (i === -1) return 0;
      return Number(state.keys.splice(i, 1)[0].slice(-1));
    },
    // Drop everything queued (used on screen changes so a stale click
    // cannot cast the instant a round begins).
    clear() {
      state.clicks.length = 0;
      state.keys.length = 0;
    },
  };
}
