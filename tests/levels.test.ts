import { describe, it, expect } from 'vitest';
import { LEVELS, WORLDS, PER_WORLD } from '../src/levels';
import { replay, World, type Action } from '../src/physics';
import sols from '../src/solutions.json';

const S = sols as Record<string, Action[]>;

describe('level set', () => {
  it('has 5 worlds of 8 levels with unique ids and 3 sparks each', () => {
    expect(WORLDS.length).toBe(5);
    expect(LEVELS.length).toBe(WORLDS.length * PER_WORLD);
    expect(new Set(LEVELS.map(l => l.id)).size).toBe(LEVELS.length);
    for (const l of LEVELS) expect(l.sparks.length).toBe(3);
  });
  it('does not end on its own: with no input the berry never reaches Mox', () => {
    for (const l of LEVELS) expect(replay(l, []).state, l.id).not.toBe('won');
  });
});

describe('every level is beatable with all three sparks', () => {
  for (const l of LEVELS) {
    it(`${l.id} ${l.name}`, () => {
      const sol = S[l.id];
      expect(sol, 'stored solution').toBeTruthy();
      const r = replay(l, sol);
      expect(r.state).toBe('won');
      expect(r.sparks).toBe(3);
      expect(r.used, `uses ${l.need?.join(', ')}`).toBe(true);
    });
  }
});

describe('physics', () => {
  it('is deterministic', () => {
    const l = LEVELS[2];
    const a = replay(l, S[l.id]), b = replay(l, S[l.id]);
    expect(a.t).toBe(b.t);
    expect(a.world.orb.x).toBe(b.world.orb.x);
  });
  it('a rope never stretches past its length', () => {
    const w = new World(LEVELS[1]);
    for (let i = 0; i < 300; i++) {
      w.step();
      for (const r of w.ropes) expect(Math.hypot(w.orb.x - r.ax, w.orb.y - r.ay)).toBeLessThanOrEqual(r.len + 0.01);
    }
  });
  it('a swipe across a rope cuts it', () => {
    const w = new World(LEVELS[0], true);
    const r = w.ropes[0];
    const mid = r.pts[Math.floor(r.pts.length / 2)];
    expect(w.swipe(mid.x - 40, mid.y, mid.x + 40, mid.y)).toBe(true);
    expect(r.cut).toBe(true);
  });
  it('thorns pop the berry', () => {
    const l = LEVELS.find(x => x.id === '1-4')!;
    const w = new World(l);
    w.cutRope(0); w.cutRope(1);
    for (let i = 0; i < 400 && w.state === 'play'; i++) w.step();
    expect(w.state).toBe('lost');
  });
  it('a switched-on lodestone holds the berry, and letting go drops it', () => {
    const l = LEVELS.find(x => x.id === '5-3')!;
    const w = new World(l);
    w.mag(0); w.cutRope(0);
    for (let i = 0; i < 200; i++) w.step();
    const held = { x: w.orb.x, y: w.orb.y };
    expect(w.state).toBe('play');
    expect(Math.hypot(held.x - 360, held.y - 420)).toBeLessThan(50);
    w.mag(0);
    for (let i = 0; i < 20; i++) w.step();
    expect(w.orb.y).toBeGreaterThan(held.y + 10);
  });
});
