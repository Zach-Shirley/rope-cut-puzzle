// Rope Cut Puzzle physics. Deterministic fixed-step verlet (60 steps per second), shared by the game,
// the solver script and the tests.
//
// The glowberry (the orb) is one heavy point. Each intact rope is an inequality constraint: the
// orb can never be further from the rope's anchor than the rope's length. The rope chains you
// see are light verlet chains pinned to the anchor and the orb; they are drawn but never pull
// the orb, so where you cut a rope never changes the puzzle.

export interface V { x: number; y: number }
export interface Move { dx: number; dy: number; period: number; phase?: number }
export interface RopeDef { x: number; y: number; len: number; rail?: Move }
export interface SnagDef { x: number; y: number; r: number }
export interface PuffDef { x: number; y: number; a: number } // a: direction it blows, degrees (0 = right, 90 = down)
export interface DrumDef { x: number; y: number; a: number; w: number } // a: bounce normal, degrees
export interface PegDef { x: number; y: number; r: number }
export interface ThornDef { x: number; y: number; r: number; move?: Move }
export interface StripDef { x1: number; y1: number; x2: number; y2: number }
export interface WindDef { x: number; y: number; w: number; h: number; a: number; f: number } // rect (x,y = top-left), blows toward angle a (deg) with strength f
export interface PortalDef { ax: number; ay: number; bx: number; by: number } // two-way warp pair
export interface MagnetDef { x: number; y: number; on?: boolean } // lodestone: tap to switch its pull on or off
export interface HookDef { x: number; y: number; r?: number } // hook post: tap to throw a fresh rope to the berry while it is within reach (once)

export type Action =
  | { t: number; k: 'cut'; i: number }
  | { t: number; k: 'puff'; i: number }
  | { t: number; k: 'pop' }
  | { t: number; k: 'flip' }
  | { t: number; k: 'mag'; i: number }
  | { t: number; k: 'hook'; i: number };

export interface LevelDef {
  id: string;
  name: string;
  intro?: string;
  orb: V;
  goal: V;
  sparks: V[];
  ropes?: RopeDef[];
  snags?: SnagDef[];
  bubbles?: V[];
  puffs?: PuffDef[];
  drums?: DrumDef[];
  pegs?: PegDef[];
  thorns?: ThornDef[];
  strips?: StripDef[];
  winds?: WindDef[];
  portals?: PortalDef[];
  magnets?: MagnetDef[];
  hooks?: HookDef[];
  flip?: boolean;
  need?: EvKind[]; // events the intended solution must use (checked by the solver and tests)
}

export const W = 480, H = 800;
export const ORB_R = 18;
export const BUBBLE_R = 30;
export const GOAL_R = 34;
export const SPARK_R = 26; // generous pickup radius (the star drawn is smaller) so 3-spark runs don't need frame-perfect timing
export const PUFF_RANGE = 330;
export const MAG_R = 20;       // solid body of a lodestone
export const MAG_RANGE = 230;  // reach of its pull
export const HOOK_R = 130;     // default reach of a hook post
const MAG_F = 0.7;
const G = 0.32;
const MAX_V = 26;

export interface Pt { x: number; y: number; px: number; py: number }
export interface Rope {
  ax: number; ay: number;      // current anchor
  bx: number; by: number;      // anchor base (for rails)
  len: number;
  rail?: Move;
  cut: boolean;
  snag: boolean;
  hook?: boolean;               // thrown from a hook post
  pts: Pt[];                    // visual chain, pts[0] = anchor; the orb closes it
  brk: number;                  // visual link that was cut (-1 = intact)
  seg: number;
}
export type EvKind = 'cut' | 'spark' | 'win' | 'lose' | 'puff' | 'pop' | 'bubble' | 'snag' | 'bounce' | 'flip' | 'peg' | 'wind' | 'warp' | 'mag' | 'unmag' | 'cling' | 'hook' | 'hookmiss';
export const PORTAL_R = 26;
export interface Ev { k: EvKind; x: number; y: number; i?: number }

const rad = (d: number) => d * Math.PI / 180;
const wave = (m: Move, t: number) => Math.sin((t / m.period) * Math.PI * 2 + (m.phase ?? 0));

