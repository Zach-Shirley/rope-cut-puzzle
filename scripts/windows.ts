// For each level's stored solution, how many frames each action can shift and still win with 3 sparks.
import { LEVELS } from '../src/levels';
import { replay, type Action } from '../src/physics';
import sols from '../src/solutions.json';
const S = sols as Record<string, Action[]>;
for (const l of LEVELS) {
  const sol = S[l.id]; const out: string[] = [];
  sol.forEach((a, i) => {
    const ok = (dt: number) => { const r = replay(l, sol.map((x, j) => j === i ? { ...x, t: Math.max(0, x.t + dt) } : x)); return r.state === 'won' && r.sparks === 3 && r.used; };
    let lo = 0, hi = 0;
    while (lo > -60 && ok(lo - 1)) lo--;
    while (hi < 60 && ok(hi + 1)) hi++;
    out.push(`${a.k}${'i' in a ? a.i : ''}:${hi - lo + 1}f`);
  });
  console.log(l.id, out.join(' '));
}
