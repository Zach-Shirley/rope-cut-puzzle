// Finds a three-spark solution for every level by random rollouts plus hill climbing on the real
// physics, then checks how forgiving it is (each action shifted by up to ±4 frames).
// Usage: npm run solve [-- <level-id> ...] [--force]
import fs from 'node:fs';
import { LEVELS } from '../src/levels';
import { replay, World, type Action, type LevelDef } from '../src/physics';

const FILE = 'src/solutions.json';
const sols: Record<string, Action[]> = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
const args = process.argv.slice(2);
const force = args.includes('--force');
const place = args.includes('--place');
const TIME = Number((args.find(a => a.startsWith('--time=')) ?? '--time=30').slice(7)) * 1000;
const SEEDS: Record<string, Action[]> = fs.existsSync('test-shots/seeds.json') ? JSON.parse(fs.readFileSync('test-shots/seeds.json', 'utf8')) : {};
const only = args.filter(a => !a.startsWith('--'));

let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];

function actionSet(d: LevelDef): Omit<Action, 't'>[] {
  const out: Omit<Action, 't'>[] = [];
  const nr = (d.ropes?.length ?? 0) + (d.snags?.length ?? 0) + (d.hooks?.length ?? 0);
  for (let i = 0; i < nr; i++) out.push({ k: 'cut', i });
  (d.puffs ?? []).forEach((_, i) => out.push({ k: 'puff', i }));
  (d.magnets ?? []).forEach((_, i) => out.push({ k: 'mag', i }));
  (d.hooks ?? []).forEach((_, i) => out.push({ k: 'hook', i }));
  if (d.bubbles?.length) out.push({ k: 'pop' });
  if (d.flip) out.push({ k: 'flip' });
  return out;
}

function score(d: LevelDef, acts: Action[]) {
  const r = replay(d, acts);
  const o = r.world.orb, g = d.goal;
  if (r.state === 'won' && r.used) return { s: 1000 + r.sparks * 100 - acts.length * 2 - r.t / 100, r };
  if (r.state === 'won') r.state = 'lost';
  return { s: r.sparks * 100 - Math.hypot(o.x - g.x, o.y - g.y) / 5, r };
}

function rollout(d: LevelDef, set: Omit<Action, 't'>[]): Action[] {
  const acts: Action[] = [];
  const w = new World(d);
  const p = 1 / (15 + rnd() * 80);
  while (w.state === 'play' && w.t < 900) {
    if (rnd() < p) {
      const a = { ...pick(set), t: w.t } as Action;
      if (a.k === 'cut') { if (w.cutRope(a.i)) acts.push(a); } else { acts.push(a); w.apply(a); }
    }
    w.step();
  }
  return acts;
}

function mutate(acts: Action[], set: Omit<Action, 't'>[]): Action[] {
  const a = acts.map(x => ({ ...x }));
  const r = rnd();
  if (r < 0.6 && a.length) { const x = pick(a); x.t = Math.max(0, x.t + Math.round((rnd() - 0.5) * 40)); }
  else if (r < 0.75 && a.length) a.splice(Math.floor(rnd() * a.length), 1);
  else a.push({ ...pick(set), t: Math.floor(rnd() * 700) } as Action);
  return a.sort((x, y) => x.t - y.t);
}
function dedupe(a: Action[]) {
  const seen = new Set<number>();
  return a.filter(x => { if (x.k !== 'cut') return true; if (seen.has(x.i)) return false; seen.add(x.i); return true; });
}
// drop actions that are not needed
function prune(d: LevelDef, a: Action[], need: number) {
  let cur = a;
  for (let i = cur.length - 1; i >= 0; i--) {
    const c = cur.filter((_, j) => j !== i);
    const r = replay(d, c);
    if (r.state === 'won' && r.used && r.sparks >= need) cur = c;
  }
  return cur;
}
// path of the berry for a solution
function path(d: LevelDef, acts: Action[]) {
  const w = new World(d); let k = 0; const pts: { x: number; y: number }[] = [];
  while (w.state === 'play' && w.t < 1500) { while (k < acts.length && acts[k].t <= w.t) w.apply(acts[k++]); w.step(); pts.push({ x: w.orb.x, y: w.orb.y }); }
  return pts;
}

function robustness(d: LevelDef, acts: Action[], need = 3) {
  let ok = 0, n = 0;
  for (let i = 0; i < acts.length; i++) for (const dt of [-4, -2, 2, 4]) {
    const b = acts.map((x, j) => (j === i ? { ...x, t: Math.max(0, x.t + dt) } : x));
    const r = replay(d, b); n++;
    if (r.state === 'won' && r.used && r.sparks >= need) ok++;
  }
  return n ? ok / n : 1;
}

