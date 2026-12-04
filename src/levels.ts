// Snipshade levels: 3 worlds × 8 levels. Coordinates are in a 480×800 world.
// Each new mechanic gets its own introduction level with a short hint.
import type { LevelDef } from './physics';

export interface WorldDef { name: string; sub: string; hue: [string, string, string]; accent: string }
export const WORLDS: WorldDef[] = [
  { name: 'Ember Hollow', sub: 'Warm caves where Mox first wakes up hungry', hue: ['#1a0508', '#3a0b12', '#07020a'], accent: '#ff6a4d' },
  { name: 'Tidelight Vault', sub: 'Sunken halls full of bubbles and breezes', hue: ['#03121c', '#06303f', '#02060c'], accent: '#3fe0d0' },
  { name: 'Starforge', sub: 'A drifting forge where even gravity bends', hue: ['#0c0418', '#2a0c44', '#04020a'], accent: '#c77dff' },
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
    sparks: [{ x: 330, y: 326 }, { x: 400, y: 330 }, { x: 345, y: 560 }],
  },
  {
    id: '1-3', name: 'Pendulum', intro: 'Let it swing, then snip at the right moment.',
    ropes: [{ x: 130, y: 110, len: 235 }], orb: { x: 340, y: 210 }, goal: { x: 110, y: 690 },
    sparks: [{ x: 300, y: 275 }, { x: 226, y: 390 }, { x: 168, y: 555 }],
  },
  {
    id: '1-4', name: 'Thornfloor', intro: 'Thorns pop the glowberry. Keep it clear!',
    ropes: [{ x: 240, y: 100, len: 150 }, { x: 420, y: 160, len: 200 }], orb: { x: 240, y: 250 }, goal: { x: 400, y: 690 },
    strips: [{ x1: 120, y1: 500, x2: 300, y2: 500 }],
    sparks: [{ x: 330, y: 330 }, { x: 350, y: 452 }, { x: 410, y: 560 }],
  },
  {
    id: '1-5', name: 'Three Knots',
    ropes: [{ x: 80, y: 120, len: 200 }, { x: 240, y: 80, len: 170 }, { x: 400, y: 120, len: 200 }], orb: { x: 240, y: 250 }, goal: { x: 100, y: 690 },
    strips: [{ x1: 180, y1: 520, x2: 420, y2: 520 }],
    thorns: [{ x: 240, y: 420, r: 22 }],
    sparks: [{ x: 120, y: 316 }, { x: 60, y: 330 }, { x: 110, y: 560 }],
  },
  {
    id: '1-6', name: 'Snag Ring', intro: 'Dashed rings grab the berry with a fresh rope when it passes through.',
    ropes: [{ x: 120, y: 100, len: 160 }], orb: { x: 230, y: 200 }, snags: [{ x: 310, y: 340, r: 110 }], goal: { x: 400, y: 690 },
    strips: [{ x1: 60, y1: 620, x2: 250, y2: 620 }],
    sparks: [{ x: 196, y: 352 }, { x: 300, y: 450 }, { x: 390, y: 560 }],
  },
  {
    id: '1-7', name: 'Hand to Hand',
    ropes: [{ x: 150, y: 110, len: 150 }], orb: { x: 290, y: 160 }, snags: [{ x: 300, y: 390, r: 90 }, { x: 400, y: 520, r: 85 }], goal: { x: 400, y: 700 },
    strips: [{ x1: 30, y1: 620, x2: 330, y2: 620 }],
    sparks: [{ x: 300, y: 360 }, { x: 335, y: 473 }, { x: 410, y: 520 }],
  },
  {
    id: '1-8', name: 'Hollow Heart',
    ropes: [{ x: 100, y: 100, len: 170 }], orb: { x: 260, y: 150 }, snags: [{ x: 330, y: 420, r: 95 }], goal: { x: 400, y: 700 },
    thorns: [{ x: 230, y: 580, r: 24 }, { x: 330, y: 250, r: 22 }],
    strips: [{ x1: 40, y1: 720, x2: 260, y2: 720 }], need: ['snag'],
    sparks: [{ x: -500, y: -500 }, { x: -600, y: -600 }, { x: -700, y: -700 }],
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
    sparks: [{ x: -500, y: -500 }, { x: -600, y: -600 }, { x: -700, y: -700 }],
  },
  {
    id: '2-3', name: 'Gust Pod', intro: 'Tap a gust pod to blow the berry the way it points.',
    ropes: [{ x: 120, y: 100, len: 180 }], orb: { x: 120, y: 280 }, puffs: [{ x: 50, y: 420, a: 0 }], goal: { x: 390, y: 690 },
    strips: [{ x1: 60, y1: 720, x2: 300, y2: 720 }],
    sparks: [{ x: 120, y: 360 }, { x: 220, y: 470 }, { x: 330, y: 590 }],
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
    ropes: [{ x: 360, y: 100, len: 150 }], orb: { x: 360, y: 250 }, puffs: [{ x: 440, y: 400, a: 180 }],
    drums: [{ x: 210, y: 660, a: -100, w: 50 }], goal: { x: 100, y: 530 },
    thorns: [{ x: 360, y: 480, r: 24 }], need: ['puff', 'bounce'],
    sparks: [{ x: -500, y: -500 }, { x: -600, y: -600 }, { x: -700, y: -700 }],
  },
  {
    id: '2-7', name: 'Current',
    ropes: [{ x: 240, y: 90, len: 140 }], orb: { x: 240, y: 230 }, bubbles: [{ x: 240, y: 470 }],
    puffs: [{ x: 440, y: 300, a: 180 }, { x: 40, y: 600, a: 0 }], goal: { x: 400, y: 680 },
    strips: [{ x1: 140, y1: 40, x2: 470, y2: 40 }], thorns: [{ x: 240, y: 620, r: 26 }],
    sparks: [{ x: 166, y: 212 }, { x: 280, y: 360 }, { x: 330, y: 650 }],
  },
  {
    id: '2-8', name: 'Tidelight Crown',
    ropes: [{ x: 120, y: 140, len: 160 }], orb: { x: 120, y: 300 }, bubbles: [{ x: 120, y: 520 }],
    puffs: [{ x: 40, y: 300, a: 0 }], drums: [{ x: 330, y: 640, a: -75, w: 50 }], goal: { x: 420, y: 380 },
    strips: [{ x1: 40, y1: 650, x2: 220, y2: 650 }, { x1: 40, y1: 50, x2: 300, y2: 50 }], thorns: [{ x: 250, y: 200, r: 22 }],
    need: ['bubble', 'puff', 'pop', 'bounce'],
    sparks: [{ x: -500, y: -500 }, { x: -600, y: -600 }, { x: -700, y: -700 }],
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
    ropes: [{ x: 240, y: 110, len: 160, rail: { dx: 150, dy: 0, period: 200 } }], orb: { x: 240, y: 270 }, goal: { x: 390, y: 690 },
    strips: [{ x1: 60, y1: 700, x2: 300, y2: 700 }],
    sparks: [{ x: 330, y: 320 }, { x: 370, y: 450 }, { x: 390, y: 580 }],
  },
  {
    id: '3-3', name: 'Orbit Thorn', intro: 'Moving thorns patrol the forge. Wait for a gap.',
    ropes: [{ x: 240, y: 100, len: 170 }], orb: { x: 240, y: 270 }, goal: { x: 240, y: 690 },
    thorns: [{ x: 240, y: 480, r: 26, move: { dx: 170, dy: 0, period: 150, phase: -1.5 } }],
    sparks: [{ x: 240, y: 380 }, { x: 240, y: 470 }, { x: 240, y: 580 }],
  },
  {
    id: '3-4', name: 'Upside Down', intro: 'Tap the gravity button (or press G) to flip which way things fall.',
    ropes: [{ x: 240, y: 560, len: 140 }], orb: { x: 240, y: 420 }, goal: { x: 240, y: 110 }, flip: true,
    sparks: [{ x: 240, y: 340 }, { x: 240, y: 260 }, { x: 240, y: 180 }],
  },
  {
    id: '3-5', name: 'Flip Side',
    ropes: [{ x: 100, y: 110, len: 180 }], orb: { x: 250, y: 200 }, goal: { x: 380, y: 140 }, flip: true,
    strips: [{ x1: 40, y1: 760, x2: 440, y2: 760 }],
    sparks: [{ x: 160, y: 420 }, { x: 280, y: 450 }, { x: 360, y: 280 }],
  },
  {
    id: '3-6', name: 'Rail Yard',
    ropes: [{ x: 240, y: 90, len: 150, rail: { dx: 160, dy: 0, period: 240 } }], orb: { x: 240, y: 240 },
    snags: [{ x: 120, y: 440, r: 100 }], goal: { x: 370, y: 700 },
    thorns: [{ x: 335, y: 560, r: 24, move: { dx: 0, dy: 100, period: 160 } }], strips: [{ x1: 30, y1: 740, x2: 220, y2: 740 }],
    need: ['snag'],
    sparks: [{ x: -500, y: -500 }, { x: -600, y: -600 }, { x: -700, y: -700 }],
  },
  {
    id: '3-7', name: 'Starfall',
    ropes: [{ x: 240, y: 90, len: 150 }], orb: { x: 240, y: 240 },
    pegs: [{ x: 222, y: 450, r: 28 }], goal: { x: 410, y: 140 }, flip: true,
    thorns: [{ x: 330, y: 330, r: 22, move: { dx: 0, dy: 50, period: 140 } }],
    need: ['peg', 'flip'],
    sparks: [{ x: -500, y: -500 }, { x: -600, y: -600 }, { x: -700, y: -700 }],
  },
  {
    id: '3-8', name: 'Forge Heart',
    ropes: [{ x: 140, y: 90, len: 150, rail: { dx: 60, dy: 0, period: 200 } }], orb: { x: 140, y: 240 },
    bubbles: [{ x: 130, y: 560 }], puffs: [{ x: 40, y: 420, a: 0 }], goal: { x: 420, y: 220 }, flip: true,
    thorns: [{ x: 290, y: 400, r: 24, move: { dx: 0, dy: 120, period: 180 } }],
    strips: [{ x1: 30, y1: 720, x2: 450, y2: 720 }, { x1: 30, y1: 40, x2: 330, y2: 40 }],
    need: ['bubble', 'puff'],
    sparks: [{ x: -500, y: -500 }, { x: -600, y: -600 }, { x: -700, y: -700 }],
  },
];
