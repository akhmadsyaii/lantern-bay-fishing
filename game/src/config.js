// Lantern Bay — configuration. Every number the balance test tunes lives here
// and nowhere else, so one knob changes one behaviour. All values are plain
// data: no functions, no imports, so the dossier can print the whole file.

// Canvas the game draws into (logical pixels; the page scales it to fit).
export const GAME = {
  width: 1280,
  height: 720,
  // Water starts this far down the frame; everything above is sky and pier.
  waterTop: 250,
  // The angler stands on the pier at this spot; the rod tip is derived from it.
  anglerX: 170,
  anglerY: 238,
  rodTipX: 236,
  rodTipY: 178,
  rounds: 10,
  linesPerDay: 3,
  // Seconds of fishing in a normal round on Steady (difficulty scales this).
  roundSeconds: 36,
  // The legendary fish gets a longer round so the fight can breathe.
  legendSeconds: 62,
  // The day's par value: beating it on the win screen earns a second star.
  parValue: 1200,
};

// One palette for the whole game: dawn sky, dusk violet, deep water teal,
// warm lantern gold. Fish and UI pick from these same entries.
export const THEME = {
  skyDawnTop: '#2e4a7a',
  skyDawnBottom: '#ffb37a',
  skyNoonTop: '#3f7fc1',
  skyNoonBottom: '#bfe3ee',
  skyDuskTop: '#241a4d',
  skyDuskBottom: '#ff7a5c',
  sunDawn: '#ffd166',
  sunNoon: '#fff3c4',
  sunDusk: '#ff5e3a',
  waterDeep: '#071e33',
  waterMid: '#0b3b4a',
  waterShallow: '#14606b',
  waterLine: '#2e8fa3',
  foam: '#eafcff',
  reed: '#2f7d4f',
  lily: '#3f9e5f',
  lilyFlower: '#ff8fb3',
  pierWood: '#6b4a2f',
  pierDark: '#4a3220',
  lanternGlow: '#ffd166',
  lanternFrame: '#2b2118',
  panel: '#0a2436',
  panelEdge: '#2e8fa3',
  text: '#f4fbfc',
  textDim: '#a9cdd6',
  gold: '#ffd166',
  coin: '#ffcf3d',
  danger: '#ff3d5e',
  good: '#7de3a8',
  fishSilver: '#cfe8ef',
  fishBlue: '#7fb7d9',
  fishGreen: '#8fce6e',
  fishBrown: '#b98a5a',
  fishGold: '#ffcf3d',
  legendBody: '#ff8c42',
  legendGlow: '#ff3d5e',
};

// Difficulty: the same three names as the title screen cards. Every number
// here multiplies a base value from FISH / GAME so the three modes stay in
// proportion instead of drifting apart as the game is tuned.
export const DIFFICULTIES = {
  calm: {
    label: 'Calm',
    blurb: 'Gentle water, patient fish, a forgiving line.',
    fight: 0.75, // fish pull and run shorter
    tension: 0.7, // tension builds slower while reeling on a run
    biteWindow: 1.6, // seconds the bobber stays down after a bite
    biteRate: 0.8, // bite delay multiplier (lower is faster)
    roundTime: 1.25,
    snapMargin: 1.35, // extra room before the line snaps
  },
  steady: {
    label: 'Steady',
    blurb: 'The honest day: fair fights, fair water.',
    fight: 1.0,
    tension: 1.0,
    biteWindow: 1.0,
    biteRate: 1.0,
    roundTime: 1.0,
    snapMargin: 1.0,
  },
  storm: {
    label: 'Storm',
    blurb: 'Hard runs, fast dives, a line that forgives nothing.',
    fight: 1.35,
    tension: 1.4,
    biteWindow: 0.7,
    biteRate: 1.25,
    roundTime: 0.85,
    snapMargin: 0.8,
  },
};
export const DIFFICULTY_IDS = ['calm', 'steady', 'storm'];

