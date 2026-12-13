// The simulation: one day of fishing, ten rounds, three lines. This file
// owns the rules and nothing else — no drawing, no sound, no DOM — so the
// autopilot can run whole days headlessly and the renderer only paints
// what the world already decided.

import {
  GAME, DIFFICULTIES, DIFFICULTY_IDS, SPOTS, FISH, GEAR, TACKLE, ROUNDS, FIGHT,
} from './config.js';
import { createRandom } from './random.js';
import {
  keepStocked, updateSwimmer, chooseBiteSpecies, biteDelay, createFight, updateFight,
} from './water.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_BETWEEN = 'between';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

export function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// ---- layout the renderer shares (one source of truth for hit regions) ----

export function titleLayout() {
  return {
    cards: DIFFICULTY_IDS.map((id, i) => ({ id, x: 140 + i * 350, y: 372, w: 300, h: 148 })),
    start: { x: 490, y: 556, w: 300, h: 58 },
  };
}

export function betweenLayout() {
  return {
    spots: SPOTS.map((s, i) => ({ id: s.id, x: 40 + i * 420, y: 132, w: 400, h: 104 })),
    gear: GEAR.map((g, i) => ({ id: g.id, x: 40, y: 268 + i * 68, w: 1200, h: 60 })),
    tackle: [0, 1, 2].map((i) => ({ i, x: 40 + i * 420, y: 492, w: 400, h: 92 })),
    cont: { x: 490, y: 612, w: 300, h: 56 },
  };
}

// ---- bonuses derived from gear and tackle picks ----

export function gearLevel(world, id) {
  return world.gear[id] || 0;
}
export function hasTackle(world, id) {
  return world.tackle.includes(id);
}
export function rodControl(world) {
  return GEAR[0].levels[gearLevel(world, 'rod')].control;
}
export function reelSpeedBonus(world) {
  return GEAR[1].levels[gearLevel(world, 'reel')].speed;
}
export function reelBleedBonus(world) {
  return GEAR[1].levels[gearLevel(world, 'reel')].bleed;
}
export function snapMargin(world) {
  let m = world.difficulty.snapMargin;
  if (hasTackle(world, 'strong-line')) m *= 1.12;
  return m;
}
export function biteWindowMult(world) {
  return hasTackle(world, 'sharp-hook') ? 1.35 : 1;
}
export function valueMult(world) {
  return hasTackle(world, 'big-net') ? 1.15 : 1;
}
export function castReachMult(world) {
  return hasTackle(world, 'long-cast') ? 1.25 : 1;
}

// ---- world creation ----

export function createWorld(seed, difficultyId) {
  const rng = createRandom(seed >>> 0);
  const difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.steady;
  let bestDay = 0;
  let bestCatch = null;
  try {
    bestDay = Number(window.localStorage.getItem('lanternbay.bestDay') || 0) || 0;
    bestCatch = JSON.parse(window.localStorage.getItem('lanternbay.bestCatch') || 'null');
  } catch { /* fresh browsers have no memory yet */ }
  return {
    seed: seed >>> 0,
    rng,
    difficultyId,
    difficulty,
    screen: SCREEN_TITLE,
    selectedDifficulty: difficultyId,
    time: 0,
    round: 1,
    spot: SPOTS[0],
    coins: 0,
    catches: [],
    totalWeight: 0,
    totalValue: 0,
    linesLeft: GAME.linesPerDay,
    snaps: 0,
    escapes: 0,
    gear: { rod: 0, reel: 0, bait: 0 },
    tackle: [],
    tackleOffer: [],
    tackleChosen: false,
    roundTimeLeft: 0,
    roundValue: 0,
    roundCatches: 0,
    castState: 'idle', // idle | waiting | bite | fighting
    bobber: null,
    biteAt: 0,
    biteEnds: 0,
    biteSpecies: null,
    castDistance: 0,
    fight: null,
    tension: 0,
    swimmers: [],
    result: null,
    message: '',
    messageT: 0,
    stats: { casts: 0, hooked: 0, landed: 0, biggestKg: 0, biggestName: '' },
    bestDay,
    bestCatch,
    pausedFrom: SCREEN_PLAY,
    muted: false,
  };
}

