// The screens: home with the parts of the crossbow to choose from, the fight, the cards between the rooms, the end. The rules are in sim.js,
// the picture in view.js, the cards in cards.js. For checks: ?go starts at once, ?bot=play|circle|stand plays by itself,
// ?bow=needle sets the part of the crossbow and ?act= (empty: none) the move on the button; ?cards=focus or a list of ways like ?cards=hunt,pack picks the cards (the same words as `picker` in sim.js), ?seed=7, ?at=4 starts in part 4 (from 0), ?fast=3 runs faster.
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
import { W, ROOMS, RULES, POWER, create, step, act, reflex, choose, reroll, bot, picker } from './sim.js';
import { TINT, PART_TINT, DMG_NAME, cardHtml, partCardHtml, partsPauseHtml, partsChips, ownHtml, pauseHtml, linkBadge } from './cards.js';
import { BOW_IDS, BOW_TINT, bowTile, bowName, bowText, bowIcon } from './bows.js';
import { draw as drawFight, effect, fx, cam } from './view.js';

addIcons();
const SET_KEY = 'dive.settings', SAVE_KEY = 'dive.run';
const settings = loadSettings(SET_KEY, { vol: 0.6, music: 0.4, haptic: true });
const progress = load(SAVE_KEY, 1, { best: 0, wins: 0, bow: '', tapped: false });   // bow: the part of the crossbow chosen at home; tapped: the push has been used once
delete progress.seen;   // an old save may carry it; it is not written any more
const saveSettings = () => save(SET_KEY, settings);
initAudio(settings);
const ask = new URLSearchParams(location.search);

