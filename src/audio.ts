// All sound is synthesised with Web Audio: no audio files.
// Music: an original slow ambient piece per world (pad, sub bass, plucked arpeggio, soft pulse).

let ctx: AudioContext | null = null;
let master: GainNode, sfxBus: GainNode, musicBus: GainNode, verb: ConvolverNode, musicTone: BiquadFilterNode, duck: GainNode;
const KEY = 'rope-cut-puzzle';
// storage can be blocked by the browser: play on without saving
const isOn = (k: string) => { try { return localStorage.getItem(`${KEY}.${k}`) !== '0'; } catch { return true; } };
const remember = (k: string, on: boolean) => { try { localStorage.setItem(`${KEY}.${k}`, on ? '1' : '0'); } catch { /* not saved */ } };
const prefs = { music: isOn('music'), sfx: isOn('sfx') };
const MUSIC_VOL = 0.3;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  // a gentle compressor keeps stacked effects from clipping on phone speakers
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0.85; master.connect(comp);
  verb = ctx.createConvolver();
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2); }
  verb.buffer = buf;
  const wet = ctx.createGain(); wet.gain.value = 0.45; verb.connect(wet).connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = prefs.sfx ? 0.8 : 0; sfxBus.connect(master);
  const sfxVerb = ctx.createGain(); sfxVerb.gain.value = 0.25; sfxBus.connect(sfxVerb).connect(verb);
  // music chain: bus -> tone filter (muffles when paused) -> duck (dips under big moments) -> master
  musicBus = ctx.createGain(); musicBus.gain.value = prefs.music ? MUSIC_VOL : 0;
  musicTone = ctx.createBiquadFilter(); musicTone.type = 'lowpass'; musicTone.frequency.value = 18000;
  duck = ctx.createGain(); duck.gain.value = 1;
  musicBus.connect(musicTone).connect(duck); duck.connect(master); duck.connect(verb);
  return ctx;
}
export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
  if (c && !timer) startMusic();
}
export const getPrefs = () => ({ ...prefs });
export function setMusic(on: boolean) {
  prefs.music = on; remember('music', on);
  if (ctx) musicBus.gain.setTargetAtTime(on ? MUSIC_VOL : 0, ctx.currentTime, 0.1);
}
export function setSfx(on: boolean) {
  prefs.sfx = on; remember('sfx', on);
  if (ctx) sfxBus.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05);
}

// muffle the music (pause menu, level select) or open it back up
export function muffle(on: boolean) {
  if (!ctx) return;
  musicTone.frequency.setTargetAtTime(on ? 650 : 18000, ctx.currentTime, on ? 0.12 : 0.25);
}
// briefly dip the music so a win or a loss reads clearly
function duckMusic(depth: number, hold: number) {
  const t = ctx!.currentTime;
  duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(depth, t, 0.03); duck.gain.setTargetAtTime(1, t + hold, 0.4);
}

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
function tone(bus: AudioNode, t: number, f: number, vol: number, dur: number, type: OscillatorType = 'sine', f2?: number, attack = 0.005) {
  const c = ctx!;
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function pluck(bus: AudioNode, t: number, f: number, vol: number, dur = 0.9) {
  const c = ctx!;
  const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + dur * 0.6);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp).connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
let out: AudioNode; // per-sound panned output, set by sfx()
function noise(t: number, vol: number, dur: number, freq: number, type: BiquadFilterType = 'bandpass', f2?: number) {
  const c = ctx!;
  const b = c.createBuffer(1, Math.max(1, c.sampleRate * dur), c.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = c.createBufferSource(); n.buffer = b;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t);
  if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(out ?? sfxBus); n.start(t);
}

