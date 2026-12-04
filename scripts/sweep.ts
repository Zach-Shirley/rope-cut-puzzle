// Sweeps one action's time and lists the frames where the level is still won (with spark counts).
// Usage: vite-node scripts/sweep.ts -- <id> '<actions json>' <action index> <from> <to>
import { LEVELS } from '../src/levels';
import { replay, type Action } from '../src/physics';
const [id, aj, ix, from, to] = process.argv.slice(2);
const d = LEVELS.find(l => l.id === id)!;
const base: Action[] = JSON.parse(aj);
const out: string[] = [];
for (let t = Number(from); t <= Number(to); t++) {
  const a = base.map((x, j) => (j === Number(ix) ? { ...x, t } : x));
  const r = replay(d, a);
  if (r.state === 'won' && r.used) out.push(`${t}:${r.sparks}`);
}
console.log(`${id} action ${ix}: ${out.length} winning frames  ${out.join(' ')}`);
