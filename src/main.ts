import './style.css';
import { World, type LevelDef } from './physics';
import { LEVELS, WORLDS, PER_WORLD } from './levels';
import { Renderer, worldOf } from './render';
import * as audio from './audio';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const SAVE = 'rope-cut-puzzle.v1';
interface Save { best: Record<string, number>; times?: Record<string, number>; steady?: boolean }
// Steady mode runs the same physics at this fraction of real time: every timing window lasts longer
const STEADY = 0.6;
const save: Save = (() => { try { return { best: {}, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch { return { best: {} }; } })();
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { /* storage blocked: play on without saving */ } };

const rnd = new Renderer($<HTMLCanvasElement>('scene'));
let world: World | null = null;
let levelIdx = 0;
let running = false;
let lostAt = -1, wonAt = -1, winTime = 0;
let acc = 0, last = performance.now();
let tabWorld = 0;
let hintTimer = 0;
let misses = 0, missIdx = -1;

const isDone = (i: number) => save.best[LEVELS[i].id] !== undefined;
const unlocked = (i: number) => i === 0 || isDone(i - 1);
const totalSparks = () => Object.values(save.best).reduce((a, b) => a + b, 0);
const worldSparks = (wi: number) => LEVELS.slice(wi * PER_WORLD, wi * PER_WORLD + PER_WORLD).reduce((a, l) => a + (save.best[l.id] ?? 0), 0);
const crowns = () => WORLDS.filter((_, wi) => worldSparks(wi) === PER_WORLD * 3).length;
const firstOpen = () => { const i = LEVELS.findIndex((_, k) => !isDone(k)); return i < 0 ? 0 : i; };

// ---------------- screens ----------------
const screens = ['menu', 'levels', 'how', 'paused', 'end'];
function show(id: string | null) {
  for (const s of screens) $(s).hidden = s !== id;
  $('hud').hidden = !world || id === 'menu' || id === 'levels' || id === 'how';
  audio.muffle(id !== null && id !== 'end');
  if (id === 'menu') { const c = crowns(); $('stars-total').textContent = `★ ${totalSparks()}/${LEVELS.length * 3}` + (c ? ` · ♛ ${c}` : ''); $('play').textContent = Object.keys(save.best).length ? 'Continue' : 'Play'; }
}

function buildLevels() {
  const tabs = $('world-tabs'); tabs.innerHTML = '';
  WORLDS.forEach((wd, wi) => {
    const first = wi * PER_WORLD;
    const got = worldSparks(wi);
    const b = document.createElement('button');
    b.className = 'tab' + (unlocked(first) ? '' : ' locked'); b.type = 'button';
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(wi === tabWorld));
    b.style.setProperty('--wacc', wd.accent);
    const crown = got === PER_WORLD * 3;
    b.innerHTML = `${wd.name}<small${crown ? ' class="crown"' : ''}>${unlocked(first) ? (crown ? '♛ Crowned' : `★ ${got}/${PER_WORLD * 3}`) : '🔒 Locked'}</small>`;
    b.title = crown ? `${wd.name}: every spark collected` : `${wd.name}: collect all ${PER_WORLD * 3} sparks to earn its crown`;
    b.onclick = () => { tabWorld = wi; audio.sfx('click'); buildLevels(); };
    tabs.appendChild(b);
  });
  const wd = WORLDS[tabWorld];
  $('world-sub').textContent = wd.sub;
  const grid = $('level-grid'); grid.innerHTML = '';
  grid.style.setProperty('--wacc', wd.accent);
  const next = firstOpen();
  for (let k = 0; k < PER_WORLD; k++) {
    const i = tabWorld * PER_WORLD + k, l = LEVELS[i];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lv' + (i === next && !isDone(i) ? ' next' : '');
    if (unlocked(i)) {
      const n = save.best[l.id] ?? 0, t = save.times?.[l.id];
      b.innerHTML = `${k + 1}<small class="nm">${l.name}</small><span class="st">${[0, 1, 2].map(s => `<i class="spk${s < n ? ' on' : ''}"></i>`).join('')}</span>${t === undefined ? '' : `<small class="tm">${t.toFixed(1)} s</small>`}`;
      b.title = l.name;
      b.onclick = () => { audio.sfx('click'); start(i); };
    } else {
      b.disabled = true; b.innerHTML = `🔒<span>Beat ${k === 0 ? `${tabWorld}-${PER_WORLD}` : `${tabWorld + 1}-${k}`}</span>`;
    }
    grid.appendChild(b);
  }
}