export type Sfx = 'cut' | 'spark' | 'pop' | 'bubble' | 'puff' | 'bounce' | 'snag' | 'flip' | 'win' | 'lose' | 'click' | 'peg' | 'star' | 'warp' | 'wind' | 'mag' | 'unmag' | 'cling' | 'crown' | 'hook' | 'hookmiss';
let sparkStep = 0;
export function resetSparkStep() { sparkStep = 0; }
// x: where it happened in the 480-wide world, so sounds sit left or right in stereo
export function sfx(kind: Sfx, x?: number) {
  const c = ensure(); if (!c || !prefs.sfx) return;
  const t = c.currentTime + 0.005;
  let bus: AudioNode = sfxBus;
  if (x !== undefined && c.createStereoPanner) {
    const p = c.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, (x / 480 - 0.5) * 1.4)); p.connect(sfxBus); bus = p;
  }
  out = bus;
  const root = (SONGS[world] ?? SONGS[0]).chords[0][0] + 24; // effects follow the world's key
  const vary = 1 + (Math.random() - 0.5) * 0.08;             // small pitch variation so repeats don't sound robotic
  switch (kind) {
    case 'cut': noise(t, 0.22, 0.09, 5200 * vary, 'highpass'); tone(bus, t, 1400 * vary, 0.06, 0.08, 'triangle', 600); tone(bus, t, 2600 * vary, 0.025, 0.05, 'sine', 1800); break;
    case 'spark': { const sc = [7, 11, 14]; const m = root + 12 + sc[Math.min(sparkStep++, 2)]; tone(bus, t, mtof(m), 0.11, 0.8); tone(bus, t, mtof(m + 12), 0.04, 0.4); tone(bus, t + 0.06, mtof(m + 19), 0.02, 0.5); break; }
    case 'pop': tone(bus, t, 900, 0.14, 0.09, 'sine', 300); noise(t, 0.08, 0.05, 3000); break;
    case 'bubble': tone(bus, t, 260, 0.12, 0.25, 'sine', 620); break;
    case 'puff': noise(t, 0.22, 0.35, 900, 'bandpass', 2400); break;
    case 'bounce': tone(bus, t, 140, 0.25, 0.28, 'sine', 70); tone(bus, t, 420, 0.06, 0.12, 'triangle', 300); break;
    case 'snag': pluck(bus, t, mtof(57), 0.12, 0.5); tone(bus, t, mtof(69), 0.05, 0.3, 'triangle'); break;
    case 'flip': tone(bus, t, 200, 0.1, 0.4, 'sawtooth', 900); tone(bus, t + 0.05, 300, 0.05, 0.35, 'sine', 1200); break;
    case 'peg': tone(bus, t, mtof(88), 0.05, 0.3, 'sine'); break;
    case 'win':
      duckMusic(0.25, 1.6);
      tone(bus, t, 180, 0.2, 0.18, 'sine', 90); noise(t, 0.06, 0.08, 400, 'lowpass'); // chomp
      [0, 4, 7, 12, 16].forEach((d, i) => pluck(bus, t + 0.15 + i * 0.08, mtof(root + d), 0.08, 1.2));
      tone(bus, t + 0.55, mtof(root + 24), 0.03, 1.4, 'sine', undefined, 0.2);
      break;
    case 'star': tone(bus, t, mtof(91), 0.08, 0.6); tone(bus, t, mtof(96), 0.03, 0.4); break;
    case 'lose': duckMusic(0.4, 0.8); tone(bus, t, 220, 0.16, 0.5, 'triangle', 70); noise(t, 0.12, 0.2, 600); break;
    case 'click': tone(bus, t, mtof(84), 0.05, 0.12, 'sine'); break;
    case 'warp': tone(bus, t, 900, 0.08, 0.3, 'sine', 200); tone(bus, t + 0.08, 300, 0.07, 0.3, 'sine', 1200); break;
    case 'mag': // a rising electric hum
      tone(bus, t, 70, 0.12, 0.45, 'sawtooth', 140, 0.03); tone(bus, t, mtof(root), 0.05, 0.5, 'sine', mtof(root + 7), 0.02);
      noise(t, 0.04, 0.3, 1800, 'bandpass', 3200); break;
    case 'unmag': tone(bus, t, 140, 0.08, 0.35, 'sawtooth', 55, 0.01); tone(bus, t, mtof(root + 7), 0.03, 0.3, 'sine', mtof(root - 5)); break;
    case 'cling': tone(bus, t, mtof(root + 31) * vary, 0.06, 0.35, 'triangle'); tone(bus, t, mtof(root + 38) * vary, 0.025, 0.25, 'sine'); noise(t, 0.05, 0.03, 6000, 'highpass'); break;
    case 'crown': [0, 7, 12, 16, 19, 24].forEach((d, i) => tone(bus, t + i * 0.07, mtof(root + 12 + d), 0.05, 0.9)); break;
    case 'hook': pluck(bus, t, mtof(64), 0.12, 0.45); tone(bus, t, mtof(76), 0.05, 0.25, 'triangle'); noise(t, 0.04, 0.06, 4000, 'highpass'); break;
    case 'hookmiss': tone(bus, t, mtof(50), 0.05, 0.12, 'triangle', mtof(45)); break;
    case 'wind': noise(t, 0.08, 0.5, 600, 'bandpass', 1400); break;
  }
}

