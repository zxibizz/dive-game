// The prototype: pick one of three ways to strike and fight the same four waves with it. The rules are in sim.js, the
// picture in view.js. For checks: ?mode=salvo starts at once, ?bot=play|circle|stand plays by itself, ?seed=7.
import './lang.js';   // first: it puts the words into the page
import { VERSION } from './version.js';
import { t } from './kit/i18n.js';
import { initShell, makeCanvas, loop, Quality, view } from './kit/shell.js';
import { initAudio, note, burst, knock, haptic, semi, vary } from './kit/audio.js';
import { load, save, loadSettings } from './kit/store.js';
import { initUpdate, home as updateHome } from './kit/update.js';
import { addIcons } from './kit/icons.js';
import { $, on, langSheet, settingsSheet, anySheetOpen, versionLabel } from './kit/ui.js';
import { perfStrip } from './kit/perf.js';
import { W, H, MODES, WAVES, RULES, create, step, bot } from './sim.js';
import { draw as drawFight, effect, fx } from './view.js';

addIcons();
const SET_KEY = 'dive.settings', SAVE_KEY = 'dive.save';
const settings = loadSettings(SET_KEY, { vol: 0.6, music: 0.4, haptic: true });
const progress = load(SAVE_KEY, 1, { best: {} });
const saveSettings = () => save(SET_KEY, settings);
initAudio(settings);
const ask = new URLSearchParams(location.search);

// ---------- sound: every attack being shown has a voice of its own ----------
const panOf = (x) => ((x ?? W / 2) / W - 0.5) * 0.8;
let run = 0, runT = 0;
const SOUND = {
  shot: (e) => note(880 * vary(0.03), { type: 'triangle', vol: 0.08, dur: 0.12, to: 520, pan: panOf(e.x) }),
  volley: (e) => { run++; note(semi(520, Math.min(12, run * 2)), { type: 'triangle', vol: 0.13, dur: 0.16, lp: 3200, pan: panOf(e.x) }); },
  full: () => { note(784, { vol: 0.14, dur: 0.22 }); note(1175, { vol: 0.1, dur: 0.3, delay: 0.06 }); haptic(12); },
  seam: (e) => { burst({ type: 'highpass', f0: 1800, f1: 5200, vol: e.n ? 0.3 : 0.12, dur: 0.14 }); for (let i = 0; i < Math.min(4, e.n); i++) note(semi(660, i * 4), { vol: 0.16, dur: 0.5, delay: i * 0.05 }); if (e.n) haptic(18); },
  hit: (e) => { if (e.how !== 'seam') knock(0.28, { f: 420, pan: panOf(e.x) }); },
  dead: (e) => { knock(0.7, { f: 300, pan: panOf(e.x) }); note(392, { type: 'triangle', vol: 0.12, dur: 0.25, to: 196, pan: panOf(e.x) }); },
  wind: (e) => note(e.kind === 'crab' ? 330 : e.kind === 'ray' ? 247 : e.kind === 'boss' ? 208 : 294, { type: 'square', vol: 0.07, a: 0.05, dur: 0.35, lp: 1100, to: e.kind === 'ray' ? 494 : 0, pan: panOf(e.x) }),
  snap: (e) => knock(0.5, { f: 520, pan: panOf(e.x) }),
  dash: (e) => burst({ f0: 500, f1: 1800, vol: 0.22, dur: 0.25, pan: panOf(e.x) }),
  ram: (e) => burst({ f0: 400, f1: 1200, vol: 0.4, dur: 0.4, pan: panOf(e.x) }),
  stuck: (e) => { knock(1.2, { f: 220, pan: panOf(e.x) }); note(523, { vol: 0.12, dur: 0.9 }); },
  bubble: () => note(440, { vol: 0.08, dur: 0.7, to: 880 }),
  pop: (e) => burst({ f0: 900, f1: 250, vol: 0.28, dur: 0.18, pan: panOf(e.x) }),
  hurt: () => { knock(1.1, { f: 190 }); burst({ f0: 700, f1: 200, vol: 0.3, dur: 0.22 }); haptic(45); },
  clear: () => [0, 4, 7].forEach((n, i) => note(semi(523, n), { vol: 0.12, dur: 0.35, delay: i * 0.07 })),
  won: () => [0, 4, 7, 12].forEach((n, i) => note(semi(440, n), { type: 'triangle', vol: 0.18, dur: 0.6, delay: i * 0.12 })),
  lost: () => [0, -3, -7].forEach((n, i) => note(semi(392, n), { type: 'triangle', vol: 0.16, dur: 0.5, delay: i * 0.18 })),
};

// ---------- screen ----------
let c = null, box = { x: 0, y: 0, k: 1 };
const quality = new Quality();
function resize() {
  c = makeCanvas(document.body, c, { quality: quality.value, maxDpr: 3 });
  const top = view.top + 62, room = view.h - top - view.insets.b - Math.max(96, view.h * 0.15);   // the finger's place is below the arena
  const k = Math.min((view.w - 12) / W, room / H);
  box = { x: ((view.w - k * W) / 2) * c.dpr, y: (top + Math.max(0, (room - k * H) * 0.35)) * c.dpr, k: k * c.dpr };
}
initShell({ resize });