export function roundInfo(world) {
  return ROUNDS[world.round - 1];
}
export function timeLabel(world) {
  return roundInfo(world).label;
}
export function isLegendRound(world) {
  return world.round === GAME.rounds;
}

function offerTackle(world) {
  world.tackleOffer = world.rng.shuffle(TACKLE).slice(0, 3);
  world.tackleChosen = false;
}

// ---- game flow ----

export function startGame(world) {
  world.round = 1;
  world.spot = SPOTS[0];
  world.coins = 0;
  world.catches = [];
  world.totalWeight = 0;
  world.totalValue = 0;
  world.linesLeft = GAME.linesPerDay;
  world.snaps = 0;
  world.escapes = 0;
  world.gear = { rod: 0, reel: 0, bait: 0 };
  world.tackle = [];
  world.castState = 'idle';
  world.bobber = null;
  world.fight = null;
  world.tension = 0;
  world.swimmers = [];
  world.result = null;
  world.message = '';
  world.stats = { casts: 0, hooked: 0, landed: 0, biggestKg: 0, biggestName: '' };
  world.difficulty = DIFFICULTIES[world.selectedDifficulty] || DIFFICULTIES.steady;
  world.difficultyId = world.selectedDifficulty;
  offerTackle(world);
  world.screen = SCREEN_BETWEEN;
}

export function chooseSpot(world, index) {
  if (index >= 0 && index < SPOTS.length) world.spot = SPOTS[index];
}

export function beginRound(world) {
  const info = roundInfo(world);
  const secs = (isLegendRound(world) ? GAME.legendSeconds : GAME.roundSeconds)
    * world.difficulty.roundTime;
  world.roundTimeLeft = secs;
  world.roundValue = 0;
  world.roundCatches = 0;
  world.castState = 'idle';
  world.bobber = null;
  world.fight = null;
  world.tension = 0;
  world.swimmers = [];
  keepStocked(world, world.rng);
  world.screen = SCREEN_PLAY;
  world.message = isLegendRound(world)
    ? 'The Old Lanternfish is out there. Cast where the lanterns glow.'
    : `Round ${world.round} — ${info.label}. ${info.quota > 0 ? `Round target: ${info.quota} coins of fish.` : ''}`;
  world.messageT = 4;
}

export function buyGear(world, index, sfx) {
  const g = GEAR[index];
  if (!g) return false;
  const level = gearLevel(world, g.id) + 1;
  if (level > 3) return false;
  const cost = g.levels[level].cost;
  if (world.coins < cost) return false;
  world.coins -= cost;
  world.gear[g.id] = level;
  if (sfx) sfx.coin();
  return true;
}

export function chooseTackle(world, index, sfx) {
  if (world.tackleChosen) return false;
  const pick = world.tackleOffer[index];
  if (!pick) return false;
  world.tackle.push(pick.id);
  if (pick.id === 'spare-line') world.linesLeft += 1;
  world.tackleChosen = true;
  if (sfx) sfx.coin();
  return true;
}

// ---- casting, hooking, reeling ----

export function castLine(world, x, y, sfx) {
  if (world.screen !== SCREEN_PLAY || world.castState !== 'idle') return false;
  if (y < GAME.waterTop + 8) return false;
  const reach = Math.max(0, Math.min(1, (x - 300) / 900)) * castReachMult(world);
  world.castDistance = Math.round(reach * 100) / 100;
  const bx = 300 + reach * 900;
  const by = GAME.waterTop + 46 + world.spot.depth * 130;
  world.bobber = { x: bx, y: by };
  world.castState = 'waiting';
  world.stats.casts += 1;
  if (isLegendRound(world)) {
    world.biteSpecies = 'legend';
    world.biteAt = world.time + world.rng.range(2, 4);
  } else {
    world.biteSpecies = chooseBiteSpecies(
      world.rng, world.spot, roundInfo(world).time,
      gearLevel(world, 'bait'), hasTackle(world, 'lucky-bait'),
    );
    world.biteAt = world.time + biteDelay(
      world.rng, world.spot, roundInfo(world), world.difficulty,
      hasTackle(world, 'calm-water'),
    );
  }
  if (sfx) sfx.cast();
  return true;
}

