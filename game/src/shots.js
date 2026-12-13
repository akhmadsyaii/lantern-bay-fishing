// Autopilot and deterministic shot scenes. The autopilot plays the game
// the way a player would — cast, hook on the bite, reel with tension
// control, buy gear between rounds — so the balance test measures the
// game, not a script. Three pilots: good (plays well), sloppy (mashes the
// reel, buys nothing) and no-gear (plays well, buys nothing). A good pilot
// should land the legend on most seeds; a sloppy one should snap its way
// out by round 3 or 4. Shot scenes reuse the same driver, then freeze the
// world mid-moment for the screenshot.

import { SPOTS, FISH, GEAR, TACKLE } from './config.js';
import {
  createWorld, startGame, chooseSpot, beginRound, buyGear, chooseTackle,
  updateWorld, betweenLayout, SCREEN_WIN, SCREEN_LOSE, SCREEN_TITLE,
  SCREEN_BETWEEN, SCREEN_PLAY,
} from './world.js';
import { createFight, keepStocked } from './water.js';

export const SHOT_NAMES = ['title', 'play', 'boss', 'win', 'lose'];

// A minimal input the world can read: one click queue, one key queue, and
// whether the reel is held. The pilot fills it; the world drains it.
function fakeInput() {
  const clicks = [];
  const keys = [];
  return {
    clicks,
    keys,
    reelHeld: false,
    mouseX: 640,
    mouseY: 420,
    consumeClick() { return clicks.shift() ?? null; },
    consumeKey() { return keys.shift() ?? null; },
    wasPressed(action) {
      const i = keys.indexOf(action);
      if (i === -1) return false;
      keys.splice(i, 1);
      return true;
    },
    consumeDigit() {
      const i = keys.findIndex((k) => k === 'Digit1' || k === 'Digit2' || k === 'Digit3');
      if (i === -1) return 0;
      return Number(keys.splice(i, 1)[0].slice(-1));
    },
    clear() { clicks.length = 0; keys.length = 0; },
  };
}

// Where a good cast lands for a spot: deep water far out, shallows closer.
function castPoint(world) {
  if (world.spot.id === 'channel') return { x: 980, y: 430 };
  if (world.spot.id === 'lilies') return { x: 820, y: 420 };
  return { x: 620, y: 400 };
}

// The spot a good pilot picks: deep water when bites are generous, the
// fast shallows when the midday sun slows everything down.
function goodSpotIndex(world) {
  const t = world.round <= 3 || world.round >= 7 ? 'channel' : 'reeds';
  return SPOTS.findIndex((s) => s.id === t);
}

const TACKLE_PREFERENCE = [
  'strong-line', 'sharp-hook', 'steady-hands', 'lucky-bait',
  'big-net', 'long-cast', 'calm-water', 'spare-line',
];

// One pilot step: look at the world, queue at most one click, set reelHeld.
function pilotStep(pilot, world, input) {
  const mode = pilot.mode;
  if (world.screen === SCREEN_TITLE) {
    if (!pilot.started) {
      pilot.started = true;
      input.keys.push('confirm');
    }
    return;
  }
  if (world.screen === SCREEN_BETWEEN) {
    if (pilot.betweenStep === undefined) pilot.betweenStep = 0;
    const layout = betweenLayout();
    if (pilot.betweenStep === 0) {
      const idx = mode === 'sloppy' ? 0 : goodSpotIndex(world);
      const r = layout.spots[idx];
      input.clicks.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, button: 0 });
      pilot.betweenStep = 1;
      return;
    }
    if (pilot.betweenStep === 1 && mode === 'good') {
      // Buy gear, cheapest useful first: reel, then rod, then bait.
      const order = [1, 0, 2];
      for (const gi of order) {
        const g = GEAR[gi];
        const level = world.gear[g.id] + 1;
        if (level <= 3 && world.coins >= g.levels[level].cost) {
          const r = layout.gear[gi];
          input.clicks.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, button: 0 });
          return;
        }
      }
      pilot.betweenStep = 2;
      return;
    }
    if (pilot.betweenStep === 1) {
      pilot.betweenStep = 2;
      return;
    }
    if (pilot.betweenStep === 2) {
      if (mode === 'sloppy') {
        const r = layout.tackle[0];
        input.clicks.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, button: 0 });
      } else {
        let best = 0;
        let bestRank = 99;
        world.tackleOffer.forEach((t, i) => {
          const rank = TACKLE_PREFERENCE.indexOf(t.id);
          if (rank !== -1 && rank < bestRank) { bestRank = rank; best = i; }
        });
        const r = layout.tackle[best];
        input.clicks.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, button: 0 });
      }
      pilot.betweenStep = 3;
      return;
    }
    if (pilot.betweenStep === 3) {
      const r = layout.cont;
      input.clicks.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, button: 0 });
      pilot.betweenStep = undefined;
    }
    return;
  }
  if (world.screen === SCREEN_PLAY) {
    if (world.castState === 'idle') {
      const p = castPoint(world);
      input.clicks.push({ x: p.x, y: p.y, button: 0 });
      input.reelHeld = false;
    } else if (world.castState === 'bite') {
      input.clicks.push({ x: 640, y: 420, button: 0 });
      input.reelHeld = false;
    } else if (world.castState === 'fighting' && world.fight) {
      if (mode === 'sloppy') {
        input.reelHeld = true; // mashes the reel through every run
      } else {
        // Reel only while the fish rests, and ease off near the red.
        input.reelHeld = world.fight.phase === 'rest' && world.tension < 0.72;
      }
    } else {
      input.reelHeld = false;
    }
    return;
  }
  input.reelHeld = false;
}