export class World {
  def: LevelDef;
  t = 0;
  orb: Pt;
  bubble = false;
  ropes: Rope[] = [];
  snagUsed: boolean[];
  bubbles: { x: number; y: number; alive: boolean }[];
  sparks: { x: number; y: number; got: boolean }[];
  thorns: { x: number; y: number; r: number }[];
  gdir = 1;
  state: 'play' | 'won' | 'lost' = 'play';
  lostBy: 'thorn' | 'out' | '' = '';
  events: Ev[] = [];
  seen = new Set<EvKind>();
  visual: boolean;
  puffT: number[];
  inWind = -1;
  warpCool = 0;
  magOn: boolean[];
  magT: number[];
  cling = false;
  hookUsed: boolean[];

  constructor(def: LevelDef, visual = false) {
    this.def = def;
    this.visual = visual;
    this.orb = { x: def.orb.x, y: def.orb.y, px: def.orb.x, py: def.orb.y };
    for (const r of def.ropes ?? []) this.addRope(r.x, r.y, r.len, r.rail, false);
    this.snagUsed = (def.snags ?? []).map(() => false);
    this.bubbles = (def.bubbles ?? []).map(b => ({ ...b, alive: true }));
    this.sparks = def.sparks.map(s => ({ ...s, got: false }));
    this.thorns = (def.thorns ?? []).map(t => ({ x: t.x, y: t.y, r: t.r }));
    this.puffT = (def.puffs ?? []).map(() => -99);
    this.magOn = (def.magnets ?? []).map(m => !!m.on);
    this.magT = (def.magnets ?? []).map(() => -99);
    this.hookUsed = (def.hooks ?? []).map(() => false);
    this.updateMovers();
    if (visual) for (let i = 0; i < 90; i++) this.stepChains(true);
  }

  get collected() { return this.sparks.filter(s => s.got).length; }

  addRope(x: number, y: number, len: number, rail: Move | undefined, snag: boolean) {
    const o = this.orb;
    const n = Math.max(5, Math.round(len / 15));
    const pts: Pt[] = [];
    const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1;
    // start the chain as a sagging curve so slack ropes settle quickly
    const sag = len > d ? Math.sqrt((3 * d * (len - d)) / 8) : 0;
    for (let i = 0; i < n; i++) {
      const f = i / n;
      const px = x + dx * f, py = y + dy * f + sag * 4 * f * (1 - f);
      pts.push({ x: px, y: py, px, py });
    }
    this.ropes.push({ ax: x, ay: y, bx: x, by: y, len, rail, cut: false, snag, pts, brk: -1, seg: len / n });
  }

  // ---- actions ----
  cutRope(i: number, link = -1) {
    const r = this.ropes[i];
    if (!r || r.cut || this.state !== 'play') return false;
    r.cut = true;
    r.brk = link >= 0 ? link : Math.floor(r.pts.length / 2);
    const p = r.pts[Math.min(r.brk, r.pts.length - 1)];
    this.events.push({ k: 'cut', x: p.x, y: p.y, i });
    return true;
  }
  puff(i: number) {
    const p = this.def.puffs?.[i];
    if (!p || this.state !== 'play') return;
    this.puffT[i] = this.t;
    this.events.push({ k: 'puff', x: p.x, y: p.y, i });
    const o = this.orb;
    const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
    if (d > PUFF_RANGE || d < 1) return;
    const ux = Math.cos(rad(p.a)), uy = Math.sin(rad(p.a));
    const cos = (dx * ux + dy * uy) / d;
    if (cos < Math.cos(rad(32))) return;
    const s = 6.5 * (1 - (d / PUFF_RANGE) * 0.55) * (this.bubble ? 1.35 : 1);
    o.px -= ux * s; o.py -= uy * s;
  }
  pop() {
    if (!this.bubble || this.state !== 'play') return false;
    this.bubble = false;
    this.events.push({ k: 'pop', x: this.orb.x, y: this.orb.y });
    return true;
  }
  flip() {
    if (!this.def.flip || this.state !== 'play') return;
    this.gdir = -this.gdir;
    this.events.push({ k: 'flip', x: this.orb.x, y: this.orb.y });
  }
  mag(i: number) {
    const m = this.def.magnets?.[i];
    if (!m || this.state !== 'play') return;
    this.magOn[i] = !this.magOn[i]; this.magT[i] = this.t;
    this.events.push({ k: this.magOn[i] ? 'mag' : 'unmag', x: m.x, y: m.y, i });
  }
  // hook post: throws a rope to the berry if it is within reach; one throw per post
  hook(i: number) {
    const h = this.def.hooks?.[i];
    if (!h || this.hookUsed[i] || this.state !== 'play') return false;
    const o = this.orb, d = Math.hypot(o.x - h.x, o.y - h.y);
    if (d > (h.r ?? HOOK_R)) { this.events.push({ k: 'hookmiss', x: h.x, y: h.y, i }); return false; }
    this.hookUsed[i] = true;
    this.addRope(h.x, h.y, Math.max(d, ORB_R + 6), undefined, false);
    this.ropes[this.ropes.length - 1].hook = true;
    this.events.push({ k: 'hook', x: h.x, y: h.y, i });
    return true;
  }
  apply(a: Action) {
    if (a.k === 'cut') this.cutRope(a.i);
    else if (a.k === 'puff') this.puff(a.i);
    else if (a.k === 'mag') this.mag(a.i);
    else if (a.k === 'hook') this.hook(a.i);
    else if (a.k === 'pop') this.pop();
    else this.flip();
  }