// ---------- the finger: the stick appears where it lands and follows it when pulled farther than its radius ----------
const DEAD = 7, REACH = 34;
const finger = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, keys = new Set();
document.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || e.target !== c.cv || finger.id !== null) return;
  Object.assign(finger, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  hint = false;
});
document.addEventListener('pointermove', (e) => {
  if (e.pointerId !== finger.id) return;
  const dx = e.clientX - finger.x, dy = e.clientY - finger.y, l = Math.hypot(dx, dy);
  if (l < DEAD) { finger.dx = finger.dy = 0; return; }
  finger.dx = dx / l; finger.dy = dy / l;
  if (l > REACH) { finger.x = e.clientX - finger.dx * REACH; finger.y = e.clientY - finger.dy * REACH; }
});
const lift = (e) => { if (!e || e.pointerId === finger.id) Object.assign(finger, { id: null, dx: 0, dy: 0 }); };
document.addEventListener('pointerup', lift); document.addEventListener('pointercancel', lift);
const KEY = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
addEventListener('keydown', (e) => { if (KEY[e.code]) { keys.add(e.code); hint = false; } if (e.code === 'Escape') pause(); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); lift(); });
function push() {
  if (finger.id !== null) return [finger.dx, finger.dy];
  let x = 0, y = 0;
  for (const k of keys) { x += KEY[k][0]; y += KEY[k][1]; }
  return [x, y];
}

// ---------- the game ----------
let mode = 'home', g = null, kind = 'salvo', hint = true, auto = null, left = 0, endT = 0, shown = '';
const STEP = 1 / 60;
function start(k) {
  kind = k; g = create(k, Number(ask.get('seed')) || (Math.random() * 1e9) | 0); auto = ask.has('bot') ? bot(ask.get('bot')) : null;
  fx.length = 0; left = 0; endT = 0; run = 0; hint = true; shown = ''; lift(); keys.clear();
  mode = 'play'; quality.reset();
  for (const id of ['home', 'pause', 'end']) $(id).hidden = true;
  $('hud').hidden = false;
}
function hud() {
  const s = `${g.me.hp}|${g.wave}|${kind}`;
  if (s === shown) return;
  shown = s;
  $('hearts').innerHTML = Array.from({ length: RULES.hearts }, (_, i) => `<i${i < g.me.hp ? '' : ' class="no"'}></i>`).join('');
  $('where').textContent = `${t('mode.' + kind)} · ${Math.max(1, g.wave + 1)}/${WAVES.length}`;
}
function update(dt) {
  if (mode !== 'play') return;
  if (g.over) { if ((endT += dt) > 0.9) finish(); return; }
  left += dt;
  while (left >= STEP && !g.over) {
    left -= STEP;
    const [x, y] = auto ? auto(g, STEP) : push();
    step(g, x, y, STEP);
    for (const e of g.events) { effect(e); if (SOUND[e.k]) SOUND[e.k](e); }
    g.events.length = 0;
  }
  if ((runT += dt) > 0.4 && !g.me.queue) { run = 0; runT = 0; }
  hud();
}
const perf = perfStrip();
function draw(dt) {
  const { ctx, W: w, H: h, dpr } = c;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0f2730'; ctx.fillRect(0, 0, w, h);
  if (g && mode !== 'home') {
    const s = finger.id !== null && mode === 'play' ? { x: finger.x * dpr, y: finger.y * dpr, dx: finger.dx, dy: finger.dy, r: 30 * dpr } : null;
    drawFight(ctx, g, box, mode === 'play' ? dt : 0, s);
    if (hint && mode === 'play') {
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = `600 ${16 * dpr}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(t('hint'), w / 2, box.y + box.k * H + 42 * dpr);
    }
  }
  if (perf) perf.draw(ctx, w, h, dpr, 'v' + VERSION);
}
let prev = 0;
loop((dt, now) => {
  const t0 = performance.now();
  update(dt); draw(dt);
  const work = performance.now() - t0;
  if (perf) perf.frame(now, work);
  if (mode === 'play' && prev && quality.watch(now - prev, work)) resize();
  prev = now;
});

// ---------- screens ----------
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function list(id, skip = '') {
  $(id).replaceChildren(...MODES.filter((k) => k !== skip).map((k) => {
    const b = document.createElement('button'), n = document.createElement('b'), i = document.createElement('i'), d = document.createElement('span');
    b.className = 'mode'; b.id = `${id}-${k}`; n.textContent = t('mode.' + k); d.textContent = t(`mode.${k}.d`); i.className = 'num'; i.textContent = progress.best[k] ? clock(progress.best[k]) : '';
    b.append(n, i, d); b.addEventListener('click', () => start(k));
    return b;
  }));
}
function showHome() {
  mode = 'home'; g = null;
  for (const id of ['hud', 'pause', 'end']) $(id).hidden = true;
  list('modes'); $('home').hidden = false;
  updateHome();
}
function finish() {
  const won = g.over === 'won';
  mode = 'end'; lift();
  if (won && !auto && !(progress.best[kind] <= g.t)) { progress.best[kind] = g.t; save(SAVE_KEY, progress); }
  $('endT').textContent = t(g.over);
  $('endS').textContent = `${t('mode.' + kind)} · ${t('time')} ${clock(g.t)} · ${t('hits')}: ${g.hits}`;
  list('modes2', kind); $('hud').hidden = true; $('end').hidden = false;
}
function pause() { if (mode === 'play' && !g.over) { mode = 'pause'; lift(); $('pause').hidden = false; } }
on('btnPause', pause);
on('btnResume', () => { mode = 'play'; $('pause').hidden = true; });
on('btnHome', showHome); on('btnEndHome', showHome);
on('btnAgain', () => start(kind)); on('btnEndAgain', () => start(kind));
const langs = langSheet({ beforeReload: () => save(SAVE_KEY, progress) });
const sets = settingsSheet(settings, { save: saveSettings });
on('btnLang', () => langs.open());
on('btnSet', () => sets.open());
on('btnPauseSet', () => sets.open());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
initUpdate({ button: $('btnUpdate'), idle: () => mode === 'home' && !anySheetOpen() });
versionLabel($('home'), VERSION);
document.title = t('app.name');
showHome();
if (MODES.includes(ask.get('mode'))) start(ask.get('mode'));
