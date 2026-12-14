// Rope Cut Puzzle levels: 3 worlds × 8 levels. Coordinates are in a 480×800 world.
// Each new mechanic gets its own introduction level with a short hint.
import type { LevelDef } from './physics';

export interface WorldDef { name: string; sub: string; hue: [string, string, string]; accent: string }
export const WORLDS: WorldDef[] = [
  { name: 'Ember Hollow', sub: 'Warm caves where Mox first wakes up hungry', hue: ['#1a0508', '#3a0b12', '#07020a'], accent: '#ff6a4d' },
  { name: 'Tidelight Vault', sub: 'Sunken halls full of bubbles and breezes', hue: ['#03121c', '#06303f', '#02060c'], accent: '#3fe0d0' },
  { name: 'Starforge', sub: 'A drifting forge where even gravity bends', hue: ['#0c0418', '#2a0c44', '#04020a'], accent: '#c77dff' },
  { name: 'Skyloom', sub: 'Night winds and warp rings high above the clouds', hue: ['#031110', '#0b302b', '#010605'], accent: '#ffd166' },
  { name: 'Lodestone Deep', sub: 'Old mines where humming lodestones tug the berry', hue: ['#040a18', '#0d1c3c', '#01030a'], accent: '#6ea8ff' },
  { name: 'Hookwood', sub: 'An old orchard of hook posts: throw a line to catch the berry', hue: ['#0a1006', '#22300e', '#030502'], accent: '#b5e655' },
];
export const PER_WORLD = 8;