  // tap at a world point: puffs first, then the orb's bubble, then free bubbles
  tap(x: number, y: number) {
    const puffs = this.def.puffs ?? [];
    for (let i = 0; i < puffs.length; i++) if (Math.hypot(puffs[i].x - x, puffs[i].y - y) < 40) { this.puff(i); return true; }
    const mags = this.def.magnets ?? [];
    for (let i = 0; i < mags.length; i++) if (Math.hypot(mags[i].x - x, mags[i].y - y) < 42) { this.mag(i); return true; }
    const hooks = this.def.hooks ?? [];
    for (let i = 0; i < hooks.length; i++) if (!this.hookUsed[i] && Math.hypot(hooks[i].x - x, hooks[i].y - y) < 40) { this.hook(i); return true; }
    if (this.bubble && Math.hypot(this.orb.x - x, this.orb.y - y) < BUBBLE_R + 22) return this.pop();
    for (const b of this.bubbles) if (b.alive && Math.hypot(b.x - x, b.y - y) < BUBBLE_R + 10) {
      b.alive = false; this.events.push({ k: 'pop', x: b.x, y: b.y }); return true;
    }
    return false;
  }

  // a swipe from a to b cuts every rope link it crosses (in visual mode) or every rope whose
  // anchor-to-orb line it crosses (headless)
  swipe(ax: number, ay: number, bx: number, by: number) {
    let any = false;
    this.ropes.forEach((r, i) => {
      if (r.cut) return;
      const chain = [...r.pts, this.orb];
      for (let k = 0; k < chain.length - 1; k++) {
        if (segX(ax, ay, bx, by, chain[k].x, chain[k].y, chain[k + 1].x, chain[k + 1].y)) {
          if (this.cutRope(i, k)) any = true;
          return;
        }
      }
    });
    if (this.bubble && distSeg(this.orb.x, this.orb.y, ax, ay, bx, by) < BUBBLE_R) any = this.pop() || any;
    return any;
  }

  updateMovers() {
    for (const r of this.ropes) if (r.rail) {
      const w = wave(r.rail, this.t);
      r.ax = r.bx + r.rail.dx * w; r.ay = r.by + r.rail.dy * w;
    }
    (this.def.thorns ?? []).forEach((d, i) => {
      if (!d.move) return;
      const w = wave(d.move, this.t);
      this.thorns[i].x = d.x + d.move.dx * w; this.thorns[i].y = d.y + d.move.dy * w;
    });
  }

  step() {
    if (this.state === 'won') { if (this.visual) this.stepChains(false); this.t++; return; }
    if (this.state === 'lost') { this.t++; if (this.visual) this.stepChains(false); return; }
    this.t++;
    this.updateMovers();
    const o = this.orb;
    // integrate
    let vx = (o.x - o.px), vy = (o.y - o.py);
    const damp = this.bubble ? 0.975 : 0.998;
    vx *= damp; vy *= damp;
    const sp = Math.hypot(vx, vy);
    if (sp > MAX_V) { vx *= MAX_V / sp; vy *= MAX_V / sp; }
    o.px = o.x; o.py = o.y;
    o.x += vx; o.y += vy + (this.bubble ? -0.13 : G) * this.gdir;
    this.magnets();
    // ropes: hard max-length constraints
    for (let it = 0; it < 8; it++) {
      for (const r of this.ropes) {
        if (r.cut) continue;
        const dx = o.x - r.ax, dy = o.y - r.ay, d = Math.hypot(dx, dy);
        if (d > r.len) { o.x = r.ax + dx * r.len / d; o.y = r.ay + dy * r.len / d; }
      }
    }
    this.winds();
    this.collide();
    if (this.visual) this.stepChains(false);
    this.checks();
  }

