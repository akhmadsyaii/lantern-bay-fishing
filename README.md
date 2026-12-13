# lantern-bay-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/akhmadsyaii/lantern-bay-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/akhmadsyaii/lantern-bay-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Lantern Bay — a one-day fishing game: cast into a lantern-lit bay, read the
fish, mind the line, and land the Old Lanternfish before dusk. Ten rounds,
five species plus a three-phase legendary boss, gear and tackle that change
the day, and three snapped lines to end it.

## How to play

- **Cast:** click the water where you want the bobber to land. Different
  spots hold different fish: Shallow Reeds for quick nibbles, Deep Channel
  for the big ones, Lily Pads for shy fish and sometimes gold.
- **Hook:** when the bobber plunges and the ring flashes, click again (or
  press Space) before the bite window closes. Click too early and the fish
  spooks.
- **Fight:** hold mouse / Space to reel. A fish runs, then rests — reel
  while it rests, ease off while it runs, or the line tension hits the red
  and snaps. Three snapped lines end the day.
- **Between rounds:** pick a spot, buy rod / reel / bait upgrades in the
  tackle shop, and take one tackle card (stronger line, sharper hook, lucky
  bait, and more).
- **Round 10:** the Old Lanternfish. It surges at 66% and 33% stamina and
  stirs up minnows. Land it to win the day.
- **Difficulties:** Calm, Steady, Storm (keys 1–3 on the title screen).
- **Other keys:** P / Esc pause, M mute, R restart from a results screen.

## The day, counted

The HUD shows the round and time of day, the round timer, catches, total
weight, coins and lines left. The catch log lists every fish with its
weight and value, and the win screen totals the whole day with stars:
one for the legend, one for beating par value, one for keeping every line.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a browser. No build step, no network:
the game is plain static files under `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