function hint(text: string, ms = 4200) {
  const h = $('hint');
  h.textContent = text; h.classList.add('show');
  clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => h.classList.remove('show'), ms);
}
function hideHint() { clearTimeout(hintTimer); $('hint').classList.remove('show'); }

function updateHud() {
  if (!world) return;
  const n = world.collected;
  $('sparks').innerHTML = [0, 1, 2].map(s => `<i class="spk${s < n ? ' on' : ''}"></i>`).join('');
}

// ---------------- game flow ----------------
function start(i: number) {
  // keep the last miss on this level as a ghost path; a new level starts clean
  rnd.ghost = i === missIdx && lostAt > 0 ? rnd.path : i === missIdx ? rnd.ghost : [];
  rnd.path = [];
  if (i !== missIdx) { misses = 0; missIdx = i; }
  levelIdx = i;
  const def: LevelDef = LEVELS[i];
  world = new World(def, true);
  rnd.parts = []; rnd.trail = []; rnd.moxGlow = 0; rnd.shake = 0;
  lostAt = -1; wonAt = -1; acc = 0; last = performance.now();
  running = true;
  audio.unlock(); audio.setWorld(worldOf(world)); audio.resetSparkStep();
  $('lvl-id').textContent = def.id;
  $('lvl-name').textContent = def.name;
  if (!save.steady && misses > 0 && misses % 4 === 0) setTimeout(() => hint('Too fast? Pause and switch on 🐢 Steady to slow time down.', 3800), 400);
  $('gravity').hidden = !def.flip; $('gravity').classList.remove('up');
  document.documentElement.style.setProperty('--accent', WORLDS[worldOf(world)].accent);
  updateHud();
  show(null);
  if (def.intro && save.best[def.id] === undefined && misses === 0) hint(def.intro, 5200);
  else hideHint();
}
// during the short win animation a restart would throw the win away, so it waits for the win screen
function restart() { if (world && wonAt < 0) start(levelIdx); }

function finishWin() {
  if (!world) return;
  const n = world.collected, id = world.def.id;
  const prev = save.best[id];
  const wi = Math.floor(levelIdx / PER_WORLD), hadCrown = worldSparks(wi) === PER_WORLD * 3;
  const prevTime = save.times?.[id];
  const newBestTime = prevTime !== undefined && winTime < prevTime;
  if (prevTime === undefined || winTime < prevTime) (save.times ??= {})[id] = winTime;
  save.best[id] = Math.max(prev ?? 0, n); persist();
  const newCrown = !hadCrown && worldSparks(wi) === PER_WORLD * 3;
  const lastLevel = levelIdx === LEVELS.length - 1;
  const endOfWorld = (levelIdx + 1) % PER_WORLD === 0;
  $('end-title').textContent = n === 3 ? 'Perfect snack!' : n === 2 ? 'Yum!' : n === 1 ? 'Nom!' : 'Fed, at least!';
  $('end-stars').innerHTML = [0, 1, 2].map(s => `<i class="spk${s < n ? ' on' : ''}" style="animation-delay:${0.15 + s * 0.18}s"></i>`).join('');
  let text = n < 3 ? `Sparks: ${n} of 3. Try again for all three?` : 'All three sparks!';
  if (prev !== undefined && n > prev) text += ' New best!';
  if (lastLevel) text = `You finished every world! Total sparks: ${totalSparks()}/${LEVELS.length * 3}.`;
  else if (endOfWorld) text += ` ${WORLDS[Math.floor((levelIdx + 1) / PER_WORLD)].name} is open!`;
  if (newCrown) { text += ` ♛ You earned the ${WORLDS[wi].name} crown!`; setTimeout(() => audio.sfx('crown'), 900); }
  text += `\nTime ${winTime.toFixed(1)}\u00a0s` + (newBestTime ? ' (new best!)' : prevTime === undefined ? '' : ` (best ${prevTime.toFixed(1)}\u00a0s)`);
  $('end-text').textContent = text;
  $('end-primary').textContent = lastLevel ? 'Levels' : 'Next level';
  $('end-levels').hidden = lastLevel;
  for (let s = 0; s < n; s++) setTimeout(() => audio.sfx('star'), 200 + s * 180);
  show('end');
  setTimeout(() => $('end-primary').focus({ preventScroll: true }), 50);
}

