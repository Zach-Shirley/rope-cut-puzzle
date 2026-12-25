# Rope Cut Puzzle

**Cut the ropes. Swing the glowberry. Feed the shadow.**

Rope Cut Puzzle is a physics puzzle game for phone and desktop. A glowing berry hangs on ropes. Swipe to cut them, swing it past thorns, and drop it into the mouth of Mox, a hungry little shadow creature. Grab the three sparks on the way for a perfect score.

**Play it:** https://zach-shirley.github.io/rope-cut-puzzle/

**Status:** Finished (v1.7). 48 levels in 6 worlds. Every level has a stored three-spark solution that the test suite replays on the real physics.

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
- **Wind streams** push the berry along their arrows. **Warp rings** send it out of their twin ring, and any ropes snap as it passes through.
- **Lodestones** pull the berry while they are switched on. Tap one (or press `A`, `S`, `D`) to switch it on or off. Close up, a lodestone holds the berry until you let go.
- **Hook posts** throw a fresh rope to the berry: tap one (or press `Q`, `W`, `E`) while the berry is inside its dotted ring, which lights up while a throw would land. Each post throws once.
- The **⇅ Gravity** button in the top bar (`G`) flips which way things fall.
- **🐢 Steady** (menu or pause screen, or `T`) runs time at 60% so every timing window lasts longer in real time. The physics are unchanged, so sparks and stars still count. After four misses on one level the game suggests it.
- After a miss, a faint dotted **ghost** of the last try's path stays on the board, so you can see how early or late you were. A miss that passes close to Mox says "So close!"
- Each level keeps your **best time** (game time, so Steady mode doesn't cost you), shown on the win screen and the level tile.
- `R` restarts, `Esc` pauses, and `Enter` goes to the next level from the win screen.

Each mechanic gets its own introduction level with a one-line hint before it is mixed with the others.

### Worlds

| World | Levels | New ideas |
|---|---|---|
| Ember Hollow | 1-1 to 1-8 | ropes, swing timing, thorns, snag rings |
| Tidelight Vault | 2-1 to 2-8 | bubbles, gust pods, drums |
| Starforge | 3-1 to 3-8 | glowstones, drift hooks, orbit thorns, gravity flip |
| Skyloom | 4-1 to 4-8 | wind streams, warp rings, then mixed with bubbles, snags, gust pods and thorns |
| Lodestone Deep | 5-1 to 5-8 | lodestones (switchable magnets): catch and release, relays between two, then mixed with bubbles, warp rings and gust pods |
| Hookwood | 6-1 to 6-8 | hook posts: catch the berry with a rope you throw, hand it from post to post, then mixed with drums, bubbles and a patrolling thorn |

Levels unlock in order. Hookwood (added in v1.7) opens after 5-8, so saves from earlier versions carry straight on. Progress and best sparks are saved in the browser (`localStorage`).

**Sparks and crowns:** each level has 3 sparks (the stars). The level select shows each world's spark count, and a world whose 24 sparks are all collected is marked **♛ Crowned**. The main menu shows total sparks and crowns.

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
- **Audio** (`src/audio.ts`): Web Audio synthesis only. Each world has its own original ambient track (pad, sub bass and a plucked arpeggio; Lodestone Deep adds a distant bell), and every sound effect is generated in code. Effects are tuned to the current world's key, panned left or right by where they happen on the board, and slightly varied in pitch so repeats don't sound mechanical. The music dips under a win or a loss and is muffled behind the pause and menu screens. A compressor on the master output keeps stacked effects from clipping on phone speakers.
- **Levels** (`src/levels.ts`): plain data in a 480×800 world, scaled to fit any screen.

## Verification

- **Automated (vitest):** `tests/levels.test.ts`
  - Every one of the 48 levels is replayed from its stored solution in `src/solutions.json` on the real physics, and must finish with Mox fed, **all 3 sparks** collected, and the level's featured mechanic actually used (for example the gravity flip in 3-7).
  - No level can be won by doing nothing.
  - The physics is deterministic, ropes never stretch past their length, a swipe cuts a rope, and thorns pop the berry.
- **Solver tools:** `scripts/solve.ts` (random rollouts plus hill-climbing), `scripts/grid.ts` (exhaustive timing search) `scripts/trace.ts` (prints the berry's path and draws SVG maps) and `scripts/sweep.ts` (lists the frames where one move still wins). They found the stored solutions on the real simulation, and the solver measures how forgiving each one is by shifting every action by ±2 and ±4 frames.
- **Browser checks:** headless Chromium screenshots at desktop size and at 375 px wide (no sideways scroll), console error checks, and an offline reload under `/play/rope-cut-puzzle/`.
- **AI play-test:** a Claude (Sonnet) subagent played the live build in Chromium with real mouse, touch and keyboard input: the first-run flow, all 24 levels won with 3 sparks, keyboard-only play, and a 375×740 touch layout. Verdict: ship, with zero console errors. It found the 3-spark timing windows too tight on several levels. Sparks were then moved to where nearby trajectories overlap, the pickup radius was enlarged, and 3-5 and 3-6 were simplified. Other fixes from its report: the hint hides on your first move, the Gravity button sits beside the board on desktop, gravity arrows no longer cover gust pods, and the level grid shows level names.
- **AI play-test 2 (World 4):** a second subagent played the new Skyloom levels and rechecked mobile. It found that 4-2 needed an exact frame-perfect stagger, that 4-8's perfect run was tight, that the floating Gravity button covered the thorn strip on a phone, and that the world tabs had uneven heights. 4-2 was redesigned as a single-rope swing into the wind (about 10 frames to win with all sparks, repeating every swing). 4-8 got a wider stored line. The Gravity button moved into the top bar, and the tabs now share one height.
- **AI play-test 3 (World 5):** a Sonnet subagent played Lodestone Deep with real clicks, swipes, taps and keys. It solved 7 of 8 levels by experimenting, and 5-7 with all 3 sparks only after being given the intended line. All 8 stored solutions won with 3 sparks on every try. On a 375 px touch screen, lodestone taps registered reliably, with no sideways scroll. The star and crown counts were correct, and there were zero console errors. From its report: 5-2 and 5-7 got short hints, the duplicate "Levels" button on the final win screen was removed, and the world tabs now share equal widths.
- **Timing windows** (`scripts/windows.ts`, and `scripts/windows2.ts` for win-only next to all-sparks): for each stored solution, how many frames each move can shift and still win. v1.4 reworked 15 levels whose moves allowed only 4 to 9 frames (1-3, 1-4, 1-5, 1-7, 1-8, 2-3, 2-6, 2-8, 3-2, 3-5, 3-6, 3-7, 3-8, 4-4, 4-8). `scripts/forgive2.ts` moved each level's goal or the berry's starting point and kept the smallest change that made the tightest move allow at least 12 to 18 frames. Sparks were then re-placed on the new paths with `scripts/widen.ts`. v1.6 loosened the last three tight ones (2-7, 3-8, 5-8) with `scripts/robust.ts`, which adds random timing errors to every move and keeps small layout changes that win more often: 3-8 went from 6 frames to 28, and 5-8 from 19 to 38. Each move on its own now allows at least 9 frames to win, and most allow 12 to 120. Steady mode (60% speed) adds two thirds more real time on top.
- **World 6 (v1.7)** was laid out with `scripts/design.ts` (finds the most forgiving move list when every move gets a random timing error of about 8 frames, checks shorter move lists, and places the sparks where most of those runs pass) and `scripts/goalscan.ts` (moves Mox to spots the berry can only reach after throwing a hook). A test confirms that no World 6 level can be won without a hook. Tightest single move for all three sparks: 6-1 121 frames, 6-2 121, 6-3 54, 6-4 28, 6-5 30, 6-6 30, 6-7 102, 6-8 23.
- **Quality pass, 2026-12-10:** an automated run played all 40 levels in order from a fresh save at 375x812, using the game's own screens and touch-style input. `scripts/novice.ts` estimates difficulty by playing each level's moves at random times.
- **Not tested:** real phones and tablets (only emulated touch and viewport), real players in the target age group, and sound quality on real speakers.

## Known limitations

- Ropes don't collide with anything. They pass through thorns and glowstones, and only the berry collides.
- The tests prove each level *can* be beaten with three sparks. A few all-sparks routes are still tight: the last gust in 2-7 has about 10 frames. Steady mode helps, and simply feeding Mox is easier.
- Not tested on real phones; headless rendering only. Performance on low-end devices is unknown.
- Progress is saved per browser only. There are no accounts and no cloud sync.

## Story

Rope Cut Puzzle (working title Snipshade) was built in one night as part of a batch of genre games for Zach Shirley's [Foundry Arcade](https://foundry-arcade.vercel.app). The brief was a rope-cutting physics puzzler in the spirit of the genre, but with its own creature, art, name and levels, made for players around 11 to 13. Mox, the glowberries and the three worlds are original to this project.

## AI assistance and Zach's role

The game was written by Claude (Anthropic) working as a coding agent: physics, levels, rendering, audio, the solver and the tests. Zach set the brief (genre, audience, mechanics list, 20+ levels in 2–3 worlds, the dark cinematic visual direction), the publication standard and the review gates. Level beatability was checked by machine (solver plus replay tests), and a separate AI agent play-tested it in a browser.

## Attribution

No third-party assets. All art is drawn in code, and all music and sound effects are synthesised in code. The fonts are system fonts.

## License

No license. All rights reserved; source is public to read.