// Where the angler fishes. A spot changes which species bite, how deep they
// swim and how fast the first bite comes; the time of day shifts the mix.
export const SPOTS = [
  {
    id: 'reeds',
    name: 'Shallow Reeds',
    blurb: 'Warm shallows. Quick nibbles, small fish, fast bites.',
    depth: 0.35,
    biteDelay: [3.0, 6.0],
    // Species weights at dawn / midday / dusk.
    mix: { bluegill: 5, perch: 4, catfish: 1, pike: 1, koi: 0.4 },
  },
  {
    id: 'channel',
    name: 'Deep Channel',
    blurb: 'Cold deep water. Slow bites, but the big ones live here.',
    depth: 0.9,
    biteDelay: [5.0, 10.0],
    mix: { bluegill: 1, perch: 3, catfish: 5, pike: 4, koi: 0.6 },
  },
  {
    id: 'lilies',
    name: 'Lily Pads',
    blurb: 'Still water under the pads. Shy fish, and sometimes gold.',
    depth: 0.6,
    biteDelay: [4.0, 8.0],
    mix: { bluegill: 3, perch: 3, catfish: 2, pike: 2, koi: 2.5 },
  },
];

// The fish. fight numbers are base values on Steady: runSeconds is how long
// a run lasts, restSeconds the breather between runs, pull how fast the fish
// drags line out while running, reelDrag how much distance a run adds.
// valuePerKg sets the coins; weight is drawn from [minKg, maxKg].
export const FISH = {
  bluegill: {
    name: 'Bluegill',
    plural: 'Bluegill',
    color: '#8fce6e',
    belly: '#d8f0c0',
    minKg: 0.2,
    maxKg: 0.7,
    valuePerKg: 6,
    length: 34,
    runSeconds: 0.9,
    restSeconds: 2.2,
    pull: 6,
    reelDrag: 4,
    jump: 0,
    depth: 0.3,
  },
  perch: {
    name: 'Perch',
    plural: 'Perch',
    color: '#7fb7d9',
    belly: '#e3f2f8',
    minKg: 0.6,
    maxKg: 1.8,
    valuePerKg: 8,
    length: 52,
    runSeconds: 1.4,
    restSeconds: 2.0,
    pull: 10,
    reelDrag: 7,
    jump: 0.05,
    depth: 0.5,
  },
  catfish: {
    name: 'Catfish',
    plural: 'Catfish',
    color: '#b98a5a',
    belly: '#e8d5b5',
    minKg: 2.5,
    maxKg: 7.5,
    valuePerKg: 10,
    length: 92,
    runSeconds: 2.4,
    restSeconds: 1.6,
    pull: 16,
    reelDrag: 12,
    jump: 0,
    depth: 0.85,
  },
  pike: {
    name: 'Pike',
    plural: 'Pike',
    color: '#6fae7e',
    belly: '#dfeeda',
    minKg: 1.5,
    maxKg: 4.5,
    valuePerKg: 12,
    length: 84,
    runSeconds: 2.0,
    restSeconds: 1.4,
    pull: 20,
    reelDrag: 14,
    jump: 0.1,
    depth: 0.55,
  },
  koi: {
    name: 'Golden Koi',
    plural: 'Golden Koi',
    color: '#ffcf3d',
    belly: '#fff0b0',
    minKg: 0.9,
    maxKg: 2.8,
    valuePerKg: 25,
    length: 62,
    runSeconds: 1.8,
    restSeconds: 1.2,
    pull: 14,
    reelDrag: 9,
    jump: 0.55,
    depth: 0.45,
    rare: true,
  },
  legend: {
    name: 'The Old Lanternfish',
    plural: 'The Old Lanternfish',
    color: '#ff8c42',
    belly: '#ffd166',
    minKg: 16,
    maxKg: 21,
    valuePerKg: 40,
    length: 190,
    runSeconds: 3.0,
    restSeconds: 2.4,
    pull: 22,
    reelDrag: 16,
    jump: 0.4,
    depth: 0.7,
    stamina: 190,
    // Stamina drained per second of reeling while the legend rests.
    staminaDrain: 6.2,
  },
};
export const SPECIES_IDS = ['bluegill', 'perch', 'catfish', 'pike', 'koi'];

