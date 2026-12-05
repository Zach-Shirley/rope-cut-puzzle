// Wide forgiveness search. Moves one knob (the goal, or the berry's start with --orb) over a grid and,
// for each position, re-times every move of the stored solution by scanning its whole range, keeping
// the timing whose winning run is widest. Scores a layout by its tightest move. Prints the best layout.
// A layout counts once its tightest move reaches CAP frames; among those, the smallest change wins.
// Usage: vite-node scripts/forgive2.ts -- <id> [radius=160] [step=20] [--orb] [--cap=18]
import { LEVELS } from '../src/levels';
import { replay, type Action, type LevelDef, type V } from '../src/physics';
import sols from '../src/solutions.json';
const args = process.argv.slice(2);
const [id] = args; const R = Number(args[1] ?? 160), STEP = Number(args[2] ?? 20);
const knob = args.includes('--orb') ? 'orb' : 'goal';
const d0 = LEVELS.find(l => l.id === id)!;
const sol0 = (sols as Record<string, Action[]>)[id];
const TMAX = 300; // every move within 5 seconds
const CAP = Number((args.find(a => a.startsWith('--cap=')) ?? '--cap=18').slice(6));
const wins = (d: LevelDef, a: Action[]) => { const r = replay(d, a, 900); return r.state === 'won' && r.used; };
function bestRun(d: LevelDef, a: Action[], i: number) {
  const ok = (t: number) => t >= 0 && t <= TMAX && wins(d, a.map((x, j) => j === i ? { ...x, t } : x));
  const seen = new Set<number>(); let best = { len: 0, mid: a[i].t };
  for (let t = 0; t <= TMAX; t += 3) {
    if (seen.has(t) || !ok(t)) continue;
    let lo = t, hi = t;
    while (hi - t < 80 && ok(hi + 1)) hi++;
    while (t - lo < 80 && ok(lo - 1)) lo--;
    for (let k = lo; k <= hi; k++) seen.add(k);
    if (hi - lo + 1 > best.len) best = { len: hi - lo + 1, mid: Math.round((lo + hi) / 2) };
  }
  return best;
}
function score(d: LevelDef) {
  if (wins(d, [])) return null;
  let a = sol0.map(x => ({ ...x }));
  if (!wins(d, a)) {
    // find any winning timing first by scanning each move once
    for (let i = 0; i < a.length; i++) { const r = bestRun(d, a, i); if (r.len) a[i] = { ...a[i], t: r.mid }; }
    if (!wins(d, a)) return null;
  }
  let lens: number[] = [];
  for (let pass = 0; pass < 2; pass++) {
    lens = a.map((_, i) => { const r = bestRun(d, a, i); if (r.len) a[i] = { ...a[i], t: r.mid }; return r.len; });
  }
  lens = a.map((_, i) => bestRun(d, a, i).len);
  if (!wins(d, a)) return null;
  return { min: Math.min(...lens), sum: lens.reduce((x, y) => x + y, 0), lens, a };
}
const pts = (xs: (V & { r?: number })[] | undefined, pad: number) => (xs ?? []).map(o => ({ x: o.x, y: o.y, r: (o.r ?? 0) + pad }));
const avoid = [...pts(d0.thorns, 60), ...pts(d0.snags, 40), ...pts(d0.bubbles, 60), ...pts(d0.puffs as any, 60), ...pts(d0.drums as any, 60),
  ...pts(d0.magnets, 60), ...pts(d0.pegs as any, 50),
  ...(d0.portals ?? []).flatMap(p => [{ x: p.ax, y: p.ay, r: 60 }, { x: p.bx, y: p.by, r: 60 }])];
const okPos = (x: number, y: number) => x >= 60 && x <= 420 && y >= 90 && y <= 730 && avoid.every(o => Math.hypot(o.x - x, o.y - y) > o.r) &&
  (knob === 'goal' ? Math.hypot(d0.orb.x - x, d0.orb.y - y) > 170 : Math.hypot(d0.goal.x - x, d0.goal.y - y) > 170);
const base = score(d0);
console.log(`${id} now ${knob}=${d0[knob].x},${d0[knob].y} min=${base?.min} lens=${base?.lens}`);
const c = d0[knob];
const val = (s: { min: number }, p: V) => Math.min(s.min, CAP) * 1000 - Math.hypot(p.x - c.x, p.y - c.y);
let best = base ? { ...base, p: d0[knob] } : { min: 0, sum: 0, lens: [] as number[], a: sol0, p: d0[knob] };
for (let dx = -R; dx <= R; dx += STEP) for (let dy = -R; dy <= R; dy += STEP) {
  const p = { x: c.x + dx, y: c.y + dy };
  if (!okPos(p.x, p.y)) continue;
  let d: LevelDef = { ...d0, [knob]: p };
  if (knob === 'orb') { // ropes must reach: drop layouts where any rope is shorter than its anchor distance... ropes are created from orb, so lengths follow
    d = { ...d, ropes: (d0.ropes ?? []).map(r => ({ ...r, len: Math.round(Math.hypot(r.x - p.x, r.y - p.y)) })) };
    if (d.ropes!.some(r => r.len < 60)) continue;
  }
  const s = score(d);
  if (s && val(s, p) > val(best, best.p)) best = { ...s, p };
}
console.log(`${id} BEST ${knob}=${JSON.stringify(best.p)} min=${best.min} lens=${best.lens} sol=${JSON.stringify(best.a)}`);
