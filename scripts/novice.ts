// Rough difficulty check: plays each level with the right moves, at random times (0-7 s), and reports how often that wins.
// Usage: vite-node scripts/novice.ts -- [tries=400]
import { LEVELS } from '../src/levels';
import { replay, type Action } from '../src/physics';
import sols from '../src/solutions.json';
const N = Number(process.argv.slice(2).filter(a => a !== '--')[0] ?? 400);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const l of LEVELS) {
  const s = (sols as Record<string, Action[]>)[l.id]; let w = 0, w3 = 0, first = '';
  for (let k = 0; k < N; k++) {
    const r = replay(l, s.map(a => ({ ...a, t: Math.floor(rnd() * 420) })));
    if (r.state === 'won') { w++; if (r.sparks === 3) w3++; }
  }
  if (s.length === 1) { const runs: string[] = []; let a = -1; for (let t = 0; t <= 601; t++) { const ok = t <= 600 && replay(l, [{ ...s[0], t }]).state === 'won'; if (ok && a < 0) a = t; if (!ok && a >= 0) { runs.push(`${a}-${t - 1}`); a = -1; } } first = runs.join(' '); }
  console.log(l.id, l.name, `win ${(w / N * 100).toFixed(1)}%  3-spark ${(w3 / N * 100).toFixed(1)}%`, first, l.need?.join(',') ?? '');
}