export function hookFish(world, sfx) {
  if (world.screen !== SCREEN_PLAY) return false;
  if (world.castState === 'waiting') {
    // Reeled in too early: the fish spooks and the cast is wasted.
    world.castState = 'idle';
    world.bobber = null;
    world.message = 'Too soon — the fish spooked.';
    world.messageT = 2;
    return false;
  }
  if (world.castState !== 'bite') return false;
  const spec = FISH[world.biteSpecies];
  world.fight = createFight(
    world.rng, world.biteSpecies, world.difficulty, world.castDistance,
    gearLevel(world, 'bait'),
  );
  world.fight.x = world.bobber.x;
  world.fight.y = world.bobber.y;
  world.castState = 'fighting';
  world.tension = 0;
  world.stats.hooked += 1;
  world.message = spec.name + ' on the line!';
  world.messageT = 2;
  if (sfx) sfx.splash();
  return true;
}

function landFish(world, sfx, particles) {
  const f = world.fight;
  const spec = FISH[f.species];
  const value = Math.round(f.value * valueMult(world));
  const entry = { species: f.species, name: spec.name, kg: f.kg, value, round: world.round };
  world.catches.push(entry);
  world.coins += value;
  world.totalWeight += f.kg;
  world.totalValue += value;
  world.roundValue += value;
  world.roundCatches += 1;
  world.stats.landed += 1;
  if (f.kg > world.stats.biggestKg) {
    world.stats.biggestKg = f.kg;
    world.stats.biggestName = spec.name;
  }
  if (particles) {
    particles.burst(f.x, Math.min(f.y, GAME.waterTop + 60), spec.color);
    particles.floatText(f.x, f.y - 30, `${f.kg.toFixed(1)} kg  +${value} coins`, '#ffd166');
  }
  world.castState = 'idle';
  world.bobber = null;
  world.fight = null;
  world.tension = 0;
  if (sfx) sfx.catchFish();
  if (f.species === 'legend') {
    winGame(world, sfx);
  }
}

function snapLine(world, sfx, particles) {
  const f = world.fight;
  world.snaps += 1;
  world.linesLeft -= 1;
  if (particles && f) {
    particles.addShake(0.9);
    particles.splash(f.x, f.y, 18, '#ff3d5e');
  }
  world.castState = 'idle';
  world.bobber = null;
  world.fight = null;
  world.tension = 0;
  if (sfx) sfx.snap();
  if (world.linesLeft <= 0) {
    loseGame(world, 'lines', sfx);
  } else {
    world.message = `Line snapped! ${world.linesLeft} ${world.linesLeft === 1 ? 'line' : 'lines'} left.`;
    world.messageT = 3;
  }
}

function winGame(world, sfx) {
  const stars = 1
    + (world.totalValue >= GAME.parValue ? 1 : 0)
    + (world.snaps === 0 ? 1 : 0);
  world.result = {
    win: true,
    stars,
    reason: 'The legend is in the net.',
    totalValue: world.totalValue,
    totalWeight: Math.round(world.totalWeight * 10) / 10,
    catches: world.catches.length,
    biggestKg: world.stats.biggestKg,
    biggestName: world.stats.biggestName,
    rounds: world.round,
    snaps: world.snaps,
  };
  try {
    if (world.totalValue > (world.bestDay || 0)) {
      window.localStorage.setItem('lanternbay.bestDay', String(world.totalValue));
      world.bestDay = world.totalValue;
    }
    const best = { name: world.stats.biggestName, kg: world.stats.biggestKg };
    window.localStorage.setItem('lanternbay.bestCatch', JSON.stringify(best));
    world.bestCatch = best;
  } catch { /* bests are a nicety, not the game */ }
  world.screen = SCREEN_WIN;
  if (sfx) sfx.win();
}

