// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between title, between-rounds, play, paused, win and lose screens.
//
// ?seed=N fixes the day's random rolls. ?shot=title|play|boss|win|lose
// (with &seed=N) stages that scene instead of running the loop, paints it
// and sets window.__shotReady for a screenshot. ?selftest=1 runs the
// autopilot balance test and prints the results into the page.

import { GAME } from './config.js';
import { createRandom } from './random.js';
import { createWorld, updateWorld, SCREEN_TITLE } from './world.js';
import { createInput } from './input.js';
import { createSfx } from './audio.js';
import { createMusic } from './music.js';
import { createParticles } from './particles.js';
import { createRenderer } from './render.js';
import { runAutopilot, runSelfTest, buildShotScene } from './shots.js';

const MAX_FRAME = 0.25;
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = GAME.width;
canvas.height = GAME.height;
const statusEl = document.getElementById('status');

const sfx = createSfx();
const music = createMusic();
const particles = createParticles();
const renderer = createRenderer(canvas, statusEl);

// Hooks for the self-test page and for anyone driving the game from the
// console: the world, the autopilot and the shot builder.
window.__fishinggame = { runAutopilot, runSelfTest, buildShotScene };

if (selftest) {
  const result = runSelfTest();
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = JSON.stringify(result, null, 2);
  document.body.appendChild(pre);
  document.title = 'SELFTEST DONE';
  window.__selftest = result;
} else if (shot) {
  const world = buildShotScene(shot, seed);
  if (world.time === 0) world.time = 10;
  window.__fishinggame.world = world;
  // Paint twice so waves, ripples and the first particles all settle.
  renderer.draw(world);
  world.time += 0.4;
  renderer.draw(world);
  window.__shotReady = true;
  document.title = `SHOT ${shot.toUpperCase()} READY`;
} else {
  const world = createWorld(seed, 'steady');
  window.__fishinggame.world = world;
  const input = createInput(canvas);
  let musicStarted = false;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      updateWorld(world, STEP, input, sfx, particles);
      acc -= STEP;
    }
    if (!musicStarted && world.screen !== SCREEN_TITLE) {
      musicStarted = true;
      music.start(0);
      sfx.unlock();
    }
    if (musicStarted) {
      music.setTimeOfDay((world.round - 1) / (GAME.rounds - 1));
    }
    renderer.draw(world);
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') {
      const muted = sfx.toggleMute();
      world.muted = muted;
      world.message = muted ? 'Sound off.' : 'Sound on.';
      world.messageT = 1.5;
    }
  });

  requestAnimationFrame(frame);
}
