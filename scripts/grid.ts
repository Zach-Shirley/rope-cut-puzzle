// Exhaustive timing search for one level. Usage:
// npm exec vite-node scripts/grid.ts -- <id> '<template json>'
// template: [{"k":"cut","i":0,"t":[0,0,1]},{"k":"puff","i":0,"t":[0,400,4]},...] (t: [from, to, step])
// Prints the number of winning combos (Mox fed, `need` used) by spark count, and the most central
// three-spark (or best) combo with its path, so sparks can be placed on it.
import { LEVELS } from '../src/levels';
import { replay, World, type Action } from '../src/physics';

const [id, tj] = process.argv.slice(2);
const d = LEVELS.find(l => l.id === id)!;
const tpl: { k: string; i?: number; t: [number, number, number] }[] = JSON.parse(tj);
const wins: { acts: Action[]; sparks: number; key: number[] }[] = [];
const rec = (j: number, cur: Action[], key: number[]) => {
  if (j === tpl.length) {
    const r = replay(d, cur);
    if (r.state === 'won' && r.used) wins.push({ acts: cur, sparks: r.sparks, key });
    return;
  }
  const a = tpl[j];
  for (let t = a.t[0]; t <= a.t[1]; t += a.t[2]) rec(j + 1, [...cur, { ...a, t } as Action], [...key, t]);
};
rec(0, [], []);
const by = [0, 1, 2, 3].map(n => wins.filter(w => w.sparks === n).length);
console.log(`${id}: wins by sparks 0..3 = ${by.join(' / ')}`);
const top = Math.max(-1, ...wins.map(w => w.sparks));
const pool = wins.filter(w => w.sparks === top);
if (pool.length) {
  // most central = most neighbours in the pool
  const nb = (a: number[]) => pool.filter(p => p.key.every((v, i) => Math.abs(v - a[i]) <= tpl[i].t[2] * 2)).length;
  pool.sort((a, b) => nb(b.key) - nb(a.key));
  const best = pool[0];
  console.log(`best (${top} sparks, ${nb(best.key)} neighbours): ${JSON.stringify(best.acts.sort((a, b) => a.t - b.t))}`);
  const w = new World(d); let k = 0; const acts = best.acts; const line: string[] = [];
  while (w.state === 'play' && w.t < 1200) { while (k < acts.length && acts[k].t <= w.t) w.apply(acts[k++]); w.step(); if (w.t % 6 === 0) line.push(`${w.t}:(${w.orb.x.toFixed(0)},${w.orb.y.toFixed(0)})`); }
  console.log(line.join(' '));
}
