# Rope Cut Puzzle

**Cut the ropes. Swing the glowberry. Feed the shadow.**

Rope Cut Puzzle is a physics puzzle game for phone and desktop. A glowing berry hangs on ropes. Swipe to cut them, swing it past thorns, and drop it into the mouth of Mox, a hungry little shadow creature. Grab the three sparks on the way for a perfect score.

**Play it:** https://zach-shirley.github.io/rope-cut-puzzle/

**Status:** Finished (v1.0). 24 levels in 3 worlds. Every level has a stored three-spark solution that the test suite replays on the real physics.

![Rope Cut Puzzle screenshot](docs/screenshot.png)

## How to play

- **Swipe** across a rope to cut it. On a keyboard, press the rope's number (`1`–`9`; the numbers show next to each anchor once you press a key).
- Feed the glowberry to **Mox**. Collect up to **3 sparks** per level.
- **Thorns** pop the berry, and it is also lost if it leaves the screen. Either way the level restarts on its own.
- **Bubbles** float the berry upward. Tap the berry (or press `Space`) to pop its bubble.
- **Gust pods** blow a puff of air where they point when you tap them (`Z`, `X`, `C`).
- **Snag rings** (dashed circles) catch the berry with a fresh rope when it passes through.
- **Drums** bounce the berry. **Glowstones** are solid and deflect it.
- **Drift hooks** slide on rails. **Orbit thorns** patrol back and forth.
- The **Gravity** button (`G`) flips which way things fall.
- `R` restarts, `Esc` pauses, and `Enter` goes to the next level from the win screen.

Each mechanic gets its own introduction level with a one-line hint before it is mixed with the others.

### Worlds

| World | Levels | New ideas |
|---|---|---|
| Ember Hollow | 1-1 to 1-8 | ropes, swing timing, thorns, snag rings |
| Tidelight Vault | 2-1 to 2-8 | bubbles, gust pods, drums |
| Starforge | 3-1 to 3-8 | glowstones, drift hooks, orbit thorns, gravity flip |

Levels unlock in order. Progress and best sparks are saved in the browser (`localStorage`).

## Run it locally

```bash
npm install
npm run dev        # http://127.0.0.1:5431
npm test           # level and physics tests
npm run build      # production build in dist/
npm run solve      # re-solve any level whose stored solution no longer works
```

The base path is configurable for self-hosting under a sub-path, for example the Foundry Arcade hub:

```bash
BASE_PATH=/play/rope-cut-puzzle/ npm run build
# or: npx vite build --base=/play/rope-cut-puzzle/
```

**Deployment:** GitHub Pages, built by `.github/workflows/pages.yml` on every push to `main` (it runs the tests, then builds with `BASE_PATH=/rope-cut-puzzle/`).

It is a PWA. A generated service worker precaches every built file, so after one visit it plays offline at `/` or under any base path.

## How it works

- **Physics** (`src/physics.ts`): a deterministic fixed-step verlet simulation at 60 steps per second. The berry is a single point. Each intact rope is a hard maximum-length constraint to its anchor, which gives clean pendulum swings. The rope chains you see are light verlet chains pinned to the anchor and the berry. They are drawn but never pull the berry, so *where* you cut a rope never changes the puzzle.
- **Rendering** (`src/render.ts`): Canvas 2D, all drawn in code: gradients, glows, particles and the Mox character. There are no image files.
- **Audio** (`src/audio.ts`): Web Audio synthesis only. Each world has its own original ambient track (pad, sub bass and a plucked arpeggio), and every sound effect is generated in code.
- **Levels** (`src/levels.ts`): plain data in a 480×800 world, scaled to fit any screen.

## Verification

- **Automated (vitest):** `tests/levels.test.ts`
  - Every one of the 24 levels is replayed from its stored solution in `src/solutions.json` on the real physics, and must finish with Mox fed, **all 3 sparks** collected, and the level's featured mechanic actually used (for example the gravity flip in 3-7).
  - No level can be won by doing nothing.
  - The physics is deterministic, ropes never stretch past their length, a swipe cuts a rope, and thorns pop the berry.
- **Solver tools:** `scripts/solve.ts` (random rollouts plus hill-climbing), `scripts/grid.ts` (exhaustive timing search) and `scripts/trace.ts` (prints the berry's path and draws SVG maps). They found the stored solutions on the real simulation, and the solver measures how forgiving each one is by shifting every action by ±2 and ±4 frames.
- **Browser checks:** headless Chromium screenshots at desktop size and at 375 px wide (no sideways scroll), console error checks, and an offline reload under `/play/rope-cut-puzzle/`.
- **AI play-test:** a Claude subagent played the game in a browser with real swipes, keys and menus, and its findings were fixed.
- **Not tested:** real phones and tablets (only emulated touch and viewport), real players in the target age group, and sound quality on real speakers.

## Known limitations

- Ropes don't collide with anything. They pass through thorns and glowstones, and only the berry collides.
- The solver proves each level *can* be beaten with three sparks. Some solutions need tight timing, so a few levels may feel hard for younger players.
- Progress is saved per browser only. There are no accounts and no cloud sync.

## Story

Rope Cut Puzzle (working title Snipshade) was built in one night as part of a batch of genre games for Zach Shirley's [Foundry Arcade](https://foundry-arcade.vercel.app). The brief was a rope-cutting physics puzzler in the spirit of the genre, but with its own creature, art, name and levels, made for players around 11 to 13. Mox, the glowberries and the three worlds are original to this project.

## AI assistance and Zach's role

The game was written by Claude (Anthropic) working as a coding agent: physics, levels, rendering, audio, the solver and the tests. Zach set the brief (genre, audience, mechanics list, 20+ levels in 2–3 worlds, the dark cinematic visual direction), the publication standard and the review gates. Level beatability was checked by machine (solver plus replay tests), and a separate AI agent play-tested it in a browser.

## Attribution

No third-party assets. All art is drawn in code, and all music and sound effects are synthesised in code. The fonts are system fonts.

## License

No license. All rights reserved; source is public to read.