// ---------- sound: every attack being shown has a voice of its own ----------
const panOf = (x) => ((x ?? W / 2) / W - 0.5) * 0.8;
let run = 0, runT = 0;
const last = {}, soft = (k, f) => { const now = performance.now(); if (now - (last[k] || 0) > 60) { last[k] = now; f(); } };   // many at once sound as one
const SOUND = {
  shot: (e) => (e.copy ? soft('cshot', () => note(1320 * vary(0.03), { type: 'sine', vol: 0.025, dur: 0.1, to: 900, pan: panOf(e.x) })) : note(880 * vary(0.03), { type: 'triangle', vol: 0.08, dur: 0.12, to: 520, pan: panOf(e.x) })),
  volley: (e) => {
    if (e.copy) return soft('cvol', () => note(660, { type: 'sine', vol: 0.04, dur: 0.16, to: 520, pan: panOf(e.x) })); run++; note(semi(520, Math.min(12, run * 2)), { type: 'triangle', vol: 0.13, dur: 0.16, lp: 3200, pan: panOf(e.x) }); },
  full: () => { note(784, { vol: 0.14, dur: 0.22 }); note(1175, { vol: 0.1, dur: 0.3, delay: 0.06 }); haptic(12); },
  release: () => { knock(0.8, { f: 260 }); haptic(18); },
  zap: (e) => soft('zap', () => burst({ type: 'highpass', f0: 2600, f1: 5200, vol: 0.12, dur: 0.07, pan: panOf(e.x) })),
  freeze: (e) => soft('ice', () => { note(1568, { vol: 0.08, dur: 0.4, pan: panOf(e.x) }); note(2093, { vol: 0.05, dur: 0.5, delay: 0.04 }); }),
  blast: (e) => soft('blast', () => { knock(0.8, { f: e.how === 'ice' ? 520 : 210, pan: panOf(e.x) }); burst({ f0: 900, f1: 200, vol: 0.2, dur: 0.22, pan: panOf(e.x) }); }),
  bite: (e) => soft('bite', () => knock(0.35, { f: 640, pan: panOf(e.x) })),
  ramhit: (e) => { knock(0.9, { f: 240, pan: panOf(e.x) }); haptic(10); },
  mark: (e) => soft('mark', () => { note(1480, { type: 'triangle', vol: 0.045, dur: 0.1, to: 1180, pan: panOf(e.x) }); note(1975, { vol: 0.03, dur: 0.12, delay: 0.05, pan: panOf(e.x) }); }),
  exec: (e) => { knock(0.7, { f: 150, pan: panOf(e.x) }); burst({ type: 'highpass', f0: 5200, f1: 1800, vol: 0.12, dur: 0.1, pan: panOf(e.x) }); haptic(14); },
  rush: (e) => soft('rush', () => burst({ f0: 700, f1: 2600, vol: 0.09, dur: 0.14, pan: panOf(e.x) })),
  bomb: (e) => soft('bomb', () => note(300, { type: 'square', vol: 0.035, dur: 0.1, to: 230, lp: 800, pan: panOf(e.x) })),
  ginset: (e) => soft('ginset', () => knock(0.3, { f: 520, pan: panOf(e.x) })),
  ginsnap: (e) => { knock(0.8, { f: 700, pan: panOf(e.x) }); note(240, { type: 'square', vol: 0.09, dur: 0.1, to: 120, lp: 1500, pan: panOf(e.x) }); haptic(10); },
  pet: (e) => soft('pet', () => (e.kind === 'wolf' ? note(190, { type: 'sawtooth', vol: 0.06, dur: 0.3, to: 340, lp: 700, pan: panOf(e.x) }) : note(1320, { vol: 0.04, dur: 0.14, to: 1760, pan: panOf(e.x) }))),
  weight: (e) => soft('weight', () => { knock(0.45, { f: 150, pan: panOf(e.x) }); haptic(8); }),
  sole: (e) => soft('sole', () => burst({ type: 'highpass', f0: 3000, f1: 6200, vol: 0.04, dur: 0.12, pan: panOf(e.x) })),
  shard: (e) => soft('shard', () => { note(2349, { vol: 0.03, dur: 0.07, to: 1760, pan: panOf(e.x) }); note(2794, { vol: 0.022, dur: 0.06, delay: 0.035, to: 2093, pan: panOf(e.x) }); }),
  snarearm: () => note(880, { vol: 0.04, dur: 0.1 }),
  heal: () => [0, 7].forEach((n, i) => note(semi(659, n), { vol: 0.12, dur: 0.4, delay: i * 0.1 })),
  hit: (e) => { if (e.how === 'shot' || e.how === 'volley') soft('hit', () => knock(0.28, { f: 420, pan: panOf(e.x) })); },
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
  prize: () => [0, 7, 12].forEach((n, i) => note(semi(784, n), { type: 'triangle', vol: 0.1, dur: 0.3, delay: i * 0.07 })),
  taken: () => { [0, 4, 7, 12, 16].forEach((n, i) => note(semi(659, n), { type: 'triangle', vol: 0.13, dur: 0.4, delay: i * 0.05 })); haptic(20); },
  gate: () => { knock(0.8, { f: 150 }); note(330, { vol: 0.1, dur: 0.5, to: 660 }); },
  fork: (e) => note(semi(440, 5), { type: 'triangle', vol: 0.1, dur: 0.25, pan: panOf(e.x) }),
  seal: () => { knock(1.1, { f: 130 }); haptic(15); },
  act: (e) => { if (e.copy) return soft('cact', () => note(247, { type: 'sine', vol: 0.06, dur: 0.3, to: 196, pan: panOf(e.x) })); knock(1.3, { f: 85 }); knock(0.6, { f: 170 }); haptic(28); },
  twin: (e) => soft('twin', () => { note(659, { type: 'sine', vol: 0.05, dur: 0.25, to: 988, pan: panOf(e.x) }); note(1319, { type: 'sine', vol: 0.025, dur: 0.2, delay: 0.07, pan: panOf(e.x) }); }),
  echo: (e) => soft('echo', () => { note(880, { type: 'sine', vol: 0.05, dur: 0.3, to: 700, pan: panOf(e.x) }); note(1320, { type: 'sine', vol: 0.025, dur: 0.25, delay: 0.09, pan: panOf(e.x) }); }),
  overkill: (e) => { knock(1.0, { f: 120, pan: panOf(e.x) }); burst({ f0: 1600, f1: 200, vol: 0.18, dur: 0.3, pan: panOf(e.x) }); haptic(20); },
  give: () => soft('give', () => note(330, { type: 'triangle', vol: 0.07, dur: 0.45, to: 165 })),
  iceboom: (e) => soft('iceboom', () => { burst({ type: 'highpass', f0: 4200, f1: 7000, vol: 0.1, dur: 0.12, pan: panOf(e.x) }); note(2093, { vol: 0.05, dur: 0.3, delay: 0.03, pan: panOf(e.x) }); }),
  bump: (e) => { knock(0.7, { f: 330, pan: panOf(e.x) }); haptic(12); },
  actready: () => { note(1319, { vol: 0.045, dur: 0.35 }); note(1760, { vol: 0.03, dur: 0.4, delay: 0.07 }); },
  trip: (e) => { note(660, { type: 'triangle', vol: 0.12, dur: 0.12, to: 180, pan: panOf(e.x) }); burst({ type: 'highpass', f0: 3000, f1: 6000, vol: 0.1, dur: 0.06, pan: panOf(e.x) }); haptic(14); },
  wake: (e) => soft('wake', () => note(220, { type: 'square', vol: 0.05, dur: 0.18, to: 330, lp: 900, pan: panOf(e.x) })),
};

