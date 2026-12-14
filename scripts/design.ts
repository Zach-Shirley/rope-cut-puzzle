// Level design helper. For a level (sparks ignored), searches for the most forgiving winning move list: every move gets
// a random timing error (sd 8 frames) and the list is scored by how often it still wins. Then checks that no shorter
// move list wins, places three sparks where most of the jittered winning runs pass, and prints per-move windows.
// Usage: vite-node scripts/design.ts -- <id> [seconds=40]
import { LEVELS } from '../src/levels';
import { World, replay, type Action, type LevelDef } from '../src/physics';
const ARGS = process.argv.slice(2).filter(a => a !== '--');
const FORCE = ARGS.find(a => a.startsWith('--g='))?.slice(4); // only consider this move pattern, e.g. --g='hook0 cut0 hook1 cut1'
const A = ARGS.filter(a => !a.startsWith('--'));
const id = A[0], SECS = Number(A[1] ?? 40);
const d0 = LEVELS.find(l => l.id === id)!;
const d: LevelDef = { ...d0, sparks: [] };
let seed = 99; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
const set: Omit<Action, 't'>[] = [];
const nr = (d.ropes?.length ?? 0) + (d.snags?.length ?? 0) + (d.hooks?.length ?? 0);
for (let i = 0; i < nr; i++) set.push({ k: 'cut', i } as any);
(d.puffs ?? []).forEach((_, i) => set.push({ k: 'puff', i } as any));
(d.magnets ?? []).forEach((_, i) => set.push({ k: 'mag', i } as any));
(d.hooks ?? []).forEach((_, i) => set.push({ k: 'hook', i } as any));
if (d.bubbles?.length) set.push({ k: 'pop' } as any);
if (d.flip) set.push({ k: 'flip' } as any);
const MAXT = 720;
// any win counts for shortcuts: the game does not check which mechanics were used
const won = (l: LevelDef, a: Action[]) => replay(l, a, 720).state === 'won';
const win = (l: LevelDef, a: Action[]) => { const r = replay(l, a, MAXT); return r.state === 'won' && r.used; };
const NZ = Array.from({ length: 60 }, () => Array.from({ length: 8 }, () => Math.max(-20, Math.min(20, gauss() * 8))));
const jit = (a: Action[], n: number[]) => a.map((x, j) => ({ ...x, t: Math.max(0, Math.round(x.t + n[j])) }));
const rate = (l: LevelDef, a: Action[], need3 = false) => NZ.filter(n => { const r = replay(l, jit(a, n), MAXT); return r.state === 'won' && r.used && (!need3 || r.sparks === 3); }).length / NZ.length;
function rollout(): Action[] {
  const w = new World(d), acts: Action[] = []; const p = 1 / (10 + rnd() * 60);
  while (w.state === 'play' && w.t < 500) {
    if (rnd() < p) { const a = { ...set[Math.floor(rnd() * set.length)], t: w.t } as Action; const before = w.events.length; w.apply(a); if (w.events.length > before && !w.events.some(e => e.k === 'hookmiss')) acts.push(a); }
    w.events = []; w.step(); w.events = [];
  }
  return w.state === 'won' ? acts : [];
}
// 1. find winning move lists
const t0 = Date.now(); const found: Action[][] = [];
while (Date.now() - t0 < SECS * 400 && found.length < 400 * (FORCE ? 3 : 1)) { const a = rollout(); if (a.length && win(d, a)) found.push(a); }
const key = (a: Action[]) => a.map(x => x.k + ((x as any).i ?? '')).join(' ');
const groups = new Map<string, Action[][]>(); for (const a of found) (groups.get(key(a)) ?? groups.set(key(a), []).get(key(a))!).push(a);
console.log(id, 'wins found', found.length, [...groups].map(([k, v]) => `${k} x${v.length}`).sort((a, b) => a.length - b.length).slice(0, 8).join(' | '));
// 2. anneal times for every short group, keep the best
let best = { a: [] as Action[], r: -1 };
const order = [...groups].filter(([k]) => !FORCE || k === FORCE).sort((x, y) => x[0].split(' ').length - y[0].split(' ').length || y[1].length - x[1].length).slice(0, 4);
for (const [, list] of order) {
  let a = list[0], r = rate(d, a);
  const t1 = Date.now();
  while (Date.now() - t1 < SECS * 150) {
    const b = a.map(x => ({ ...x })); const j = Math.floor(rnd() * b.length); b[j].t = Math.max(0, Math.round(b[j].t + gauss() * 10));
    if (!win(d, b)) continue; const rb = rate(d, b); if (rb >= r) { a = b; r = rb; }
  }
  if (r > best.r) best = { a, r };
}
const a = best.a.sort((x, y) => x.t - y.t);
// 3. shorter lists: does any proper subset win at any timing?
let shortcut = '';
if (won(d, [])) shortcut = 'no moves';
for (let m = 1; m < (1 << a.length) - 1 && !shortcut; m++) {
  const sub = a.filter((_, i) => m >> i & 1);
  for (let k = 0; k < 400 && !shortcut; k++) { const s = sub.map(x => ({ ...x, t: Math.floor(rnd() * 420) })); if (won(d, s)) shortcut = key(s) + ' ' + JSON.stringify(s.map(x => x.t)); }
  for (let k = 0; k < 300 && !shortcut; k++) { const s = sub.map(x => ({ ...x, t: Math.max(0, x.t + Math.round(gauss() * 25)) })); if (won(d, s)) shortcut = key(s) + ' near ' + JSON.stringify(s.map(x => x.t)); }
}
// 4. sparks where the jittered winning runs pass
const path = (acts: Action[]) => { const w = new World(d); const s = [...acts].sort((x, y) => x.t - y.t); let k = 0; const p: { x: number; y: number }[] = []; while (w.state === 'play' && w.t < MAXT) { while (k < s.length && s[k].t <= w.t) w.apply(s[k++]); w.step(); p.push({ x: w.orb.x, y: w.orb.y }); } return p; };
const runs = NZ.map(n => jit(a, n)).filter(x => win(d, x)).map(path);
const c0 = path(a).filter((p, i) => i % 2 === 0 && p.x > 30 && p.x < 450 && p.y > 40 && p.y < 770 && Math.hypot(p.x - d.orb.x, p.y - d.orb.y) > 55 && Math.hypot(p.x - d.goal.x, p.y - d.goal.y) > 65);
const c = c0.filter((p, i) => c0.findIndex(q => Math.hypot(p.x - q.x, p.y - q.y) < 9) === i);
const hit = c.map(p => runs.map(q => q.some(v => Math.hypot(v.x - p.x, v.y - p.y) < 40)));
let bs = { n: -1, s: [] as { x: number; y: number }[] };
for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) for (let k = j + 1; k < c.length; k++) {
  const t = [i, j, k], m = Math.min(...[[i, j], [j, k], [i, k]].map(([x, y]) => Math.hypot(c[x].x - c[y].x, c[x].y - c[y].y)));
  if (m < 65) continue;
  const n = runs.filter((_, q) => t.every(z => hit[z][q])).length + Math.min(m, 140) / 1000;
  if (n > bs.n) bs = { n, s: t.map(z => ({ x: Math.round(c[z].x), y: Math.round(c[z].y) })) };
}
const d3 = { ...d0, sparks: bs.s };
const r3 = replay(d3, a, MAXT);
const wins3 = (b: Action[]) => { const r = replay(d3, b, MAXT); return r.state === 'won' && r.used && r.sparks === 3; };
const winds = a.map((_, i) => { let lo = 0, hi = 0; const ok = (dt: number) => wins3(a.map((x, j) => j === i ? { ...x, t: Math.max(0, x.t + dt) } : x)); if (!ok(0)) return 0; while (lo > -60 && ok(lo - 1)) lo--; while (hi < 60 && ok(hi + 1)) hi++; return hi - lo + 1; });
console.log(id, 'jitter win', best.r.toFixed(2), '3-spark', rate(d3, a, true).toFixed(2), 'windows S', winds.join(','), 'shortcut:', shortcut || 'none', 'sol3', r3.state, r3.sparks);
console.log(`  sparks: ${JSON.stringify(bs.s)}`);
console.log(`  "${id}": ${JSON.stringify(a)}`);
