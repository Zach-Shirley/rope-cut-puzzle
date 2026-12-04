// Forgiveness search: tries goal positions near the current one and keeps the one where the stored
// solution's tightest move (others held fixed, each re-centred in its winning run) has the widest
// win window. Prints the best goal, the re-centred solution and its windows.
// Usage: vite-node scripts/forgive.ts -- <id> [radius=60] [step=10]
import { LEVELS } from '../src/levels';
import { replay, type Action, type LevelDef } from '../src/physics';
import sols from '../src/solutions.json';
const [id, rad = '60', stp = '10'] = process.argv.slice(2);
const d0 = LEVELS.find(l => l.id === id)!;
const sol0 = (sols as Record<string, Action[]>)[id];
const R = Number(rad), STEP = Number(stp);
const wins = (d: LevelDef, a: Action[]) => { const r = replay(d, a); return r.state === 'won' && r.used; };
// run of winning frames for action i containing (or nearest to) its time
function run(d: LevelDef, a: Action[], i: number) {
  const ok = (t: number) => t >= 0 && wins(d, a.map((x, j) => j === i ? { ...x, t } : x));
  const t0 = a[i].t;
  let c = -1;
  for (let o = 0; o <= 12 && c < 0; o++) { if (ok(t0 + o)) c = t0 + o; else if (ok(t0 - o)) c = t0 - o; }
  if (c < 0) return { len: 0, mid: t0 };
  let lo = c, hi = c;
  while (hi - c < 60 && ok(hi + 1)) hi++;
  while (c - lo < 60 && ok(lo - 1)) lo--;
  return { len: hi - lo + 1, mid: Math.round((lo + hi) / 2) };
}
function score(d: LevelDef) {
  if (wins(d, [])) return null;
  let a = sol0.map(x => ({ ...x }));
  for (let pass = 0; pass < 2; pass++) a.forEach((_, i) => { const r = run(d, a, i); if (r.len) a[i] = { ...a[i], t: r.mid }; });
  const lens = a.map((_, i) => run(d, a, i).len);
  return { min: Math.min(...lens), lens, a };
}
const obstacles = [...(d0.thorns ?? []), ...(d0.snags ?? [])];
const okGoal = (x: number, y: number) => x >= 60 && x <= 420 && y >= 90 && y <= 730 &&
  obstacles.every(o => Math.hypot(o.x - x, o.y - y) > 70) && Math.hypot(d0.orb.x - x, d0.orb.y - y) > 150;
const base = score(d0)!;
console.log(`${id} now goal=${d0.goal.x},${d0.goal.y} min=${base.min} lens=${base.lens}`);
let best = { ...base, g: d0.goal };
for (let dx = -R; dx <= R; dx += STEP) for (let dy = -R; dy <= R; dy += STEP) {
  const g = { x: d0.goal.x + dx, y: d0.goal.y + dy };
  if (!okGoal(g.x, g.y)) continue;
  const s = score({ ...d0, goal: g });
  if (s && s.min > best.min) best = { ...s, g };
}
console.log(`${id} best goal=${best.g.x},${best.g.y} min=${best.min} lens=${best.lens} sol=${JSON.stringify(best.a)}`);
