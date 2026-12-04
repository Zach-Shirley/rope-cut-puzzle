// Per action: frames it can shift and still win (W) vs still win with 3 sparks (S).
import { LEVELS } from '../src/levels';
import { replay, type Action } from '../src/physics';
import sols from '../src/solutions.json';
const S = sols as Record<string, Action[]>;
const only = process.argv[2];
for (const l of LEVELS) {
  if (only && l.id !== only) continue;
  const sol = S[l.id]; const out: string[] = [];
  sol.forEach((a, i) => {
    const span = (need3: boolean) => {
      const ok = (dt: number) => { const r = replay(l, sol.map((x, j) => j === i ? { ...x, t: Math.max(0, x.t + dt) } : x)); return r.state === 'won' && r.used && (!need3 || r.sparks === 3); };
      let lo = 0, hi = 0;
      while (lo > -60 && ok(lo - 1)) lo--;
      while (hi < 60 && ok(hi + 1)) hi++;
      return hi - lo + 1;
    };
    out.push(`${a.k}${'i' in a ? a.i : ''}:W${span(false)}/S${span(true)}`);
  });
  console.log(l.id, out.join(' '));
}
