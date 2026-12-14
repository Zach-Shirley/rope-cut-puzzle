// Canvas renderer. Everything is drawn in code: no image files.
import { World, W, H, ORB_R, BUBBLE_R, PUFF_RANGE, PORTAL_R, MAG_R, MAG_RANGE, HOOK_R, type Ev, type WindDef } from './physics';
import { WORLDS } from './levels';

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string; g?: number }
interface Trail { x: number; y: number; t: number; start: boolean }

export class Renderer {
  cv: HTMLCanvasElement;
  cx: CanvasRenderingContext2D;
  scale = 1; ox = 0; oy = 0; dpr = 1; vw = 0; vh = 0;
  parts: Particle[] = [];
  trail: Trail[] = [];
  path: { x: number; y: number }[] = [];   // berry path of the current try
  ghost: { x: number; y: number }[] = [];  // berry path of the last missed try, drawn faintly
  shake = 0;
  frame = 0; // animation clock in 60ths of a second (fractional), so effects run at one speed on any screen
  k = 1;     // 60ths of a second since the last draw
  showKeys = false;
  moxGlow = 0;
  moxChomp = 0;
  moxAnt = 0;
  drumHit = new Map<number, number>();
  snagFlash = new Map<number, number>();
  hookMiss = new Map<number, number>();
  bokeh: { x: number; y: number; r: number; s: number; p: number }[] = [];

  constructor(cv: HTMLCanvasElement) {
    this.cv = cv;
    this.cx = cv.getContext('2d')!;
    for (let i = 0; i < 26; i++) this.bokeh.push({ x: Math.random(), y: Math.random(), r: 8 + Math.random() * 40, s: 0.2 + Math.random() * 0.8, p: Math.random() * 6.28 });
    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.vw = window.innerWidth; this.vh = window.innerHeight;
    this.cv.width = Math.round(this.vw * this.dpr); this.cv.height = Math.round(this.vh * this.dpr);
    this.cv.style.width = this.vw + 'px'; this.cv.style.height = this.vh + 'px';
    const topPad = 58, botPad = 8;
    this.scale = Math.min(this.vw / W, (this.vh - topPad - botPad) / H);
    this.ox = (this.vw - W * this.scale) / 2;
    this.oy = topPad + (this.vh - topPad - botPad - H * this.scale) / 2;
  }
  toWorld(px: number, py: number) { return { x: (px - this.ox) / this.scale, y: (py - this.oy) / this.scale }; }

  addTrail(x: number, y: number, start = false) { this.trail.push({ x, y, t: this.frame, start }); }