function loseGame(world, reason, sfx) {
  world.result = {
    win: false,
    stars: 0,
    reason: reason === 'lines'
      ? 'Three lines snapped — the day is over.'
      : 'Dusk fell and the legend never came.',
    totalValue: world.totalValue,
    totalWeight: Math.round(world.totalWeight * 10) / 10,
    catches: world.catches.length,
    biggestKg: world.stats.biggestKg,
    biggestName: world.stats.biggestName,
    rounds: world.round,
    snaps: world.snaps,
  };
  world.screen = SCREEN_LOSE;
  if (sfx) sfx.lose();
}

function endRound(world) {
  if (isLegendRound(world)) {
    loseGame(world, 'dusk');
    return;
  }
  world.round += 1;
  offerTackle(world);
  world.screen = SCREEN_BETWEEN;
}

// ---- the per-frame step ----

export function updateWorld(world, dt, input, sfx, particles) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (particles) particles.update(dt);

  if (world.screen === SCREEN_TITLE) {
    const click = input.consumeClick();
    if (click) {
      const layout = titleLayout();
      for (const card of layout.cards) {
        if (pointInRect(click.x, click.y, card)) {
          world.selectedDifficulty = card.id;
          if (sfx) sfx.click();
        }
      }
      if (pointInRect(click.x, click.y, layout.start)) {
        if (sfx) sfx.unlock();
        startGame(world);
        input.clear();
      }
    }
    if (input.wasPressed('confirm')) {
      if (sfx) sfx.unlock();
      startGame(world);
      input.clear();
    }
    const digit = input.consumeDigit();
    if (digit >= 1 && digit <= 3) {
      world.selectedDifficulty = DIFFICULTY_IDS[digit - 1];
      if (sfx) sfx.click();
    }
    return;
  }

  if (world.screen === SCREEN_BETWEEN) {
    const click = input.consumeClick();
    if (click) {
      const layout = betweenLayout();
      for (const s of layout.spots) {
        if (pointInRect(click.x, click.y, s)) {
          chooseSpot(world, SPOTS.findIndex((sp) => sp.id === s.id));
          if (sfx) sfx.click();
        }
      }
      for (let i = 0; i < layout.gear.length; i++) {
        if (pointInRect(click.x, click.y, layout.gear[i])) {
          buyGear(world, i, sfx);
        }
      }
      for (const t of layout.tackle) {
        if (pointInRect(click.x, click.y, t)) {
          chooseTackle(world, t.i, sfx);
        }
      }
      if (pointInRect(click.x, click.y, layout.cont)) {
        beginRound(world);
        input.clear();
      }
    }
    const digit = input.consumeDigit();
    if (digit >= 1 && digit <= 3) buyGear(world, digit - 1, sfx);
    if (input.wasPressed('confirm')) {
      beginRound(world);
      input.clear();
    }
    return;
  }

  if (world.screen === SCREEN_PLAY) {
    // Pause first: nothing else in play should read the same key.
    if (input.wasPressed('pause')) {
      world.pausedFrom = SCREEN_PLAY;
      world.screen = SCREEN_PAUSE;
      input.clear();
      return;
    }
    // Free fish keep the bay alive while the angler waits.
    for (let i = world.swimmers.length - 1; i >= 0; i--) {
      const f = world.swimmers[i];
      updateSwimmer(f, dt, world.time);
      if (f.ttl <= 0) world.swimmers.splice(i, 1);
    }
    keepStocked(world, world.rng);

    world.roundTimeLeft -= dt;
    if (world.roundTimeLeft <= 0) {
      endRound(world);
      input.clear();
      return;
    }

    const click = input.consumeClick();
    if (click) {
      if (world.castState === 'idle') {
        castLine(world, click.x, click.y, sfx);
      } else if (world.castState === 'bite' || world.castState === 'waiting') {
        hookFish(world, sfx);
      }
    }
    if (input.wasPressed('confirm') && world.castState === 'bite') {
      hookFish(world, sfx);
    }

    if (world.castState === 'waiting' && world.time >= world.biteAt) {
      world.castState = 'bite';
      world.biteEnds = world.time
        + 1.6 * world.difficulty.biteWindow * biteWindowMult(world);
      if (sfx) sfx.bite();
      if (particles && world.bobber) particles.ripple(world.bobber.x, world.bobber.y);
    }
    if (world.castState === 'bite' && world.time > world.biteEnds) {
      world.castState = 'idle';
      world.bobber = null;
      world.message = 'It nibbled and left.';
      world.messageT = 2;
    }

    if (world.castState === 'fighting' && world.fight) {
      const f = world.fight;
      const spec = FISH[f.species];
      const legend = f.species === 'legend';
      const wasJumping = f.jump > 0;
      updateFight(f, dt, world.rng, world.difficulty, legend, world.time);
      if (!wasJumping && f.jump > 0 && particles) particles.splash(f.x, f.y, 10);
      if (f.surging) {
        // A surge yanks the line hard even before the angler reacts.
        world.tension = Math.min(1.5, world.tension + 0.2);
        if (particles) {
          particles.addShake(0.35);
          particles.splash(f.x, f.y, 12);
        }
        if (sfx) sfx.surge();
        f.surging = false;
        // The surge stirs up minnows that dart across the line.
        for (let i = 0; i < 3; i++) {
          world.swimmers.push({
            species: 'bluegill', x: f.x + world.rng.range(-120, 120),
            y: f.y + world.rng.range(-30, 30), depth: 0.3,
            dir: world.rng.chance(0.5) ? 1 : -1, speed: 90, phase: 0,
            wander: 1, jump: 0, ttl: 4,
          });
        }
      }

      const reeling = input.reelHeld;
      const control = rodControl(world);
      const bleed = (1 + reelBleedBonus(world)) * (hasTackle(world, 'steady-hands') ? 1.2 : 1);
      // Small fish forgive a mashed reel; big fish do not — tension on a
      // run scales with the fish's pull.
      const runTension = FIGHT.tensionOnRun * (0.5 + spec.pull / 22);
      if (f.phase === 'run') {
        if (reeling) {
          world.tension += runTension * world.difficulty.tension * (1 - control) * dt;
          f.distance += spec.pull * dt;
        } else {
          world.tension -= FIGHT.tensionBleed * bleed * dt;
          f.distance += spec.pull * 0.5 * dt;
          // The legend strains the line even when the angler gives slack.
          if (legend) world.tension += 0.1 * dt;
        }
      } else {
        if (reeling) {
          f.distance -= FIGHT.reelSpeed * (1 + reelSpeedBonus(world)) * dt;
          world.tension += FIGHT.tensionOnRest * dt;
          world.tension -= FIGHT.tensionBleedReeling * bleed * dt;
          if (legend) f.stamina -= FISH.legend.staminaDrain * (1 + reelSpeedBonus(world) * 0.5) * dt;
        } else {
          world.tension -= FIGHT.tensionBleed * bleed * dt;
        }
      }
      world.tension = Math.max(0, world.tension);
      if (reeling && world.rng.chance(dt * 6) && sfx) sfx.reel();

      if (world.tension >= FIGHT.snapAt * snapMargin(world)) {
        snapLine(world, sfx, particles);
        return;
      }
      if (f.distance > 320) {
        world.escapes += 1;
        world.castState = 'idle';
        world.bobber = null;
        world.fight = null;
        world.tension = 0;
        world.message = `${spec.name} ran off with the line slack.`;
        world.messageT = 2.5;
        return;
      }
      if (legend) {
        if (f.stamina <= 0) landFish(world, sfx, particles);
      } else if (f.distance <= 12) {
        landFish(world, sfx, particles);
      }
    }
    return;
  }

  if (world.screen === SCREEN_PAUSE) {
    if (input.wasPressed('pause') || input.wasPressed('confirm')) {
      world.screen = world.pausedFrom;
      input.clear();
    }
    return;
  }

  if (world.screen === SCREEN_WIN || world.screen === SCREEN_LOSE) {
    if (input.wasPressed('restart')) {
      startGame(world);
      input.clear();
    }
    const click = input.consumeClick();
    if (click) {
      // Clicking anywhere on the results screen starts a new day.
      startGame(world);
      input.clear();
    }
    return;
  }
}
