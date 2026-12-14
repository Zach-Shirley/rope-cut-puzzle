// For a level and a move list, moves Mox over a grid and reports, per position, the tightest move's window
// (frames it can shift alone and still win). Prints the best positions. Sparks ignored.
// Usage: vite-node scripts/goalscan.ts -- <id> '<moves json>' [radius=120] [step=15]
import { LEVELS } from '../src/levels';
import { replay, type Action, type LevelDef } from '../src/physics';
const A = process.argv.slice(2).filter(a => a !== '--');
const d0 = { ...LEVELS.find(l => l.id === A[0])!, sparks: [] } as LevelDef;
const sol: Action[] = JSON.parse(A[1]); const R = Number(A[2] ?? 120), S = Number(A[3] ?? 15);
// any win counts for shortcuts: the game does not check which mechanics were used
const won = (l: LevelDef, a: Action[]) => replay(l, a, 720).state === 'won';
const win = (d: LevelDef, a: Action[]) => { const r = replay(d, a, 720); return r.state === 'won' && r.used; };
function windows(d: LevelDef, a0: Action[]) {
  // shift the whole list's later moves to the middle of their run first
  let a = a0.map(x => ({ ...x }));
  const run = (i: number) => { const ok = (t: number) => t >= 0 && win(d, a.map((x, j) => j === i ? { ...x, t } : x)); let c = -1; for (let o = 0; o <= 30 && c < 0; o++) { if (ok(a[i].t + o)) c = a[i].t + o; else if (ok(a[i].t - o)) c = a[i].t - o; } if (c < 0) return { len: 0, mid: a[i].t }; let lo = c, hi = c; while (hi - c < 70 && ok(hi + 1)) hi++; while (c - lo < 70 && ok(lo - 1)) lo--; return { len: hi - lo + 1, mid: Math.round((lo + hi) / 2) }; };
  for (let p = 0; p < 2; p++) a.forEach((_, i) => { const r = run(i); if (r.len) a[i] = { ...a[i], t: r.mid }; });
  return { lens: a.map((_, i) => run(i).len), a };
}
let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
// a proper subset of the moves must not win at any of a few hundred random timings
const shortcut = (d: LevelDef, a: Action[]) => { for (let m = 0; m < (1 << a.length) - 1; m++) { const sub = a.filter((_, i) => m >> i & 1); for (let k = 0; k < (sub.length ? 150 : 1); k++) if (won(d, sub.map(x => ({ ...x, t: k < 75 ? Math.floor(rnd() * 400) : Math.max(0, x.t + Math.round((rnd() - 0.5) * 80)) })))) return true; } return false; };
// places the berry can reach without throwing any hook: Mox must stay clear of all of them
import { World, GOAL_R } from '../src/physics';
const noHook: { x: number; y: number }[] = [];
{
  const set: Action[] = [];
  const nr = d0.ropes?.length ?? 0; for (let i = 0; i < nr; i++) set.push({ k: 'cut', i, t: 0 });
  (d0.puffs ?? []).forEach((_, i) => set.push({ k: 'puff', i, t: 0 })); (d0.magnets ?? []).forEach((_, i) => set.push({ k: 'mag', i, t: 0 }));
  if (d0.bubbles?.length) set.push({ k: 'pop', t: 0 }); if (d0.flip) set.push({ k: 'flip', t: 0 });
  const far = { ...d0, goal: { x: -999, y: -999 } };
  for (let k = 0; k < 2500; k++) {
    const w = new World(far); const p = 1 / (8 + rnd() * 80);
    while (w.state === 'play' && w.t < 600) { if (rnd() < p) w.apply({ ...set[Math.floor(rnd() * set.length)], t: w.t } as Action); w.step(); w.events = []; if (w.t % 2 === 0) noHook.push({ x: w.orb.x, y: w.orb.y }); }
  }
}
const grid = new Map<string, boolean>(); for (const p of noHook) grid.set(`${Math.round(p.x / 10)},${Math.round(p.y / 10)}`, true);
const reachable = (g: { x: number; y: number }) => { const r = Math.ceil((GOAL_R + 14) / 10); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.hypot(i, j) * 10 <= GOAL_R + 14 && grid.get(`${Math.round(g.x / 10) + i},${Math.round(g.y / 10) + j}`)) return true; return false; };
if (A.includes('map')) { for (let y = 60; y < 780; y += 20) { let r = ''; for (let x = 20; x < 470; x += 10) r += reachable({ x, y }) ? '#' : '.'; console.log(String(y).padStart(3), r); } process.exit(0); }
const out: { g: { x: number; y: number }; min: number; lens: number[]; a: Action[] }[] = [];
// candidates: Mox positions along the path the move list takes (with Mox moved out of the way), plus a grid around Mox
const cands: { x: number; y: number }[] = [];
if (A.includes('path')) {
  const w = new World({ ...d0, goal: { x: -999, y: -999 } }); const acts = [...sol].sort((x, y) => x.t - y.t); let k = 0;
  while (w.state === 'play' && w.t < 600) { while (k < acts.length && acts[k].t <= w.t) w.apply(acts[k++]); w.step(); w.events = []; if (w.t % S === 0) cands.push({ x: Math.round(w.orb.x), y: Math.round(w.orb.y) }); }
} else for (let dx = -R; dx <= R; dx += S) for (let dy = -R; dy <= R; dy += S) cands.push({ x: d0.goal.x + dx, y: d0.goal.y + dy });
const candSol = new Map<object, Action[]>();
if (A.includes('auto')) {
  // random move lists that throw at least one hook; candidates are spots their berry passes after the last move
  const set: Action[] = [];
  const nr = (d0.ropes?.length ?? 0) + (d0.hooks?.length ?? 0); for (let i = 0; i < nr; i++) set.push({ k: 'cut', i, t: 0 });
  (d0.puffs ?? []).forEach((_, i) => set.push({ k: 'puff', i, t: 0 })); (d0.hooks ?? []).forEach((_, i) => set.push({ k: 'hook', i, t: 0 }, { k: 'hook', i, t: 0 }));
  if (d0.bubbles?.length) set.push({ k: 'pop', t: 0 }); if (d0.flip) set.push({ k: 'flip', t: 0 });
  let tries = 0;
  while (cands.length < 160 && tries++ < 20000) {
    const w = new World({ ...d0, goal: { x: -999, y: -999 } }); const p = 1 / (8 + rnd() * 50); const acts: Action[] = [];
    while (w.state === 'play' && w.t < 450) { if (rnd() < p && acts.length < 5) { const a = { ...set[Math.floor(rnd() * set.length)], t: w.t } as Action; const n = w.events.length; w.apply(a); if (w.events.length > n && w.events[n].k !== 'hookmiss') acts.push(a); } w.step(); w.events = [];
      const last = acts.length ? acts[acts.length - 1].t : 0;
      if (acts.some(x => x.k === 'hook') && (!A.includes('fling') || acts.some(x => x.k === 'cut' && x.i >= (d0.ropes?.length ?? 0))) && w.t > last + 15 && w.t % 9 === 0 && rnd() < 0.15) { const g = { x: Math.round(w.orb.x), y: Math.round(w.orb.y) }; if (g.x > 50 && g.x < 430 && g.y > 80 && g.y < 730 && !reachable(g)) { cands.push(g); candSol.set(g, acts.map(x => ({ ...x }))); break; } } }
  }
  console.log(A[0], 'auto candidates', cands.length);
}
for (const g of cands) {
  if (g.x < 50 || g.x > 430 || g.y < 80 || g.y > 730) continue;
  if (reachable(g)) continue;
  const d = { ...d0, goal: g };
  if (won(d, []) || (d.ropes ?? []).some((_, i) => [0, 60, 120, 200].some(t => won(d, [{ k: 'cut', i, t }])))) continue;
  const w = windows(d, candSol.get(g) ?? sol); if (!w.lens.length || !w.lens.every(Boolean)) continue;
  out.push({ g, min: Math.min(...w.lens), lens: w.lens, a: w.a });
}
out.sort((a, b) => b.min - a.min);
for (const o of out.slice(0, 6)) console.log(A[0], JSON.stringify(o.g), 'min', o.min, o.lens.join(','), JSON.stringify(o.a));
