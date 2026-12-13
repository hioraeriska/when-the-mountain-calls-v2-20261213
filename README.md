# When the Mountain Calls

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/hioraeriska/when-the-mountain-calls-v2-20261213/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/hioraeriska/when-the-mountain-calls-v2-20261213/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

Bounty: https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890

An original desktop browser roguelike drawn in ASCII, on a sun-bleached
stone tablet: cream ground, ink glyphs, rust banners. One adventurer (`@`)
crosses a seeded mountain pass of nine named regions in a snake, one
keyboard turn at a time. Every seed sets exactly one quest — recover the
Sunstone, break the bell curse, or drive out the Howler — and a true clue
exists on the pass. Death ends the run; the outcome is reported on screen.

## The priced-choice rule

Every encounter prints its exact cost before you choose. No hidden dice.

- **The Frost Maw** guards the gate to Bell Hollow: fight (-2 HP, gate open
  forever), lure it with food (-2 food, it sleeps — and wakes hungry on
  your return, un-lurable), or thaw it with a torch (-1 torch, meltwater
  floods the Glass Ice on the way back).
- **The stranded porter**: share food (-2) for the true clue and a torch,
  rob him (+3 food, but the Maw can never be lured — the mountain
  remembers), or leave him.
- **The chasm bridge**: Rope + Hook crosses free, climbing costs -2 HP,
  turning back costs time while hunger counts.

## Gear gates the pass

| Gear | Found | What it unlocks |
| --- | --- | --- |
| Rope + Hook | Region 2, Pine Steps | chasms become doorways |
| Ember Lantern | Region 3, Ropeworks | lights the Lantern Deep, breaks the curse |
| Ice Spikes | Region 5, Lantern Deep | no sliding on the Glass Ice |
| Sun Bell | Region 7, Bell Hollow | the Howler takes 3x damage |

The HUD names the seed, region (n/9), quest, clue and gear chips at all
times. Hunger is a printed clock: -1 food every 25 turns. Rest (`R`) is
-1 food, +2 HP.

## The return journey

Finishing the quest shifts the pass: rockfall seals the Chasm Gate door, a
ledge opens above the Deep, fresh wolves hunt, a lured Maw wakes, and a
melted Maw's flood drags at your pack. Win by reaching the Ember
Trailhead again.

## Controls

Arrows / WASD / HJKL move and bump-attack, `1`-`3` choose in a menu,
`R` rest, `.` wait. Add `?seed=ANYTHING` to the URL for a new pass;
default seed `MOUNTAIN-9` is a relic quest.

## Source layout

- `game/index.html` — the page (static, no network, no build step)
- `game/src/rng.js` — seed hashing and the seeded RNG
- `game/src/world.js` — pass generation, encounters, gear gates, return shift
- `game/src/render.js` — canvas renderer (map, HUD panel, choice cards)
- `game/src/input.js` — keyboard input
- `game/src/shots.js` — deterministic screenshot staging via a BFS autopilot
- `game/src/main.js` — boot
- `main.ts` — hand-in entrypoint: copies `game/` + `screenshots/` to the
  output dir and writes `dossier.json` with the kit library
- `serve.ts` — tiny local static server (`node serve.ts`)

Screenshots in `screenshots/` are real renders staged with
`?shot=cover|porter|return|end&seed=MOUNTAIN-9`, which plays the real
rules forward — never hand-composed.

## Credits

Original ASCII art by the author — no borrowed assets, no itch.io packs.
Made for make.fun.
