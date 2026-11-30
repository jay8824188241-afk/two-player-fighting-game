# two-player-fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jay8824188241-afk/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jay8824188241-afk/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Duel of the Two Lanterns** — a complete two-player fighting game on one keyboard. MINA the Swift Lantern faces TORU the Heavy Lantern on a night rooftop strung with paper lanterns. Health bars, a shared-round timer, meter, and best-of-three rounds. Three moves with genuinely different ranges: a fast palm strike, a long sweep kick, and a lantern flame fireball that crosses the whole arena. Block to chip away damage, jump over sweeps, build meter on hits, and spend 30 meter on a fireball. Static files only, zero network requests, original canvas art and synthesised WebAudio sound.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. (Or serve `game/` with any static file server and open `game/index.html`.)

## Controls

| | P1 — MINA | P2 — TORU |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Palm strike (fast, short) | F | J |
| Sweep kick (slow, long) | G | K |
| Lantern flame (costs 30 meter) | H | L |

Enter or click **START DUEL** to begin, R for a rematch, P to pause. The first fighter to take two rounds wins the night.

## How it is built

- `game/index.html` + `game/src/*.js` — plain static files, no libraries, no build step, no network requests.
- `game/src/world.js` — fixed 60 Hz simulation: movement, jumping, blocking, hitstun, knockback, hitstop, projectiles, meter, rounds, best-of-three, and a deterministic bot used for screenshots.
- `game/src/render.js` — all art drawn in canvas: night sky, moon, skyline, swaying paper lanterns, and the two fighters.
- `game/src/input.js` — two players on one keyboard, with one-shot presses queued so a fast tap is never lost, plus input buffering out of hitstun.
- `game/src/audio.js` — sound effects synthesised with WebAudio; no audio files.
- `game/src/shots.js` — `?shot=start|play|special|end&seed=N` stages real gameplay frames for the screenshots in `screenshots/`.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.

## Screenshots

`1-title.jpg` title screen · `2-fight.jpg` mid-fight · `3-fireball.jpg` lantern flame in flight · `4-ko.jpg` K.O., round decided. All four are real renders of this game's own code, staged with `shots.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=d1n6bjq8&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