  burst(x: number, y: number, c: string, n: number, sp = 4, r = 3, g = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = sp * (0.3 + Math.random());
      const max = 30 + Math.random() * 30;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: max, max, r: r * (0.5 + Math.random()), c, g });
    }
  }

  onEvent(e: Ev, w: World) {
    const acc = WORLDS[worldOf(w)].accent;
    switch (e.k) {
      case 'cut': this.burst(e.x, e.y, '#ffd9b0', 10, 3, 2); break;
      case 'spark': this.burst(e.x, e.y, '#fff3b0', 22, 5, 3); break;
      case 'pop': this.burst(e.x, e.y, '#bff8ff', 18, 4, 2.5); break;
      case 'bubble': this.burst(e.x, e.y, '#bff8ff', 8, 2, 2); break;
      case 'puff': {
        const p = w.def.puffs![e.i!];
        const ux = Math.cos(p.a * Math.PI / 180), uy = Math.sin(p.a * Math.PI / 180);
        for (let i = 0; i < 26; i++) {
          const s = 5 + Math.random() * 7, j = (Math.random() - 0.5) * 0.9;
          const max = 26 + Math.random() * 16;
          this.parts.push({ x: p.x + ux * 24, y: p.y + uy * 24, vx: (ux - uy * j) * s, vy: (uy + ux * j) * s, life: max, max, r: 3 + Math.random() * 5, c: 'rgba(220,250,255,0.55)' });
        }
        break;
      }
      case 'bounce': {
        (w.def.drums ?? []).forEach((d, i) => { if (Math.hypot(d.x - e.x, d.y - e.y) < 90) this.drumHit.set(i, this.frame); });
        this.burst(e.x, e.y, acc, 12, 4, 2.5); break;
      }
      case 'hook': this.burst(e.x, e.y, acc, 16, 3.5, 2.2); this.burst(w.orb.x, w.orb.y, '#ffe2b8', 8, 2, 2); break;
      case 'hookmiss': this.hookMiss.set(e.i!, this.frame); break;
      case 'snag': this.snagFlash.set(e.i!, this.frame); this.burst(e.x, e.y, acc, 14, 3, 2); break;
      case 'win': this.moxChomp = this.frame; this.burst(e.x, e.y, '#ffe9a8', 40, 6, 3.5); break;
      case 'lose': this.shake = 14; this.burst(e.x, e.y, '#ff5a6e', 30, 6, 3.5); break;
      case 'flip': this.burst(w.orb.x, w.orb.y, acc, 16, 4, 2.5); break;
      case 'peg': this.burst(e.x, e.y, acc, 6, 2, 2); break;
      case 'warp': this.burst(e.x, e.y, PORTAL_COLORS[(e.i ?? 0) % PORTAL_COLORS.length], 20, 4, 2.5); break;
      case 'mag': this.burst(e.x, e.y, '#7ab8ff', 18, 4, 2.5); break;
      case 'unmag': this.burst(e.x, e.y, 'rgba(200,215,235,0.7)', 8, 2, 2); break;
      case 'cling': this.burst(e.x, e.y, '#bcdcff', 10, 3, 2); break;
      case 'wind': this.burst(e.x, e.y, 'rgba(230,255,250,0.6)', 8, 2, 2); break;
    }
  }

  draw(w: World, dt = 1 / 60) {
    this.k = Math.max(0, dt * 60); this.frame += this.k;
    const cx = this.cx, wd = WORLDS[worldOf(w)];
    cx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.background(wd);
    let sx = 0, sy = 0;
    if (this.shake > 0) { sx = (Math.random() - 0.5) * this.shake; sy = (Math.random() - 0.5) * this.shake; this.shake *= 0.85 ** this.k; if (this.shake < 0.5) this.shake = 0; }
    cx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, this.dpr * (this.ox + sx), this.dpr * (this.oy + sy));
    // playfield plate
    cx.save();
    roundRect(cx, 4, 4, W - 8, H - 8, 34);
    const plate = cx.createLinearGradient(0, 0, 0, H);
    plate.addColorStop(0, 'rgba(255,255,255,0.035)'); plate.addColorStop(1, 'rgba(255,255,255,0.01)');
    cx.fillStyle = plate; cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,0.06)'; cx.lineWidth = 1.5; cx.stroke();
    cx.restore();

    const d = w.def, f = this.frame;
    // puff range hints
    (d.puffs ?? []).forEach((p, i) => this.puff(p.x, p.y, p.a, w.t - w.puffT[i], i));
    (d.winds ?? []).forEach(z => this.wind(z));
    (d.portals ?? []).forEach((p, i) => { this.portal(p.ax, p.ay, i, 1); this.portal(p.bx, p.by, i, -1); });
    (d.strips ?? []).forEach(s => this.strip(s.x1, s.y1, s.x2, s.y2));
    (d.snags ?? []).forEach((s, i) => this.snag(s.x, s.y, s.r, w.snagUsed[i], i, wd.accent));
    (d.pegs ?? []).forEach(p => this.peg(p.x, p.y, p.r, wd.accent));
    (d.magnets ?? []).forEach((m, i) => this.magnet(w, m.x, m.y, i));
    (d.hooks ?? []).forEach((h, i) => this.hookPost(w, h.x, h.y, h.r ?? HOOK_R, i, wd.accent));
    (d.drums ?? []).forEach((dr, i) => this.drum(dr.x, dr.y, dr.a, dr.w, i, wd.accent));
    this.drawGhost();
    w.thorns.forEach(t => this.thorn(t.x, t.y, t.r));
    this.mox(w, wd.accent);
    w.sparks.forEach((s, i) => { if (!s.got) this.spark(s.x, s.y, i); });
    for (const b of w.bubbles) if (b.alive) this.bubble(b.x, b.y + Math.sin(f / 30 + b.x) * 3, 1);
    // ropes
    w.ropes.forEach((r, i) => this.rope(w, i, wd.accent));
    if (w.state !== 'won') this.orb(w);
    w.ropes.forEach((r, i) => this.anchor(r.ax, r.ay, r.cut, r.snag ? -1 : i, wd.accent, !!r.rail, r));
    this.particles();
    this.drawTrail();
    if (d.flip) this.gravityHint(w, wd.accent);
  }

  background(wd: (typeof WORLDS)[number]) {
    const cx = this.cx, { vw, vh } = this;
    const g = cx.createRadialGradient(vw / 2, vh * 0.35, 20, vw / 2, vh * 0.5, Math.max(vw, vh) * 0.8);
    g.addColorStop(0, wd.hue[1]); g.addColorStop(0.55, wd.hue[0]); g.addColorStop(1, wd.hue[2]);
    cx.fillStyle = g; cx.fillRect(0, 0, vw, vh);
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    const t = this.frame / 60;
    for (const b of this.bokeh) {
      const x = ((b.x + Math.sin(t * 0.05 * b.s + b.p) * 0.05) * vw);
      const y = (((b.y - t * 0.006 * b.s) % 1 + 1) % 1) * vh;
      const r = b.r * (vw > 700 ? 1.3 : 0.8);
      const rg = cx.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.05 + 0.04 * Math.sin(t * b.s + b.p);
      rg.addColorStop(0, hexA(wd.accent, a)); rg.addColorStop(1, hexA(wd.accent, 0));
      cx.fillStyle = rg; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
    }
    cx.restore();
    // vignette
    const v = cx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
    cx.fillStyle = v; cx.fillRect(0, 0, vw, vh);
  }

  rope(w: World, i: number, acc: string) {
    const r = w.ropes[i], cx = this.cx;
    const chain = [...r.pts.map(p => ({ x: p.x, y: p.y }))];
    if (w.state !== 'won') chain.push({ x: w.orb.x, y: w.orb.y });
    const pieces: { x: number; y: number }[][] = r.brk >= 0 ? [chain.slice(0, r.brk + 1), chain.slice(r.brk + 1)] : [chain];
    const taut = !r.cut && Math.hypot(w.orb.x - r.ax, w.orb.y - r.ay) > r.len - 1.5;
    for (const pc of pieces) {
      if (pc.length < 2) continue;
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      smooth(cx, pc); cx.strokeStyle = 'rgba(0,0,0,0.55)'; cx.lineWidth = 7; cx.stroke();
      smooth(cx, pc); cx.strokeStyle = r.snag ? hexA(acc, 0.95) : r.hook ? '#f2cf8f' : '#d8a777'; cx.lineWidth = 4.2; cx.stroke();
      smooth(cx, pc); cx.strokeStyle = taut ? 'rgba(255,240,220,0.85)' : 'rgba(255,240,220,0.45)'; cx.lineWidth = 1.4; cx.setLineDash([5, 6]); cx.stroke(); cx.setLineDash([]);
    }
  }

  anchor(x: number, y: number, cut: boolean, idx: number, acc: string, rail: boolean, r: { bx: number; by: number; rail?: { dx: number; dy: number } }) {
    const cx = this.cx;
    if (rail && r.rail) {
      cx.lineCap = 'round';
      cx.strokeStyle = 'rgba(255,255,255,0.10)'; cx.lineWidth = 10;
      cx.beginPath(); cx.moveTo(r.bx - r.rail.dx, r.by - r.rail.dy); cx.lineTo(r.bx + r.rail.dx, r.by + r.rail.dy); cx.stroke();
      cx.strokeStyle = hexA(acc, 0.35); cx.lineWidth = 2; cx.stroke();
    }
    cx.save();
    cx.shadowColor = acc; cx.shadowBlur = cut ? 0 : 14;
    const g = cx.createRadialGradient(x - 3, y - 3, 1, x, y, 12);
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, cut ? '#776' : acc); g.addColorStop(1, '#1a1014');
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, 11, 0, 7); cx.fill();
    cx.restore();
    cx.strokeStyle = 'rgba(255,255,255,0.35)'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x, y, 14, 0, 7); cx.stroke();
    if (this.showKeys && idx >= 0 && !cut && idx < 9) this.keyTag(x + 18, y - 16, String(idx + 1));
  }

  keyTag(x: number, y: number, s: string) {
    const cx = this.cx;
    roundRect(cx, x - 9, y - 9, 18, 18, 6);
    cx.fillStyle = 'rgba(10,6,14,0.8)'; cx.fill(); cx.strokeStyle = 'rgba(255,255,255,0.4)'; cx.lineWidth = 1; cx.stroke();
    cx.fillStyle = '#fff'; cx.font = '600 11px system-ui, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(s, x, y + 0.5);
  }

  orb(w: World) {
    const cx = this.cx, { x, y } = w.orb, f = this.frame;
    const pulse = 1 + Math.sin(f / 9) * 0.04;
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    const halo = cx.createRadialGradient(x, y, 4, x, y, ORB_R * 3.2);
    halo.addColorStop(0, 'rgba(255,200,110,0.45)'); halo.addColorStop(1, 'rgba(255,120,60,0)');
    cx.fillStyle = halo; cx.beginPath(); cx.arc(x, y, ORB_R * 3.2, 0, 7); cx.fill();
    cx.restore();
    const g = cx.createRadialGradient(x - 5, y - 6, 2, x, y, ORB_R * pulse);
    g.addColorStop(0, '#fffbe8'); g.addColorStop(0.35, '#ffd36b'); g.addColorStop(0.8, '#ff7a3a'); g.addColorStop(1, '#c2361c');
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, ORB_R * pulse, 0, 7); cx.fill();
    // leaf
    cx.fillStyle = '#5fe39a';
    cx.beginPath(); cx.ellipse(x + 5, y - ORB_R + 1, 7, 3.4, -0.6, 0, 7); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,0.75)'; cx.beginPath(); cx.ellipse(x - 6, y - 7, 4.5, 2.6, -0.7, 0, 7); cx.fill();
    if (w.bubble) this.bubble(x, y, 1.05);
  }

  bubble(x: number, y: number, s: number) {
    const cx = this.cx, r = BUBBLE_R * s;
    const g = cx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(220,255,255,0.10)'); g.addColorStop(0.8, 'rgba(120,230,255,0.10)'); g.addColorStop(1, 'rgba(170,250,255,0.45)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
    cx.strokeStyle = 'rgba(200,250,255,0.6)'; cx.lineWidth = 1.6; cx.stroke();
    cx.strokeStyle = 'rgba(255,255,255,0.8)'; cx.lineWidth = 2.5; cx.lineCap = 'round';
    cx.beginPath(); cx.arc(x, y, r * 0.72, -2.6, -1.9); cx.stroke();
  }

  spark(x: number, y: number, i: number) {
    const cx = this.cx, f = this.frame;
    const s = 1 + Math.sin(f / 12 + i * 2) * 0.12, rot = f / 80 + i;
    cx.save();
    cx.translate(x, y); cx.rotate(rot); cx.scale(s, s);
    cx.globalCompositeOperation = 'lighter';
    const halo = cx.createRadialGradient(0, 0, 1, 0, 0, 30);
    halo.addColorStop(0, 'rgba(255,240,170,0.5)'); halo.addColorStop(1, 'rgba(255,200,90,0)');
    cx.fillStyle = halo; cx.beginPath(); cx.arc(0, 0, 30, 0, 7); cx.fill();
    cx.globalCompositeOperation = 'source-over';
    cx.fillStyle = '#fff6d2';
    cx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, rr = k % 2 ? 4.5 : 15;
      cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    cx.closePath(); cx.fill();
    cx.fillStyle = '#ffc94a'; cx.beginPath(); cx.arc(0, 0, 4, 0, 7); cx.fill();
    cx.restore();
  }

  wind(z: WindDef) {
    const cx = this.cx, a = z.a * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a);
    cx.save();
    roundRect(cx, z.x, z.y, z.w, z.h, 22);
    const g = cx.createLinearGradient(z.x, z.y, z.x + ux * z.w, z.y + uy * z.h);
    g.addColorStop(0, 'rgba(180,255,240,0.03)'); g.addColorStop(1, 'rgba(180,255,240,0.10)');
    cx.fillStyle = g; cx.fill();
    cx.strokeStyle = 'rgba(180,255,240,0.18)'; cx.lineWidth = 1.5; cx.setLineDash([4, 8]); cx.stroke(); cx.setLineDash([]);
    cx.clip();
    // flowing streaks along the wind direction
    cx.strokeStyle = 'rgba(220,255,248,0.55)'; cx.lineWidth = 2.2; cx.lineCap = 'round';
    const span = Math.abs(ux) * z.w + Math.abs(uy) * z.h, across = Math.abs(uy) * z.w + Math.abs(ux) * z.h;
    const cxm = z.x + z.w / 2, cym = z.y + z.h / 2;
    for (let k = 0; k < 9; k++) {
      const off = ((k * 0.61803) % 1 - 0.5) * across;
      const along = ((this.frame * (1.6 + z.f * 4) + k * 97) % (span + 60)) - span / 2 - 30;
      const x = cxm + ux * along - uy * off, y = cym + uy * along + ux * off;
      cx.globalAlpha = 0.4 + 0.4 * Math.sin(k + this.frame / 20);
      cx.beginPath(); cx.moveTo(x - ux * 22, y - uy * 22); cx.lineTo(x, y); cx.stroke();
      // arrow head
      cx.beginPath(); cx.moveTo(x - ux * 7 - uy * 5, y - uy * 7 + ux * 5); cx.lineTo(x, y); cx.lineTo(x - ux * 7 + uy * 5, y - uy * 7 - ux * 5); cx.stroke();
    }
    cx.restore();
  }

  portal(x: number, y: number, i: number, dir: number) {
    const cx = this.cx, c = PORTAL_COLORS[i % PORTAL_COLORS.length], f = this.frame;
    cx.save(); cx.translate(x, y);
    cx.globalCompositeOperation = 'lighter';
    const g = cx.createRadialGradient(0, 0, 2, 0, 0, PORTAL_R + 16);
    g.addColorStop(0, hexA(c, 0.5)); g.addColorStop(0.6, hexA(c, 0.15)); g.addColorStop(1, hexA(c, 0));
    cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, PORTAL_R + 16, 0, 7); cx.fill();
    cx.globalCompositeOperation = 'source-over';
    cx.fillStyle = '#05030a'; cx.beginPath(); cx.arc(0, 0, PORTAL_R - 6, 0, 7); cx.fill();
    cx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      cx.strokeStyle = hexA(c, 0.9 - k * 0.25); cx.lineWidth = 3 - k * 0.6;
      const r = PORTAL_R - 4 - k * 6, a0 = dir * f / (14 + k * 6) + k * 2.1;
      cx.beginPath(); cx.arc(0, 0, r, a0, a0 + 4.2); cx.stroke();
    }
    cx.restore();
  }

  thorn(x: number, y: number, r: number) {
    const cx = this.cx, rot = this.frame / 50;
    cx.save(); cx.translate(x, y); cx.rotate(rot);
    cx.shadowColor = '#ff2d55'; cx.shadowBlur = 16;
    cx.fillStyle = '#2a0a14';
    cx.beginPath();
    const n = 10;
    for (let k = 0; k < n * 2; k++) {
      const a = (k / (n * 2)) * Math.PI * 2, rr = k % 2 ? r * 0.62 : r + 7;
      cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    cx.closePath(); cx.fill();
    cx.shadowBlur = 0;
    cx.strokeStyle = '#ff4d6d'; cx.lineWidth = 2; cx.lineJoin = 'round'; cx.stroke();
    const g = cx.createRadialGradient(0, 0, 1, 0, 0, r * 0.6);
    g.addColorStop(0, '#ff8fa3'); g.addColorStop(1, '#5c0f22');
    cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, r * 0.55, 0, 7); cx.fill();
    cx.restore();
  }

  strip(x1: number, y1: number, x2: number, y2: number) {
    const cx = this.cx, len = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
    cx.save(); cx.translate(x1, y1); cx.rotate(a);
    roundRect(cx, -6, -5, len + 12, 10, 5);
    cx.fillStyle = '#1c0710'; cx.fill();
    cx.shadowColor = '#ff2d55'; cx.shadowBlur = 12;
    cx.fillStyle = '#ff4d6d';
    const n = Math.max(2, Math.round(len / 18));
    for (let side = -1; side <= 1; side += 2) {
      cx.beginPath();
      for (let k = 0; k < n; k++) {
        const x = (k + 0.5) * (len / n);
        cx.moveTo(x - 6, side * 4); cx.lineTo(x, side * 15); cx.lineTo(x + 6, side * 4);
      }
      cx.fill();
    }
    cx.restore();
  }

  // hook post: a ring shows its reach; it lights up while the berry is inside, so the player knows a throw will land
  hookPost(w: World, x: number, y: number, r: number, i: number, acc: string) {
    if (w.hookUsed[i]) return; // the rope's own anchor marks it from now on
    const cx = this.cx, f = this.frame, o = w.orb;
    const inReach = w.state === 'play' && Math.hypot(o.x - x, o.y - y) <= r;
    const miss = this.hookMiss.get(i), mAge = miss === undefined ? 99 : f - miss;
    cx.save();
    cx.setLineDash([3, 9]); cx.lineDashOffset = f * 0.3;
    cx.strokeStyle = inReach ? hexA(acc, 0.85) : 'rgba(255,255,255,0.18)'; cx.lineWidth = inReach ? 2.5 : 1.5;
    cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); cx.setLineDash([]);
    if (inReach) {
      const g = cx.createRadialGradient(x, y, r * 0.3, x, y, r);
      g.addColorStop(0, hexA(acc, 0)); g.addColorStop(1, hexA(acc, 0.12 + 0.05 * Math.sin(f / 6)));
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
    }
    if (mAge < 20) { cx.strokeStyle = `rgba(255,120,120,${0.7 * (1 - mAge / 20)})`; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); }
    // the post: a ring with a curled hook
    cx.translate(x + (mAge < 12 ? Math.sin(mAge * 1.8) * 3 : 0), y);
    cx.shadowColor = acc; cx.shadowBlur = inReach ? 18 : 8;
    cx.fillStyle = '#1d1418'; cx.beginPath(); cx.arc(0, 0, 13, 0, 7); cx.fill();
    cx.strokeStyle = inReach ? '#fff1d6' : acc; cx.lineWidth = 2.5; cx.stroke();
    cx.shadowBlur = 0; cx.lineCap = 'round'; cx.lineWidth = 3; cx.strokeStyle = inReach ? '#fff1d6' : hexA(acc, 0.9);
    cx.beginPath(); cx.moveTo(0, -7); cx.lineTo(0, 3); cx.arc(-4, 3, 4, 0, Math.PI); cx.stroke();
    cx.restore();
    if (this.showKeys && i < 3) this.keyTag(x + 20, y - 18, 'QWE'[i]);
  }

  snag(x: number, y: number, r: number, used: boolean, i: number, acc: string) {
    const cx = this.cx, fl = this.snagFlash.get(i), age = fl === undefined ? 99 : this.frame - fl;
    cx.save();
    if (!used) {
      cx.setLineDash([8, 10]); cx.lineDashOffset = -this.frame * 0.4;
      cx.strokeStyle = hexA(acc, 0.5); cx.lineWidth = 2;
      cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke();
      cx.setLineDash([]);
      const g = cx.createRadialGradient(x, y, r * 0.6, x, y, r);
      g.addColorStop(0, hexA(acc, 0)); g.addColorStop(1, hexA(acc, 0.07));
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
    } else if (age < 30) {
      cx.strokeStyle = hexA(acc, 0.6 * (1 - age / 30)); cx.lineWidth = 3;
      cx.beginPath(); cx.arc(x, y, r * (1 + age / 60), 0, 7); cx.stroke();
    }
    cx.restore();
    if (!used) {
      // hook pin
      cx.save(); cx.shadowColor = acc; cx.shadowBlur = 12;
      cx.fillStyle = '#20141c'; cx.beginPath(); cx.arc(x, y, 10, 0, 7); cx.fill();
      cx.strokeStyle = acc; cx.lineWidth = 2.5; cx.stroke();
      cx.restore();
    }
  }

  magnet(w: World, x: number, y: number, i: number) {
    const cx = this.cx, on = w.magOn[i], f = this.frame, age = w.t - w.magT[i];
    const C = '#7ab8ff';
    cx.save();
    roundRect(cx, 4, 4, W - 8, H - 8, 34); cx.clip(); // keep the field on the board
    if (on) {
      // field: soft disc plus rings that flow inward
      cx.globalCompositeOperation = 'lighter';
      const g = cx.createRadialGradient(x, y, MAG_R, x, y, MAG_RANGE);
      g.addColorStop(0, 'rgba(122,184,255,0.16)'); g.addColorStop(1, 'rgba(122,184,255,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, MAG_RANGE, 0, 7); cx.fill();
      for (let k = 0; k < 3; k++) {
        const ph = ((f / 70 + k / 3) % 1), r = MAG_RANGE * (1 - ph) + MAG_R * ph;
        cx.strokeStyle = `rgba(150,200,255,${0.32 * ph * (1 - ph) * 4 * 0.6})`; cx.lineWidth = 2;
        cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke();
      }
      const o = w.orb, d = Math.hypot(o.x - x, o.y - y);
      if (d < MAG_RANGE && w.state === 'play') {
        cx.strokeStyle = `rgba(150,200,255,${0.5 * (1 - d / MAG_RANGE)})`; cx.lineWidth = 3; cx.setLineDash([4, 8]); cx.lineDashOffset = f;
        cx.beginPath(); cx.moveTo(x, y); cx.lineTo(o.x, o.y); cx.stroke(); cx.setLineDash([]);
      }
      cx.globalCompositeOperation = 'source-over';
    } else {
      cx.strokeStyle = 'rgba(160,190,230,0.14)'; cx.lineWidth = 1.5; cx.setLineDash([3, 9]);
      cx.beginPath(); cx.arc(x, y, MAG_RANGE, 0, 7); cx.stroke(); cx.setLineDash([]);
    }
    // body: dark steel puck with a glowing core
    const kick = age < 10 ? Math.sin((age / 10) * Math.PI) * 3 : 0;
    cx.shadowColor = on ? C : 'rgba(0,0,0,0)'; cx.shadowBlur = on ? 26 : 0;
    const b = cx.createRadialGradient(x - 7, y - 8, 2, x, y, MAG_R + 6 + kick);
    b.addColorStop(0, '#5d6b80'); b.addColorStop(1, '#10151f');
    cx.fillStyle = b; cx.beginPath(); cx.arc(x, y, MAG_R + 6 + kick, 0, 7); cx.fill();
    cx.shadowBlur = 0;
    cx.strokeStyle = on ? hexA(C, 0.9) : 'rgba(170,190,220,0.35)'; cx.lineWidth = 2; cx.stroke();
    // horseshoe glyph
    cx.lineCap = 'round'; cx.lineWidth = 5;
    cx.strokeStyle = on ? '#e8f3ff' : '#6d7c92';
    cx.beginPath(); cx.arc(x, y - 1, 8, 0, Math.PI, false); cx.moveTo(x - 8, y - 1); cx.lineTo(x - 8, y - 10); cx.moveTo(x + 8, y - 1); cx.lineTo(x + 8, y - 10); cx.stroke();
    cx.lineWidth = 5; cx.strokeStyle = on ? '#ff6a7a' : '#5a4650';
    cx.beginPath(); cx.moveTo(x - 8, y - 8); cx.lineTo(x - 8, y - 11); cx.moveTo(x + 8, y - 8); cx.lineTo(x + 8, y - 11); cx.stroke();
    cx.restore();
    if (this.showKeys && i < 3) this.keyTag(x - 26, y - 30, 'ASD'[i]);
  }

  peg(x: number, y: number, r: number, acc: string) {
    const cx = this.cx;
    cx.save(); cx.shadowColor = acc; cx.shadowBlur = 22;
    const g = cx.createRadialGradient(x - r * 0.35, y - r * 0.4, 2, x, y, r);
    g.addColorStop(0, '#f6eaff'); g.addColorStop(0.3, hexA(acc, 1)); g.addColorStop(1, '#170a22');
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
    cx.restore();
    cx.strokeStyle = 'rgba(255,255,255,0.25)'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x, y, r - 4, 3.6, 5.2); cx.stroke();
  }

  drum(x: number, y: number, a: number, w: number, i: number, acc: string) {
    const cx = this.cx, hit = this.drumHit.get(i), age = hit === undefined ? 99 : this.frame - hit;
    const squash = age < 14 ? Math.sin((age / 14) * Math.PI) * 6 : 0;
    cx.save(); cx.translate(x, y); cx.rotate((a + 90) * Math.PI / 180);
    roundRect(cx, -w - 6, 0, (w + 6) * 2, 22, 11);
    cx.fillStyle = '#140c18'; cx.fill(); cx.strokeStyle = 'rgba(255,255,255,0.15)'; cx.lineWidth = 1.5; cx.stroke();
    cx.shadowColor = acc; cx.shadowBlur = 18 + squash * 3;
    cx.strokeStyle = acc; cx.lineWidth = 5; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(-w, 0); cx.quadraticCurveTo(0, squash * 2, w, 0); cx.stroke();
    cx.restore();
  }

  puff(x: number, y: number, a: number, age: number, i: number) {
    const cx = this.cx, rad = a * Math.PI / 180;
    // faint cone showing reach
    cx.save();
    cx.translate(x, y); cx.rotate(rad);
    const cone = cx.createLinearGradient(0, 0, PUFF_RANGE, 0);
    cone.addColorStop(0, 'rgba(200,250,255,0.08)'); cone.addColorStop(1, 'rgba(200,250,255,0)');
    cx.fillStyle = cone;
    cx.beginPath(); cx.moveTo(10, 0); cx.arc(0, 0, PUFF_RANGE, -0.5, 0.5); cx.closePath(); cx.fill();
    const kick = age < 12 ? Math.sin((age / 12) * Math.PI) * 5 : 0;
    cx.translate(-kick, 0);
    cx.shadowColor = '#7ff6ff'; cx.shadowBlur = 16;
    roundRect(cx, -26, -18, 40, 36, 16);
    const g = cx.createLinearGradient(-26, -18, 14, 18);
    g.addColorStop(0, '#2d5d6e'); g.addColorStop(1, '#0d2029');
    cx.fillStyle = g; cx.fill();
    cx.shadowBlur = 0;
    cx.strokeStyle = 'rgba(160,240,255,0.6)'; cx.lineWidth = 1.5; cx.stroke();
    roundRect(cx, 10, -9, 16, 18, 6); cx.fillStyle = '#7ff6ff'; cx.fill();
    cx.restore();
    if (this.showKeys && i < 3) this.keyTag(x - 24, y - 26, 'ZXC'[i]);
  }

  mox(w: World, acc: string) {
    const cx = this.cx, g = w.def.goal, f = this.frame, o = w.orb;
    const flip = w.gdir < 0 && w.def.flip;
    const dist = Math.hypot(o.x - g.x, o.y - g.y);
    const spd = Math.hypot(o.x - o.px, o.y - o.py);
    const antT = w.state === 'play' && dist < 160 && spd > 0.4 ? Math.min(1, (160 - dist) / 100) : 0;
    this.moxAnt += (antT - this.moxAnt) * (1 - 0.88 ** this.k);
    const ant = this.moxAnt;
    const open = w.state === 'won' ? Math.max(0, 1 - (f - this.moxChomp) / 10) : w.state === 'play' ? Math.max(ant, Math.max(0, Math.min(1, (200 - dist) / 130)) * 0.7) : 0;
    const eaten = w.state === 'won';
    this.moxGlow += ((eaten ? 1 : 0) - this.moxGlow) * (1 - 0.95 ** this.k);
    const bob = Math.sin(f / 28) * 3;
    const chompAge = f - this.moxChomp;
    const sq = eaten && chompAge < 20 ? 1 + Math.sin((chompAge / 20) * Math.PI) * 0.15 : 1;
    cx.save();
    cx.translate(g.x, g.y + bob);
    if (flip) cx.scale(1, -1);
    // shadow pool / perch
    cx.fillStyle = 'rgba(0,0,0,0.35)'; cx.beginPath(); cx.ellipse(0, 40, 46, 9, 0, 0, 7); cx.fill();
    cx.scale(1 / sq, sq);
    // anticipation: lean and stretch toward the berry (local space; y mirrored when flipped)
    if (ant > 0.01) {
      const dx = (o.x - g.x) / (dist || 1), dy = ((o.y - g.y) / (dist || 1)) * (flip ? -1 : 1);
      cx.transform(1, 0, dx * 0.12 * ant, 1, 0, 0);
      cx.translate(dx * 5 * ant, dy * 4 * ant);
      cx.scale(1 - 0.03 * ant, 1 + 0.06 * ant);
    }
    // aura
    cx.save(); cx.globalCompositeOperation = 'lighter';
    const au = cx.createRadialGradient(0, 0, 10, 0, 0, 90);
    au.addColorStop(0, hexA(eaten ? '#ffcf70' : acc, 0.25 + this.moxGlow * 0.3)); au.addColorStop(1, hexA(acc, 0));
    cx.fillStyle = au; cx.beginPath(); cx.arc(0, 0, 90, 0, 7); cx.fill();
    cx.restore();
    // body: soft shadow blob with ear tufts
    cx.beginPath();
    cx.moveTo(-38, 30);
    cx.bezierCurveTo(-50, 0, -42, -30, -26, -38);
    cx.quadraticCurveTo(-30, -56, -18, -60);
    cx.quadraticCurveTo(-12, -44, -4, -44);
    cx.quadraticCurveTo(4, -44, 10, -46);
    cx.quadraticCurveTo(20, -62, 28, -54);
    cx.quadraticCurveTo(28, -42, 30, -36);
    cx.bezierCurveTo(46, -26, 50, 6, 38, 30);
    cx.quadraticCurveTo(0, 44, -38, 30);
    const bg = cx.createRadialGradient(-10, -20, 5, 0, 0, 60);
    bg.addColorStop(0, eaten ? '#4a2a3a' : '#2c1a2e'); bg.addColorStop(1, '#09040c');
    cx.fillStyle = bg; cx.fill();
    cx.strokeStyle = hexA(eaten ? '#ffcf70' : acc, 0.7); cx.lineWidth = 2; cx.stroke();
    // belly glow when fed
    if (this.moxGlow > 0.02) {
      const bl = cx.createRadialGradient(0, 14, 2, 0, 14, 26);
      bl.addColorStop(0, `rgba(255,210,120,${0.8 * this.moxGlow})`); bl.addColorStop(1, 'rgba(255,150,60,0)');
      cx.fillStyle = bl; cx.beginPath(); cx.arc(0, 14, 26, 0, 7); cx.fill();
    }
    // eyes
    const lk = Math.min(1, dist / 80) * 4.5, ld = dist || 1;
    const lookX = ((o.x - g.x) / ld) * lk;
    const lookY = ((o.y - g.y) / ld) * lk * (flip ? -1 : 1);
    const blink = ((f % 240) < 7 || (f % 410 > 200 && f % 410 < 205)) && ant < 0.3 && !eaten;
    for (const s of [-1, 1]) {
      const ex = s * 15, ey = -14;
      if (eaten) {
        cx.strokeStyle = '#ffe9b0'; cx.lineWidth = 3.5; cx.lineCap = 'round';
        cx.beginPath(); cx.arc(ex, ey + 4, 7, Math.PI * 1.15, Math.PI * 1.85); cx.stroke();
      } else if (w.state === 'lost') {
        cx.strokeStyle = '#c9b7ff'; cx.lineWidth = 3; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(ex - 7, ey - 2 + s * 2); cx.lineTo(ex + 7, ey - 2 - s * 2); cx.stroke();
        cx.beginPath(); cx.arc(ex, ey + 4, 5, 0.2, Math.PI - 0.2); cx.stroke();
      } else {
        cx.save(); cx.shadowColor = '#fff'; cx.shadowBlur = 10;
        cx.fillStyle = '#f4efff';
        cx.beginPath(); cx.ellipse(ex, ey, 10, blink ? 1.5 : 11, 0, 0, 7); cx.fill();
        cx.restore();
        if (!blink) {
          cx.fillStyle = '#120818'; cx.beginPath(); cx.arc(ex + lookX, ey + lookY + 1, 5.5 + open * 1.5, 0, 7); cx.fill();
          cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(ex + lookX - 2, ey + lookY - 2, 1.8, 0, 7); cx.fill();
        }
      }
    }
    // mouth
    const mh = 3 + open * 16;
    cx.fillStyle = '#05010a';
    cx.beginPath(); cx.ellipse(0, 12, 12 + open * 6, mh, 0, 0, 7); cx.fill();
    if (open > 0.3) { cx.fillStyle = '#ff6d8a'; cx.beginPath(); cx.ellipse(0, 12 + mh * 0.5, 8 + open * 3, mh * 0.35, 0, 0, Math.PI); cx.fill(); }
    if (eaten && chompAge > 10) { cx.strokeStyle = '#ffe9b0'; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(0, 8, 10, 0.3, Math.PI - 0.3); cx.stroke(); }
    cx.restore();
  }

  gravityHint(w: World, acc: string) {
    const cx = this.cx, up = w.gdir < 0;
    cx.save(); cx.globalAlpha = 0.5;
    cx.strokeStyle = acc; cx.lineWidth = 3; cx.lineCap = 'round';
    const puffs = w.def.puffs ?? [];
    for (const x of [24, W - 24]) {
      if (puffs.some(p => Math.abs(p.x - x) < 70 && Math.abs(p.y - H / 2) < 110)) continue;
      for (let k = 0; k < 3; k++) {
        const y = H / 2 + (up ? -1 : 1) * (((this.frame * 0.6 + k * 30) % 90) - 45);
        cx.beginPath();
        cx.moveTo(x - 7, y - (up ? -6 : 6)); cx.lineTo(x, y); cx.lineTo(x + 7, y - (up ? -6 : 6));
        cx.stroke();
      }
    }
    cx.restore();
  }

  particles() {
    const cx = this.cx, k = this.k, drag = 0.94 ** k;
    cx.save(); cx.globalCompositeOperation = 'lighter';
    this.parts = this.parts.filter(p => {
      p.x += p.vx * k; p.y += p.vy * k; p.vx *= drag; p.vy = p.vy * drag + (p.g ?? 0.05) * k; p.life -= k;
      const a = Math.max(0, p.life / p.max);
      cx.globalAlpha = a; cx.fillStyle = p.c;
      cx.beginPath(); cx.arc(p.x, p.y, p.r * (0.5 + a * 0.5), 0, 7); cx.fill();
      return p.life > 0;
    });
    cx.restore();
  }

  // faint dotted line of the previous miss, ending in a small cross where it was lost
  drawGhost() {
    const g = this.ghost; if (g.length < 2) return;
    const cx = this.cx;
    cx.save(); cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.setLineDash([2, 7]); cx.lineWidth = 3; cx.strokeStyle = 'rgba(255,255,255,0.22)';
    cx.beginPath(); cx.moveTo(g[0].x, g[0].y);
    for (let i = 1; i < g.length; i++) {
      if (Math.hypot(g[i].x - g[i - 1].x, g[i].y - g[i - 1].y) > 60) cx.moveTo(g[i].x, g[i].y); else cx.lineTo(g[i].x, g[i].y);
    }
    cx.stroke(); cx.setLineDash([]);
    const e = g[g.length - 1];
    if (e.x > 0 && e.x < W && e.y > 0 && e.y < H) {
      cx.strokeStyle = 'rgba(255,140,140,0.5)'; cx.lineWidth = 2.5;
      cx.beginPath(); cx.moveTo(e.x - 7, e.y - 7); cx.lineTo(e.x + 7, e.y + 7); cx.moveTo(e.x + 7, e.y - 7); cx.lineTo(e.x - 7, e.y + 7); cx.stroke();
    }
    cx.restore();
  }

  drawTrail() {
    const cx = this.cx;
    this.trail = this.trail.filter(p => this.frame - p.t < 14);
    if (this.trail.length < 2) return;
    cx.save(); cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.shadowColor = '#fff'; cx.shadowBlur = 12;
    for (let i = 1; i < this.trail.length; i++) {
      const a = this.trail[i - 1], b = this.trail[i];
      if (b.start) continue;
      const life = 1 - (this.frame - b.t) / 14;
      cx.strokeStyle = `rgba(255,255,255,${life * 0.9})`; cx.lineWidth = 1 + life * 5;
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
    }
    cx.restore();
  }
}

const PORTAL_COLORS = ['#ffd166', '#6ef3ff', '#ff7ad9'];
export function worldOf(w: World) { return Math.max(0, Number(w.def.id.split('-')[0]) - 1); }

function smooth(cx: CanvasRenderingContext2D, p: { x: number; y: number }[]) {
  cx.beginPath(); cx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length - 1; i++) cx.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
  cx.lineTo(p[p.length - 1].x, p[p.length - 1].y);
}
export function roundRect(cx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  cx.beginPath(); cx.moveTo(x + r, y);
  cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
  cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath();
}
function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
