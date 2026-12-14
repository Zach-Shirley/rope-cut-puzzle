// Forgiveness search under jitter: every move gets a random timing error (sd 8 frames) and a layout is scored by
// how often it still wins. Climbs over small layout changes and move times, then places sparks where winning runs pass.
// Usage: vite-node scripts/robust.ts -- <id> [iterations=1500] [penalty=0.0012]
import { LEVELS } from '../src/levels';
import { World, replay, type Action, type LevelDef } from '../src/physics';
import sols from '../src/solutions.json';
const A = process.argv.slice(2).filter(a => a !== '--');
const id = A[0], ITER = Number(A[1] ?? 1500), PEN = Number(A[2] ?? 0.0012);
const base = LEVELS.find(l => l.id === id)!;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
type Knob = { get: (d: LevelDef) => number; set: (d: LevelDef, v: number) => void; s: number; lo: number; hi: number };
const K = (f: (d: any) => any, key: string, s: number, lo: number, hi: number): Knob => ({ get: d => f(d)[key], set: (d, v) => { f(d)[key] = Math.round(v); }, s, lo, hi });
const goal = [K(d => d.goal, 'x', 15, 60, 600), K(d => d.goal, 'y', 15, 100, 720)];
const KNOBS: Record<string, Knob[]> = {
  '2-7': [...goal, K(d => d.puffs[0], 'y', 12, 260, 330), K(d => d.puffs[1], 'y', 12, 520, 680), K(d => d.thorns[0], 'r', 2, 18, 26)],
  '3-8': [...goal, K(d => d.ropes[0].rail, 'dx', 8, 24, 80), K(d => d.ropes[0].rail, 'period', 20, 160, 320), K(d => d.bubbles[0], 'x', 12, 90, 220), K(d => d.bubbles[0], 'y', 12, 500, 640), K(d => d.puffs[0], 'y', 12, 320, 520), K(d => d.thorns[0], 'x', 10, 240, 340), K(d => d.thorns[0], 'y', 12, 340, 520), K(d => d.thorns[0], 'r', 2, 18, 26), K(d => d.thorns[0].move, 'dy', 10, 60, 130), K(d => d.thorns[0].move, 'period', 20, 160, 300)],
  '6-8': [...goal, K(d => d.hooks[1], 'x', 12, 260, 400), K(d => d.hooks[1], 'y', 12, 340, 500), K(d => d.hooks[2], 'x', 12, 120, 260), K(d => d.hooks[2], 'y', 12, 480, 640), K(d => d.thorns[0], 'x', 12, 240, 400), K(d => d.thorns[0], 'y', 12, 560, 700)],
  '5-8': [...goal, K(d => d.magnets[0], 'x', 10, 60, 140), K(d => d.magnets[0], 'y', 10, 260, 380), K(d => d.magnets[1], 'x', 10, 340, 600), K(d => d.magnets[1], 'y', 10, 260, 400)],
};
const knobs = KNOBS[id];
const N = 80, noise: number[][] = Array.from({ length: N }, () => Array.from({ length: 6 }, () => Math.max(-20, Math.min(20, gauss() * 8))));
const jit = (a: Action[], n: number[]) => a.map((x, j) => ({ ...x, t: Math.max(0, Math.round(x.t + n[j])) }));
const won = (d: LevelDef, a: Action[]) => { const r = replay(d, a, 600); return r.state === 'won' && r.used; };
const rate = (d: LevelDef, a: Action[]) => noise.reduce((s, n) => s + (won(d, jit(a, n)) ? 1 : 0), 0) / N;
// no shortcut: the level must not be winnable with fewer moves
const shortcut = (d: LevelDef, a0: Action[]) => {
  // World 6: only hook-free wins count as shortcuts (other hook routes are allowed)
  const a = d.hooks ? a0.filter(x => x.k !== 'hook') : a0;
  if (d.hooks) { for (let t = 0; t < 400; t += 4) if (replay(d, [{ k: 'cut', i: 0, t }], 600).state === 'won') return true; return false; }
  const w = (x: Action[]) => replay(d, x, 600).state === 'won';
  if (w([])) return true;
  for (const x of a) for (let t = 0; t < 240; t += 6) if (w([{ ...x, t }])) return true;
  if (a.length > 2) for (const x of a) for (const y of a) if (x !== y) for (let t = 0; t < 130; t += 9) for (let u = t; u < t + 130; u += 9) if (w([{ ...x, t }, { ...y, t: u }])) return true;
  return false;
};
const dist = (d: LevelDef) => knobs.reduce((s, k) => s + Math.abs(k.get(d) - k.get(base)), 0);
let d: LevelDef = structuredClone(base), a = (sols as any)[id].map((x: Action) => ({ ...x })) as Action[];
let r = rate(d, a), val = r; console.log(id, 'now', r, 'shortcut', shortcut(d, a));
for (let it = 0; it < ITER; it++) {
  const T = 0.05 * (1 - it / ITER);
  const d2 = structuredClone(d), a2 = a.map(x => ({ ...x }));
  if (rnd() < 0.7) { const c = 1 + Math.floor(rnd() * 3); for (let i = 0; i < c; i++) { const k = knobs[Math.floor(rnd() * knobs.length)]; k.set(d2, Math.max(k.lo, Math.min(k.hi, k.get(d2) + gauss() * k.s))); } }
  if (rnd() < 0.7) { const j = Math.floor(rnd() * a2.length); a2[j].t = Math.max(0, Math.min(420, Math.round(a2[j].t + gauss() * 12))); }
  const all = d2.sparks; d2.sparks = [];
  const r2 = rate(d2, a2), v2 = r2 - PEN * dist(d2); d2.sparks = all;
  if (v2 > val - T * rnd() && r2 > 0 && !shortcut(d2, a2)) { d = d2; a = a2; r = r2; val = v2; }
}
// sparks: the three path points that most winning jittered runs all pass
const path = (a: Action[]) => { const w = new World({ ...d, sparks: [] }); const acts = [...a].sort((x, y) => x.t - y.t); let k = 0; const p: { x: number; y: number }[] = []; while (w.state === 'play' && w.t < 600) { while (k < acts.length && acts[k].t <= w.t) w.apply(acts[k++]); w.step(); p.push({ x: w.orb.x, y: w.orb.y }); } return p; };
const runs = noise.map(n => jit(a, n)).filter(x => won(d, x)).map(path);
const c = path(a).filter((p, i) => i % 2 === 0 && Math.hypot(p.x - d.orb.x, p.y - d.orb.y) > 50 && Math.hypot(p.x - d.goal.x, p.y - d.goal.y) > 62);
const cand = c.filter((p, i) => c.findIndex(q => Math.hypot(p.x - q.x, p.y - q.y) < 8) === i).map(p => ({ p, hit: runs.map(q => q.some(v => Math.hypot(v.x - p.x, v.y - p.y) < 42)) }));
let best = { n: -1, s: [] as any[] };
for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) for (let k = j + 1; k < cand.length; k++) {
  const t = [cand[i], cand[j], cand[k]]; const m = Math.min(...[[0, 1], [1, 2], [0, 2]].map(([x, y]) => Math.hypot(t[x].p.x - t[y].p.x, t[x].p.y - t[y].p.y)));
  if (m < 60) continue;
  const n = runs.filter((_, q) => t.every(z => z.hit[q])).length + Math.min(m, 100) / 1000;
  if (n > best.n) best = { n, s: t.map(z => ({ x: Math.round(z.p.x), y: Math.round(z.p.y) })) };
}
console.log(id, 'best win', r, '3-spark', best.n / N, 'shortcut', shortcut(d, a), 'sparks', JSON.stringify(best.s), 'sol', JSON.stringify(a));
const { sparks: _s, ...rest } = d; console.log(JSON.stringify(rest));
