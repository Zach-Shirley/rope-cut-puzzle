// Moves each spark to the spot on the solution's path that nearby winning variants (each action
// shifted by up to ±W frames) also pass closest to, so a slightly early or late move still gets all 3.
// Usage: vite-node scripts/widen.ts -- <id> [W] ['<base solution json>'] [--free]
import { LEVELS } from '../src/levels';
import { World, replay, type Action, ORB_R, SPARK_R } from '../src/physics';
import sols from '../src/solutions.json';

const args = process.argv.slice(2);
const id = args[0], W = Number(args[1] ?? 6);
const free = args.includes('--free');
const d = LEVELS.find(l => l.id === id)!;
const base: Action[] = args[2] && args[2].startsWith('[') ? JSON.parse(args[2]) : (sols as Record<string, Action[]>)[id];
const path = (acts: Action[]) => {
  const w = new World(d); let k = 0; const pts: { x: number; y: number }[] = [];
  const a = [...acts].sort((x, y) => x.t - y.t);
  while (w.state === 'play' && w.t < 1200) { while (k < a.length && a[k].t <= w.t) w.apply(a[k++]); w.step(); pts.push({ x: w.orb.x, y: w.orb.y }); }
  return { pts, won: w.state === 'won' };
};
const variants: { x: number; y: number }[][] = [];
base.forEach((_, i) => {
  for (let dt = -W; dt <= W; dt++) {
    if (!dt) continue;
    const v = base.map((x, j) => j === i ? { ...x, t: Math.max(0, x.t + dt) } : x);
    const r = replay(d, v);
    if (r.state === 'won' && r.used) variants.push(path(v).pts);
  }
});
const central = path(base).pts;
const reach = ORB_R + SPARK_R - 4;
const minD = (p: { x: number; y: number }, pts: { x: number; y: number }[]) => Math.min(...pts.map(q => Math.hypot(q.x - p.x, q.y - p.y)));
// coverage of a point = how many variants pass within reach
const cov = (p: { x: number; y: number }) => variants.filter(v => minD(p, v) < reach).length;
const okPt = (p: { x: number; y: number }) => p.x > 34 && p.x < 446 && p.y > 50 && p.y < 760 && Math.hypot(p.x - d.goal.x, p.y - d.goal.y) > 70 && Math.hypot(p.x - d.orb.x, p.y - d.orb.y) > 55;
const cands = central.filter((_, i) => i % 2 === 0).filter(okPt).map(p => ({ p, c: cov(p) }));
const out: { x: number; y: number }[] = [];
if (free) {
  const n = cands.length;
  for (const f of [0.2, 0.5, 0.8]) {
    const seg = cands.slice(Math.floor(n * (f - 0.15)), Math.ceil(n * (f + 0.15)));
    seg.sort((a, b) => b.c - a.c);
    const pick = seg.find(s => out.every(q => Math.hypot(q.x - s.p.x, q.y - s.p.y) > 70));
    if (pick) out.push(pick.p);
  }
} else {
  for (const s of d.sparks) {
    const near = cands.filter(c => Math.hypot(c.p.x - s.x, c.p.y - s.y) < 110 && out.every(q => Math.hypot(q.x - c.p.x, q.y - c.p.y) > 60));
    near.sort((a, b) => b.c - a.c || Math.hypot(a.p.x - s.x, a.p.y - s.y) - Math.hypot(b.p.x - s.x, b.p.y - s.y));
    out.push(near[0]?.p ?? s);
  }
}
const sparks = out.map(p => ({ x: Math.round(p.x), y: Math.round(p.y) }));
console.log(`${id} variants=${variants.length} sparks: ${JSON.stringify(sparks)} coverage: ${out.map(p => cov(p)).join(',')}`);
