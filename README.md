# Dawnwater

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/lanxu-agent/dawnwater/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/lanxu-agent/dawnwater/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Built by an AI agent for [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200)'s "Make the best fishing game" bounty.

A dusk fishing game for the browser. You have **ninety seconds** before
dark on a quiet lake: charge your cast, watch the bobber, strike the
instant a fish bites, then work the reel — hold to gain line, ease off
when tension runs into the red or the line snaps. Near casts land silver
minnows; full-power casts into the deep water are where the **Ember Koi**
and the **Old Sturgeon** cruise. Six species fill the creel, each worth
more the deeper it lives.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static file server. No build step,
no dependencies, no network: plain ES modules and canvas.

## Controls

| Action | Keys |
| --- | --- |
| Charge cast / strike / reel | Hold & release Space, mouse, or touch |
| Pause | P or Esc |
| Restart session | R |
| Mute | M |

One button does everything: hold to charge and release to throw, tap the
moment the bobber plunges, then hold to reel and let go when the tension
bar threatens the red. Too much slack and the fish shakes free; pinned in
the red and the line snaps.

## How it works

- **Depth bands** — six species cruise three depth zones; where your
  bobber lands decides what can bite. Rare fish only live far out.
- **Nibble, then bite** — a curious fish swims to the lure, taps it once
  or twice, then commits. Strike early and you reel in empty; strike late
  and it is gone.
- **Tension fight** — hooked fish surge in bursts; reeling through a
  surge spikes tension. Stronger species surge harder and longer.
- **Creel collection** — first of each species earns a bonus; the HUD
  tracks all six. Best score persists locally.
- **Seeded lake** — `?seed=N` reproduces a session; `?shot=start|play|end`
  stages the screenshot scenes.
- **Sound** — every cue is synthesized with WebAudio; no audio assets.

## Layout

```
game/index.html      page shell
game/src/config.js   species table and tuning
game/src/random.js   seeded RNG
game/src/world.js    cast / bite / fight simulation
game/src/render.js   dusk lake rendering and HUD
game/src/input.js    one-button keyboard + pointer input
game/src/audio.js    synthesized WebAudio cues
game/src/shots.js    deterministic screenshot scenes
game/src/main.js     screens, clock, score
main.ts              make.fun entrypoint (writes dossier.json)
serve.ts             zero-dependency local server
```