function nextLevel() {
  if (levelIdx < LEVELS.length - 1) start(levelIdx + 1);
  else { tabWorld = WORLDS.length - 1; buildLevels(); show('levels'); }
}
function pause() { if (!world || !running || world.state !== 'play') return; running = false; show('paused'); }
function resume() { if (!world) return; running = true; last = performance.now(); show(null); }

// ---------------- loop ----------------
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
  if (world && running) {
    acc += save.steady ? dt * STEADY : dt;
    let n = 0;
    while (acc >= 1 / 60 && n < 6) {
      world.step(); acc -= 1 / 60; n++;
      if (world.t % 2 === 0 && rnd.path.length < 700) rnd.path.push({ x: world.orb.x, y: world.orb.y });
      for (const e of world.events) {
        rnd.onEvent(e, world);
        if (e.k === 'spark') { audio.sfx('spark', e.x); updateHud(); }
        else if (e.k === 'win') { audio.sfx('win'); wonAt = now; winTime = world.t / 60; hideHint(); rnd.ghost = []; }
        else if (e.k === 'lose') { audio.sfx('lose'); lostAt = now; misses++; const g = world.def.goal, near = rnd.path.some(p => Math.hypot(p.x - g.x, p.y - g.y) < 85); hint(near ? 'So close! Trying again…' : world.lostBy === 'thorn' ? 'Popped! Trying again…' : 'Lost it! Trying again…', 1100); }
        else if (e.k === 'warp') { if (world.events.indexOf(e) % 2 === 0) audio.sfx('warp', e.x); }
        else if (e.k !== 'peg' || Math.random() < 0.5) audio.sfx(e.k as audio.Sfx, e.x);
      }
      world.events = [];
    }
    if (lostAt > 0 && now - lostAt > 1100) restart();
    if (wonAt > 0 && now - wonAt > 1000) { wonAt = -1; running = false; finishWin(); }
  }
  if (world) rnd.draw(world, dt);
  else drawIdle(dt);
}
// title screen backdrop: a demo world that just hangs there
const idle = new World(LEVELS[0], true);
let idleAcc = 0;
function drawIdle(dt: number) {
  for (idleAcc += dt; idleAcc >= 1 / 60; idleAcc -= 1 / 60) idle.step();
  rnd.draw(idle, dt);
}
requestAnimationFrame(frame);

// ---------------- input ----------------
const cv = rnd.cv;
// the one finger that is swiping; any other finger can only tap
let swipe: { id: number; x: number; y: number } | null = null;
cv.addEventListener('pointerdown', e => {
  audio.unlock();
  if (!world || !running) return;
  cv.setPointerCapture(e.pointerId);
  rnd.showKeys = false;
  if (world.t > 30) hideHint();
  const p = rnd.toWorld(e.clientX, e.clientY);
  if (!swipe || e.isPrimary) { swipe = { id: e.pointerId, ...p }; rnd.addTrail(p.x, p.y, true); }
  world.tap(p.x, p.y);
});
cv.addEventListener('pointermove', e => {
  if (!swipe || swipe.id !== e.pointerId) return;
  if (!world || !running) { swipe = null; return; } // moved while paused: don't cut across the jump
  const evs = (e as PointerEvent).getCoalescedEvents?.() ?? [e];
  for (const ev of evs.length ? evs : [e]) {
    const p = rnd.toWorld(ev.clientX, ev.clientY);
    if (Math.hypot(p.x - swipe.x, p.y - swipe.y) < 2) continue;
    world.swipe(swipe.x, swipe.y, p.x, p.y);
    rnd.addTrail(p.x, p.y);
    swipe.x = p.x; swipe.y = p.y;
  }
});
const up = (e: PointerEvent) => { if (swipe?.id === e.pointerId) swipe = null; };
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);

