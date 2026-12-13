// Seeded randomness. One tiny generator (mulberry32) drives every die roll
// in the game, so a seed replays the same day: same bites, same fish, same
// fights. The autopilot balance test leans on this.

export function createRandom(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    // Uniform float in [min, max).
    range(min, max) {
      return min + (max - min) * next();
    },
    // Uniform integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    // True with probability p.
    chance(p) {
      return next() < p;
    },
    // One element of a non-empty array.
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // One key of a {key: weight} table, weighted by the weights.
    pickWeighted(table) {
      let total = 0;
      for (const k of Object.keys(table)) total += table[k];
      let roll = next() * total;
      for (const k of Object.keys(table)) {
        roll -= table[k];
        if (roll <= 0) return k;
      }
      return Object.keys(table)[Object.keys(table).length - 1];
    },
    // A shuffled copy of the array (Fisher-Yates).
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}
