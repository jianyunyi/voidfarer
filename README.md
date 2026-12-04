# VOIDFARER

[![make.fun competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![VOIDFARER rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jianyunyi/voidfarer/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![VOIDFARER reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jianyunyi/voidfarer/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

Seven worlds. One survey ship. Enough fuel to make every burn matter.

Pilot the *Kestrel* across an original sector, settle into a planet's scan envelope, and bring its samples back to Kestrel Anchorage. Your instruments reveal seas, ruins, living storms, and stranger silences. Every discovery goes into the ship's log; only a return home banks the cargo. Log all seven worlds and dock before the mission clock runs out to complete the survey.

The game uses a fixed seed, drawn canvas art, and a small original WebAudio synthesizer. It is plain static HTML and ES modules, with no installation, build, downloads, fonts, or external game assets.

## Fly

Run `node serve.ts`, then open `http://localhost:8080` in a desktop browser. Node 22.18 or newer is required for the local server and hand-in program.

| Input | Action |
| --- | --- |
| Enter | Launch / fly again |
| WASD or arrow keys | Thrust in the indicated direction |
| Hold left mouse on the chart | Burn toward the cursor |
| Space | Brake; braking consumes fuel |
| E | Boost scan / interact |
| P or Escape | Pause / resume |
| M | Toggle sound |
| R | Restart the survey |

Coast between burns. Brake before reaching a planet: scans work within range at low speed, and samples are collected automatically when you drift closer after scanning. Slow down near the station to dock, deliver cargo, and refuel. Some discoveries offer a field advantage; the log records it. Return with partial loads if the remaining fuel or time makes a longer route too risky.

## Verify and package

```sh
find game tests -type f \( -name '*.js' -o -name '*.mjs' \) -exec node --check {} \;
node --test tests/
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` using the unchanged kit library. Its default destination is `/output`.

Production screenshots are deliberately left for the real-render capture step. Capture the three entries in `shots.json` at 1280 × 800 as JPEGs into `screenshots/`, each at most 256 KiB. The deterministic `?shot=start|play|end&seed=1` modes fly one shared mission, then hold an earned in-flight frame, a sixth-world Tideglass scan, or the final station settlement. The two flight lenses present the same simulated ship and survey telemetry at different magnifications; normal play retains the navigation chart. Cargo is 28 units across seven worlds; credits bank only at Anchorage. Planet refuels and the recovered +25-second beacon remain part of the unmodified rules. The hand-in library requires images, so a clean output directory cannot produce a dossier until those renders exist. Do not substitute the starter's screenshots.

The staged run recovers the time beacon before the cover, so the photographed clocks only count down. The earned frames show:

| Frame | Fuel | Cargo | Banked credits | Remaining | Worlds logged |
| --- | --- | --- | --- | --- | --- |
| Flight | 65% | 08/28 | 0 CR | 04:30 | 02/07 |
| Tideglass scan | 50% | 20/28 | 0 CR | 03:55 | 05/07 |
| Settlement | Restored | 28 U delivered, hold empty | +3,120 CR | 03:26 | 07/07 |

MIT licensed. Built for the make.fun space exploration bounty, December 2026.