// Run one whole day headlessly. stopWhen(world) can end the run early
// (used by the shot scenes to freeze a moment). Returns a summary.
export function runAutopilot(seed, mode, difficultyId, stopWhen) {
  const world = createWorld(seed, difficultyId || 'steady');
  const input = fakeInput();
  const pilot = { mode, started: false, betweenStep: undefined };
  const dt = 1 / 60;
  let ticks = 0;
  const maxTicks = 60 * 60 * 30; // 30 simulated minutes at most
  while (ticks < maxTicks) {
    pilotStep(pilot, world, input);
    updateWorld(world, dt, input, null, null);
    ticks++;
    if (stopWhen && stopWhen(world)) break;
    if (world.screen === SCREEN_WIN || world.screen === SCREEN_LOSE) break;
  }
  return {
    world,
    ticks,
    won: world.screen === SCREEN_WIN,
    lost: world.screen === SCREEN_LOSE,
    screen: world.screen,
    rounds: world.round,
    snaps: world.snaps,
    escapes: world.escapes,
    catches: world.catches.length,
    value: world.totalValue,
    weight: Math.round(world.totalWeight * 10) / 10,
    biggestKg: world.stats.biggestKg,
    biggestName: world.stats.biggestName,
    coins: world.coins,
    linesLeft: world.linesLeft,
    stars: world.result ? world.result.stars : 0,
  };
}

// The balance self-test: good / sloppy / no-gear across 8 seeds on Steady.
// Returns plain data the page prints for --dump-dom to read.
export function runSelfTest() {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
  const good = seeds.map((s) => runAutopilot(s, 'good', 'steady'));
  const sloppy = seeds.map((s) => runAutopilot(s, 'sloppy', 'steady'));
  const nogear = seeds.map((s) => runAutopilot(s, 'nogear', 'steady'));
  const summarise = (runs) => ({
    wins: runs.filter((r) => r.won).length,
    losses: runs.filter((r) => r.lost).length,
    lossRounds: runs.filter((r) => r.lost).map((r) => r.rounds),
    snaps: runs.map((r) => r.snaps),
    catches: runs.map((r) => r.catches),
    values: runs.map((r) => r.value),
  });
  return {
    good: summarise(good),
    sloppy: summarise(sloppy),
    nogear: summarise(nogear),
    detail: {
      goodWins: good.filter((r) => r.won).map((r) => ({ seed: r.world.seed, value: r.value, stars: r.stars })),
      sloppyLossRounds: sloppy.filter((r) => r.lost).map((r) => r.rounds),
      nogearLossRounds: nogear.filter((r) => r.lost).map((r) => r.rounds),
    },
  };
}

// ---- deterministic shot scenes ----

// Plausible catch entries for scenes built by hand (not by playing).
function makeLog(rng, n, rounds) {
  const out = [];
  const ids = ['bluegill', 'perch', 'perch', 'catfish', 'pike', 'koi'];
  for (let i = 0; i < n; i++) {
    const id = rng.pick(ids);
    const spec = FISH[id];
    const kg = Math.round((spec.minKg + rng.next() * (spec.maxKg - spec.minKg)) * 10) / 10;
    out.push({
      species: id, name: spec.name, kg,
      value: Math.max(1, Math.round(kg * spec.valuePerKg)),
      round: 1 + Math.floor(rng.next() * rounds),
    });
  }
  return out;
}

function applyLog(world, entries) {
  world.catches = entries;
  world.totalValue = entries.reduce((s, e) => s + e.value, 0);
  world.totalWeight = Math.round(entries.reduce((s, e) => s + e.kg, 0) * 10) / 10;
  world.coins = world.totalValue;
  world.stats.landed = entries.length;
  let best = 0;
  let bestName = '';
  for (const e of entries) {
    if (e.kg > best) { best = e.kg; bestName = e.name; }
  }
  world.stats.biggestKg = best;
  world.stats.biggestName = bestName;
}