// Gear: three types, three levels each. Level 0 is the starting kit. Each
// level adds its bonus on top of the previous one.
export const GEAR = [
  {
    id: 'rod',
    name: 'Rod',
    key: '1',
    levels: [
      { name: 'Bamboo Rod', cost: 0, control: 0, cast: 0 },
      { name: 'Cedar Rod', cost: 20, control: 0.14, cast: 60 },
      { name: 'Lantern Rod', cost: 45, control: 0.28, cast: 120 },
      { name: 'Old Master Rod', cost: 90, control: 0.42, cast: 190 },
    ],
    blurb: 'Steadier hands: less tension on a run, longer casts.',
  },
  {
    id: 'reel',
    name: 'Reel',
    key: '2',
    levels: [
      { name: 'Hand Reel', cost: 0, speed: 0, bleed: 0 },
      { name: 'Brass Reel', cost: 30, speed: 0.18, bleed: 0.25 },
      { name: 'Silver Reel', cost: 60, speed: 0.36, bleed: 0.5 },
      { name: 'Lantern Reel', cost: 120, speed: 0.55, bleed: 0.8 },
    ],
    blurb: 'Faster reeling, and tension bleeds off quicker.',
  },
  {
    id: 'bait',
    name: 'Bait',
    key: '3',
    levels: [
      { name: 'Bread Crumbs', cost: 0, rare: 0, weight: 0 },
      { name: 'Wrigglers', cost: 40, rare: 0.5, weight: 0.15 },
      { name: 'Glow Grubs', cost: 80, rare: 1.0, weight: 0.3 },
      { name: 'Lantern Lure', cost: 150, rare: 1.8, weight: 0.5 },
    ],
    blurb: 'Rarer, heavier fish come to the hook.',
  },
];

// Tackle picks: between rounds the angler takes one of three cards. Each is
// a small permanent bonus for the rest of the day.
export const TACKLE = [
  { id: 'strong-line', name: 'Strong Line', blurb: 'Snap margin +12%.' },
  { id: 'sharp-hook', name: 'Sharp Hook', blurb: 'Bite window +35%.' },
  { id: 'lucky-bait', name: 'Lucky Bait', blurb: 'Rare fish bite twice as often.' },
  { id: 'big-net', name: 'Big Net', blurb: 'Every catch pays +15% coins.' },
  { id: 'steady-hands', name: 'Steady Hands', blurb: 'Tension bleeds off 20% faster.' },
  { id: 'long-cast', name: 'Long Cast', blurb: 'Casts reach 25% further.' },
  { id: 'spare-line', name: 'Spare Line', blurb: 'One extra line for the day.' },
  { id: 'calm-water', name: 'Calm Water', blurb: 'Bites come 25% sooner.' },
];

// The day's shape: which part of the day each round fishes, and the value
// the round hopes for. Dawn and dusk bite best; midday is slow water.
export const ROUNDS = [
  { time: 'dawn', label: 'Dawn', bite: 0.8, quota: 40 },
  { time: 'dawn', label: 'Dawn', bite: 0.8, quota: 60 },
  { time: 'dawn', label: 'Morning', bite: 0.9, quota: 80 },
  { time: 'noon', label: 'Midday', bite: 1.25, quota: 90 },
  { time: 'noon', label: 'Midday', bite: 1.3, quota: 100 },
  { time: 'noon', label: 'Afternoon', bite: 1.2, quota: 120 },
  { time: 'dusk', label: 'Golden Hour', bite: 0.85, quota: 140 },
  { time: 'dusk', label: 'Dusk', bite: 0.8, quota: 160 },
  { time: 'dusk', label: 'Last Light', bite: 0.75, quota: 180 },
  { time: 'dusk', label: 'Lantern Hour', bite: 0.7, quota: 0 },
];

// The fight itself: base rates on Steady before gear, tackle and difficulty.
export const FIGHT = {
  // Distance (in world units) a hooked fish starts at, by cast distance.
  distanceNear: 90,
  distanceFar: 170,
  // Reel speed in units per second while the fish rests.
  reelSpeed: 26,
  // Tension per second while reeling on a run (base, before difficulty;
  // the world scales it by the fish's pull, so small fish forgive).
  tensionOnRun: 0.4,
  // Tension per second while reeling on a rest.
  tensionOnRest: 0.1,
  // Tension bled per second while not reeling.
  tensionBleed: 0.38,
  // Extra bleed while reeling on a rest (the line goes slack as you gain).
  tensionBleedReeling: 0.2,
  // The line snaps at tension 1.0 times the snap margin.
  snapAt: 1.0,
};