window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
  audio.unlock();
  const k = e.key;
  if (k === 't' || k === 'T') { $('steady-btn').click(); return; }
  if (!$('end').hidden) {
    if (k === 'Enter' || k === ' ') { e.preventDefault(); $('end-primary').click(); }
    else if (k === 'r' || k === 'R') restart();
    return;
  }
  if (!$('paused').hidden) { if (k === 'Escape' || k === 'p' || k === 'P') resume(); return; }
  if (!$('how').hidden && k === 'Escape') { show('menu'); return; }
  if (!$('levels').hidden && k === 'Escape') { show('menu'); return; }
  if (!world || !running) return;
  rnd.showKeys = true;
  if (world.t > 30) hideHint();
  if (k >= '1' && k <= '9') world.cutRope(Number(k) - 1);
  else if (k === ' ') { e.preventDefault(); world.pop(); }
  else if (k === 'z' || k === 'Z') world.puff(0);
  else if (k === 'x' || k === 'X') world.puff(1);
  else if (k === 'c' || k === 'C') world.puff(2);
  else if (k === 'a' || k === 'A') world.mag(0);
  else if (k === 's' || k === 'S') world.mag(1);
  else if (k === 'd' || k === 'D') world.mag(2);
  else if (k === 'q' || k === 'Q') world.hook(0);
  else if (k === 'w' || k === 'W') world.hook(1);
  else if (k === 'e' || k === 'E') world.hook(2);
  else if (k === 'g' || k === 'G') flip();
  else if (k === 'r' || k === 'R') restart();
  else if (k === 'Escape' || k === 'p' || k === 'P') pause();
});
function flip() {
  if (!world) return;
  world.flip();
  $('gravity').classList.toggle('up', world.gdir < 0);
}
window.addEventListener('resize', () => rnd.resize());
window.addEventListener('blur', () => pause());

// ---------------- buttons ----------------
function syncToggles() {
  const p = audio.getPrefs();
  for (const id of ['music-btn', 'music-btn2']) $(id).setAttribute('aria-pressed', String(p.music));
  for (const id of ['sfx-btn', 'sfx-btn2']) $(id).setAttribute('aria-pressed', String(p.sfx));
  for (const id of ['steady-btn', 'steady-btn2']) $(id).setAttribute('aria-pressed', String(!!save.steady));
  document.body.classList.toggle('steady', !!save.steady);
}
for (const id of ['music-btn', 'music-btn2']) $(id).onclick = () => { audio.unlock(); audio.setMusic(!audio.getPrefs().music); syncToggles(); };
for (const id of ['sfx-btn', 'sfx-btn2']) $(id).onclick = () => { audio.unlock(); audio.setSfx(!audio.getPrefs().sfx); syncToggles(); audio.sfx('click'); };
for (const id of ['steady-btn', 'steady-btn2']) $(id).onclick = () => { audio.unlock(); save.steady = !save.steady; persist(); syncToggles(); audio.sfx('click'); };
syncToggles();
$('play').onclick = () => { audio.unlock(); audio.sfx('click'); start(firstOpen()); };
$('levels-btn').onclick = () => { audio.unlock(); audio.sfx('click'); tabWorld = Math.floor(firstOpen() / PER_WORLD); buildLevels(); show('levels'); };
$('levels-back').onclick = () => show('menu');
$('how-btn').onclick = () => show('how');
$('how-close').onclick = () => show('menu');
$('pause').onclick = () => pause();
$('restart-btn').onclick = () => restart();
$('resume').onclick = () => resume();
$('restart').onclick = () => restart();
$('to-levels').onclick = () => { tabWorld = Math.floor(levelIdx / PER_WORLD); buildLevels(); world = null; show('levels'); };
$('quit').onclick = () => { world = null; running = false; hideHint(); $('gravity').hidden = true; show('menu'); };
$('end-primary').onclick = () => nextLevel();
$('end-replay').onclick = () => restart();
$('end-levels').onclick = () => { tabWorld = Math.floor(levelIdx / PER_WORLD); buildLevels(); world = null; $('gravity').hidden = true; show('levels'); };
$('gravity').onpointerdown = e => { e.preventDefault(); e.stopPropagation(); flip(); };
$('gravity').onclick = e => { if ((e as MouseEvent).detail === 0) flip(); };
show('menu');

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// test hook
(window as unknown as Record<string, unknown>).__snip = {
  get world() { return world; }, start, levels: LEVELS, save, rnd,
  get running() { return running; },
};