// ---------- screen ----------
let c = null, box = { x: 0, k: 1, w: 1, h: 1, top: 0, bot: 0 };
const quality = new Quality();
function resize() {
  c = makeCanvas(document.body, c, { quality: quality.value, maxDpr: 3 });
  const k = Math.min(view.w / W, view.h / 16);   // the world fills the screen; on a wide one it stands in the middle
  cam.set = false;   // after a turn of the screen the camera stands in place at once
  box = { x: ((view.w - k * W) / 2) * c.dpr, k: k * c.dpr, w: c.W, h: c.H, top: (view.top + 54) * c.dpr, bot: (view.insets.b + 12) * c.dpr };
}
initShell({ resize });

// ---------- the finger: the stick appears where it lands and follows it when pulled farther than its radius ----------
const DEAD = 7, REACH = 34;
const finger = { id: null, x: 0, y: 0, dx: 0, dy: 0, sx: 0, sy: 0, t0: 0, moved: false }, keys = new Set();
const TAP = 180;   // ms: a touch that short and that still, anywhere in the field, is the push
document.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || e.target !== c.cv) return;
  if (finger.id !== null) { if (e.pointerId !== finger.id) press(); return; }   // a second finger while the first leads
  Object.assign(finger, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, sx: e.clientX, sy: e.clientY, t0: e.timeStamp, moved: false });
  hint = false;
});
document.addEventListener('pointermove', (e) => {
  if (e.pointerId !== finger.id) return;
  if (Math.hypot(e.clientX - finger.sx, e.clientY - finger.sy) > DEAD) finger.moved = true;
  const dx = e.clientX - finger.x, dy = e.clientY - finger.y, l = Math.hypot(dx, dy);
  if (l < DEAD) { finger.dx = finger.dy = 0; return; }
  finger.dx = dx / l; finger.dy = dy / l;
  if (l > REACH) { finger.x = e.clientX - finger.dx * REACH; finger.y = e.clientY - finger.dy * REACH; }
});
const lift = (e) => { if (!e || e.pointerId === finger.id) Object.assign(finger, { id: null, dx: 0, dy: 0 }); };
document.addEventListener('pointerup', (e) => { if (e.pointerId === finger.id && !finger.moved && e.timeStamp - finger.t0 < TAP) press(); lift(e); });
document.addEventListener('pointercancel', lift);
const KEY = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
addEventListener('keydown', (e) => { if (KEY[e.code]) { keys.add(e.code); hint = false; } if (e.code === 'Escape') pause(); if (e.code === 'Space' && !e.repeat) { e.preventDefault(); press(); } });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); lift(); });
function push() {
  if (finger.id !== null) return [finger.dx, finger.dy];
  let x = 0, y = 0;
  for (const k of keys) { x += KEY[k][0]; y += KEY[k][1]; }
  return [x, y];
}

