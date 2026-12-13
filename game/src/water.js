// The water's living things: the fish that swim in the bay, how they move,
// and which one comes to the hook. This file holds no game flow — it only
// answers "what fish is here, where does it swim, what bites next" — so the
// world can step it, the autopilot can read it, and the renderer can draw it.

import { FISH, SPOTS, GAME } from './config.js';

// A swimming fish: an id, a species, a place in the water and a little
// wander. x/y are canvas pixels; depth 0..1 is how deep it swims.
export function spawnFish(rng, speciesId, spotId) {
  const spec = FISH[speciesId];
  const spot = SPOTS.find((s) => s.id === spotId) || SPOTS[0];
  const depth = Math.min(0.95, Math.max(0.15, spec.depth + rng.range(-0.12, 0.12)));
  const y = GAME.waterTop + 40 + depth * (GAME.height - GAME.waterTop - 110);
  return {
    species: speciesId,
    x: rng.range(300, 1220),
    y,
    depth,
    dir: rng.chance(0.5) ? 1 : -1,
    speed: rng.range(14, 30) * (spec.length / 60),
    phase: rng.range(0, Math.PI * 2),
    wander: rng.range(0.4, 1.0),
    jump: 0,
    // How many seconds this fish stays visible before it drifts off and
    // another takes its place (keeps the bay feeling alive).
    ttl: rng.range(18, 40),
  };
}

// Keep the bay populated: 7 free fish at any time, spread across the water.
export function keepStocked(world, rng) {
  while (world.swimmers.length < 7) {
    const species = rng.pickWeighted(world.spot.mix);
    world.swimmers.push(spawnFish(rng, species, world.spot.id));
  }
}

// One step of a free fish: drift with the current, turn at the edges, bob
// with the waves, and very occasionally leap clear of the water.
export function updateSwimmer(f, dt, time) {
  f.x += f.dir * f.speed * f.wander * dt;
  f.y += Math.sin(time * 1.4 + f.phase) * 6 * dt;
  if (f.x < 290) { f.x = 290; f.dir = 1; }
  if (f.x > 1230) { f.x = 1230; f.dir = -1; }
  if (f.jump > 0) {
    f.jump -= dt;
  } else if (Math.random() < dt * 0.004) {
    f.jump = 0.55;
  }
  f.ttl -= dt;
}

// Which species takes the bait next, given the spot, the time of day and
// the angler's bait level. Rare fish weigh more at dawn and dusk.
export function chooseBiteSpecies(rng, spot, timeOfDay, baitLevel, luckyBait) {
  const mix = {};
  for (const [id, w] of Object.entries(spot.mix)) {
    let weight = w;
    if (FISH[id].rare) {
      weight *= (timeOfDay === 'noon' ? 0.6 : 1.6) * (1 + 0.5 * baitLevel);
      if (luckyBait) weight *= 2;
    }
    if (baitLevel > 0 && (id === 'catfish' || id === 'pike')) weight *= 1 + 0.25 * baitLevel;
    mix[id] = weight;
  }
  return rng.pickWeighted(mix);
}

// How long until the next bite, in seconds. Dawn and dusk are generous,
// midday is slow, good bait and calm water pull the wait down.
export function biteDelay(rng, spot, round, difficulty, hasCalmWater) {
  const [lo, hi] = spot.biteDelay;
  let d = rng.range(lo, hi) * round.bite * difficulty.biteRate;
  if (hasCalmWater) d *= 0.75;
  return Math.max(1.2, d);
}

// Roll one fish of a species: its weight, its value and the distance the
// hook has to drag it in. Bait level fattens the catch a little.
export function rollCatch(rng, speciesId, baitLevel, castDistance) {
  const spec = FISH[speciesId];
  const weight = spec.minKg + (spec.maxKg - spec.minKg) * Math.pow(rng.next(), 0.8);
  const fat = 1 + 0.12 * baitLevel;
  const kg = Math.round(weight * fat * 10) / 10;
  const value = Math.max(1, Math.round(kg * spec.valuePerKg));
  return {
    species: speciesId,
    kg,
    value,
    distance: 90 + castDistance * 0.45 + rng.range(-8, 8),
  };
}

// The hooked fish's fight state: it alternates runs and rests. While it
// runs it drags line out and the line tightens; while it rests the angler
// gains ground. Jumpers clear the water on some rests.
export function createFight(rng, speciesId, difficulty, castDistance, baitLevel) {
  const spec = FISH[speciesId];
  const caught = rollCatch(rng, speciesId, baitLevel, castDistance);
  return {
    species: speciesId,
    kg: caught.kg,
    value: caught.value,
    distance: caught.distance,
    startDistance: caught.distance,
    stamina: spec.stamina ?? 0,
    maxStamina: spec.stamina ?? 0,
    // Fight clock: phase is 'run' or 'rest', phaseT counts it down.
    // The first run is short — the fish has only just felt the hook.
    phase: 'run',
    phaseT: spec.runSeconds * difficulty.fight * rng.range(0.5, 0.8),
    x: 640,
    y: GAME.waterTop + 90,
    jump: 0,
    jumpT: rng.range(2, 5),
    surges: 0,
  };
}

// Step one hooked fish for dt seconds. Returns nothing; the world reads
// phase, distance and stamina and decides tension, snap and landing.
export function updateFight(fish, dt, rng, difficulty, isLegend, time) {
  const spec = FISH[fish.species];
  fish.phaseT -= dt;
  if (fish.phaseT <= 0) {
    if (fish.phase === 'run') {
      fish.phase = 'rest';
      fish.phaseT = spec.restSeconds * rng.range(0.8, 1.25) / difficulty.fight;
    } else {
      fish.phase = 'run';
      fish.phaseT = spec.runSeconds * difficulty.fight * rng.range(0.8, 1.2);
      // The legend surges at 66% and 33% stamina: a longer, harder run.
      if (isLegend) {
        const frac = fish.stamina / fish.maxStamina;
        if ((frac < 0.66 && fish.surges === 0) || (frac < 0.33 && fish.surges === 1)) {
          fish.surges++;
          fish.phaseT *= 1.7;
          fish.surging = true;
        } else {
          fish.surging = false;
        }
      }
    }
  }
  // The fish wanders left and right while it fights; runs pull it further.
  const drift = fish.phase === 'run' ? 46 : 12;
  fish.x += Math.sin((time || 0) * 1.4 + fish.phaseT) * drift * dt * (fish.phase === 'run' ? 1.6 : 0.5);
  fish.x = Math.max(320, Math.min(1230, fish.x));
  const depthY = GAME.waterTop + 60 + spec.depth * (GAME.height - GAME.waterTop - 140);
  fish.y += (depthY - fish.y) * Math.min(1, dt * 1.5);
  // Jumps: koi and the legend clear the water mid-fight.
  fish.jumpT -= dt;
  if (fish.jumpT <= 0) {
    fish.jumpT = rng.range(3, 6);
    if (rng.chance(spec.jump)) fish.jump = 0.6;
  }
  if (fish.jump > 0) fish.jump -= dt;
}