// Build one frozen scene for a screenshot. Every scene is deterministic
// for its seed: the same seed paints the same frame.
export function buildShotScene(shot, seed) {
  if (shot === 'title') {
    const world = createWorld(seed, 'steady');
    world.selectedDifficulty = 'steady';
    return world;
  }

  if (shot === 'play') {
    // A real mid-fight moment from a good pilot, round 4-6 if it gets
    // there; otherwise a hand-built scene with the same shape.
    const run = runAutopilot(seed, 'good', 'steady', (w) => (
      w.screen === SCREEN_PLAY && w.round >= 4 && w.castState === 'fighting'
      && w.fight && w.catches.length >= 4
    ));
    if (run.world.screen === SCREEN_PLAY && run.world.castState === 'fighting') {
      // Stage the meter near the red so the fight reads in one still frame.
      run.world.tension = Math.max(run.world.tension, 0.55);
      return run.world;
    }
    const world = createWorld(seed, 'steady');
    startGame(world);
    chooseSpot(world, 1);
    world.round = 5;
    world.screen = SCREEN_PLAY;
    world.roundTimeLeft = 24;
    world.spot = SPOTS[1];
    world.coins = 86;
    applyLog(world, makeLog(world.rng, 6, 5));
    keepStocked(world, world.rng);
    world.castState = 'fighting';
    world.tension = 0.55;
    world.fight = createFight(world.rng, 'perch', world.difficulty, 0.6, 1);
    world.fight.x = 820;
    world.fight.y = 380;
    world.fight.phase = 'rest';
    world.bobber = { x: 820, y: 380 };
    return world;
  }

  if (shot === 'boss') {
    const run = runAutopilot(seed, 'good', 'steady', (w) => (
      w.screen === SCREEN_PLAY && w.round === 10 && w.castState === 'fighting'
      && w.fight && w.fight.species === 'legend' && w.fight.stamina < 60
    ));
    if (run.world.screen === SCREEN_PLAY && run.world.fight) {
      // Stage the meter near the red so the climax reads in one still frame.
      run.world.tension = 0.82;
      return run.world;
    }
    const world = createWorld(seed, 'steady');
    startGame(world);
    world.round = 10;
    world.screen = SCREEN_PLAY;
    world.roundTimeLeft = 48;
    world.spot = SPOTS[1];
    world.coins = 240;
    world.linesLeft = 2;
    world.snaps = 1;
    applyLog(world, makeLog(world.rng, 12, 9));
    keepStocked(world, world.rng);
    world.castState = 'fighting';
    world.tension = 0.82;
    world.fight = createFight(world.rng, 'legend', world.difficulty, 0.8, 2);
    world.fight.x = 700;
    world.fight.y = 400;
    world.fight.stamina = 45;
    world.fight.phase = 'run';
    world.bobber = { x: 700, y: 400 };
    // Minnows the surge stirred up, darting across the line.
    for (let i = 0; i < 3; i++) {
      world.swimmers.push({
        species: 'bluegill', x: 560 + i * 140, y: 430 + (i % 2) * 40,
        depth: 0.3, dir: i % 2 === 0 ? 1 : -1, speed: 90, phase: 0,
        wander: 1, jump: 0, ttl: 30,
      });
    }
    return world;
  }

  if (shot === 'win') {
    // Find a seed that actually wins, starting from the requested one.
    for (let s = seed; s < seed + 20; s++) {
      const run = runAutopilot(s, 'good', 'steady');
      if (run.won) return run.world;
    }
    // Fallback: a hand-built win (used only if the balance is off).
    const world = createWorld(seed, 'steady');
    startGame(world);
    world.round = 10;
    applyLog(world, makeLog(world.rng, 14, 10));
    world.totalValue = Math.max(world.totalValue, 640);
    world.catches.push({ species: 'legend', name: 'The Old Lanternfish', kg: 18.4, value: 736, round: 10 });
    world.totalValue += 736;
    world.totalWeight = Math.round((world.totalWeight + 18.4) * 10) / 10;
    world.stats.biggestKg = 18.4;
    world.stats.biggestName = 'The Old Lanternfish';
    world.result = {
      win: true, stars: 3, reason: 'The legend is in the net.',
      totalValue: world.totalValue, totalWeight: world.totalWeight,
      catches: world.catches.length, biggestKg: 18.4,
      biggestName: 'The Old Lanternfish', rounds: 10, snaps: 0,
    };
    world.screen = SCREEN_WIN;
    return world;
  }

  if (shot === 'lose') {
    const run = runAutopilot(seed, 'sloppy', 'steady');
    if (run.lost) return run.world;
    const world = createWorld(seed, 'steady');
    startGame(world);
    world.round = 3;
    applyLog(world, makeLog(world.rng, 3, 3));
    world.snaps = 3;
    world.linesLeft = 0;
    world.result = {
      win: false, stars: 0, reason: 'Three lines snapped — the day is over.',
      totalValue: world.totalValue, totalWeight: world.totalWeight,
      catches: world.catches.length, biggestKg: world.stats.biggestKg,
      biggestName: world.stats.biggestName, rounds: 3, snaps: 3,
    };
    world.screen = SCREEN_LOSE;
    return world;
  }

  return createWorld(seed, 'steady');
}