export const LEVELS: LevelDef[] = [
  // ---------------- World 1: Ember Hollow ----------------
  {
    id: '1-1', name: 'First Snip', intro: 'Swipe across the rope to cut it. Feed the glowberry to Mox!',
    ropes: [{ x: 240, y: 100, len: 170 }], orb: { x: 240, y: 270 }, goal: { x: 240, y: 660 },
    sparks: [{ x: 240, y: 380 }, { x: 240, y: 470 }, { x: 240, y: 560 }],
  },
  {
    id: '1-2', name: 'Two Threads', intro: 'Cut one rope and the berry swings on the other. Timing is everything.',
    ropes: [{ x: 110, y: 120, len: 210 }, { x: 370, y: 120, len: 210 }], orb: { x: 240, y: 285 }, goal: { x: 330, y: 680 },
    sparks: [{ x: 173, y: 320 }, { x: 44, y: 318 }, { x: 223, y: 370 }],
  },
  {
    id: '1-3', name: 'Pendulum', intro: 'Let it swing, then snip at the right moment.',
    ropes: [{ x: 130, y: 110, len: 193 }], orb: { x: 200, y: 290 }, goal: { x: 110, y: 690 },
    sparks: [{ x: 104, y: 302 }, { x: 96, y: 380 }, { x: 105, y: 540 }],
  },
  {
    id: '1-4', name: 'Thornfloor', intro: 'Thorns pop the glowberry. Keep it clear!',
    ropes: [{ x: 240, y: 100, len: 143 }, { x: 420, y: 160, len: 250 }], orb: { x: 180, y: 230 }, goal: { x: 400, y: 690 },
    strips: [{ x1: 120, y1: 500, x2: 300, y2: 500 }],
    sparks: [{ x: 242, y: 243 }, { x: 302, y: 291 }, { x: 330, y: 379 }],
  },
  {
    id: '1-5', name: 'Three Knots',
    ropes: [{ x: 80, y: 120, len: 246 }, { x: 240, y: 80, len: 162 }, { x: 400, y: 120, len: 149 }], orb: { x: 300, y: 230 }, goal: { x: 100, y: 690 },
    strips: [{ x1: 180, y1: 520, x2: 420, y2: 520 }],
    thorns: [{ x: 240, y: 420, r: 22 }],
    sparks: [{ x: 241, y: 242 }, { x: 175, y: 278 }, { x: 161, y: 363 }],
  },
  {
    id: '1-6', name: 'Snag Ring', intro: 'Dashed rings grab the berry with a fresh rope when it passes through.',
    ropes: [{ x: 120, y: 100, len: 160 }], orb: { x: 230, y: 200 }, snags: [{ x: 310, y: 340, r: 110 }], goal: { x: 400, y: 690 },
    strips: [{ x1: 60, y1: 620, x2: 250, y2: 620 }],
    sparks: [{ x: 201, y: 340 }, { x: 293, y: 449 }, { x: 414, y: 554 }],
  },
  {
    id: '1-7', name: 'Hand to Hand',
    ropes: [{ x: 150, y: 110, len: 140 }], orb: { x: 290, y: 100 }, snags: [{ x: 300, y: 390, r: 90 }, { x: 400, y: 520, r: 85 }], goal: { x: 400, y: 700 },
    strips: [{ x1: 30, y1: 620, x2: 330, y2: 620 }],
    sparks: [{ x: 279, y: 300 }, { x: 371, y: 497 }, { x: 386, y: 604 }],
  },
  {
    id: '1-8', name: 'Hollow Heart',
    ropes: [{ x: 100, y: 100, len: 170 }], orb: { x: 260, y: 150 }, snags: [{ x: 330, y: 420, r: 95 }], goal: { x: 400, y: 580 },
    thorns: [{ x: 230, y: 580, r: 24 }, { x: 330, y: 250, r: 22 }],
    strips: [{ x1: 40, y1: 720, x2: 260, y2: 720 }], need: ['snag'],
    sparks: [{ x: 190, y: 244 }, { x: 256, y: 277 }, { x: 284, y: 503 }],
  },

  // ---------------- World 2: Tidelight Vault ----------------
  {
    id: '2-1', name: 'Float', intro: 'Bubbles lift the glowberry. Tap the bubble to pop it.',
    ropes: [{ x: 240, y: 330, len: 120 }], orb: { x: 240, y: 450 }, bubbles: [{ x: 240, y: 580 }], goal: { x: 240, y: 150 },
    sparks: [{ x: 240, y: 520 }, { x: 240, y: 380 }, { x: 240, y: 260 }],
  },
  {
    id: '2-2', name: 'Pop Drop', intro: 'This berry starts in a bubble. Cut it loose, then tap to pop it right above Mox.',
    ropes: [{ x: 120, y: 660, len: 190 }], orb: { x: 300, y: 600 }, bubbles: [{ x: 300, y: 600 }], goal: { x: 110, y: 430 },
    strips: [{ x1: 60, y1: 60, x2: 420, y2: 60 }], need: ['pop'],
    sparks: [{ x: 262, y: 532 }, { x: 193, y: 484 }, { x: 150, y: 440 }],
  },
  {
    id: '2-3', name: 'Gust Pod', intro: 'Tap a gust pod to blow the berry the way it points.',
    ropes: [{ x: 120, y: 100, len: 280 }], orb: { x: 120, y: 380 }, puffs: [{ x: 50, y: 420, a: 0 }], goal: { x: 390, y: 690 },
    strips: [{ x1: 60, y1: 720, x2: 300, y2: 720 }],
    sparks: [{ x: 188, y: 372 }, { x: 260, y: 385 }, { x: 312, y: 447 }],
  },
  {
    id: '2-4', name: 'Bubble Breeze',
    ropes: [{ x: 90, y: 480, len: 110 }], orb: { x: 90, y: 590 }, bubbles: [{ x: 90, y: 690 }], puffs: [{ x: 40, y: 420, a: 0 }], goal: { x: 390, y: 160 },
    strips: [{ x1: 40, y1: 40, x2: 300, y2: 40 }], thorns: [{ x: 300, y: 420, r: 24 }],
    sparks: [{ x: 90, y: 480 }, { x: 200, y: 330 }, { x: 290, y: 215 }],
  },
  {
    id: '2-5', name: 'Drumskin', intro: 'Drums bounce the berry back up. Aim for them!',
    ropes: [{ x: 120, y: 100, len: 160 }], orb: { x: 120, y: 260 }, drums: [{ x: 140, y: 650, a: -70, w: 50 }], goal: { x: 342, y: 465 },
    strips: [{ x1: 250, y1: 760, x2: 470, y2: 760 }],
    sparks: [{ x: 125, y: 420 }, { x: 190, y: 552 }, { x: 250, y: 470 }],
  },
  {
    id: '2-6', name: 'Echo Hall',
    ropes: [{ x: 360, y: 100, len: 214 }], orb: { x: 320, y: 310 }, puffs: [{ x: 440, y: 400, a: 180 }],
    drums: [{ x: 210, y: 660, a: -100, w: 50 }], goal: { x: 100, y: 530 },
    thorns: [{ x: 360, y: 480, r: 24 }], need: ['puff', 'bounce'],
    sparks: [{ x: 332, y: 366 }, { x: 294, y: 441 }, { x: 238, y: 570 }],
  },
  {
    id: '2-7', name: 'Current',
    ropes: [{ x: 240, y: 90, len: 140 }], orb: { x: 240, y: 230 }, bubbles: [{ x: 240, y: 470 }],
    puffs: [{ x: 440, y: 300, a: 180 }, { x: 40, y: 600, a: 0 }], goal: { x: 400, y: 680 },
    strips: [{ x1: 140, y1: 40, x2: 470, y2: 40 }], thorns: [{ x: 240, y: 620, r: 26 }],
    sparks: [{ x: 186, y: 219 }, { x: 293, y: 220 }, { x: 338, y: 465 }],
  },
  {
    id: '2-8', name: 'Tidelight Crown',
    ropes: [{ x: 120, y: 140, len: 160 }], orb: { x: 120, y: 300 }, bubbles: [{ x: 120, y: 520 }],
    puffs: [{ x: 40, y: 300, a: 0 }], drums: [{ x: 250, y: 700, a: -80, w: 50 }], goal: { x: 410, y: 360 },
    strips: [{ x1: 40, y1: 650, x2: 220, y2: 650 }, { x1: 40, y1: 50, x2: 300, y2: 50 }],
    need: ['bubble', 'puff', 'pop'],
    sparks: [{ x: 120, y: 410 }, { x: 120, y: 512 }, { x: 174, y: 267 }],
  },

  // ---------------- World 3: Starforge ----------------
  {
    id: '3-1', name: 'Glowstones', intro: 'Glowstones are solid. Bank the berry off them.',
    ropes: [{ x: 110, y: 100, len: 150 }], orb: { x: 110, y: 250 }, pegs: [{ x: 98, y: 470, r: 26 }], goal: { x: 248, y: 705 },
    strips: [{ x1: 30, y1: 720, x2: 200, y2: 720 }],
    sparks: [{ x: 110, y: 380 }, { x: 200, y: 520 }, { x: 216, y: 600 }],
  },
  {
    id: '3-2', name: 'Drift Hooks', intro: 'Some hooks slide on rails. Watch the rhythm.',
    ropes: [{ x: 240, y: 110, len: 72, rail: { dx: 150, dy: 0, period: 200 } }], orb: { x: 280, y: 170 }, goal: { x: 390, y: 690 },
    strips: [{ x1: 60, y1: 700, x2: 300, y2: 700 }],
    sparks: [{ x: 374, y: 181 }, { x: 149, y: 175 }, { x: 222, y: 199 }],
  },
  {
    id: '3-3', name: 'Orbit Thorn', intro: 'Moving thorns patrol the forge. Wait for a gap.',
    ropes: [{ x: 240, y: 100, len: 170 }], orb: { x: 240, y: 270 }, goal: { x: 240, y: 690 },
    thorns: [{ x: 240, y: 480, r: 26, move: { dx: 170, dy: 0, period: 150, phase: -1.5 } }],
    sparks: [{ x: 240, y: 380 }, { x: 240, y: 470 }, { x: 240, y: 580 }],
  },
  {
    id: '3-4', name: 'Upside Down', intro: 'Tap the ⇅ gravity button at the top (or press G) to flip which way things fall.',
    ropes: [{ x: 240, y: 560, len: 140 }], orb: { x: 240, y: 420 }, goal: { x: 240, y: 110 }, flip: true,
    sparks: [{ x: 240, y: 340 }, { x: 240, y: 260 }, { x: 240, y: 180 }],
  },
  {
    id: '3-5', name: 'Flip Side',
    ropes: [{ x: 100, y: 110, len: 148 }], orb: { x: 170, y: 240 }, goal: { x: 380, y: 140 }, flip: true,
    strips: [{ x1: 40, y1: 760, x2: 440, y2: 760 }],
    sparks: [{ x: 87, y: 257 }, { x: 142, y: 302 }, { x: 347, y: 357 }],
  },
  {
    id: '3-6', name: 'Rail Yard',
    ropes: [{ x: 240, y: 90, len: 194, rail: { dx: 160, dy: 0, period: 240 } }], orb: { x: 200, y: 280 },
    snags: [{ x: 130, y: 450, r: 125 }], goal: { x: 370, y: 700 },
    thorns: [{ x: 345, y: 520, r: 22, move: { dx: 0, dy: 60, period: 200 } }], strips: [{ x1: 30, y1: 740, x2: 220, y2: 740 }],
    need: ['snag'],
    sparks: [{ x: 217, y: 368 }, { x: 113, y: 574 }, { x: 190, y: 560 }],
  },
  {
    id: '3-7', name: 'Starfall',
    ropes: [{ x: 240, y: 90, len: 150 }], orb: { x: 240, y: 240 },
    pegs: [{ x: 222, y: 450, r: 28 }], goal: { x: 410, y: 615 }, flip: true,
    thorns: [{ x: 330, y: 330, r: 22, move: { dx: 0, dy: 50, period: 140 } }],
    need: ['peg', 'flip'],
    sparks: [{ x: 240, y: 320 }, { x: 248, y: 411 }, { x: 300, y: 458 }],
  },
  {
    id: '3-8', name: 'Forge Heart',
    ropes: [{ x: 140, y: 90, len: 150, rail: { dx: 24, dy: 0, period: 220 } }], orb: { x: 140, y: 240 },
    bubbles: [{ x: 159, y: 554 }], puffs: [{ x: 40, y: 458, a: 0 }], goal: { x: 404, y: 181 }, flip: true,
    thorns: [{ x: 277, y: 388, r: 23, move: { dx: 0, dy: 121, period: 190 } }],
    strips: [{ x1: 30, y1: 720, x2: 450, y2: 720 }, { x1: 30, y1: 40, x2: 330, y2: 40 }],
    need: ['bubble', 'puff'],
    sparks: [{ x: 90, y: 238 }, { x: 138, y: 336 }, { x: 154, y: 451 }],
  },
  // ---------------- World 4: Skyloom ----------------
  {
    id: '4-1', name: 'Crosswind', intro: 'Wind streams push the berry along the arrows.',
    ropes: [{ x: 160, y: 110, len: 150 }], orb: { x: 160, y: 260 }, goal: { x: 390, y: 690 },
    winds: [{ x: 90, y: 340, w: 330, h: 260, a: 0, f: 0.45 }], strips: [{ x1: 60, y1: 720, x2: 260, y2: 720 }],
    need: ['wind'], sparks: [{ x: 160, y: 320 }, { x: 173, y: 397 }, { x: 228, y: 503 }],
  },
  {
    id: '4-2', name: 'Headwind',
    ropes: [{ x: 300, y: 110, len: 150 }], orb: { x: 430, y: 180 }, goal: { x: 120, y: 690 },
    winds: [{ x: 40, y: 330, w: 400, h: 200, a: 180, f: 0.3 }], thorns: [{ x: 340, y: 640, r: 26 }],
    strips: [{ x1: 250, y1: 730, x2: 450, y2: 730 }], need: ['wind'], sparks: [{ x: 341, y: 254 }, { x: 258, y: 254 }, { x: 225, y: 320 }],
  },
  {
    id: '4-3', name: 'Warp Ring', intro: 'Drop into a warp ring and pop out of its twin. Ropes snap as you pass through!',
    ropes: [{ x: 120, y: 110, len: 160 }], orb: { x: 120, y: 270 }, portals: [{ ax: 120, ay: 500, bx: 370, by: 180 }], goal: { x: 370, y: 690 },
    strips: [{ x1: 40, y1: 640, x2: 220, y2: 640 }], need: ['warp'], sparks: [{ x: 120, y: 343 }, { x: 120, y: 467 }, { x: 370, y: 330 }],
  },
  {
    id: '4-4', name: 'Thorn Gate',
    ropes: [{ x: 240, y: 100, len: 160 }], orb: { x: 360, y: 180 }, portals: [{ ax: 100, ay: 262, bx: 420, by: 610 }], goal: { x: 360, y: 712 },
    strips: [{ x1: 160, y1: 560, x2: 460, y2: 560 }], thorns: [{ x: 240, y: 420, r: 24 }], need: ['warp'], sparks: [{ x: 318, y: 240 }, { x: 215, y: 258 }, { x: 136, y: 232 }],
  },
  {
    id: '4-5', name: 'Lift Off',
    ropes: [{ x: 120, y: 420, len: 120 }], orb: { x: 120, y: 540 }, bubbles: [{ x: 120, y: 650 }], goal: { x: 360, y: 260 },
    winds: [{ x: 60, y: 120, w: 140, h: 260, a: 0, f: 0.2 }], strips: [{ x1: 40, y1: 50, x2: 440, y2: 50 }, { x1: 40, y1: 740, x2: 440, y2: 740 }],
    need: ['bubble', 'wind'], sparks: [{ x: 120, y: 480 }, { x: 122, y: 330 }, { x: 270, y: 232 }],
  },
  {
    id: '4-6', name: 'Loop Line',
    ropes: [{ x: 360, y: 100, len: 150 }], orb: { x: 360, y: 250 }, portals: [{ ax: 360, ay: 480, bx: 90, by: 160 }],
    snags: [{ x: 180, y: 380, r: 100 }], goal: { x: 260, y: 700 }, thorns: [{ x: 90, y: 560, r: 24 }],
    strips: [{ x1: 300, y1: 620, x2: 460, y2: 620 }], need: ['warp', 'snag'], sparks: [{ x: 360, y: 387 }, { x: 262, y: 323 }, { x: 154, y: 477 }],
  },
  {
    id: '4-7', name: 'Gale',
    ropes: [{ x: 240, y: 90, len: 140 }], orb: { x: 240, y: 230 }, puffs: [{ x: 440, y: 420, a: 180 }],
    winds: [{ x: 40, y: 480, w: 400, h: 120, a: 0, f: 0.16 }], goal: { x: 90, y: 700 },
    thorns: [{ x: 240, y: 380, r: 22, move: { dx: 110, dy: 0, period: 180 } }], strips: [{ x1: 200, y1: 740, x2: 460, y2: 740 }],
    need: ['puff', 'wind'], sparks: [{ x: 240, y: 290 }, { x: 240, y: 367 }, { x: 181, y: 473 }],
  },
  {
    id: '4-8', name: 'Skyloom Crown',
    ropes: [{ x: 100, y: 100, len: 243 }, { x: 260, y: 100, len: 268 }], orb: { x: 140, y: 340 }, bubbles: [{ x: 380, y: 600 }],
    portals: [{ ax: 100, ay: 470, bx: 380, by: 420 }], winds: [{ x: 220, y: 120, w: 220, h: 130, a: 180, f: 0.18 }], goal: { x: 72, y: 215 },
    strips: [{ x1: 40, y1: 720, x2: 440, y2: 720 }], thorns: [{ x: 240, y: 330, r: 22 }], need: ['warp', 'bubble'], sparks: [{ x: 74, y: 342 }, { x: 388, y: 490 }, { x: 380, y: 570 }],
  },
  // ---------------- World 5: Lodestone Deep ----------------
  {
    id: '5-1', name: 'First Pull', intro: 'Tap the lodestone (or press A) to switch its pull on. Tap again to let go.',
    ropes: [{ x: 120, y: 110, len: 150 }], orb: { x: 120, y: 260 }, magnets: [{ x: 300, y: 500 }], goal: { x: 300, y: 690 },
    need: ['mag'], sparks: [{ x: 120, y: 320 }, { x: 124, y: 399 }, { x: 158, y: 516 }],
  },
  {
    id: '5-2', name: 'Swing Pull', intro: 'Pull the berry with the lodestone, let go so it swings, then cut at the top of the swing.',
    ropes: [{ x: 240, y: 100, len: 200 }], orb: { x: 240, y: 300 }, magnets: [{ x: 80, y: 330 }], goal: { x: 390, y: 690 },
    strips: [{ x1: 40, y1: 740, x2: 260, y2: 740 }], need: ['mag'], sparks: [{ x: 129, y: 266 }, { x: 298, y: 291 }, { x: 360, y: 335 }],
  },
  {
    id: '5-3', name: 'Hold It',
    ropes: [{ x: 240, y: 100, len: 150 }], orb: { x: 240, y: 250 }, magnets: [{ x: 360, y: 420 }], goal: { x: 340, y: 700 },
    thorns: [{ x: 240, y: 470, r: 26 }, { x: 340, y: 580, r: 24, move: { dx: 110, dy: 0, period: 170 } }], need: ['cling', 'unmag'], sparks: [{ x: 269, y: 344 }, { x: 320, y: 428 }, { x: 359, y: 540 }],
  },
  {
    id: '5-4', name: 'Relay',
    ropes: [{ x: 90, y: 110, len: 130 }], orb: { x: 90, y: 240 }, magnets: [{ x: 200, y: 380 }, { x: 350, y: 540 }], goal: { x: 350, y: 710 },
    strips: [{ x1: 40, y1: 750, x2: 290, y2: 750 }], need: ['mag', 'unmag'], sparks: [{ x: 172, y: 406 }, { x: 227, y: 462 }, { x: 326, y: 569 }],
  },
  {
    id: '5-5', name: 'Rising Pull',
    ropes: [{ x: 160, y: 250, len: 150 }], orb: { x: 160, y: 400 }, bubbles: [{ x: 160, y: 560 }], magnets: [{ x: 360, y: 360 }], goal: { x: 350, y: 160 },
    strips: [{ x1: 40, y1: 60, x2: 300, y2: 60 }], need: ['bubble', 'mag'], sparks: [{ x: 230, y: 381 }, { x: 300, y: 342 }, { x: 360, y: 250 }],
  },
  {
    id: '5-6', name: 'Warp Pull',
    ropes: [{ x: 100, y: 100, len: 140 }], orb: { x: 100, y: 240 }, portals: [{ ax: 100, ay: 520, bx: 380, by: 200 }], magnets: [{ x: 350, y: 440 }],
    goal: { x: 330, y: 705 }, thorns: [{ x: 422, y: 690, r: 24 }], need: ['warp', 'mag', 'unmag'], sparks: [{ x: 100, y: 377 }, { x: 376, y: 468 }, { x: 351, y: 540 }],
  },
  {
    id: '5-7', name: 'Pull and Puff', intro: 'Switch the lodestone on first. Then puff the berry toward it and cut while it swings.',
    ropes: [{ x: 380, y: 100, len: 150 }], orb: { x: 380, y: 250 }, puffs: [{ x: 445, y: 250, a: 180 }], magnets: [{ x: 140, y: 470 }], goal: { x: 110, y: 700 },
    strips: [{ x1: 175, y1: 745, x2: 440, y2: 745 }], need: ['mag', 'puff'], sparks: [{ x: 278, y: 216 }, { x: 208, y: 327 }, { x: 141, y: 600 }],
  },
  {
    id: '5-8', name: 'Lodestone Crown',
    ropes: [{ x: 240, y: 100, len: 170 }], orb: { x: 240, y: 270 }, magnets: [{ x: 87, y: 310 }, { x: 408, y: 307 }],
    strips: [{ x1: 40, y1: 760, x2: 440, y2: 760 }], goal: { x: 401, y: 167 },
    need: ['mag', 'unmag'], sparks: [{ x: 185, y: 261 }, { x: 303, y: 258 }, { x: 361, y: 219 }],
  },
  // ---------------- World 6: Hookwood ----------------
  {
    id: '6-1', name: 'First Hook', intro: 'Tap the hook post while the berry is inside its glowing ring: it throws a fresh rope.',
    ropes: [{ x: 120, y: 110, len: 140 }], orb: { x: 120, y: 250 }, hooks: [{ x: 230, y: 300 }], goal: { x: 290, y: 405 },
    strips: [{ x1: 30, y1: 775, x2: 450, y2: 775 }], need: ['hook'], sparks: [{ x: 120, y: 316 }, { x: 142, y: 383 }, { x: 218, y: 420 }],
  },
  {
    id: '6-2', name: 'Swap Hands',
    ropes: [{ x: 100, y: 100, len: 140 }], orb: { x: 100, y: 240 }, hooks: [{ x: 200, y: 320 }], goal: { x: 318, y: 349 },
    strips: [{ x1: 30, y1: 775, x2: 450, y2: 775 }], need: ['hook'], sparks: [{ x: 100, y: 300 }, { x: 147, y: 437 }, { x: 290, y: 411 }],
  },
  {
    id: '6-3', name: 'Two Posts',
    ropes: [{ x: 100, y: 100, len: 130 }], orb: { x: 100, y: 230 }, hooks: [{ x: 200, y: 300 }, { x: 330, y: 450 }], goal: { x: 430, y: 470 },
    thorns: [{ x: 120, y: 560, r: 30 }], strips: [{ x1: 30, y1: 775, x2: 450, y2: 775 }], need: ['hook'], sparks: [{ x: 100, y: 296 }, { x: 186, y: 421 }, { x: 269, y: 548 }],
  },
  {
    id: '6-4', name: 'Bramble Bridge',
    ropes: [{ x: 90, y: 100, len: 140 }], orb: { x: 90, y: 240 }, hooks: [{ x: 190, y: 310 }, { x: 330, y: 330 }], goal: { x: 350, y: 345 },
    strips: [{ x1: 30, y1: 600, x2: 330, y2: 600 }, { x1: 30, y1: 775, x2: 450, y2: 775 }], need: ['hook'], sparks: [{ x: 90, y: 306 }, { x: 159, y: 428 }, { x: 288, y: 383 }],
  },
  {
    id: '6-5', name: 'Rebound Catch',
    ropes: [{ x: 100, y: 100, len: 140 }], orb: { x: 100, y: 240 }, drums: [{ x: 100, y: 700, a: -90, w: 50 }], hooks: [{ x: 210, y: 330 }], goal: { x: 340, y: 420 },
    strips: [{ x1: 30, y1: 775, x2: 450, y2: 775 }], need: ['hook', 'bounce'], sparks: [{ x: 100, y: 306 }, { x: 100, y: 448 }, { x: 100, y: 605 }],
  },
  {
    id: '6-6', name: 'Float and Grab',
    ropes: [{ x: 110, y: 380, len: 140 }], orb: { x: 110, y: 520 }, bubbles: [{ x: 110, y: 620 }], hooks: [{ x: 220, y: 330 }], goal: { x: 248, y: 454 },
    strips: [{ x1: 30, y1: 775, x2: 450, y2: 775 }], need: ['hook', 'bubble'], sparks: [{ x: 110, y: 582 }, { x: 110, y: 464 }, { x: 110, y: 345 }],
  },
  {
    id: '6-7', name: 'Patrol',
    ropes: [{ x: 110, y: 90, len: 150 }], orb: { x: 110, y: 240 }, hooks: [{ x: 220, y: 300 }], goal: { x: 300, y: 400 },
    thorns: [{ x: 140, y: 440, r: 22, move: { dx: 60, dy: 0, period: 200 } }], strips: [{ x1: 30, y1: 775, x2: 450, y2: 775 }], need: ['hook'], sparks: [{ x: 110, y: 300 }, { x: 139, y: 396 }, { x: 237, y: 424 }],
  },
  {
    id: '6-8', name: 'Hookwood Crown',
    ropes: [{ x: 80, y: 100, len: 120 }], orb: { x: 80, y: 220 }, hooks: [{ x: 190, y: 280 }, { x: 322, y: 420 }, { x: 189, y: 591 }], goal: { x: 427, y: 718 },
    thorns: [{ x: 331, y: 666, r: 24 }], strips: [{ x1: 30, y1: 775, x2: 450, y2: 775 }], need: ['hook'], sparks: [{ x: 80, y: 274 }, { x: 116, y: 381 }, { x: 215, y: 403 }],
  },
];