fs.mkdirSync('test-shots/sol', { recursive: true });
if (args.includes('--merge')) {
  for (const f of fs.readdirSync('test-shots/sol')) sols[f.replace('.json', '')] = JSON.parse(fs.readFileSync('test-shots/sol/' + f, 'utf8'));
  const ordered: Record<string, Action[]> = {};
  for (const l of LEVELS) if (sols[l.id]) ordered[l.id] = sols[l.id];
  fs.writeFileSync(FILE, JSON.stringify(ordered) + '\n');
  process.exit(0);
}
for (const d of LEVELS) {
  if (only.length && !only.includes(d.id)) continue;
  const prev = sols[d.id];
  if (prev && !force) {
    const r = replay(d, prev);
    if (r.state === 'won' && r.used && r.sparks === 3) { console.log(`${d.id} ok (kept) robust=${robustness(d, prev).toFixed(2)}`); continue; }
  }
  const set = actionSet(d);
  let best: Action[] = [], bestS = -1e9, bestR = score(d, []).r;
  if (SEEDS[d.id]) { const sc = score(d, SEEDS[d.id]); best = SEEDS[d.id]; bestS = sc.s; bestR = sc.r; }
  const t0 = Date.now();
  for (let it = 0; it < 60000 && Date.now() - t0 < TIME; it++) {
    const cand = it % 3 === 0 || !best.length ? rollout(d, set) : mutate(best, set);
    const { s, r } = score(d, cand);
    if (s > bestS) { bestS = s; best = cand; bestR = r; }
    if (bestR.state === 'won' && bestR.sparks === 3 && it > 300) break;
  }
  // keep polishing for a more forgiving solution
  if (bestR.state === 'won' && bestR.sparks === 3) {
    let rb = robustness(d, best);
    for (let it = 0; it < 80 && rb < 1; it++) {
      const c = mutate(best, set);
      const r = replay(d, c);
      if (r.state === 'won' && r.used && r.sparks === 3) { const cr = robustness(d, c); if (cr > rb) { rb = cr; best = c; } }
    }
    best = prune(d, best, 3);
    sols[d.id] = best;
    fs.writeFileSync(`test-shots/sol/${d.id}.json`, JSON.stringify(best));
    console.log(`${d.id} SOLVED sparks=3 t=${bestR.t} acts=${JSON.stringify(best)} robust=${rb.toFixed(2)}`);
  } else {
    console.log(`${d.id} FAIL best: state=${bestR.state} sparks=${bestR.sparks} acts=${JSON.stringify(best)}`);
    if (bestR.state === 'won' && place) {
      const need = bestR.sparks;
      best = prune(d, best, need);
      let rb = robustness(d, best, need);
      for (let it = 0; it < 80 && rb < 1; it++) {
        const c = mutate(best, set); const r = replay(d, c);
        if (r.state === 'won' && r.used && r.sparks >= need) { const cr = robustness(d, c, need); if (cr > rb) { rb = cr; best = c; } }
      }
      fs.writeFileSync(`test-shots/won-${d.id}.json`, JSON.stringify(best));
      const pts = path(d, best);
      // trivial paths: do nothing, or cut every rope at once at some moment
      const triv: { x: number; y: number }[] = [...path(d, [])];
      const nr = d.ropes?.length ?? 0;
      for (let T = 0; T <= 300; T += 10) triv.push(...path(d, Array.from({ length: nr }, (_, i) => ({ t: T, k: 'cut', i } as Action))));
      const ok = (p: { x: number; y: number }) => p.x > 34 && p.x < 446 && p.y > 50 && p.y < 760 &&
        Math.hypot(p.x - d.goal.x, p.y - d.goal.y) > 75 && Math.hypot(p.x - d.orb.x, p.y - d.orb.y) > 60 &&
        triv.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 55);
      const cand = pts.filter(ok);
      const out: { x: number; y: number }[] = [];
      for (const f of [0.15, 0.5, 0.85, 0.3, 0.7, 0.05, 0.95, 0.4, 0.6]) {
        if (out.length >= 3 || !cand.length) break;
        const p = cand[Math.floor((cand.length - 1) * f)];
        if (out.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 70)) out.push({ x: Math.round(p.x), y: Math.round(p.y) });
      }
      console.log(`  PLACE ${d.id} sparks: ${JSON.stringify(out)} (${cand.length} free points) with ${JSON.stringify(best)}`);
    }
  }
}
fs.writeFileSync(FILE, JSON.stringify(sols, null, 1) + '\n');
