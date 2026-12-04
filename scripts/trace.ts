// Prints the berry's path for levels and action lists. Usage:
// npm exec vite-node scripts/trace.ts -- <jobs.json>   where jobs.json = [["1-3", [actions...]], ...]
// or: ... -- <id> '<actions json>'
import fs from 'node:fs';
import { LEVELS } from '../src/levels';
import { World, type Action } from '../src/physics';
import sols from '../src/solutions.json';

const a = process.argv.slice(2);
const jobs: [string, Action[] | null][] = a[0].endsWith('.json') ? JSON.parse(fs.readFileSync(a[0], 'utf8')) : [[a[0], a[1] ? JSON.parse(a[1]) : null]];
for (const [id, given] of jobs) {
  const d = LEVELS.find(l => l.id === id)!;
  const acts: Action[] = given ?? (sols as Record<string, Action[]>)[id] ?? [];
  const w = new World(d);
  let k = 0; const line: string[] = []; const ev: string[] = [];
  while (w.state === 'play' && w.t < 1200) {
    while (k < acts.length && acts[k].t <= w.t) w.apply(acts[k++]);
    w.step();
    for (const e of w.events) ev.push(`${w.t}:${e.k}@${e.x.toFixed(0)},${e.y.toFixed(0)}`);
    w.events = [];
    if (w.t % 8 === 0) line.push(`${w.t}:(${w.orb.x.toFixed(0)},${w.orb.y.toFixed(0)})`);
  }
  console.log(`== ${id} ${JSON.stringify(acts)}`);
  console.log(line.join(' ').slice(0, 1400));
  console.log(ev.join(' '));
  console.log(`end ${w.state} ${w.lostBy} t=${w.t} sparks=${w.collected} at (${w.orb.x.toFixed(0)},${w.orb.y.toFixed(0)})`);
}

// also write an SVG map of each job: obstacles, the berry's path, sparks and Mox
for (const [id, given] of jobs) {
  const d = LEVELS.find(l => l.id === id)!;
  const acts: Action[] = given ?? (sols as Record<string, Action[]>)[id] ?? [];
  const w = new World(d); let k = 0; const pts: string[] = []; const marks: string[] = [];
  while (w.state === 'play' && w.t < 1200) {
    while (k < acts.length && acts[k].t <= w.t) { const a = acts[k++]; w.apply(a); marks.push(`<circle cx="${w.orb.x}" cy="${w.orb.y}" r="7" fill="none" stroke="#fff"/><text x="${w.orb.x + 9}" y="${w.orb.y}" fill="#fff" font-size="12">${a.k}${'i' in a ? a.i : ''}@${a.t}</text>`); }
    w.step(); pts.push(`${w.orb.x.toFixed(1)},${w.orb.y.toFixed(1)}`);
    if (w.t % 20 === 0) marks.push(`<text x="${w.orb.x + 4}" y="${w.orb.y - 4}" fill="#9cf" font-size="9">${w.t}</text>`);
  }
  const o: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="800" viewBox="0 0 480 800"><rect width="480" height="800" fill="#111"/>`];
  for (let x = 0; x <= 480; x += 40) o.push(`<line x1="${x}" y1="0" x2="${x}" y2="800" stroke="#222"/>`);
  for (let y = 0; y <= 800; y += 40) o.push(`<line x1="0" y1="${y}" x2="480" y2="${y}" stroke="#222"/>`);
  for (const r of d.ropes ?? []) o.push(`<circle cx="${r.x}" cy="${r.y}" r="${r.len}" fill="none" stroke="#a74" stroke-dasharray="3 6"/><circle cx="${r.x}" cy="${r.y}" r="6" fill="#fa6"/>`);
  for (const s of d.snags ?? []) o.push(`<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="none" stroke="#f6f" stroke-dasharray="6 6"/>`);
  for (const t of d.thorns ?? []) o.push(`<circle cx="${t.x}" cy="${t.y}" r="${t.r}" fill="#f24"/>` + (t.move ? `<line x1="${t.x - t.move.dx}" y1="${t.y - t.move.dy}" x2="${t.x + t.move.dx}" y2="${t.y + t.move.dy}" stroke="#f24"/>` : ''));
  for (const s of d.strips ?? []) o.push(`<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="#f24" stroke-width="10"/>`);
  for (const p of d.pegs ?? []) o.push(`<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="#a6f"/>`);
  for (const b of d.bubbles ?? []) o.push(`<circle cx="${b.x}" cy="${b.y}" r="30" fill="none" stroke="#6ef"/>`);
  for (const p of d.puffs ?? []) o.push(`<circle cx="${p.x}" cy="${p.y}" r="16" fill="#3cc"/><line x1="${p.x}" y1="${p.y}" x2="${p.x + Math.cos(p.a * Math.PI / 180) * 60}" y2="${p.y + Math.sin(p.a * Math.PI / 180) * 60}" stroke="#3cc" stroke-width="3"/>`);
  for (const dr of d.drums ?? []) { const a = dr.a * Math.PI / 180, tx = -Math.sin(a), ty = Math.cos(a); o.push(`<line x1="${dr.x - tx * dr.w}" y1="${dr.y - ty * dr.w}" x2="${dr.x + tx * dr.w}" y2="${dr.y + ty * dr.w}" stroke="#ff0" stroke-width="6"/>`); }
  for (const m of d.magnets ?? []) o.push(`<circle cx="${m.x}" cy="${m.y}" r="230" fill="none" stroke="#48f" stroke-dasharray="2 8"/><circle cx="${m.x}" cy="${m.y}" r="20" fill="#48f"/>`);
  for (const s of d.sparks) o.push(`<circle cx="${s.x}" cy="${s.y}" r="16" fill="none" stroke="#fd4" stroke-width="2"/>`);
  o.push(`<circle cx="${d.goal.x}" cy="${d.goal.y}" r="34" fill="#4f8" opacity="0.4"/>`);
  o.push(`<circle cx="${d.orb.x}" cy="${d.orb.y}" r="18" fill="#f84"/>`);
  o.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="1.5"/>`, ...marks, `<text x="8" y="790" fill="#fff" font-size="14">${id} ${w.state} sparks=${w.collected}</text></svg>`);
  fs.mkdirSync('test-shots/maps', { recursive: true });
  fs.writeFileSync(`test-shots/maps/${id}.svg`, o.join(''));
}