// ---------- the game ----------
let giveBlink = false, checking = false, mode = 'home', g = null, hint = true, auto = null, pickBy = null, left = 0, endT = 0, shown = '', waitT = 0;
const STEP = 1 / 60, FAST = Math.min(6, Number(ask.get('fast')) || 1);   // ?fast=3 runs the game three times as fast (for checks)
if (ask.has('bot') || ask.has('peek')) { window.dive = () => g; window.diveCards = () => cards(); }   // for checks: the state of the game from the console, and the cards drawn again from `g.pick`
const show = (...ids) => { for (const id of ['home', 'pause', 'end', 'pick', 'hud', 'build']) $(id).hidden = !ids.includes(id); };
const kit = () => ({ bow: ask.has('bow') ? ask.get('bow') : chosen(), act: ask.has('act') ? ask.get('act') : 'push' });   // ?bow= and ?act= are for checks
function start() {
  const k = kit();
  g = create(Number(ask.get('seed')) || (Math.random() * 1e9) | 0, Math.max(0, Math.min(ROOMS.length - 1, Number(ask.get('at')) | 0)), null, k);
  cam.set = false;
  checking = ['bot', 'at', 'seed', 'cards', 'bow', 'act'].some((k) => ask.has(k));   // a run set up by the address is not a record
  auto = ask.has('bot') ? bot(ask.get('bot'), 'focus', g.bow) : null; pickBy = ask.has('cards') ? picker(ask.get('cards')) : null;
  fx.length = 0; left = 0; endT = 0; run = 0; hint = true; shown = ''; lift(); keys.clear();
  quality.reset(); cards();
}
function cards() {
  mode = 'pick'; lift(); hud();
  const parts = g.pick.some((c) => c.part);   // the prize of the first boss: three parts of the crossbow
  $('pickT').textContent = parts ? t('part2.title') : g.room < 0 ? t('first') : t('choose');
  $('cards').innerHTML = g.pick.map((c, i) => `<button class="pc${c.step === 3 ? ' evo' : ''}" id="card${i}" data-i="${i}" style="--c:${c.part ? PART_TINT[c.part] : TINT[c.way || c.id]}">${c.part ? partCardHtml(c) : cardHtml(c, g.me.hp)}</button>`).join('');
  $('pickB').innerHTML = ownHtml(g);
  $('btnReroll').hidden = !g.rerolls; $('btnReroll').textContent = `${t('reroll')} · ${g.rerolls}`;
  $('pick').classList.add('wait'); waitT = 0.35;   // a finger still running must not take a card
  show('pick', 'hud');
}
function take(i) {
  const c = g.pick[i];
  for (const n of c.part ? [0, 5, 9] : c.step === 3 ? [0, 4, 7, 12, 16] : c.now ? [0, 7, 12] : [0, 7]) note(semi(523, n), { type: 'triangle', vol: 0.13, dur: 0.45, delay: n * 0.02 });
  haptic(c.step === 3 ? 30 : 12);
  choose(g, i); mode = 'play'; shown = ''; prev = 0; show('hud', 'build');
  if (c.now && c.link) { const p = $('plaque'); p.innerHTML = linkBadge(c.link); p.hidden = false; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); }
}
$('cards').addEventListener('click', (e) => { const b = e.target.closest('.pc'); if (b && mode === 'pick' && waitT <= 0) take(Number(b.dataset.i)); });
on('btnReroll', () => { if (mode === 'pick' && waitT <= 0) { reroll(g); cards(); } });
function hud() {
  const s = `${g.me.hp}|${g.part.i}|${JSON.stringify(g.own)}`;
  if (s === shown) return;
  shown = s;
  $('hearts').innerHTML = Array.from({ length: RULES.hearts }, (_, i) => `<i${i < g.me.hp ? '' : ' class="no"'}></i>`).join('');
  $('where').innerHTML = ROOMS.map((_, i) => `<i class="${i < g.part.i ? 'done' : i === g.part.i ? 'now' : ''}${i === 4 || i === ROOMS.length - 1 ? ' boss' : ''}"></i>`).join('');
  $('build').innerHTML = ownHtml(g);
}
// ---------- the push: the button, a second finger, a short touch, the space bar ----------
const btn = $('act');
btn.innerHTML = bowIcon('push');
let readyWas = false;
const blink = (cls) => { btn.classList.remove(cls); void btn.offsetWidth; btn.classList.add(cls); };
function press() {   // not ready: a quiet refusal, the button shivers
  if (mode !== 'play' || !g || !g.act || g.over || g.pick) return;
  if (act(g)) { if (!progress.tapped && !checking) { progress.tapped = true; save(SAVE_KEY, progress); } } else blink('no');
}
btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(); });
$('plaque').addEventListener('animationend', () => { $('plaque').hidden = true; });
btn.addEventListener('animationend', () => btn.classList.remove('pop', 'no'));
function actButton() {
  const on = mode === 'play' && !!g && !!g.act;
  btn.hidden = !on;
  if (!on) { readyWas = false; return; }
  btn.style.setProperty('--f', g.actFill.toFixed(3));
  btn.classList.toggle('ready', g.actReady);
  if (g.actReady && !readyWas) blink('pop');
  readyWas = g.actReady;
}
function update(dt) {
  if (mode === 'pick') { if (waitT > 0 && (waitT -= dt) <= 0) $('pick').classList.remove('wait'); if (pickBy && waitT <= 0 && (endT += dt) > 0.5) { endT = 0; take(pickBy(g)); } return; }
  if (mode !== 'play') return;
  if (g.over) { if ((endT += dt) > 0.9) finish(); return; }
  left += dt * FAST;
  while (left >= STEP && !g.over && !g.pick) {
    left -= STEP;
    if (auto) reflex(g);
    const [x, y] = auto ? auto(g, STEP) : push();
    step(g, x, y, STEP);
    for (const e of g.events) { effect(e); if (SOUND[e.k]) SOUND[e.k](e); if (e.k === 'give') giveBlink = true; }
    g.events.length = 0;
  }
  if ((runT += dt) > 0.4 && !g.me.queue) { run = 0; runT = 0; }
  hud(); actButton();
  if (giveBlink) { giveBlink = false; const h = $('hearts').children[g.me.hp]; if (h) { h.classList.remove('gv'); void h.offsetWidth; h.classList.add('gv'); } }   // a heart paid, not lost to a blow: it blinks, nothing shakes
  if (g.pick) { left = 0; cards(); }
}
const perf = perfStrip();
function draw(dt) {
  const { ctx, W: w, H: h, dpr } = c;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1f3b22'; ctx.fillRect(0, 0, w, h);
  if (g && mode !== 'home') {
    const s = finger.id !== null && mode === 'play' ? { x: finger.x * dpr, y: finger.y * dpr, dx: finger.dx, dy: finger.dy, r: 30 * dpr } : null;
    drawFight(ctx, g, box, mode === 'play' ? dt : 0, s);
    if (mode === 'play' && g.act && g.actReady && !progress.tapped && !hint && g.foes.some((f) => !f.sleep && f.born <= 0 && f.hp > 0 && Math.hypot(f.x - g.me.x, f.y - g.me.y) < POWER.push + f.r)) {
      ctx.save(); ctx.textAlign = 'center'; ctx.font = `800 ${19 * dpr}px system-ui, sans-serif`; ctx.lineWidth = 5 * dpr; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = '#9fe8ff';
      const y = (g.me.y - cam.top) * box.k - 2.6 * box.k; ctx.strokeText(t('act.hint'), w / 2, y); ctx.fillText(t('act.hint'), w / 2, y); ctx.restore();
    }
    if (hint && mode === 'play' && g.part.i < 1) {   // on a dark plaque at the bottom, above the push button: never over the chest, the gate or the creatures
      ctx.font = `700 ${16 * dpr}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const words = t('hint').split(' '), lines = [''], max = Math.min(box.k * W, w) - 56 * dpr, lh = 20 * dpr;
      for (const x of words) { const l = lines.length - 1, tryIt = lines[l] ? lines[l] + ' ' + x : x; if (ctx.measureText(tryIt).width > max && lines[l]) lines.push(x); else lines[l] = tryIt; }
      if (lines.length === 2) {   // two lines of nearly the same length, not a long one and a word
        let best = Infinity;
        for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), z = words.slice(i).join(' '), m = Math.max(ctx.measureText(a).width, ctx.measureText(z).width); if (m < best && m <= max) { best = m; lines[0] = a; lines[1] = z; } }
      }
      const br = btn.hidden ? null : btn.getBoundingClientRect(), bottom = br ? br.top * dpr - 12 * dpr : h - 28 * dpr;
      const bw = Math.min(w - 16 * dpr, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28 * dpr), bh = lines.length * lh + 16 * dpr, bx = w / 2 - bw / 2, by = bottom - bh;
      ctx.fillStyle = 'rgba(14,26,16,.78)'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14 * dpr); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.92)'; lines.forEach((l, i) => ctx.fillText(l, w / 2, by + 8 * dpr + lh * (i + 0.5)));
      ctx.textBaseline = 'alphabetic';
    }
  }
  if (perf) perf.draw(ctx, w, h, dpr, 'v' + VERSION);
}
let prev = 0;
loop((dt, now) => {
  const t0 = performance.now();
  update(dt); const t1 = performance.now(); draw(dt);
  const work = performance.now() - t0;
  if (perf) perf.frame(now, work, { upd: t1 - t0, drw: performance.now() - t1 });
  if (mode === 'play' && prev && quality.watch(now - prev, work)) resize();
  prev = now;
});

// ---------- screens ----------
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const chosen = () => (BOW_IDS.includes(progress.bow) ? progress.bow : '');
function bows() {
  const b = chosen();
  $('bows').innerHTML = BOW_IDS.map((id) => bowTile(id, id === b)).join('');
  $('bowD').innerHTML = `<b>${bowName(b)}</b>${bowText(b)}`;
}
$('bows').addEventListener('click', (e) => {
  const el = e.target.closest('.bw'); if (!el) return;
  progress.bow = el.dataset.b; save(SAVE_KEY, progress); bows(); haptic(8); note(semi(523, BOW_IDS.indexOf(progress.bow) * 2), { type: 'triangle', vol: 0.08, dur: 0.15 });
});
function showHome() {
  mode = 'home'; g = null; show('home');
  $('best').textContent = progress.wins ? `${t('wins')}: ${progress.wins}` : progress.best ? `${t('best')}: ${progress.best} / ${ROOMS.length}` : '';
  bows();
  updateHome();
}
function finish() {
  const won = g.over === 'won', sum = Object.values(g.dealt).reduce((a, b) => a + b, 0) || 1;
  mode = 'end'; lift();
  if (!checking) { progress.best = Math.max(progress.best, g.part.i + 1); if (won) progress.wins++; save(SAVE_KEY, progress); }
  $('endT').textContent = t(g.over);
  $('endS').textContent = `${t('room')} ${g.part.i + 1} / ${ROOMS.length} · ${clock(g.t)} · ${t('hits')}: ${g.hits}`;
  $('endB').innerHTML = partsChips(g, bowIcon, bowName, BOW_TINT[g.bow || '']) + ownHtml(g);
  $('endD').textContent = `${t('damage')}: ${Object.entries(g.dealt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${t(DMG_NAME[k] || 'd.shot')} ${Math.round(v / sum * 100)}%`).join(', ')}`;
  show('end');
}
let from = 'play';
function pause() { if ((mode === 'play' && !g.over) || mode === 'pick') { from = mode; mode = 'pause'; lift(); btn.hidden = true; $('pauseB').innerHTML = partsPauseHtml(g, bowIcon, bowName, bowText, BOW_TINT[g.bow || '']) + pauseHtml(g); $('pause').hidden = false; } }
on('btnPause', pause); on('btnPickPause', pause);
on('btnResume', () => { mode = from; $('pause').hidden = true; });
on('btnHome', showHome); on('btnEndHome', showHome);
on('btnPlay', start); on('btnAgain', start); on('btnEndAgain', start);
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
if (ask.has('go')) start();