  pegTouch = false;
  collide() {
    const o = this.orb;
    let touching = false;
    for (const p of this.def.pegs ?? []) {
      const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy), min = ORB_R + p.r;
      if (d < min && d > 0) {
        if (!this.pegTouch) this.events.push({ k: 'peg', x: o.x, y: o.y });
        touching = true;
        const nx = dx / d, ny = dy / d;
        o.x = p.x + nx * min; o.y = p.y + ny * min;
        const vx = o.x - o.px, vy = o.y - o.py, vn = vx * nx + vy * ny;
        if (vn < 0) {
          const rvx = vx - 1.4 * vn * nx, rvy = vy - 1.4 * vn * ny;
          o.px = o.x - rvx * 0.97; o.py = o.y - rvy * 0.97;
        }
      }
    }
    this.pegTouch = touching;
    let clung = false;
    (this.def.magnets ?? []).forEach((m, i) => {
      const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy), min = ORB_R + MAG_R;
      if (d >= min + (this.magOn[i] ? 3 : 0) || d <= 0) return;
      const nx = dx / d, ny = dy / d;
      if (d < min) { o.x = m.x + nx * min; o.y = m.y + ny * min; }
      const vx = o.x - o.px, vy = o.y - o.py, vn = vx * nx + vy * ny;
      if (vn < 0) { o.px += vn * nx * (this.magOn[i] ? 1 : 1.5); o.py += vn * ny * (this.magOn[i] ? 1 : 1.5); }
      if (this.magOn[i]) clung = true;
    });
    if (clung && !this.cling) this.events.push({ k: 'cling', x: o.x, y: o.y });
    this.cling = clung;
    for (const dr of this.def.drums ?? []) {
      const nx = Math.cos(rad(dr.a)), ny = Math.sin(rad(dr.a));
      const tx = -ny, ty = nx;
      const rx = o.x - dr.x, ry = o.y - dr.y;
      const along = rx * tx + ry * ty, across = rx * nx + ry * ny;
      if (Math.abs(along) > dr.w + ORB_R * 0.5 || across > ORB_R + 6 || across < -ORB_R) continue;
      const vx = o.x - o.px, vy = o.y - o.py, vn = vx * nx + vy * ny, vt = vx * tx + vy * ty;
      if (vn >= 0) continue;
      o.x = dr.x + tx * along + nx * (ORB_R + 6); o.y = dr.y + ty * along + ny * (ORB_R + 6);
      const out = Math.max(-vn * 0.95, 11.5);
      o.px = o.x - (tx * vt + nx * out); o.py = o.y - (ty * vt + ny * out);
      this.events.push({ k: 'bounce', x: o.x, y: o.y });
    }
  }

  // switched-on lodestones pull the berry toward them; close in, they hold it (it clings)
  magnets() {
    const o = this.orb;
    (this.def.magnets ?? []).forEach((m, i) => {
      if (!this.magOn[i]) return;
      const dx = m.x - o.x, dy = m.y - o.y, d = Math.hypot(dx, dy);
      if (d > MAG_RANGE || d < 1) return;
      const k = 1 - d / MAG_RANGE;
      const a = MAG_F * (0.4 + 0.9 * k) * (this.bubble ? 1.3 : 1);
      o.x += dx / d * a; o.y += dy / d * a;
      // the field also drags on the berry a little, so it can be caught instead of flung past
      const drag = 0.035 * k;
      o.px += (o.x - o.px) * drag; o.py += (o.y - o.py) * drag;
      if (d < MAG_R + ORB_R + 8) { o.px += (o.x - o.px) * 0.25; o.py += (o.y - o.py) * 0.25; } // grip
    });
  }

  winds() {
    const o = this.orb;
    let inside = -1;
    (this.def.winds ?? []).forEach((z, i) => {
      if (o.x < z.x || o.x > z.x + z.w || o.y < z.y || o.y > z.y + z.h) return;
      inside = i;
      const f = z.f * (this.bubble ? 1.6 : 1);
      o.x += Math.cos(rad(z.a)) * f; o.y += Math.sin(rad(z.a)) * f;
    });
    if (inside >= 0 && inside !== this.inWind) this.events.push({ k: 'wind', x: o.x, y: o.y, i: inside });
    this.inWind = inside;
  }

  checks() {
    const o = this.orb;
    // portals: enter one ring, come out of the other with the same velocity; ropes snap through
    if (this.warpCool > 0) this.warpCool--;
    else (this.def.portals ?? []).forEach((p, i) => {
      if (this.warpCool > 0) return;
      for (const [fx, fy, tx, ty] of [[p.ax, p.ay, p.bx, p.by], [p.bx, p.by, p.ax, p.ay]]) {
        if (Math.hypot(o.x - fx, o.y - fy) < PORTAL_R) {
          const vx = o.x - o.px, vy = o.y - o.py;
          this.ropes.forEach((r, k) => { if (!r.cut) this.cutRope(k); });
          o.x = tx + (o.x - fx); o.y = ty + (o.y - fy); o.px = o.x - vx; o.py = o.y - vy;
          this.warpCool = 24;
          this.events.push({ k: 'warp', x: fx, y: fy, i }, { k: 'warp', x: tx, y: ty, i });
          return;
        }
      }
    });
    // snags grab the orb
    (this.def.snags ?? []).forEach((s, i) => {
      if (this.snagUsed[i]) return;
      if (Math.hypot(o.x - s.x, o.y - s.y) < s.r) {
        this.snagUsed[i] = true;
        this.addRope(s.x, s.y, s.r, undefined, true);
        this.events.push({ k: 'snag', x: s.x, y: s.y, i });
      }
    });
    for (const b of this.bubbles) {
      if (!b.alive || this.bubble) continue;
      if (Math.hypot(o.x - b.x, o.y - b.y) < ORB_R + BUBBLE_R * 0.8) {
        b.alive = false; this.bubble = true;
        // the bubble soaks up most of the fall
        o.py = o.y - (o.y - o.py) * 0.35; o.px = o.x - (o.x - o.px) * 0.6;
        this.events.push({ k: 'bubble', x: o.x, y: o.y });
      }
    }
    for (const s of this.sparks) {
      if (!s.got && Math.hypot(o.x - s.x, o.y - s.y) < ORB_R + SPARK_R) {
        s.got = true; this.events.push({ k: 'spark', x: s.x, y: s.y });
      }
    }
    for (const t of this.thorns) {
      if (Math.hypot(o.x - t.x, o.y - t.y) < ORB_R + t.r - 3) return this.lose('thorn');
    }
    for (const s of this.def.strips ?? []) {
      if (distSeg(o.x, o.y, s.x1, s.y1, s.x2, s.y2) < ORB_R + 5) return this.lose('thorn');
    }
    const g = this.def.goal;
    if (Math.hypot(o.x - g.x, o.y - g.y) < GOAL_R) {
      this.state = 'won';
      this.events.push({ k: 'win', x: g.x, y: g.y });
      return;
    }
    if (o.x < -50 || o.x > W + 50 || o.y > H + 60 || o.y < -60) this.lose('out');
  }

  lose(why: 'thorn' | 'out') {
    this.state = 'lost'; this.lostBy = why;
    this.events.push({ k: 'lose', x: this.orb.x, y: this.orb.y });
  }

  // visual rope chains
  stepChains(settle: boolean) {
    const o = this.orb;
    for (const r of this.ropes) {
      const pts = r.pts;
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i];
        const vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + 0.4 * this.gdir;
      }
      pts[0].x = r.ax; pts[0].y = r.ay; pts[0].px = r.ax; pts[0].py = r.ay;
      const tied = this.state !== 'won';
      for (let it = 0; it < (settle ? 30 : 14); it++) {
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b: Pt | null = i + 1 < pts.length ? pts[i + 1] : (tied ? o : null);
          if (!b || i === r.brk) continue;
          const wa = i === 0 ? 0 : 1, wb = b === o ? 0 : 1;
          if (wa + wb === 0) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001;
          const diff = (d - r.seg) / d / (wa + wb);
          a.x += dx * diff * wa; a.y += dy * diff * wa;
          b.x -= dx * diff * wb; b.y -= dy * diff * wb;
        }
      }
    }
  }
}

export function segX(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
  if (d === 0) return false;
  const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d;
  const v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}
export function distSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

// Runs a solution headlessly. Returns the end state and sparks collected.
export function replay(def: LevelDef, actions: Action[], maxT = 1200) {
  const w = new World(def);
  const acts = [...actions].sort((a, b) => a.t - b.t);
  let k = 0;
  while (w.state === 'play' && w.t < maxT) {
    while (k < acts.length && acts[k].t <= w.t) w.apply(acts[k++]);
    w.step();
    for (const e of w.events) w.seen.add(e.k);
    w.events = [];
  }
  return { state: w.state, sparks: w.collected, t: w.t, world: w, used: (def.need ?? []).every(k => w.seen.has(k)) };
}