// ---- music ----
let timer = 0, step = 0, next = 0, world = 0;
export function setWorld(i: number) { world = i; }
const BPM = 84;
const S16 = 60 / BPM / 4;
// per world: chord roots (midi) and chord shapes
const SONGS = [
  { chords: [[50, 53, 57, 60], [46, 50, 53, 57], [43, 46, 50, 53], [45, 49, 52, 57]], arp: [0, 2, 1, 3, 2, 1, 3, 2] },  // D minor, warm
  { chords: [[52, 55, 59, 62], [48, 52, 55, 59], [45, 48, 52, 55], [47, 50, 54, 59]], arp: [0, 1, 2, 3, 2, 3, 1, 2] },  // E minor, watery
  { chords: [[49, 52, 56, 59], [45, 49, 52, 56], [47, 51, 54, 57], [44, 48, 51, 56]], arp: [3, 1, 2, 0, 2, 1, 3, 1] },  // C# minor, starry
  { chords: [[53, 57, 60, 64], [50, 53, 57, 60], [55, 58, 62, 65], [52, 55, 59, 62]], arp: [0, 2, 3, 1, 2, 0, 3, 2] },  // F major-ish, airy
  { chords: [[47, 50, 54, 57], [43, 47, 50, 54], [45, 48, 52, 55], [42, 46, 49, 54]], arp: [0, 3, 1, 2, 3, 0, 2, 1], bell: true },  // B minor, deep and metallic
];

function scheduleStep(t: number, s: number) {
  const song = SONGS[world] ?? SONGS[0];
  const bar = Math.floor(s / 16) % 4, pos = s % 16;
  const ch = song.chords[bar];
  const c = ctx!;
  if (pos === 0) {
    // pad
    for (const m of ch) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = (Math.random() - 0.5) * 12;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.012, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + S16 * 16 + 0.3);
      o.connect(lp).connect(g).connect(musicBus); o.start(t); o.stop(t + S16 * 16 + 0.4);
    }
    tone(musicBus, t, mtof(ch[0] - 12), 0.11, S16 * 14, 'sine', undefined, 0.2);
  }
  // soft pulse
  if (pos % 4 === 0) tone(musicBus, t, 60, 0.05, 0.25, 'sine', 40);
  // arpeggio (skips every 4th cycle so it breathes)
  const cycle = Math.floor(s / 64);
  if (cycle % 4 !== 3 && pos % 2 === 0) {
    const idx = song.arp[(pos / 2) % 8];
    pluck(musicBus, t, mtof(ch[idx] + 12 + (cycle % 2 && pos >= 8 ? 12 : 0)), 0.035, 0.7);
  }
  // World 5: a slow, distant bell on top
  if ('bell' in song && pos === 8 && bar % 2 === 1) {
    tone(musicBus, t, mtof(ch[2] + 24), 0.025, 2.4, 'sine', undefined, 0.01);
    tone(musicBus, t, mtof(ch[2] + 24) * 2.76, 0.008, 1.2, 'sine', undefined, 0.01);
  }
}
function startMusic() {
  const c = ctx!;
  next = c.currentTime + 0.1;
  timer = window.setInterval(() => {
    if (c.state !== 'running') return;
    while (next < c.currentTime + 0.25) { scheduleStep(next, step++); next += S16; }
  }, 40);
}
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
});
