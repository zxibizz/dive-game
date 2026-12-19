// The picture of the fight: one unbroken world seen through a camera that follows the hero upwards, drawn from sprites (public/art);
// the warnings of attacks are drawn last, on top of everything, so that nothing hides them. Only what is in view is drawn.
import { W, VIEW, RULES, frameLeft, POWER, SECTOR, MOVES, dashEnd, gateRow, targets, has } from './sim.js';
import * as SIM from './sim.js';   // what only some builds of the rules export
import { TINT, HOW, icon } from './cards.js';
import { t } from './kit/i18n.js';

const TAU = Math.PI * 2, C = { me: '#f2ead8', gold: '#ffc857', bad: '#ff5a4a', dust: '#e9d9a0', stone: '#c9c2ae', own: '#9fe8ff' };   // own: what the hero's push does, never the red of the creatures
const PART_BROWN = '#c9a37a', PART_AMBER = '#e0a860', PART_PEACH = '#ffb59a';
const ICE = '#d4f3ff', FIRE = '#ff8a3c', BOOM = '#ffb04a', ECHO = TINT.echo, BLOOD = TINT.blood, STORM = TINT.storm;
const CRUMB = ['#8d877a', '#6f6a60', '#b5ad9b', '#5a564e'];   // stone chips of the golem
const hash = (x, y) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

// ---------- the pictures: all loaded at once, a plain fill stands in until they are ready ----------
const DIM = {   // name: [width, height] in pixels
  tree: [276, 304], fir: [257, 304], rock: [244, 219], rocks: [264, 215], stump: [194, 128], log: [264, 182], bush: [224, 175], chest: [204, 202], 'chest-open': [204, 202],
  column: [150, 264], 'column-broken': [150, 264], wall: [264, 237], statue: [214, 223], urn: [165, 174], slabs: [264, 201],
  'd-column': [156, 254], 'd-wall': [264, 232], spike: [161, 204], 'd-rocks': [244, 181], brazier: [157, 174], chain: [189, 204],
  'gate-closed': [426, 283], 'gate-open': [426, 283], post: [113, 184], board: [224, 225],
  mushroom: [287, 253], 'mushroom-wind': [287, 253], boar: [290, 221], 'boar-wind': [290, 221], flower: [264, 236], 'flower-spit': [264, 236],
  golem: [531, 424], 'golem-ram': [531, 424], 'golem-stun': [531, 424],
  'hero-front': [222, 249], 'hero-quarter': [222, 249], 'hero-side': [222, 249], 'hero-backq': [222, 249], 'hero-hurt': [222, 249], 'hero-up': [222, 249], 'hero-upq': [222, 249], 'hero-run': [222, 249],
  hog: [230, 214], 'hog-wind': [230, 214], turtle: [370, 244], 'turtle-stun': [370, 244], owl: [337, 294], 'owl-wind': [337, 294], bug: [237, 154], 'bug-hop': [237, 154],
  needle: [174, 72], puff: [187, 192], 'puff-warn': [187, 192], flame: [216, 204], spikes: [261, 255], 'spikes-on': [261, 255],
  firefly: [154, 138], wolf: [244, 168], bomb: [134, 154], boulder: [142, 144], bolt: [204, 81], spit: [174, 83],
  'g-grass': [512, 512], 'g-path': [512, 512], 'g-ruins': [512, 512], 'g-dungeon': [512, 512],
};
const IMG = {}, SIL = {};
if (typeof Image !== 'undefined') for (const n of Object.keys(DIM)) { const im = new Image(); im.src = `art/${n}.webp`; IMG[n] = im; }
const ready = (n) => { const im = IMG[n]; return !!im && im.complete && im.naturalWidth > 0; };
function tinted(n, c) {   // the silhouette of a picture in one colour (a flash, ice, a fuse), made once
  const key = n + c; if (SIL[key]) return SIL[key];
  const im = IMG[n], o = document.createElement('canvas'); o.width = im.naturalWidth; o.height = im.naturalHeight;
  const q = o.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = c; q.fillRect(0, 0, o.width, o.height);
  return (SIL[key] = o);
}
function spr(g, n, x, foot, h, o) {   // the point of rest is the bottom middle of the picture; o: flip, tilt, alpha, hop, grow, flash, flashC
  if (!ready(n)) return;
  const w = h * DIM[n][0] / DIM[n][1], im = (o && o.src) || IMG[n];
  g.save(); g.translate(x, foot - (o && o.hop || 0));
  if (o) {
    if (o.tilt) g.rotate(o.tilt);
    if (o.sy) g.scale(o.sx, o.sy);
    if (o.grow != null) g.scale(0.7 + 0.3 * o.grow, o.grow);
    if (o.flip) g.scale(-1, 1);
    if (o.alpha != null) g.globalAlpha = o.alpha;
  }
  if (o && o.halo) { const q = o.haloK || 1.08, al = g.globalAlpha; g.globalAlpha = al * o.haloA; g.drawImage(tinted(n, o.halo), -w * q / 2, -h / 2 - h * q / 2, w * q, h * q); g.globalAlpha = al; }   // a coloured outline behind: the silhouette a little larger
  g.drawImage(im, -w / 2, -h, w, h);
  if (o && o.over) { const al = g.globalAlpha; g.globalAlpha = al * o.overA; g.drawImage(tinted(n, o.over), -w / 2, -h, w, h); g.globalAlpha = al; }   // a tint over it (steel, the glow of an open one)
  if (o && o.flash) { g.globalAlpha = o.flash * (o.alpha == null ? 1 : o.alpha); g.drawImage(tinted(n, o.flashC || '#fff'), -w / 2, -h, w, h); }
  g.restore();
}
const FORM2 = {};
function form2(n) {   // the second boss: the same picture, once recoloured on its own canvas - dark violet stone, moss turned to lava, fiery eyes and veins
  if (n in FORM2) return FORM2[n];
  if (!ready(n)) return null;
  try {
    const im = IMG[n], o = document.createElement('canvas'); o.width = im.naturalWidth; o.height = im.naturalHeight;
    const q = o.getContext('2d'); q.drawImage(im, 0, 0);
    const id = q.getImageData(0, 0, o.width, o.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const r = d[i], gr = d[i + 1], b = d[i + 2], l = (r + gr + b) / 3;
      if (gr > r * 1.12 && gr > b * 1.35) { d[i] = Math.min(255, l * 1.5 + 70); d[i + 1] = l * 0.62 + 14; d[i + 2] = 8; }   // moss: lava
      else if (r > 215 && gr > 185 && b > 120) { d[i] = 255; d[i + 1] = 150; d[i + 2] = 40; }   // the eyes
      else { d[i] = l * 0.42 + 24; d[i + 1] = l * 0.3 + 8; d[i + 2] = l * 0.55 + 34; }   // stone: dark violet
    }
    q.putImageData(id, 0, 0);
    q.globalCompositeOperation = 'source-atop'; q.lineJoin = q.lineCap = 'round';
    const W_ = o.width, H_ = o.height;
    for (const [c, w] of [['rgba(255,90,26,.6)', 0.022], ['#ffc060', 0.008]]) {
      q.strokeStyle = c; q.lineWidth = W_ * w;
      for (const v of [[[.42, .5], [.47, .58], [.44, .66], [.5, .72]], [[.12, .62], [.2, .7], [.17, .8]], [[.88, .6], [.8, .68], [.85, .78]], [[.38, .8], [.41, .9]], [[.62, .78], [.58, .88]]]) { q.beginPath(); v.forEach(([x, y], j) => (j ? q.lineTo(x * W_, y * H_) : q.moveTo(x * W_, y * H_))); q.stroke(); }
    }
    return (FORM2[n] = o);
  } catch { return (FORM2[n] = null); }
}
// cached soft pictures: a shadow, a glow, the light of an open passage
const SOFT = {};
function soft(name, w, h, make) {
  if (SOFT[name]) return SOFT[name];
  const c = document.createElement('canvas'); c.width = w; c.height = h; make(c.getContext('2d'), w, h);
  return (SOFT[name] = c);
}
const shadowImg = () => soft('shadow', 128, 64, (q, w, h) => {
  q.translate(w / 2, h / 2); q.scale(1, h / w);
  const gr = q.createRadialGradient(0, 0, 0, 0, 0, w / 2); gr.addColorStop(0, 'rgba(10,25,5,.45)'); gr.addColorStop(0.6, 'rgba(10,25,5,.25)'); gr.addColorStop(1, 'rgba(10,25,5,0)');
  q.fillStyle = gr; q.fillRect(-w / 2, -w / 2, w, w);
});
const glowImg = () => soft('glow', 128, 128, (q, w) => {
  const gr = q.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,225,130,.8)'); gr.addColorStop(1, 'rgba(255,200,87,0)');
  q.fillStyle = gr; q.fillRect(0, 0, w, w);
});
const beamImg = () => soft('beam', 32, 128, (q, w, h) => {
  const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,236,160,0)'); gr.addColorStop(0.55, 'rgba(255,236,160,.45)'); gr.addColorStop(1, 'rgba(255,236,160,0)');
  q.fillStyle = gr; q.fillRect(0, 0, w, h);
});
let G = null, S = null, NOW = performance.now() / 1000, DT = 0;   // the canvas and the state of the frame in hand
function shadow(x, y, rx, ry) { G.drawImage(shadowImg(), x - rx, y - ry, rx * 2, ry * 2); }

// ---------- what happens on the screen: effects ----------
export const fx = [];
const GROUND = { ring: 1, blast: 1, dust: 1, corpse: 1, chest: 0, push: 1, jaws: 1, wave: 1, crack: 1 };   // what lies on the floor, under the figures
let cur = null, hurtAt = -9, flashAt = -9, lastSnare = null, lastDead = null, BK = 0;   // BK: how red the bolts are (blood: the fewer hearts, the redder)
const ARMOR_C = ['#e4ebf2', '#aeb9c6', '#8794a4'];   // steel sparks: a hit on armour is grey, never red
const CALM = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let KICK = 0;   // the push of the camera (the world shifts a little, then settles); none for a player who asked for less motion
const kick = (a) => { if (!(CALM && CALM.matches)) KICK = Math.max(KICK, a); };
const foeOf = (id) => (cur ? cur.foes.find((o) => o.id === id) : null);
const add = (o) => { if (fx.length < 260) fx.push({ t: 0, ...o }); };
const SPRITE_OF = { crab: 'mushroom', ray: 'boar', clam: 'flower', boss: 'golem', hog: 'hog', turtle: 'turtle', owl: 'owl', bug: 'bug' };
const HEIGHT_OF = { crab: 1.5, ray: 1.35, clam: 1.5, boss: 3.1, hog: 1.25, turtle: 1.7, owl: 1.65, bug: 0.8 };
export function effect(e) {
  if (e.k === 'hit') {
    const gol = cur && cur.foes.some((f) => f.kind === 'boss' && f.x === e.x && f.y === e.y);
    add({ k: 'num', x: e.x + (Math.random() - 0.5) * 0.6, y: e.y - 0.9, s: String(Math.max(1, Math.round(e.dmg))), big: e.dmg >= 8, c: e.armor ? '#c3ceda' : HOW[e.how] || '#fff', life: 0.5 });
    add({ k: 'star', x: e.x, y: e.y - 0.2, r: e.dmg >= 8 ? 0.9 : 0.55, life: 0.2 });
    if (e.armor) { dots(e.x, e.y - 0.3, 6, '', ARMOR_C); add({ k: 'spark', x: e.x, y: e.y - 0.5, c: '#dfe7f0', r: 0.5, life: 0.16 }); }
    else if (gol) dots(e.x, e.y, 6, CRUMB[0], CRUMB); else dots(e.x, e.y, 2, HOW[e.how] || '#fff');
  }
  if (e.k === 'dead') {
    lastDead = { x: e.x, y: e.y, at: performance.now() };
    const boss = e.kind === 'boss';
    if (SPRITE_OF[e.kind]) add({ k: 'corpse', n: SPRITE_OF[e.kind], x: e.x, foot: e.y + e.r * 0.7, h: HEIGHT_OF[e.kind], flip: !boss && !!cur && cur.me.x < e.x, life: boss ? 0.6 : 0.4 });
    if (boss) dots(e.x, e.y, 40, CRUMB[0], CRUMB); else dots(e.x, e.y, 12, C.dust);
    add({ k: 'ring', x: e.x, y: e.y, r: e.r * 2.2, c: '#fff4c8', life: 0.35 });
  }
  if (e.k === 'zap') {   // from the hero herself (the wrath link, the push) it is thick and red-edged
    const own = !!cur && e.ax === cur.me.x && e.ay === cur.me.y;
    add({ k: 'zap', ax: e.ax, ay: e.ay - (own ? 0.9 : 0.4), x: e.x, y: e.y - 0.5, own, j: [0.3, 0.6].map(() => (Math.random() - 0.5) * 0.9), life: own ? 0.3 : 0.2 });
    add({ k: 'ring', x: e.x, y: e.y, r: 0.8, c: STORM, life: 0.2 }); dots(e.x, e.y - 0.4, 3, '#fff');
  }
  if (e.k === 'blast') {   // a flash, a ring, sparks: a bomb is the loudest thing on the field
    const c = HOW[e.how] || BOOM;
    add({ k: 'blast', x: e.x, y: e.y, r: e.r, c, life: 0.34 }); add({ k: 'blast', x: e.x, y: e.y, r: e.r * 0.55, c: '#fff4c8', life: 0.2 });
    add({ k: 'ring', x: e.x, y: e.y, r: e.r * 1.15, c, life: 0.32 }); dots(e.x, e.y, 8, c); dots(e.x, e.y, 4, '#fff');
    if (e.how === 'fire') dots(e.x, e.y - 0.2, 10, '#ffd45a');
    for (let i = 0; i < 4; i++) add({ k: 'dust', x: e.x + (Math.random() - 0.5) * e.r, y: e.y + (Math.random() - 0.5) * e.r * 0.6, vx: (Math.random() - 0.5) * 1.5, r: 0.35, life: 0.5 });
  }
  if (e.k === 'mark') { add({ k: 'ring', x: e.x, y: e.y, r: 1.2, c: TINT.hunt, life: 0.3 }); add({ k: 'spark', x: e.x, y: e.y - 1, c: TINT.hunt, r: 0.8, life: 0.25 }); dots(e.x, e.y - 0.6, 6, TINT.hunt); }
  if (e.k === 'exec' && cur && cur.how === 'cut') {   // finished on the run: a short red stroke
    add({ k: 'slash', c: BLOOD, x: e.x, y: e.y - 0.5, life: 0.22 }); add({ k: 'ring', x: e.x, y: e.y, r: 1.2, c: BLOOD, life: 0.25 }); dots(e.x, e.y - 0.4, 8, BLOOD);
  } else if (e.k === 'exec') {   // a short stroke across and a big flash
    add({ k: 'slash', x: e.x, y: e.y - 0.5, life: 0.28 }); add({ k: 'blast', x: e.x, y: e.y, r: 1.8, c: TINT.hunt, life: 0.32 }); add({ k: 'blast', x: e.x, y: e.y, r: 0.9, c: '#fff', life: 0.18 });
    add({ k: 'ring', x: e.x, y: e.y, r: 2.1, c: '#fff', life: 0.3 }); add({ k: 'star', x: e.x, y: e.y - 0.5, r: 1.4, life: 0.25 }); dots(e.x, e.y - 0.4, 16, TINT.hunt); dots(e.x, e.y - 0.4, 6, '#fff');
  }
  if (e.k === 'rush') { add({ k: 'ring', x: e.x, y: e.y, r: 1, c: TINT.hunt, life: 0.25 }); dots(e.x, e.y, 8, TINT.hunt); dots(e.x, e.y, 3, '#ffe27a'); }
  if (e.k === 'pet') { const wolf = e.kind === 'wolf'; add({ k: 'ring', x: e.x, y: e.y, r: wolf ? 1.3 : 0.7, c: TINT.pack, life: 0.32 }); add({ k: 'spark', x: e.x, y: e.y - 0.4, c: TINT.pack, r: wolf ? 1.1 : 0.6, life: 0.3 }); dots(e.x, e.y, wolf ? 12 : 5, TINT.pack); }
  if (e.k === 'bite') { add({ k: 'spark', x: e.x, y: e.y - 0.4, c: TINT.pack, r: 0.55, life: 0.18 }); dots(e.x, e.y - 0.3, 3, '#fff7b0'); }
  if (e.k === 'ginset') { add({ k: 'ring', x: e.x, y: e.y, r: 0.8, c: TINT.trap, life: 0.3 }); dust(e.x, e.y, 0.25); }
  if (e.k === 'ginsnap') { add({ k: 'jaws', x: e.x, y: e.y, life: 0.3 }); add({ k: 'ring', x: e.x, y: e.y, r: 1.4, c: TINT.trap, life: 0.3 }); dots(e.x, e.y - 0.2, 10, TINT.trap); dots(e.x, e.y - 0.2, 4, '#e4ffd8'); }
  if (e.k === 'snarearm' && lastSnare) for (const [x, y] of [[lastSnare.ax, lastSnare.ay], [lastSnare.bx, lastSnare.by]]) { add({ k: 'ring', x, y, r: 0.9, c: '#c8a2ff', life: 0.3 }); dots(x, y, 4, '#e6d6ff'); }
  if (e.k === 'freeze') { add({ k: 'ring', x: e.x, y: e.y, r: e.r * 1.7, c: ICE, life: 0.3 }); dots(e.x, e.y - 0.4, 6, ICE); add({ k: 'spark', x: e.x, y: e.y - 0.7, c: ICE, r: 0.7, life: 0.25 }); }
  if (e.k === 'release') add({ k: 'blast', x: e.x, y: e.y, r: 1.2, c: C.gold, life: 0.25 });
  if (e.k === 'bounce') dots(e.x, e.y, 2, C.gold);
  if (e.k === 'ramhit') dots(e.x, e.y, 8, CRUMB[0], CRUMB);
  if (e.k === 'snap') add({ k: 'snap', x: e.x, y: e.y, a: e.a, life: 0.16 });
  if (e.k === 'pop') add({ k: 'ring', x: e.x, y: e.y, r: e.r, c: C.bad, life: 0.28 });
  if (e.k === 'hurt') {
    hurtAt = performance.now() / 1000; add({ k: 'ring', x: e.x, y: e.y, r: 1.2, c: '#fff', life: 0.3 }); dots(e.x, e.y, 10, '#fff4c8');
    if (e.by === 'touch') { for (let i = 0; i < 5; i++) dust(e.x + (Math.random() - 0.5) * 1.1, e.y + (Math.random() - 0.3) * 0.6, 0.28); kick(0.12); }   // she ran into a creature
  }
  if (e.k === 'shoot') { add({ k: 'spark', x: e.x, y: e.y - SHOT_UP, c: e.kind === 'orb' ? ORB : HOT, r: 0.45, life: 0.14 }); }
  if (e.k === 'shotend' && e.why === 'rock') { dots(e.x, e.y - SHOT_UP, 7, '#ffe6b0'); dots(e.x, e.y - SHOT_UP, 3, CRUMB[2]); add({ k: 'spark', x: e.x, y: e.y - SHOT_UP, c: '#fff4c8', r: 0.45, life: 0.18 }); }
  if (e.k === 'shotend' && e.why === 'hit') add({ k: 'ring', x: e.x, y: e.y - SHOT_UP, r: 0.7, c: HOT, life: 0.2 });
  if (e.k === 'block') { dots(e.x, e.y - 0.5, 5, '', ARMOR_C); add({ k: 'spark', x: e.x, y: e.y - 0.6, c: '#fff4c8', r: 0.6, life: 0.18 }); }
  if (e.k === 'guardbreak') {   // the shield breaks: stone splinters fly
    add({ k: 'ring', x: e.x, y: e.y, r: 1.7, c: C.stone, life: 0.35 }); dots(e.x, e.y - 0.5, 14, CRUMB[0], CRUMB); add({ k: 'star', x: e.x, y: e.y - 0.6, r: 1.1, life: 0.25 }); kick(0.1);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.random() * 0.8, v = 2 + Math.random() * 2.5; add({ k: 'chunk', n: 'rock', x: e.x, y: e.y, z: 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.45, vz: 4 + Math.random() * 3, s: 0.3 + Math.random() * 0.2, a: Math.random() * 6, life: 0.7 }); }
  }
  if (e.k === 'ward') { const o = foeOf(e.to); if (o) { add({ k: 'ring', x: o.x, y: o.y, r: o.r * 2.2, c: ORB, life: 0.45 }); add({ k: 'blast', x: o.x, y: o.y - 0.4, r: o.r * 1.6, c: ORB, life: 0.3 }); dots(o.x, o.y - 0.5, 8, '#d8fff8'); } }
  if (e.k === 'trapgo' && e.kind === 'puff') { dots(e.x, e.y - 0.3, 18, '', SPORE); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; add({ k: 'dust', x: e.x + Math.cos(a) * 0.9, y: e.y + Math.sin(a) * 0.6, vx: Math.cos(a) * 1.6, r: 0.4, life: 0.5 }); } add({ k: 'ring', x: e.x, y: e.y, r: 1.8, c: HOT, life: 0.3 }); kick(0.08); }
  if (e.k === 'trapgo' && e.kind === 'spikes') { dots(e.x, e.y, 8, '#e4ebf2'); for (let i = 0; i < 4; i++) dust(e.x + (Math.random() - 0.5) * 2, e.y + (Math.random() - 0.5) * 1.6, 0.2); }
  if (e.k === 'trapgo' && e.kind === 'flame') dots(e.x, e.y, 6, '#ffd45a');
  if (e.k === 'full') add({ k: 'ring', x: e.x, y: e.y, r: 0.9, c: C.gold, life: 0.25 });
  if (e.k === 'stuck') { dots(e.x, e.y, 14, CRUMB[0], CRUMB); kick(0.16); }
  if (e.k === 'mend' && e.move === 'leap') { landing(e, MOVES.leap.r); add({ k: 'wave', x: e.x, y: e.y + 0.25, r: MOVES.leap.r, life: 0.3 }); }   // the mushroom comes down: dust and a short squash
  if (e.k === 'mend' && e.move === 'stomp') {   // the golem's foot: a wave to the edge of the circle, a ring of dust, a push of the camera
    const R = MOVES.stomp.r; landing(e, R * 0.5, true);
    add({ k: 'wave', x: e.x, y: e.y + 0.3, r: R, life: 0.5 }); add({ k: 'ring', x: e.x, y: e.y, r: R, c: C.stone, life: 0.35 }); dots(e.x, e.y, 14, CRUMB[0], CRUMB);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10; add({ k: 'dust', x: e.x + Math.cos(a) * R * 0.8, y: e.y + 0.2 + Math.sin(a) * R * 0.5, vx: Math.cos(a) * 1.8, r: 0.45, life: 0.55 }); }
    kick(0.2);
  }
  if (e.k === 'daze' && e.why === 'wall') { for (let i = 0; i < 5; i++) dust(e.x + (Math.random() - 0.5) * 1.2, e.y + 0.3, 0.25); dots(e.x, e.y, 6, C.dust); add({ k: 'star', x: e.x, y: e.y - 0.4, r: 0.8, life: 0.22 }); kick(0.07); }   // the boar into a wall: weaker than the golem
  if (e.k === 'crack') {   // the strip breaks: a jagged glowing split that dies away
    add({ k: 'crack', x: e.x, y: e.y, ex: e.ex, ey: e.ey, half: e.half, j: Array.from({ length: 11 }, () => Math.random() - 0.5), life: 0.4 });
    const l = Math.hypot(e.ex - e.x, e.ey - e.y);
    for (let i = 1; i <= 3; i++) { const q = i / 4; dust(e.x + (e.ex - e.x) * q, e.y + (e.ey - e.y) * q, 0.22); }
    dots(e.x + (e.ex - e.x) * 0.3, e.y + (e.ey - e.y) * 0.3, 3, '#ffb060'); if (l > 0) kick(0.1);
  }
  if (e.k === 'pop' && cur && cur.part.kind === 'boss') { dots(e.x, e.y, 5, CRUMB[0], CRUMB); dust(e.x, e.y, 0.3); }
  if (e.k === 'armorbreak') {   // the plate falls apart: grey splinters, pieces of stone and spike fly off
    add({ k: 'ring', x: e.x, y: e.y, r: 1.5, c: '#c3ceda', life: 0.3 }); dots(e.x, e.y - 0.5, 14, '', ARMOR_C); add({ k: 'star', x: e.x, y: e.y - 0.6, r: 1.0, life: 0.22 });
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.random() * 0.8, v = 2 + Math.random() * 2.5; add({ k: 'chunk', n: i % 2 ? 'rock' : 'spike', x: e.x, y: e.y, z: 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.45, vz: 4 + Math.random() * 3, s: 0.3 + Math.random() * 0.2, a: Math.random() * 6, life: 0.7 }); }
  }
  if (e.k === 'prize') add({ k: 'ring', x: e.x, y: e.y, r: 2.4, c: C.gold, life: 0.5 });
  if (e.k === 'taken') {
    add({ k: 'chest', x: e.x, y: e.y, life: 0.45 });
    add({ k: 'ring', x: e.x, y: e.y, r: 2.2, c: C.gold, life: 0.45 }); add({ k: 'blast', x: e.x, y: e.y, r: 1.2, c: C.gold, life: 0.3 }); dots(e.x, e.y, 22, C.gold);
  }
  if (e.k === 'heal') { add({ k: 'ring', x: cur ? cur.me.x : 0, y: cur ? cur.me.y : 0, r: 1.1, c: '#ff7a5c', life: 0.4 }); add({ k: 'num', x: cur ? cur.me.x : 0, y: cur ? cur.me.y - 1.6 : 0, s: '+' + e.n, big: true, c: '#ff7a5c', life: 0.8 }); }
  if (e.k === 'act' && e.copy) { add({ k: 'push', copy: true, x: e.x, y: e.y, r: e.r, life: 0.42 }); dots(e.x, e.y, 8, ECHO); }   // the echo of the push: thin and violet
  else if (e.k === 'act') {   // the push: a ring spreading to its reach, dust thrown off it
    add({ k: 'push', x: e.x, y: e.y, r: e.r, life: 0.42 });
    for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + Math.random() * 0.2; add({ k: 'dot', x: e.x + Math.cos(a) * 0.6, y: e.y + 0.3 + Math.sin(a) * 0.6, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, c: i % 3 ? C.dust : '#fff', r: 0.07 + Math.random() * 0.08, life: 0.38 }); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; add({ k: 'dust', x: e.x + Math.cos(a) * 1.6, y: e.y + 0.3 + Math.sin(a) * 1.2, vx: Math.cos(a) * 1.5, r: 0.4, life: 0.5 }); }
  }
  if (e.k === 'shove') { dots(e.x, e.y, 4, C.dust); add({ k: 'star', x: e.x, y: e.y - 0.5, r: 0.5, life: 0.18 }); }
  if (e.k === 'bump') {   // thrown against a stone: stars and chips
    add({ k: 'star', x: e.x, y: e.y - 0.4, r: 1.1, life: 0.3 }); add({ k: 'ring', x: e.x, y: e.y, r: 1.4, c: C.stone, life: 0.3 });
    dots(e.x, e.y - 0.3, 12, CRUMB[0], CRUMB); for (let i = 0; i < 5; i++) add({ k: 'star', x: e.x + (Math.random() - 0.5) * 1.6, y: e.y - 0.3 - Math.random() * 0.9, r: 0.2 + Math.random() * 0.2, life: 0.3 + Math.random() * 0.2 });
  }
  if (e.k === 'reverse') { add({ k: 'ring', x: e.x, y: e.y, r: e.r * 1.4, c: C.own, life: 0.4 }); add({ k: 'blast', x: e.x, y: e.y, r: e.r, c: C.own, life: 0.3 }); dots(e.x, e.y, 8, C.own); }
  if (e.k === 'back') { add({ k: 'ring', x: e.x, y: e.y, r: 0.9, c: '#6fe0c0', life: 0.25 }); dots(e.x, e.y, 5, '#6fe0c0'); }
  if (e.k === 'snare') lastSnare = { ax: e.ax, ay: e.ay, bx: e.bx, by: e.by };
  if (e.k === 'trip') {   // a flash along the whole thread, the creature that crossed it is struck
    const n = e.ax !== undefined ? e : lastSnare;   // `trip` carries its own thread
    if (n) add({ k: 'wire', ax: n.ax, ay: n.ay, bx: n.bx, by: n.by, life: 0.4 });
    add({ k: 'ring', x: e.x, y: e.y, r: 1.5, c: '#c8a2ff', life: 0.3 }); dots(e.x, e.y, 8, '#e6d6ff');
  }
  if (e.k === 'volley' && cur && cur.bow === 'shot' && NOW - flashAt > 0.1) {   // a short fan and a flash at the crossbow
    flashAt = NOW; const m = cur.me, a = Math.atan2(m.dy, m.dx);
    add({ k: 'fan', x: m.x + m.dx * 0.5, y: m.y + m.dy * 0.5 - 0.15, a, life: 0.2 });
    add({ k: 'blast', x: m.x + m.dx * 0.8, y: m.y + m.dy * 0.8 - 0.15, r: 0.7, c: '#ffd9a0', life: 0.16 }); dots(m.x + m.dx * 0.9, m.y + m.dy * 0.9, 6, '#ffb070');
  }
  if (e.k === 'second') {   // the second chance: a big gold flash, the ring of the push and a shower of sparks
    add({ k: 'blast', x: e.x, y: e.y, r: e.r * 0.8, c: C.gold, life: 0.4 }); add({ k: 'ring', x: e.x, y: e.y, r: e.r, c: C.gold, life: 0.55 }); add({ k: 'ring', x: e.x, y: e.y, r: e.r * 0.6, c: '#fff', life: 0.35 });
    add({ k: 'star', x: e.x, y: e.y - 0.6, r: 1.6, life: 0.3 }); dots(e.x, e.y - 0.4, 24, C.gold);
  }
  if (e.k === 'twin') { add({ k: 'ring', x: e.x, y: e.y, r: 1.3, c: ECHO, life: 0.4 }); add({ k: 'spark', x: e.x, y: e.y - 1, c: ECHO, r: 0.9, life: 0.3 }); dots(e.x, e.y - 0.5, 10, ECHO); }
  if (e.k === 'echo') { const c = copyC(); add({ k: 'ring', x: e.x, y: e.y, r: 2, c, life: 0.45 }); add({ k: 'ring', x: e.x, y: e.y, r: 1.2, c: '#fff6ee', life: 0.3 }); add({ k: 'blast', x: e.x, y: e.y, r: 1, c, life: 0.25 }); dots(e.x, e.y, 8, c); }
  if (e.k === 'overkill') { add({ k: 'blast', x: e.x, y: e.y - 0.6, r: 2.8, c: BLOOD, life: 0.4 }); add({ k: 'ring', x: e.x, y: e.y, r: 3.2, c: BLOOD, life: 0.4 }); add({ k: 'star', x: e.x, y: e.y - 0.9, r: 1.3, life: 0.25 }); dots(e.x, e.y - 0.6, 18, BLOOD); }
  if (e.k === 'give') { add({ k: 'heartfly', x: e.x, y: e.y - 1.3, life: 0.9 }); add({ k: 'ring', x: e.x, y: e.y, r: 0.9, c: BLOOD, life: 0.3 }); dots(e.x, e.y - 1, 6, BLOOD); }
  if (e.k === 'heal' && cur && lastDead && performance.now() - lastDead.at < 150) add({ k: 'heartto', x: lastDead.x, y: lastDead.y - 0.8, life: 0.6 });   // a heart that a kill gives back flies from the dead to her
  if (e.k === 'iceboom') {
    add({ k: 'ring', x: e.x, y: e.y, r: 2, c: ICE, life: 0.35 }); dots(e.x, e.y - 0.4, 14, ICE);
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + Math.random() * 0.5, v = 3 + Math.random() * 3; add({ k: 'shard', x: e.x, y: e.y - 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0.22 + Math.random() * 0.16, a, life: 0.5 }); }
  }
  if (e.k === 'weight') { add({ k: 'wave', x: e.x, y: e.y + 0.55, r: e.r, life: 0.32 }); dust(e.x - e.r * 0.6, e.y + 0.6, 0.2); dust(e.x + e.r * 0.6, e.y + 0.6, 0.2); dots(e.x, e.y + 0.5, 4, C.dust); }   // the counterweight: a short wave at her feet
  if (e.k === 'sole') { for (const o of [-0.45, 0.45]) dust(e.x + o, e.y + 0.6, 0.18); }
  if (e.k === 'shard') for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + Math.random() * 0.6, v = 4 + Math.random() * 3; add({ k: 'sliver', x: e.x, y: e.y - 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, r: 0.3 + Math.random() * 0.22, life: 0.38 }); }   // splinters: thin amber slivers
  if (e.k === 'seal') for (let i = 0; i < 12; i++) dots(0.4 + i * 0.84, e.y, 1, CRUMB[0], CRUMB);
}
function landing(e, r, boss) {   // a body comes down: it is squashed for a moment, dust rises round it
  const st = ST.get(e.id); if (st) st.land = NOW;
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; add({ k: 'dust', x: e.x + Math.cos(a) * r, y: e.y + 0.3 + Math.sin(a) * r * 0.5, vx: Math.cos(a) * 1.4, r: boss ? 0.4 : 0.28, life: 0.45 }); }
  dots(e.x, e.y, 5, C.dust);
}
function dots(x, y, n, c, pal) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 1.5 + Math.random() * 4; add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pal ? pal[i % pal.length] : c, r: 0.05 + Math.random() * 0.09, life: 0.35 + Math.random() * 0.2 }); } }
function dust(x, y, r) { add({ k: 'dust', x, y, vx: (Math.random() - 0.5) * 0.8, r, life: 0.4 }); }

// ---------- the places: forest (parts 0-3), ruins (4-6), the fiery dungeon (7-9) ----------
const place = (i) => (i < 4 ? 0 : i < 7 ? 1 : 2);
const FLOOR = ['g-grass', 'g-ruins', 'g-dungeon'], TILE = 5.8;   // a tile in world units: a floor stone is 1-1.5 heights of the hero
const OBST = [
  ['tree', 'fir', 'rock', 'rocks', 'stump', 'log', 'tree', 'fir'],
  ['column', 'column-broken', 'wall', 'statue', 'urn'],
  ['d-column', 'd-wall', 'spike', 'd-rocks', 'brazier'],
];
const BIG = [['rock', 'rocks'], ['wall', 'statue'], ['d-rocks', 'd-wall']];
const EDGE = [['tree', 'fir', 'tree', 'rock'], ['column', 'wall', 'column', 'column-broken'], ['d-rocks', 'brazier', 'd-wall', 'd-rocks']];
const BEHIND = [['bush', 'bush'], ['slabs', 'slabs'], ['chain', 'chain']];
const FACT = { tree: 1.5, fir: 1.3, column: 1.1, 'column-broken': 1.1, 'd-column': 1.1, urn: 1.2, wall: 1.3, 'd-wall': 1.3, statue: 1.3, spike: 1.2 };
const placeAt = (parts, y) => { for (const p of parts) if (y <= p.bottom && y >= p.top) return place(p.i); const low = parts.reduce((a, o) => (o.i < a.i ? o : a)); return y > low.bottom ? place(low.i) : place(parts.reduce((a, o) => (o.i > a.i ? o : a)).i); };
const stone = (n, x, foot, w) => ({ n, x, foot, w, h: w * DIM[n][1] / DIM[n][0], al: 1 });
const memo = new WeakMap();
function propsOf(o, pl) {   // the pictures for a circle of the rules: always the same for the same coordinates; a big one is a heap of several
  let r = memo.get(o); if (r) return r;
  const h = hash(o.x, o.y), list = o.r > 1.25 ? BIG[pl] : OBST[pl];
  if (o.r > 1.25) {
    const sr = o.r * 0.6; r = [];
    for (let i = 0; i < 4; i++) { const a = h * TAU + i * 2.1, d = i ? o.r * 0.5 : 0, n = list[Math.floor(hash(o.x + i, o.y - i) * list.length)], yy = o.y + Math.sin(a) * d; r.push(stone(n, o.x + Math.cos(a) * d, yy + sr * 0.65, 2 * sr * 1.25)); }
  } else { const n = list[Math.floor(h * list.length)]; r = [stone(n, o.x, o.y + o.r * 0.65, Math.max(1.0, Math.min(2.9, 2 * o.r * (FACT[n] || 1.25))))]; }
  memo.set(o, r); return r;
}
const edgeMemo = new Map();
function edgeProps(j, side, pl) {   // a row of trees / columns and walls / rocks along each side
  const key = (j * 2 + side) * 4 + pl; let r = edgeMemo.get(key); if (r) return r;
  const h1 = hash(j, side + 3), h2 = hash(j + 9, side), n = EDGE[pl][Math.floor(h1 * EDGE[pl].length)], w = 1.9 + h2 * 0.5;
  r = stone(n, side ? W + 0.2 + h2 * 0.2 : -0.2 - h2 * 0.2, j * 1.9 + h2 * 0.5 + 1.1, w * (FACT[n] ? 1 : 1) * (n === 'tree' || n === 'fir' ? 1.15 : 1));
  const b = BEHIND[pl][Math.floor(h2 * 2)]; r.back = stone(b, side ? W + 0.9 : -0.9, r.foot - 0.3, 1.5);
  edgeMemo.set(key, r); return r;
}

// the ground: drawn in device pixels from tiles scaled once to the size of the screen, so that a frame is only copies;
// the soft path in the forest, the places melt into one another over 3 units at the gate
const PATS = new WeakMap(), MAT = new DOMMatrix();
function scaled(n, px) {   // a tile at the size it has on the screen; the neighbours of its edges are taken into account, so there is no seam
  const src = document.createElement('canvas'); src.width = src.height = 1536; const a = src.getContext('2d');
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) a.drawImage(IMG[n], i * 512, j * 512);
  const c = document.createElement('canvas'); c.width = c.height = px; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high';
  q.drawImage(src, 0, 0, 1536, 1536, -px, -px, px * 3, px * 3);
  return c;
}
function pats(g, px) {
  let p = PATS.get(g); if (!p || p.px !== px) PATS.set(g, p = { px });
  for (const n of FLOOR) if (!p[n] && ready(n)) p[n] = g.createPattern(scaled(n, px), 'repeat');
  if (!p.path && ready('g-path')) {
    const c = scaled('g-path', px), q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, px, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.2, 'rgba(0,0,0,0)'); gr.addColorStop(0.38, 'rgba(0,0,0,1)'); gr.addColorStop(0.62, 'rgba(0,0,0,1)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    q.globalCompositeOperation = 'destination-in'; q.fillStyle = gr; q.fillRect(0, 0, px, px);
    p.path = g.createPattern(c, 'repeat');
  }
  return p;
}
const FILL = ['#5f9a2a', '#cfa66a', '#3b3b42'];
function floor(g, s, box) {
  const k = box.k, px = Math.max(64, Math.round(TILE * k)), p = pats(g, px), parts = s.parts, oy = Math.round(-cam.top * k), ox = Math.round(box.x - cam.left * k);
  const dy = (y) => Math.round(y * k) + oy, end = floorEnd(s), bot = end === Infinity ? box.h : Math.min(box.h, dy(end));
  const bp = place(Math.min(...parts.map((o) => o.i))), seam = [0, 1, 2].map((q) => { const o = parts.find((r) => place(r.i) === q); return o && q > bp ? dy(o.bottom) : null; });
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const fill = (pt, color, a, b, x0, x1, tx) => {
    a = Math.max(0, a); b = Math.min(bot, b); if (b <= a) return;
    if (pt) { MAT.e = tx; MAT.f = oy; pt.setTransform(MAT); g.fillStyle = pt; } else g.fillStyle = color;
    g.fillRect(x0, a, x1 - x0, b - a);
  };
  const base = (q, a, b) => fill(p[FLOOR[q]], FILL[q], a, b, 0, box.w, ox);
  base(bp, 0, bot);
  if (p.path && bp === 0) { const a = seam[1] != null ? seam[1] - Math.round(1.5 * k) : 0, x0 = ox + Math.round(W / 2 * k - px / 2); if (x0 < box.w && x0 + px > 0) fill(p.path, null, a, bot, x0, x0 + px, x0); }
  const band = Math.round(1.5 * k), N = 6;
  for (const q of [1, 2]) {
    const sy = seam[q]; if (sy == null || sy - band > bot) continue;
    base(q, 0, sy - band);
    for (let i = 0; i < N; i++) { const b = sy + band - Math.round(i * 2 * band / N), a = sy + band - Math.round((i + 1) * 2 * band / N); g.globalAlpha = (i + 0.5) / N; base(q, a, b); }
    g.globalAlpha = 1;
  }
  g.restore();
}

// ---------- the camera: it follows her along y and sideways (VIEW units of the W-wide field are seen), it does not turn; the hero stands at 60% of the height, and the view does not sink below the start ----------
export const cam = { top: 0, left: 0, set: false };
const floorEnd = (g) => { const low = g.parts.reduce((a, o) => (o.bottom > a.bottom ? o : a)); return low.back.ops.length ? Infinity : low.bottom + 2; };
export function follow(g, box, dt, snap) {
  const vh = box.h / box.k, vw = box.w / box.k, want = Math.min(g.me.y - vh * 0.6, floorEnd(g) - vh);
  const wantX = vw >= W ? (W - vw) / 2 : frameLeft(g.me.x, vw);   // a wide screen: the field stands in the middle
  if (snap || !cam.set || dt <= 0) { cam.top = want; cam.left = wantX; cam.set = true; }
  else { const a = 1 - Math.exp(-dt / 0.15); cam.top += (want - cam.top) * a; cam.left += (wantX - cam.left) * a; }
}

const PICS = {};
function pic(id, c) {   // an icon of the cards as a picture for the canvas
  const key = id + c;
  if (!PICS[key]) { const im = new Image(); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(icon(id).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" style="color:${c}" `)); PICS[key] = im; }
  return PICS[key];
}
const gates = new WeakMap();
function gateOf(w) {   // the pillars of a gate (not the ones that stand beside a passage: the gate picture has its own) and the passages
  let r = gates.get(w);
  if (!r) {
    const ps = gateRow({ ...w, ops: w.ops, chosen: null }, false), edge = (o) => w.ops.some((q) => Math.abs(o.x - (q.x - w.hw - 0.5)) < 1e-6 || Math.abs(o.x - (q.x + w.hw + 0.5)) < 1e-6);
    gates.set(w, r = { posts: ps.filter((o) => !edge(o)).map((o) => ({ x: o.x, foot: o.y + 0.45, w: 1.15, h: 1.15 * DIM.post[1] / DIM.post[0], n: 'post', al: 1 })), doors: w.ops.map((o, i) => ({ w, i, x: o.x, foot: w.y + 0.45, h: 2.5 })) });
  }
  return r;
}

// the pool of what stands in the field: a list ordered by the feet, made of records that live on
const L = [], pool = []; let pn = 0;
function put(y, fn, a, b, c) { const it = pool[pn++] || (pool[pn - 1] = {}); it.y = y; it.fn = fn; it.a = a; it.b = b; it.c = c; L.push(it); }
const FIG = [], figPool = []; let fn_ = 0;   // the figures that must not be hidden: x, foot, width, height
function fig(x, foot, w, h) { const f = figPool[fn_++] || (figPool[fn_ - 1] = {}); f.x = x; f.foot = foot; f.w = w; f.h = h; FIG.push(f); }

function drawProp(g, p) {
  const dt = DT;   // a thing that stands: it fades half away when a figure behind it would be covered
  let to = 1;
  if (p.h > 1.1) for (const f of FIG) {
    if (f.foot >= p.foot || f.foot < p.foot - p.h) continue;
    const ox = Math.min(p.x + p.w * 0.4, f.x + f.w / 2) - Math.max(p.x - p.w * 0.4, f.x - f.w / 2);
    if (ox <= 0) continue;
    const oy = f.foot - Math.max(p.foot - p.h, f.foot - f.h);
    if (ox / f.w * oy / f.h > 0.18) { to = 0.45; break; }
  }
  p.al += (to - p.al) * Math.min(1, dt * 14);
  if (p.n === 'post') shadow(p.x, p.foot - 0.02, p.w * 0.6, p.w * 0.22); else shadow(p.x, p.foot - 0.02, p.w * 0.5, p.w * 0.18);
  spr(g, p.n, p.x, p.foot, p.h, p.al < 0.99 ? { alpha: p.al } : null);
}
function drawBack(g, p) { spr(g, p.n, p.x, p.foot, p.h, null); }
function drawDoor(g, d, shut) {   // the gate picture cut in three: the pillars are not stretched, the middle follows the width of the passage
  const n = shut ? 'gate-closed' : 'gate-open';
  if (!ready(n)) return;
  const im = IMG[n], sc = d.h / 283, L1 = shut ? 106 : 172, R1 = shut ? 106 : 174, total = 2 * d.w.hw + 2.2, x0 = d.x - total / 2, lw = L1 * sc, rw = R1 * sc, mw = total - lw - rw, top = d.foot - d.h;
  shadow(d.x, d.foot - 0.02, total * 0.45, 0.35);
  g.drawImage(im, 0, 0, L1, 283, x0, top, lw, d.h);
  g.drawImage(im, L1, 0, 426 - L1 - R1, 283, x0 + lw, top, mw, d.h);
  g.drawImage(im, 426 - R1, 0, R1, 283, x0 + lw + mw, top, rw, d.h);
  if (!shut) { g.globalAlpha = 0.7 + 0.3 * Math.sin(NOW * 3); g.drawImage(beamImg(), d.x - d.w.hw - 0.1, d.foot - 3.2, 2 * d.w.hw + 0.2, 4.2); g.globalAlpha = 1; }
}
function drawGlowChest(g, p) {
  const bob = Math.sin(NOW * 3) * 0.1, k = 1 + 0.04 * Math.sin(NOW * 5);
  g.drawImage(glowImg(), p.x - 2.2, p.y - 0.6 + bob - 2.2, 4.4, 4.4);
  shadow(p.x, p.y + 0.8, 1, 0.38); spr(g, 'chest', p.x, p.y + 0.62 + bob, 1.5 * k, null);
}
const STEEL = '#c3ccd2', STEEL_D = '#2a2f33';
function jaws(g, x, y, open) {   // a gin from the side: two toothed jaws on a plate; open 1 — lying apart, 0 — shut
  const phi = open * (Math.PI / 2 - 0.15);
  for (const side of [-1, 1]) {
    g.save(); g.translate(x + side * 0.3, y); g.scale(side, 1); g.rotate(-Math.PI / 2 - phi);
    g.fillStyle = STEEL; g.strokeStyle = STEEL_D; g.lineWidth = 0.045; g.lineJoin = 'round';
    g.beginPath(); g.rect(0, -0.06, 0.66, 0.12); g.fill(); g.stroke();
    g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(i * 0.13 + 0.01, 0.06); g.lineTo(i * 0.13 + 0.075, 0.24); g.lineTo(i * 0.13 + 0.14, 0.06); } g.fill(); g.stroke();
    g.restore();
  }
}
function drawGin(g, k) {   // lies open and waits; a ring of its colour shows how far it reaches, and it blinks before it is gone
  const left = POWER.ginLife - k.t;
  if (left < 2 && Math.floor(left * 8) % 2) return;
  shadow(k.x, k.y + 0.12, 0.75, 0.26);
  g.fillStyle = '#4a4f55'; g.beginPath(); g.ellipse(k.x, k.y + 0.06, 0.62, 0.2, 0, 0, TAU); g.fill();
  g.strokeStyle = STEEL_D; g.lineWidth = 0.05; g.stroke();
  g.globalAlpha = 0.3 + 0.15 * Math.sin(NOW * 5 + k.x); g.strokeStyle = TINT.trap; g.lineWidth = 0.07; g.setLineDash([0.2, 0.15]); g.beginPath(); g.ellipse(k.x, k.y + 0.06, POWER.ginR, POWER.ginR * 0.6, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  g.save(); g.translate(k.x, k.y); g.scale(1.3, 1.3); jaws(g, 0, 0.02, 1); g.restore();
  if (k.boom) { g.fillStyle = BOOM; disc(g, k.x, k.y + 0.02, 0.07 + 0.02 * Math.sin(NOW * 12)); g.fill(); }   // the peak: it blows up too
}
function drawBomb(g, b) {   // a bomb with a fuse that burns down and ticks faster; a ring of its blast fills as it goes
  const k = Math.min(1, b.t / b.fuse), blink = Math.floor(b.t * (8 + 22 * k)) % 2, h = 0.85 + blink * 0.07;
  g.globalAlpha = 0.25 + 0.2 * k; g.strokeStyle = BOOM; g.lineWidth = 0.07; g.setLineDash([0.22, 0.16]); g.beginPath(); g.ellipse(b.x, b.y + 0.3, b.r, b.r * 0.62, 0, 0, TAU); g.stroke(); g.setLineDash([]);
  g.globalAlpha = 0.12 * k; g.fillStyle = BOOM; g.beginPath(); g.ellipse(b.x, b.y + 0.3, b.r * k, b.r * 0.62 * k, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  if (b.pull) {   // the peak: arcs are drawn into it
    g.strokeStyle = TINT.trap; g.globalAlpha = 0.55; g.lineWidth = 0.09;
    for (let i = 0; i < 3; i++) { const a = -b.t * 8 + i * TAU / 3, q = (b.t * 1.8 + i / 3) % 1; g.beginPath(); g.ellipse(b.x, b.y + 0.3, POWER.pullR * (1 - q * 0.85), POWER.pullR * 0.62 * (1 - q * 0.85), 0, a, a + 1.3); g.stroke(); }
    g.globalAlpha = 1;
  }
  shadow(b.x, b.y + 0.3, 0.45, 0.16); spr(g, 'bomb', b.x, b.y + 0.32, h, blink ? { flash: 0.5, flashC: '#ff3b30' } : null);
  const fx0 = b.x + 0.13, fy0 = b.y + 0.32 - h + 0.05, len = 0.32 * (1 - k * 0.8);   // the fuse: a short line burning down to a spark
  g.strokeStyle = '#5a3a1a'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(fx0 - 0.04, fy0 + 0.1); g.quadraticCurveTo(fx0 + 0.08, fy0 - len * 0.4, fx0 + len * 0.5, fy0 - len); g.stroke();
  const sx = fx0 + len * 0.5, sy = fy0 - len, r = 0.08 + 0.06 * Math.sin(NOW * 40) ** 2 + 0.05 * k;
  g.fillStyle = '#ffe27a'; star(g, sx, sy, r * 1.8, '#ffb04a'); g.fillStyle = '#fff'; disc(g, sx, sy, r * 0.6); g.fill();
}
const PET = new Map();   // per creature of the pack: where it was a frame ago, which way it looks
function petState(p) {
  let st = PET.get(p.id); if (!st) { if (PET.size > 80) PET.clear(); PET.set(p.id, st = { x: p.x, y: p.y, vx: 0, vy: 0, flip: false, dust: 0 }); }
  if (DT > 0) { const k = Math.min(1, DT * 14); st.vx += ((p.x - st.x) / DT - st.vx) * k; st.vy += ((p.y - st.y) / DT - st.vy) * k; st.x = p.x; st.y = p.y; }
  return st;
}
function drawPet(g, p) {   // a firefly: a glowing point with wings and a tail; a wolf: a silhouette that runs
  const st = petState(p), sp = Math.hypot(st.vx, st.vy), left = p.life - p.t;
  if (left < 1 && Math.floor(left * 10) % 2) return;
  if (Math.abs(st.vx) > 0.4) st.flip = st.vx < 0;
  if (p.kind === 'wolf') {
    const run = sp > 0.8, ph = NOW * 17 + p.id * 1.3, foot = p.y + 0.45;
    if (run && DT > 0 && (st.dust += DT) > 0.06) { st.dust = 0; dust(p.x - Math.sign(st.vx || 1) * 0.45, foot - 0.05, 0.22); }
    shadow(p.x, foot, 0.8, 0.28);
    g.globalAlpha = 0.5 + 0.1 * Math.sin(NOW * 6); g.drawImage(glowImg(), p.x - 1.1, foot - 1.4, 2.2, 2.2); g.globalAlpha = 1;
    spr(g, 'wolf', p.x, foot, 1.1, { flip: st.flip, hop: run ? Math.abs(Math.sin(ph)) * 0.2 : 0, tilt: run ? (st.flip ? -1 : 1) * 0.1 + Math.sin(ph) * 0.07 : Math.sin(NOW * 2) * 0.02, flash: 0.14, flashC: TINT.pack });
    return;
  }
  const bob = Math.sin(NOW * 9 + p.id * 2) * 0.06, x = p.x, y = p.y - 0.4 + bob, ln = 0.4 + Math.min(0.9, sp * 0.09), ux = sp > 1 ? -st.vx / sp : 0, uy = sp > 1 ? -st.vy / sp : 0.6;
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, p.y + 0.1, 0.17, 0.07, 0, 0, TAU); g.fill();
  g.save(); g.translate(x, y); g.scale(1.6, 1.6); g.translate(-x, -y);   // small things must still be read on a phone
  const gr = g.createLinearGradient(x, y, x + ux * ln, y + uy * ln); gr.addColorStop(0, 'rgba(255,230,120,.9)'); gr.addColorStop(1, 'rgba(255,200,60,0)');
  g.lineCap = 'round'; g.strokeStyle = gr; g.lineWidth = 0.16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + ux * ln, y + uy * ln); g.stroke();   // the tail
  g.globalAlpha = 0.85 + 0.15 * Math.sin(NOW * 7 + p.id); g.drawImage(glowImg(), x - 0.6, y - 0.6, 1.2, 1.2); g.globalAlpha = 1;
  const fl = Math.sin(NOW * 48 + p.id * 3);   // the wings beat
  g.fillStyle = 'rgba(255,252,215,.7)'; g.strokeStyle = 'rgba(160,120,20,.5)'; g.lineWidth = 0.025;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 0.17, y - 0.1, 0.19, 0.075 + 0.04 * Math.abs(fl), s * (-0.55 - 0.45 * fl), 0, TAU); g.fill(); g.stroke(); }
  g.fillStyle = TINT.pack; disc(g, x, y, 0.1); g.fill(); g.fillStyle = '#fff'; disc(g, x - 0.02, y - 0.02, 0.055); g.fill();
  g.restore();
}
function reticle(g, x, y, left) {   // the hunt's mark over an enemy: a sight that pulses, it blinks when it is about to go out
  if (left < 1 && Math.floor(left * 10) % 2) return;
  const r = 0.36 + 0.05 * Math.sin(NOW * 9), c = TINT.hunt;
  g.save(); g.lineCap = 'round';
  for (const [col, w] of [['rgba(30,10,0,.7)', 0.2], [c, 0.1]]) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + dx * (r - 0.12), y + dy * (r - 0.12)); g.lineTo(x + dx * (r + 0.2), y + dy * (r + 0.2)); }
    g.stroke();
  }
  g.fillStyle = c; disc(g, x, y, 0.07); g.fill();
  g.globalAlpha = 0.25 + 0.15 * Math.sin(NOW * 9); g.fillStyle = c; disc(g, x, y, r * 0.9); g.fill();
  g.restore();
}

function drawSnare(g, n, copy) {   // copy: the echo's second ray, thinner and dashed   // a thread from a to b: dim and stretching for half a second, then bright; it blinks before it ends
  const k = Math.min(1, n.t / 0.5), on = n.t >= 0.5, left = POWER.snareLife - n.t;
  if (on && left < 1 && Math.floor(left * 9) % 2) return;
  if (copy) {
    const ex = n.ax + (n.bx - n.ax) * Math.min(1, n.t / 0.5), ey = n.ay + (n.by - n.ay) * Math.min(1, n.t / 0.5);
    g.save(); g.lineCap = 'round'; g.globalAlpha = on ? 0.8 : 0.45; g.strokeStyle = '#1c1030'; g.lineWidth = 0.24; g.beginPath(); g.moveTo(n.ax, n.ay); g.lineTo(ex, ey); g.stroke();
    g.strokeStyle = ECHO; g.lineWidth = 0.13; g.setLineDash([0.35, 0.2]); g.lineDashOffset = -NOW * 2; g.stroke(); g.setLineDash([]); g.fillStyle = ECHO; disc(g, n.ax, n.ay, 0.15); g.fill(); disc(g, n.bx, n.by, 0.15); g.fill(); g.restore();
    return;
  }
  const ex = n.ax + (n.bx - n.ax) * k, ey = n.ay + (n.by - n.ay) * k;
  g.save(); g.lineCap = 'round';
  g.globalAlpha = on ? 0.5 : 0.25; g.strokeStyle = '#2a1050'; g.lineWidth = on ? 0.3 : 0.2; g.beginPath(); g.moveTo(n.ax, n.ay); g.lineTo(ex, ey); g.stroke();   // a dark edge, so the thread reads on grass
  if (on) { g.globalAlpha = 0.5 + 0.12 * Math.sin(NOW * 14); g.strokeStyle = '#b48aff'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(n.ax, n.ay); g.lineTo(ex, ey); g.stroke(); }
  g.globalAlpha = on ? 1 : 0.55 + 0.3 * k; g.strokeStyle = on ? '#fff' : '#d6bcff'; g.lineWidth = on ? 0.16 : 0.1;
  if (!on) g.setLineDash([0.25, 0.2]);
  g.beginPath(); g.moveTo(n.ax, n.ay); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
  g.globalAlpha = on ? 1 : 0.5; g.fillStyle = '#c8a2ff'; disc(g, n.ax, n.ay, 0.2); g.fill(); disc(g, n.bx, n.by, 0.2); g.fill();
  g.fillStyle = '#fff'; g.globalAlpha = on ? 0.9 : 0.4; disc(g, n.ax, n.ay, 0.09); g.fill(); disc(g, n.bx, n.by, 0.09); g.fill();
  g.restore();
}
function drawTwin(g, w) {   // the echo's double: her silhouette in the echo's colour, standing; it flickers before it goes
  const left = w.life - w.t;
  if (left < 1.2 && Math.floor(left * 10) % 2) return;
  const foot = w.y + 0.38, h = 1.8;
  shadow(w.x, foot - 0.02, 0.6, 0.22);
  g.globalAlpha = 0.5 + 0.12 * Math.sin(NOW * 6 + w.id); g.strokeStyle = ECHO; g.lineWidth = 0.07; g.beginPath(); g.ellipse(w.x, foot, 0.8 + 0.08 * Math.sin(NOW * 5), 0.3, 0, 0, TAU); g.stroke();
  if (ready('hero-front')) { const ww = h * DIM['hero-front'][0] / DIM['hero-front'][1]; g.globalAlpha = 0.62 + 0.14 * Math.sin(NOW * 9 + w.id); g.drawImage(tinted('hero-front', ECHO), w.x - ww / 2, foot - h, ww, h); }
  g.globalAlpha = 1;
}
const copyC = () => (cur && cur.part2 && !Object.values(cur.own).some((c) => c.way === 'echo') ? (cur.part2 === 'double' ? PART_PEACH : cur.part2 === 'shard' ? PART_AMBER : null) : null) || ECHO;   // a copy of the two clicks or of a splinter is not a violet echo, unless she has the echo way
function drawBolt(g, b) {   // crossbow bolts stand with the figures, so they leave the crossbow forward and never lie over the face; a big one is larger with a golden trail
  const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp;
  let len = b.big ? 1.5 : 1.1, tl = len * 1.7, tw = b.big ? 0.28 : 0.16, col = b.big ? 'rgba(255,190,60,.55)' : 'rgba(255,230,140,.4)', trail = b.big || b.how !== 'shot', tint = null;
  if (b.shuttle) {   // out: a teal trail; back: a pale thin double line, and the bolt is lit
    trail = false; len = 1.3; tint = b.back ? '#d8fff4' : null;
    const c = b.back ? '216,255,244' : '111,224,192', w = b.back ? 0.07 : 0.24, l = b.back ? 2.6 : 2;
    g.lineCap = 'round'; g.strokeStyle = `rgba(${c},${b.back ? 0.7 : 0.55})`; g.lineWidth = w;
    for (const o of b.back ? [-0.12, 0.12] : [0]) { g.beginPath(); g.moveTo(b.x - ux * l - uy * o, b.y - uy * l + ux * o); g.lineTo(b.x - uy * o, b.y + ux * o); g.stroke(); }
  } else if (b.pierce) {   // the needle: one big bolt and a long trail that thins away
    trail = false; len = 2.3;
    const l = 6, gr = g.createLinearGradient(b.x - ux * l, b.y - uy * l, b.x, b.y); gr.addColorStop(0, 'rgba(255,226,122,0)'); gr.addColorStop(1, 'rgba(255,240,170,.8)');
    g.lineCap = 'round'; g.strokeStyle = gr; g.lineWidth = 0.34; g.beginPath(); g.moveTo(b.x - ux * l, b.y - uy * l); g.lineTo(b.x, b.y); g.stroke();
    g.strokeStyle = gr; g.lineWidth = 0.12; g.globalAlpha = 0.9; g.stroke(); g.globalAlpha = 1;
  } else if (b.rush) {   // the first bolt after a run: a fire tail and a bright head
    trail = false; len = 1.5; tint = '#ffb347';
    const l = 3.2, gr = g.createLinearGradient(b.x - ux * l, b.y - uy * l, b.x, b.y); gr.addColorStop(0, 'rgba(255,90,20,0)'); gr.addColorStop(0.6, 'rgba(255,140,40,.65)'); gr.addColorStop(1, 'rgba(255,230,140,.95)');
    g.lineCap = 'round'; g.strokeStyle = gr; g.lineWidth = 0.42; g.beginPath(); g.moveTo(b.x - ux * l, b.y - uy * l); g.lineTo(b.x, b.y); g.stroke();
    g.lineWidth = 0.14; g.strokeStyle = 'rgba(255,250,210,.9)'; g.stroke();
    g.fillStyle = '#ff9a3c'; for (let i = 0; i < 3; i++) { const q = 0.6 + i * 0.7 + (NOW * 9 + i) % 0.5; disc(g, b.x - ux * q + uy * Math.sin(NOW * 30 + i * 2) * 0.12, b.y - uy * q - ux * Math.sin(NOW * 30 + i * 2) * 0.12, 0.09); g.fill(); }
  } else if (b.how === 'boom') { len = 0.75; tl = 1.5; tw = 0.14; col = 'rgba(255,176,74,.6)'; tint = BOOM; }   // a shard of a bomb
  else if (b.straight) { len = 0.95; tl = 1.5; tw = 0.2; col = 'rgba(255,154,90,.6)'; }
  if (b.far === undefined) b.far = cur && cur.part2 === 'eye' && !b.copy && !!b.to && Math.hypot(b.to.x - b.x, b.to.y - b.y) + b.t * RULES.bolt + 0.4 > POWER.eyeR;   // the far eye: told once, when it flies off
  if (b.far) {   // brighter, with a long fading trail
    const l = 5.5, gr = g.createLinearGradient(b.x - ux * l, b.y - uy * l, b.x, b.y); gr.addColorStop(0, 'rgba(255,248,190,0)'); gr.addColorStop(1, 'rgba(255,252,220,.9)');
    g.lineCap = 'round'; g.strokeStyle = gr; g.lineWidth = 0.3; g.beginPath(); g.moveTo(b.x - ux * l, b.y - uy * l); g.lineTo(b.x, b.y); g.stroke(); g.lineWidth = 0.1; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke();
    tint = '#fff6b0'; trail = false; len *= 1.15;
  }
  if (trail || BK > 0.25) { g.strokeStyle = BK > 0.25 && !b.shuttle && !b.pierce ? `rgba(255,77,109,${0.25 + 0.4 * BK})` : col; g.lineWidth = tw; g.beginPath(); g.moveTo(b.x - ux * tl, b.y - uy * tl); g.lineTo(b.x, b.y); g.stroke(); }
  if (b.copy) {   // a copy of the echo: violet and see-through, no trail
    if (ready('bolt')) { const hh = len * DIM.bolt[1] / DIM.bolt[0]; g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); g.globalAlpha = 0.6; g.drawImage(tinted('bolt', copyC()), -len, -hh / 2, len, hh); g.restore(); }
    return;
  }
  if (BK > 0.25 && trail) { col = `rgba(255,77,109,${0.25 + 0.4 * BK})`; }
  const hh = len * DIM.bolt[1] / DIM.bolt[0];
  if (ready('bolt')) {
    g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); g.drawImage(IMG.bolt, -len, -hh / 2, len, hh);
    if (tint) { g.globalAlpha = 0.55; g.drawImage(tinted('bolt', tint), -len, -hh / 2, len, hh); }
    if (BK > 0) { g.globalAlpha = 0.2 + 0.6 * BK; g.drawImage(tinted('bolt', BLOOD), -len, -hh / 2, len, hh); }
    g.restore();
  }
}
// ---------- the hero ----------
const SEG = [['hero-up', 0, 25], ['hero-upq', 25, 55], ['hero-backq', 55, 78], ['hero-side', 78, 115], ['hero-quarter', 115, 155], ['hero-front', 155, 181]];
const hero = { seg: 0, flip: false, dust: 0, aim: [0, -1] };
const segOf = (d) => SEG.findIndex((o) => d < o[2]);
function look(m, s) {   // where she faces: towards the target while she stands, along the run while she runs; a margin of 10 degrees keeps her from trembling at a border
  let ax = m.dx, ay = m.dy;
  if (!m.moving) { const tg = targets(s); if (tg.length) { ax = tg[0].x - m.x; ay = tg[0].y - m.y; } }
  const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l;
  const deg = Math.atan2(Math.abs(ax), -ay) * 180 / Math.PI, [, lo, hi] = SEG[hero.seg];
  if (deg < lo - 10 || deg > hi + 10) hero.seg = segOf(deg);
  if (Math.abs(ax) > 0.15) hero.flip = ax < 0;
  return [ax, ay];
}
function drawHero(g, m, dt) {
  const [ax, ay] = hero.aim, foot = m.y + 0.38, moving = m.moving, ph = NOW * 14;
  let name = SEG[hero.seg][0];
  if (moving && hero.seg <= 2) name = 'hero-run';
  if (NOW - hurtAt < 0.3) name = 'hero-hurt';
  const hop = moving ? Math.abs(Math.sin(ph)) * 0.1 : 0, tilt = moving ? Math.sin(ph) * 0.08 : 0;
  let rec = 0;   // the kick of the crossbow
  if (!moving) rec = m.queue > 0 ? 0.5 + 0.5 * Math.sin(NOW * 60) : Math.max(0, 1 - (RULES.every - m.shot) / 0.09);
  const x = m.x - ax * 0.12 * rec, fy = foot - ay * 0.08 * rec, a = m.safe > 0 && !(m.cloak > 0) && Math.floor(m.safe * 12) % 2 ? 0.4 : 1, cy = fy - 0.9;
  shadow(m.x, foot - 0.02, 0.62, 0.24);
  if (m.charge > 0.02) {   // the charge: a ring that closes, bright when a volley is ready
    g.strokeStyle = m.charge >= RULES.chargeMin ? C.gold : 'rgba(255,200,87,.5)'; g.lineWidth = m.charge >= 1 ? 0.17 : 0.09;
    g.beginPath(); g.arc(m.x, cy, 1.15, -Math.PI / 2, -Math.PI / 2 + TAU * m.charge); g.stroke();
  }
  if (S.part2 === 'brace' && m.brace > 0.02) {   // the brace: a gold ring grows outward past the charge ring and goes white
    const q = m.brace, rr = Math.round(255), gg = Math.round(200 + 55 * q), bb = Math.round(87 + 168 * q);
    g.globalAlpha = 0.5 + 0.45 * q; g.strokeStyle = `rgb(${rr},${gg},${bb})`; g.lineWidth = 0.14 + 0.14 * q; disc(g, m.x, cy, 1.3 + 0.9 * q); g.stroke();
    g.globalAlpha = 0.1 * q; g.fillStyle = '#fff'; disc(g, m.x, cy, 1.3 + 0.9 * q); g.fill(); g.globalAlpha = 1;
  }
  if (m.cloak > 0) {   // the soft soles: a light haze round her while she cannot be hit
    const k = Math.min(1, m.cloak / POWER.soleLen);
    g.fillStyle = '#e6f6ff';
    for (let i = 0; i < 6; i++) { const a = NOW * 3 + i * TAU / 6, rr = 0.75 + 0.15 * Math.sin(NOW * 5 + i * 2); g.globalAlpha = 0.28 * k; disc(g, m.x + Math.cos(a) * rr, cy + 0.15 + Math.sin(a) * rr * 0.7, 0.34 + 0.08 * Math.sin(i * 3 + NOW * 6)); g.fill(); }
    g.globalAlpha = 0.14 * k; disc(g, m.x, cy + 0.1, 1.05); g.fill(); g.globalAlpha = 1;
  }
  if (m.over > 0.02) {   // blood: the second charge, a red arc over the gold ring; ripe when it is closed
    g.lineCap = 'round'; g.strokeStyle = 'rgba(40,0,12,.55)'; g.lineWidth = 0.3; g.beginPath(); g.arc(m.x, cy, 1.4, -Math.PI / 2, -Math.PI / 2 + TAU * m.over); g.stroke();
    g.strokeStyle = BLOOD; g.lineWidth = m.over >= 1 ? 0.2 : 0.14; g.stroke();
    if (m.over >= 1) { g.globalAlpha = 0.14 + 0.1 * Math.sin(NOW * 14); g.fillStyle = BLOOD; disc(g, m.x, cy, 1.3); g.fill(); g.globalAlpha = 1; }
  }
  const hot = S.bow === 'spool' ? Math.min(1, (m.spool || 0) / POWER.spoolMax) : 0;
  if (hot > 0.02) {   // the crossbow heats up the more it shoots: a glow at its mouth, steam when it is nearly red
    const gx = m.x + ax * 0.55, gy = cy + 0.1 + ay * 0.3 - 0.15, gr = (0.5 + hot * 0.9) * (1 + Math.sin(NOW * 25) * 0.06);
    g.globalAlpha = 0.25 + hot * 0.65; g.fillStyle = '#ff5a30'; disc(g, gx, gy, gr * 0.55); g.fill();
    g.globalAlpha = hot * 0.9; g.fillStyle = '#ffd45a'; disc(g, gx, gy, gr * 0.28); g.fill(); g.globalAlpha = 1;
    if (dt > 0 && hot > 0.55 && Math.random() < hot * 0.5) add({ k: 'dust', x: gx + (Math.random() - 0.5) * 0.3, y: gy - 0.2, vx: (Math.random() - 0.5) * 0.4, r: 0.12 + Math.random() * 0.1, life: 0.45 });
  }
  spr(g, name, x, fy, 1.8, { flip: hero.flip, hop, tilt, alpha: a, grow: rec > 0.3 ? 1 - rec * 0.03 : null, flash: hot * 0.28, flashC: '#ff3b20' });
}

// ---------- the creatures ----------
const ST = new Map();   // per creature: which way it looks, when it spat last
function foeState(f) { let o = ST.get(f.id); if (!o) ST.set(f.id, o = { flip: false, wait: f.wait, spit: -9, dust: 0 }); return o; }
function born(g, f, foot, H, flip) {   // the creature is still on its way: who will come and where, a ring that closes on the spot
  const st = foeState(f); st.born = Math.max(st.born || 0, f.bornMax || 0, f.born);
  const k = Math.min(1, Math.max(0, 1 - f.born / st.born)), r = f.r, n = SPRITE_OF[f.kind], rise = Math.max(0, (k - 0.75) * 4);
  g.fillStyle = 'rgba(40,8,4,.45)'; g.beginPath(); g.ellipse(f.x, foot, r * 1.35, r * 0.6, 0, 0, TAU); g.fill();
  g.strokeStyle = HOT; g.lineWidth = 0.09; const q = 1 + 1.4 * (1 - k); g.beginPath(); g.ellipse(f.x, foot, r * 1.35 * q, r * 0.6 * q, 0, 0, TAU); g.stroke();
  g.lineWidth = 0.05; g.beginPath(); g.ellipse(f.x, foot, r * 1.35, r * 0.6, 0, 0, TAU); g.stroke();
  if (ready(n)) spr(g, n, f.x, foot, H, { flip, src: tinted(n, '#2a0d0a'), alpha: (0.3 + 0.4 * k) * (1 - rise) });
  if (rise > 0) spr(g, n, f.x, foot, H, { flip, grow: 0.6 + 0.4 * rise, alpha: rise });
}
function shield(g, f, foot) {   // the turtle's shield: an arc of 120 degrees before it, fading and cracking as it wears
  const q = f.guard === undefined ? 1 : f.guard;
  if (q <= 0 || f.daze > 0) return;
  const a = f.a || 0, R = f.r + 0.5, half = Math.PI / 3, cy = foot - 0.35;
  g.save(); g.translate(f.x, cy); g.scale(1, 0.8); g.globalAlpha = 0.45 + 0.55 * q; g.lineCap = 'butt';
  for (const [c, w] of [['#2b261e', 0.34], [q > 0.34 ? '#e8dfc4' : '#d8a878', 0.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, a - half, a + half); g.stroke(); }
  g.strokeStyle = '#2b261e'; g.lineWidth = 0.06; g.beginPath();
  const n = q > 0.75 ? 0 : q > 0.45 ? 2 : 4;
  for (let i = 0; i < n; i++) { const b = a - half + (i + 0.5) * 2 * half / n; g.moveTo(Math.cos(b) * (R - 0.16), Math.sin(b) * (R - 0.16)); g.lineTo(Math.cos(b + 0.09) * R, Math.sin(b + 0.09) * R); g.lineTo(Math.cos(b - 0.02) * (R + 0.16), Math.sin(b - 0.02) * (R + 0.16)); }
  g.stroke(); g.restore();
}
function drawFoe(g, f, dt) {
  const boss = f.kind === 'boss', st = foeState(f), r = f.r, foot = f.y + r * 0.7, H = HEIGHT_OF[f.kind] || 1.4, m = S.me;
  if (!SPRITE_OF[f.kind]) { shadow(f.x, foot, r * 1.4, r * 0.5); g.fillStyle = f.born > 0 ? 'rgba(160,50,40,.4)' : '#a0463a'; disc(g, f.x, f.y, r); g.fill(); return; }   // a kind this picture does not know
  const a = f.act || (f.kind === 'turtle' && f.a !== undefined) ? f.a : Math.atan2(m.y - f.y, m.x - f.x), cs = Math.cos(a);
  if (Math.abs(cs) > 0.2) st.flip = cs < 0;
  if (f.kind === 'clam') { if (f.wait > st.wait + 0.5) st.spit = NOW; st.wait = f.wait; }
  if (f.born > 0) { born(g, f, foot, H, !boss && f.kind !== 'clam' && st.flip); return; }
  let n = SPRITE_OF[f.kind], tilt = 0, hop = 0, sx = 1, sy = 1, lift = 0;
  const two = boss && f.form === 2, Hs = two ? H * 1.08 : H, kw = f.act === 'wind' ? 1 - f.t / f.full : 0;   // the second boss is drawn a little larger, only the picture
  const walking = !f.act && f.kind !== 'clam' && !(boss && f.stuck > 0) && !(f.daze > 0);
  if (walking) { const ph = NOW * (boss ? 6 : 12) + f.id * 1.7; hop = Math.abs(Math.sin(ph)) * (boss ? 0.06 : 0.1); tilt = Math.sin(ph) * (boss ? 0.03 : 0.07); }
  if (f.kind === 'crab') {
    if (f.act === 'wind') { n = 'mushroom-wind'; hop = Math.sin(NOW * 40) * 0.03; if (f.move === 'leap') { const q = kw * kw; sx = 1 + 0.14 * q; sy = 1 - 0.2 * q; } }   // before a leap it crouches
    else if (f.air) { const q = Math.sin(Math.PI * Math.min(1, Math.max(0, 1 - f.fly / MOVES.leap.fly))); lift = 2.2 * q; hop = lift; sx = 1 - 0.08 * q; sy = 1 + 0.1 * q; }   // in the air: an arc, the shadow stays down
  }
  else if (f.kind === 'ray') {
    if (f.act === 'wind') { n = 'boar-wind'; hop = Math.sin(NOW * 40) * 0.03; }
    else if (f.act === 'go') { tilt = (st.flip ? -1 : 1) * 0.2; if (dt > 0 && (st.dust += dt) > 0.05) { st.dust = 0; dust(f.x - Math.cos(f.a) * 0.6, foot - 0.05, 0.2); } }
  } else if (f.kind === 'clam') { if (NOW - st.spit < 0.3) n = 'flower-spit'; }
  else if (f.kind === 'hog') { if (f.act === 'wind') { n = 'hog-wind'; hop = Math.sin(NOW * 40) * 0.025; } }
  else if (f.kind === 'turtle') { if (f.daze > 0) n = 'turtle-stun'; else if (f.act === 'wind') { tilt = (st.flip ? 1 : -1) * 0.12; hop = Math.sin(NOW * 36) * 0.025; } }   // before a blow it rears back
  else if (f.kind === 'owl') { if (f.act === 'wind') { n = 'owl-wind'; hop = 0.12 + Math.sin(NOW * 9) * 0.05; } }
  else if (f.kind === 'bug') {
    if (f.act === 'wind') { n = 'bug-hop'; sx = 1.2; sy = 0.72; hop = 0; tilt = 0; }   // it sits down before the leap
    else if (f.act === 'go') { n = 'bug-hop'; lift = f.air && f.full ? Math.sin(Math.PI * Math.min(1, Math.max(0, f.t / f.full))) * 0.8 : 0.35; hop = lift; }
  }
  else if (f.daze > 0 || f.stuck > 0) n = 'golem-stun';
  else if (f.act) { n = 'golem-ram'; if (f.act === 'wind' && f.move === 'stomp') { lift = 0.75 * Math.min(1, kw * 1.8); hop = lift; } else if (f.act === 'wind' && f.move === 'call') { hop = 0.25 * Math.sin(Math.PI * kw); } }   // a stomp: up on the wind-up, down on the blow
  if (f.shove) {   // thrown: leans back, flashes, leaves a trail of dust
    tilt = Math.sign(f.shove.ux || 1) * 0.35; hop = 0.12;
    if (dt > 0 && (st.dust += dt) > 0.03) { st.dust = 0; dust(f.x - f.shove.ux * 0.4, foot - 0.05, 0.28); }
  }
  if (st.land !== undefined) { const q = (NOW - st.land) / 0.2; if (q >= 1) st.land = undefined; else if (q >= 0) { const w = 0.22 * (1 - q); sx *= 1 + w; sy *= 1 - w; } }   // the squash after a landing
  const air = lift > 0.05 ? Math.min(1, lift / 2.2) : 0;
  shadow(f.x, foot, r * (boss ? 1.8 : 1.4) * (1 - 0.3 * air), r * (boss ? 0.65 : 0.5) * (1 - 0.3 * air));
  const flash = f.flash > 0 ? (boss ? 0.4 : 0.65) : f.shove ? 0.45 : f.ice > 0 ? 0.5 : 0, c = f.flash > 0 || f.shove ? '#fff' : '#cfeeff';
  const o = { flip: !boss && f.kind !== 'clam' && st.flip, hop, tilt, flash, flashC: c };
  if (f.kind === 'bug' && f.act === 'wind' && Math.floor(NOW * 12) % 2) { o.flash = 0.8; o.flashC = '#ffd0a0'; }
  if (sx !== 1 || sy !== 1) { o.sx = sx; o.sy = sy; }
  if (two) o.src = form2(n);
  if (f.daze > 0) { o.halo = '#ffe27a'; o.haloA = 0.5 + 0.25 * Math.sin(NOW * 10); o.haloK = 1.08; o.over = '#ffe27a'; o.overA = 0.1 + 0.06 * Math.sin(NOW * 10); }   // open: a yellow edge and glow, this is the time to strike
  else if (f.armor > 0) { o.halo = '#cdd7e2'; o.haloA = 0.9; o.haloK = 1.1; o.over = '#8796a8'; o.overA = 0.4; }   // plated: steel grey, outlined
  if (f.armor > 0 && f.daze > 0) { o.over = '#8796a8'; o.overA = 0.3; }
  spr(g, n, f.x, foot, Hs, o);
  if (two) {   // embers round the second boss, no new picture: a few points that rise and go out
    for (let i = 0; i < 7; i++) { const q = (NOW * 0.5 + i / 7 + f.id * 0.13) % 1; g.globalAlpha = Math.sin(q * Math.PI) * 0.85; g.fillStyle = i % 2 ? '#ffb040' : '#ff6a22'; disc(g, f.x + Math.sin(i * 2.4 + f.id) * r * 1.25 + Math.sin(NOW * 2 + i) * 0.12, foot - lift - q * Hs * 0.95, 0.05 + 0.04 * (i % 3)); g.fill(); }
    g.globalAlpha = 1;
    if (f.move === 'chain') {   // the rams still to come: three points over its head, put out one by one
      const nn = MOVES.chain.winds.length, y = foot - Hs - 0.95;
      for (let i = 0; i < nn; i++) { const left = i >= (f.chain || 0); g.fillStyle = left ? C.bad : 'rgba(40,20,20,.55)'; g.strokeStyle = left ? '#ffd0c8' : 'rgba(255,255,255,.3)'; g.lineWidth = 0.05; disc(g, f.x + (i - (nn - 1) / 2) * 0.42, y, 0.15); g.fill(); g.stroke(); }
    }
  }
  if (f.stun > 0 || f.daze > 0) for (let i = 0; i < 3; i++) { const a = NOW * 7 + i * TAU / 3, hh = (boss ? Hs : H) * 1; star(g, f.x + Math.cos(a) * r * 0.75, foot - hh - 0.05 + Math.sin(a) * 0.14, boss ? 0.22 : 0.15, '#ffe27a'); }
  if (f.kind === 'turtle') shield(g, f, foot);
  if (f.ice > 0) {   // in ice: a pale floor and three crystals
    g.globalAlpha = 0.4; g.fillStyle = ICE; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(f.x + Math.cos(i * TAU / 6) * r * 1.35, foot - 0.1 + Math.sin(i * TAU / 6) * r * 0.55); g.closePath(); g.fill();
    g.globalAlpha = 0.75; g.strokeStyle = '#fff'; g.lineWidth = 0.04; g.beginPath();
    for (const [dx, hh] of [[-0.7, 0.9], [0, 1.25], [0.7, 0.8]]) { const x = f.x + dx * r, b = foot - 0.05; g.moveTo(x - 0.16, b); g.lineTo(x, b - hh * r * 1.4); g.lineTo(x + 0.16, b); g.closePath(); }
    g.fill(); g.stroke(); g.globalAlpha = 1;
  } else if (f.chill > 0) {   // the chill grows: little ice diamonds over the head, as many as it takes
    const sv = S.own.volley, need = sv && sv.way === 'storm' ? POWER.chillNeed[Math.min(2, sv.step) - 1] : 4;
    for (let i = 0; i < need; i++) { const x = f.x + (i - (need - 1) / 2) * 0.24, y = foot - H - 0.5; g.fillStyle = i < f.chill ? ICE : 'rgba(212,243,255,.25)'; g.beginPath(); g.moveTo(x, y - 0.13); g.lineTo(x + 0.09, y); g.lineTo(x, y + 0.13); g.lineTo(x - 0.09, y); g.closePath(); g.fill(); }
  }
  if (f.fire > 0) { g.fillStyle = FIRE; g.beginPath(); flameShape(f.x + Math.sin(S.t * 13 + f.id) * 0.2, foot - H * 0.55, 0.28, NOW * 12 + f.id); g.fill(); }
  if (f.mark > 0) reticle(g, f.x, foot - H - 0.8, f.mark);
  if (f.kind !== 'bug' && (f.hp < f.max || f.armor > 0)) {
    const w = boss ? 2.2 : 1, y = foot - H - 0.2;
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(f.x - w / 2 - 0.04, y - 0.04, w + 0.08, 0.22); g.fillStyle = C.bad; g.fillRect(f.x - w / 2, y, w * Math.max(0, f.hp / f.max), 0.14);
    if (f.armor > 0 && f.armorMax) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(f.x - w / 2 - 0.04, y - 0.25, w + 0.08, 0.2); g.fillStyle = '#aab6c4'; g.fillRect(f.x - w / 2, y - 0.22, w * Math.min(1, f.armor / f.armorMax), 0.12); }   // the second, grey bar: the armour
  }
}
function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? 0.38 * r : r, a = i * TAU / 8 - Math.PI / 2; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
function flameShape(x, y, r, ph) {   // a tongue of flame with its foot at (x, y); added to the current path
  const g = G, sw = Math.sin(ph) * r * 0.35;
  g.moveTo(x - r, y); g.quadraticCurveTo(x - r * 0.9, y - r * 1.3, x + sw, y - r * 2.6); g.quadraticCurveTo(x + r * 0.9, y - r * 1.2, x + r, y); g.closePath();
}

// ---------- traps of the places and the shots of the creatures ----------
const HOT = '#ff5a2a', ORB = '#38d6c4', SHOT_UP = 0.35;   // SHOT_UP: a shot flies at the height of a body
const SPORE = ['#ffb04a', '#ff7a3a', '#e8e08a'], BASH = SIM.BASH || { r: 2, half: 0.7 }, HOG_FAN = 0.26, HOG_AIM = 12;
const TR = new Map(), WARN = { puff: 0.7, spikes: 0.6, flame: 1 };   // per trap: the state and how long it has been in it
function trapAge(t, dt) {
  let o = TR.get(t.id); if (!o || o.state !== t.state) TR.set(t.id, o = { state: t.state, age: 0 }); else o.age += dt;
  return o.age;
}
const warnK = (t) => Math.min(1, (TR.get(t.id) || { age: 0 }).age / (t.full || WARN[t.kind] || 1));
function dashed(g, alpha) { g.globalAlpha = alpha; g.strokeStyle = HOT; g.lineWidth = 0.07; g.setLineDash([0.28, 0.2]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
function trapGround(g, t) {   // what of a trap lies on the floor: under all the figures
  if (t.state === 'gone' && t.kind !== 'spikes') return;
  const k = warnK(t), beat = 0.5 + 0.5 * Math.sin(NOW * 18);
  if (t.kind === 'puff') {
    disc(g, t.x, t.y, t.r || 1.8);
    if (t.state === 'idle') dashed(g, 0.4);
    else { g.fillStyle = 'rgba(255,90,42,.24)'; g.fill(); g.strokeStyle = HOT; g.lineWidth = 0.1; g.stroke(); if (t.state === 'warn') { g.fillStyle = 'rgba(255,90,42,.36)'; disc(g, t.x, t.y, (t.r || 1.8) * k); g.fill(); } }
  } else if (t.kind === 'spikes') {
    const w = t.w || 2.4, h = t.h || 2.4, n = t.state === 'on' ? 'spikes-on' : 'spikes';
    const jx = t.state === 'warn' ? Math.sin(NOW * 70) * 0.05 : 0, x = t.x - w / 2 + jx, y = t.y - h / 2;
    if (t.state === 'gone') g.globalAlpha = 0.55;
    if (ready(n)) g.drawImage(IMG[n], x, y, w, h); else { g.fillStyle = '#d9b06a'; g.fillRect(x, y, w, h); }
    g.globalAlpha = 1;
    if (t.state === 'warn' || t.state === 'on') {
      if (t.state === 'warn') { g.fillStyle = `rgba(255,60,30,${0.16 + 0.3 * k})`; g.fillRect(x, y, w, h); }   // the steel that is out stays untinted: it must read
      g.strokeStyle = '#2b0d06'; g.lineWidth = 0.24; g.strokeRect(x, y, w, h); g.strokeStyle = HOT; g.lineWidth = t.state === 'on' ? 0.15 : 0.1 + 0.08 * beat; g.strokeRect(x, y, w, h);
    }
  } else if (t.kind === 'flame') {
    const len = t.len || 7, half = t.half || 0.6;
    g.save(); g.translate(t.x, t.y); g.rotate(t.a || 0); g.beginPath(); g.rect(0, -half, len, half * 2);
    if (t.state === 'idle') dashed(g, 0.35);
    else {
      g.fillStyle = 'rgba(255,90,42,.24)'; g.fill(); g.strokeStyle = HOT; g.lineWidth = 0.1; g.stroke();
      if (t.state === 'warn') {   // it smoulders: embers along the strip, the fill grows
        g.fillStyle = 'rgba(255,90,42,.3)'; g.fillRect(0, -half * k, len, half * 2 * k);
        for (let i = 0; i < len * 3; i++) { const q = hash(i, t.id); g.fillStyle = i % 2 ? '#ffd45a' : '#ff8a3c'; disc(g, q * len, (hash(t.id, i) - 0.5) * half * 1.7, 0.05 + 0.06 * Math.abs(Math.sin(NOW * 8 + i))); g.fill(); }
      }
    }
    g.restore();
  }
}
function drawPuff(g, t) {
  const warn = t.state === 'warn', k = warnK(t), n = warn ? 'puff-warn' : 'puff', foot = t.y + 0.4;
  shadow(t.x, foot, 0.75, 0.26);
  spr(g, n, t.x + (warn ? Math.sin(NOW * 60) * 0.04 : 0), foot, 1.15, { grow: warn ? 1 + 0.45 * k : 1 + 0.03 * Math.sin(NOW * 2 + t.id), flash: warn && Math.floor(NOW * 14) % 2 ? 0.35 : 0, flashC: '#ffe27a' });
}
function drawHead(g, t) {
  const foot = t.y + 0.75;
  shadow(t.x, foot, 1.15, 0.42); spr(g, 'flame', t.x, foot, 1.8, { hop: t.state === 'warn' ? Math.abs(Math.sin(NOW * 40)) * 0.04 : 0 });
  if (t.state === 'warn' || t.state === 'on') { g.globalAlpha = t.state === 'on' ? 0.9 : 0.25 + 0.65 * warnK(t); g.drawImage(glowImg(), t.x - 0.7, foot - 1.15, 1.4, 1.2); g.globalAlpha = 1; }
}
function trapOver(g, t) {   // the strike itself: over the figures
  if (t.state !== 'on') return;
  if (t.kind === 'puff') {   // a cloud of hot spores inside the circle
    const R = t.r || 1.8, a = (TR.get(t.id) || { age: 0 }).age, grow = Math.min(1, 0.4 + a * 5);
    for (let i = 0; i < 16; i++) { const q = i * 2.4, d = Math.sqrt(hash(i, t.id)) * R * 0.72 * grow; g.fillStyle = SPORE[i % 3]; g.globalAlpha = 0.6; disc(g, t.x + Math.cos(q) * d, t.y - 0.2 + Math.sin(q) * d * 0.85 + Math.sin(NOW * 6 + i) * 0.08, R * (0.2 + 0.1 * hash(t.id, i)) * grow); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = HOT; g.lineWidth = 0.1; disc(g, t.x, t.y, R); g.stroke();
  } else if (t.kind === 'flame') {
    const len = t.len || 7, half = t.half || 0.6;
    g.save(); g.translate(t.x, t.y); g.rotate(t.a || 0);
    for (const [c, sc, al, ph] of [['#e8401c', 1, 0.82, 0], ['#ff8a2a', 0.72, 0.95, 2], ['#ffe05a', 0.4, 1, 4]]) {
      g.fillStyle = c; g.globalAlpha = al; g.beginPath(); g.moveTo(0.5, -half * sc * 0.5);
      for (let x = 1; x < len; x += 0.5) g.lineTo(x, -half * sc * (0.85 + 0.2 * Math.sin(NOW * 24 - x * 5 + ph)));
      g.quadraticCurveTo(len + 0.25, 0, len - 0.5, half * sc * 0.9);
      for (let x = len - 1; x >= 1; x -= 0.5) g.lineTo(x, half * sc * (0.85 + 0.2 * Math.sin(NOW * 21 - x * 6 + ph)));
      g.lineTo(0.5, half * sc * 0.5); g.closePath(); g.fill();
    }
    g.globalAlpha = 1; g.strokeStyle = HOT; g.lineWidth = 0.09; g.strokeRect(0, -half, len, half * 2); g.restore();
  }
}
function drawShot(g, b) {
  const x = b.x, y = b.y - SHOT_UP, a = b.a || 0, c = Math.cos(a), n = Math.sin(a), own = !!b.rev;
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, b.y + 0.15, 0.24, 0.1, 0, 0, TAU); g.fill();
  const orb = b.kind === 'orb', R = Math.max(0.24, b.r || 0.2), tail = orb ? 0.8 : 1.1;
  g.strokeStyle = own ? C.own : orb ? ORB : HOT;
  for (const [al, w, l] of [[0.35, 0.22, tail], [0.75, 0.1, tail * 0.6]]) { g.globalAlpha = al; g.lineWidth = w; g.beginPath(); g.moveTo(x - c * 0.2, y - n * 0.2); g.lineTo(x - c * l, y - n * l); g.stroke(); }
  g.globalAlpha = 1;
  if (orb) {
    g.globalAlpha = 0.35; g.fillStyle = own ? C.own : ORB; disc(g, x, y, R * 1.6); g.fill(); g.globalAlpha = 1;
    g.fillStyle = own ? C.own : ORB; g.strokeStyle = '#08302c'; g.lineWidth = 0.08; disc(g, x, y, R); g.fill(); g.stroke(); g.fillStyle = '#eafffb'; disc(g, x - R * 0.25, y - R * 0.25, R * 0.4); g.fill();
    return;
  }
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = own ? 'rgba(159,232,255,.5)' : 'rgba(255,90,42,.55)'; g.beginPath(); g.ellipse(0, 0, 0.55, 0.26, 0, 0, TAU); g.fill();
  if (ready('needle')) {
    const w = 0.85, h = w * DIM.needle[1] / DIM.needle[0];
    g.drawImage(IMG.needle, -w / 2, -h / 2, w, h); g.globalAlpha = 0.65; g.drawImage(tinted('needle', own ? C.own : '#ff6a3a'), -w / 2, -h / 2, w, h); g.globalAlpha = 1;
    g.fillStyle = '#fff'; disc(g, -0.12, -0.05, 0.06); g.fill();
  }
  g.restore();
}
function hogAim(g, s, f) {   // the hog's aim: a thin red line that thickens towards the shot, three of them for a fan
  const k = f.full ? Math.min(1, Math.max(0, 1 - f.t / f.full)) : 0.5;
  for (const d of f.fan === 3 ? [-HOG_FAN, 0, HOG_FAN] : [0]) {
    const a = f.a + d, len = d === 0 && f.aimLen ? f.aimLen : dashEnd(s, { x: f.x, y: f.y, r: 0.16, a }, f.aimLen || HOG_AIM);
    const x = f.x + Math.cos(a) * len, y = f.y + Math.sin(a) * len - SHOT_UP;
    g.beginPath(); g.moveTo(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r - SHOT_UP); g.lineTo(x, y);
    g.strokeStyle = 'rgba(40,0,0,.35)'; g.lineWidth = 0.08 + 0.13 * k; g.stroke(); g.strokeStyle = HOT; g.globalAlpha = 0.55 + 0.45 * k; g.lineWidth = 0.04 + 0.11 * k; g.stroke(); g.globalAlpha = 1;
    g.fillStyle = HOT; disc(g, x, y, 0.07 + 0.08 * k); g.fill();
  }
}
function owlThread(g, f) {   // the shaman's thread of light to the one it is shielding
  const o = S.foes.find((q) => q.id === f.to); if (!o) return;
  const ax = f.x + (ST.get(f.id)?.flip ? -0.5 : 0.5), ay = f.y - 1.1, bx = o.x, by = o.y - 0.3, l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l;
  g.beginPath(); for (let i = 0; i <= 14; i++) { const q = i / 14, w = Math.sin(q * 9 - NOW * 14) * 0.14 * Math.sin(Math.PI * q); g.lineTo(ax + (bx - ax) * q + nx * w, ay + (by - ay) * q + ny * w); }
  for (const [c, w, al] of [['#0b4a44', 0.2, 0.55], [ORB, 0.12, 1], ['#eafffb', 0.04, 1]]) { g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = al; g.stroke(); }
  g.globalAlpha = 1; g.strokeStyle = ORB; g.lineWidth = 0.1; g.beginPath(); g.ellipse(o.x, o.y + o.r * 0.6, o.r * 1.5, o.r * 0.75, 0, 0, TAU); g.stroke();
  g.globalAlpha = 0.2; g.fillStyle = ORB; g.fill(); g.globalAlpha = 1;
}

// ---------- the main drawing ----------
export function draw(g, s, box, dt, stick) {
  if (s !== cur) { cur = s; ST.clear(); PET.clear(); TR.clear(); hero.seg = 0; hero.flip = false; hurtAt = -9; }
  if (!PICS.warm) { PICS.warm = 1; for (const id of Object.keys(TINT)) pic(id, TINT[id]); }
  G = g; S = s; DT = dt; NOW = performance.now() / 1000;
  follow(s, box, dt, false);
  let shx = 0, shy = 0;   // the push of the camera: the floor and everything on it shift together
  if (KICK > 0.004) { shx = Math.sin(NOW * 83) * KICK; shy = Math.cos(NOW * 71) * KICK; KICK *= Math.exp(-dt * 9); } else KICK = 0;
  const top0 = cam.top, left0 = cam.left; cam.top += shy; cam.left += shx;
  const bl = s.own.shot; BK = bl && bl.way === 'blood' ? Math.max(0, Math.min(1, (RULES.hearts - s.me.hp) / (RULES.hearts - 1))) : 0;
  const vh = box.h / box.k, y0 = cam.top - 3, y1 = cam.top + vh + 4, x0 = cam.left - 3, x1 = cam.left + box.w / box.k + 3, parts = s.parts, m = s.me;
  const seen = (y, r = 0, x = null) => y + r >= y0 && y - r <= y1 && (x === null || (x + r >= x0 && x - r <= x1));
  floor(g, s, box);
  g.save();
  g.translate(box.x - cam.left * box.k, -cam.top * box.k); g.scale(box.k, box.k); g.lineCap = g.lineJoin = 'round';
  const end = floorEnd(s);
  // fire on the ground, one path for all: burning ground (scorch, traps) is a big flame on a scorch mark; the hero's own trail is only small embers, so the floor under the creatures stays clear
  if (s.puffs.length) {
    const lit = s.puffs.filter((p) => p.src !== 'run'), trail = s.puffs.filter((p) => p.src === 'run');
    if (lit.length) {
      g.fillStyle = 'rgba(30,10,0,.35)'; g.beginPath(); for (const p of lit) g.ellipse(p.x, p.y + 0.3, p.r * 1.1, p.r * 0.5, 0, 0, TAU), g.closePath(); g.fill();
      for (const [col, sc, ph] of [[FIRE, 1, 0], ['#ffd45a', 0.55, 1]]) {
        g.fillStyle = col; g.beginPath();
        for (const p of lit) { const k = 1 - p.t / p.life, r = p.r * (0.35 + 0.35 * k) * sc; for (let i = -1; i <= 1; i++) flameShape(p.x + i * p.r * 0.5, p.y + 0.3 + Math.abs(i) * 0.1, r, NOW * 11 + p.x * 3 + i * 2 + ph); }
        g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1;
      }
    }
    if (trail.length) {
      for (const [col, sc] of [['#ff7a2a', 1], ['#ffd45a', 0.5]]) {
        g.fillStyle = col; g.beginPath();
        for (const p of trail) { const k = 1 - p.t / p.life; flameShape(p.x, p.y + 0.3, p.r * (0.3 + 0.3 * k) * sc, NOW * 11 + p.x * 3); }
        g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1;
      }
    }
  }
  const traps = s.traps || [];
  for (const t of traps) { trapAge(t, dt); if (seen(t.y, 9, null)) trapGround(g, t); }
  for (const e of fx) if (GROUND[e.k]) paint(g, e, 0);
  if (s.snare) drawSnare(g, s.snare);
  for (const r of s.echoRays) drawSnare(g, r, true);
  // everything that stands: a list ordered by the feet
  L.length = 0; pn = 0; FIG.length = 0; fn_ = 0;
  fig(m.x, m.y + 0.38, 1.1, 1.8);
  for (const f of s.foes) if (seen(f.y, 3, f.x)) fig(f.x, f.y + f.r * 0.7, f.kind === 'boss' ? 3 : 1.4, HEIGHT_OF[f.kind] || 1.4);
  for (const p of parts) {
    const pl = place(p.i);
    for (const o of p.rocks) if (seen(o.y, o.r + 1.5, o.x)) for (const q of propsOf(o, pl)) put(q.foot, drawProp, q);
    for (const w of [p.gate, p.back]) {
      if (!seen(w.y, 2) || (w === p.back && p.back.ops.length)) continue;
      const gt = gateOf(w), up = parts.find((o) => o.i === p.i + 1), sealed = w === p.gate ? up && up.back.sealed : true, shutAll = w === p.gate ? !p.gate.open || sealed : true;
      for (const q of gt.posts) put(q.foot, drawProp, q);
      for (const d of gt.doors) put(d.foot, drawDoor, d, shutAll || (w.chosen != null && d.i !== w.chosen));
    }
    if (p.gate.open && !parts.some((o) => o.i === p.i + 1 && o.back.sealed)) p.gate.ops.forEach((o, i) => { if (o.sign && (p.gate.chosen == null || i === p.gate.chosen) && seen(p.gate.y - 2.4, 2)) put(p.gate.y - 2.2, drawSign, o, p.gate.y - 3.8); });
  }
  const j0 = Math.floor(y0 / 1.9) - 1, j1 = Math.ceil(Math.min(y1, end) / 1.9);
  for (let j = j0; j <= j1; j++) for (let side = 0; side < 2; side++) {
    if (side ? x1 < W - 1.5 : x0 > 1.5) continue;   // that edge is out of the frame
    const yy = j * 1.9 + 1.1; if (yy > end + 0.5) continue;
    const e = edgeProps(j, side, placeAt(parts, yy)); put(e.foot - 3, drawBack, e.back); put(e.foot, drawProp, e);
  }
  if (s.prize && seen(s.prize.y, 2)) put(s.prize.y + 0.8, drawGlowChest, s.prize);
  for (const k of s.gins) put(k.y - 0.2, drawGin, k);
  for (const t of traps) { if (t.kind === 'puff' && t.state !== 'gone' && t.state !== 'on' && seen(t.y, 3, t.x)) put(t.y + 0.4, drawPuff, t); if (t.kind === 'flame' && seen(t.y, 3, t.x)) put(t.y + 0.75, drawHead, t); }
  for (const b of s.bombs) put(b.y + 0.3, drawBomb, b);
  for (const f of s.foes) if (seen(f.y, 3, f.x)) put(f.y + f.r * 0.7, drawFoe, f, dt);
  for (const o of s.pets) put(o.y + 0.5, drawPet, o);
  for (const w of s.twins) put(w.y + 0.38, drawTwin, w);
  if (dt > 0 && m.moving && (hero.dust += dt) > 0.11) { hero.dust = 0; dust(m.x - m.dx * 0.2, m.y + 0.35, 0.16); }
  hero.aim = look(m, s);
  put(m.y + 0.38, drawHero, m, dt);
  for (const b of s.bolts) put(b.y + 0.45, drawBolt, b);
  L.sort((p, q) => p.y - q.y);
  for (const o of L) o.fn(g, o.a, o.b, o.c);
  g.globalAlpha = 1;
  for (const e of fx) if (!GROUND[e.k]) paint(g, e, dt);
  for (const e of fx) if (GROUND[e.k]) e.t += dt;
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t >= fx[i].life) fx.splice(i, 1);
  // the attacks, last: the same red sectors and lanes, circles on the ground, and what falls into them
  for (const t of traps) if (seen(t.y, 9, null)) trapOver(g, t);
  for (const f of s.foes) {
    if (f.born > 0) continue;
    if (f.kind === 'hog') { if (f.act === 'wind') hogAim(g, s, f); continue; }
    if (f.kind === 'owl') { if (f.act === 'wind') owlThread(g, f); continue; }
    if (f.kind === 'bug') { if (f.act === 'wind') { g.save(); g.translate(f.x, f.y); g.rotate(f.a); lane(g, dashEnd(s, f, 1.8), 0.22, f.full ? 1 - f.t / f.full : 0); g.restore(); } continue; }
    if (f.kind === 'clam' && f.cast) for (const c of f.cast) { g.globalAlpha = 0.45; g.strokeStyle = C.bad; g.lineWidth = 0.08; g.setLineDash([0.2, 0.14]); disc(g, c.x, c.y, MOVES.trail.r); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }   // the flower's circles still to come, faint: they read in order
    if (f.move === 'leap' && (f.act === 'wind' || f.air)) {   // the mushroom's leap: the circle where it will land, growing; in the air it is full and beats
      circle(g, f.tx, f.ty, MOVES.leap.r, f.air ? 1 : 1 - f.t / f.full);
      if (f.air) { g.globalAlpha = 0.5 + 0.5 * Math.sin(NOW * 30); g.strokeStyle = '#fff'; g.lineWidth = 0.05; disc(g, f.tx, f.ty, MOVES.leap.r * 0.92); g.stroke(); g.globalAlpha = 1; }
      continue;
    }
    if (f.kind === 'boss' && f.move === 'chain' && f.pause > 0 && !f.act) {   // between two rams: the next lane is already there, pale, aimed at her
      const o = { x: f.x, y: f.y, r: f.r, a: Math.atan2(m.y - f.y, m.x - f.x) };
      g.save(); g.translate(f.x, f.y); g.rotate(o.a); lane(g, dashEnd(s, o, 99), 0.85, 0); g.restore();
      continue;
    }
    if (f.act !== 'wind') continue;
    const k = 1 - f.t / f.full;
    g.save(); g.translate(f.x, f.y); g.rotate(f.a);
    if (f.kind === 'crab' || f.kind === 'turtle') {
      const sec = f.kind === 'crab' ? SECTOR : BASH, shape = (r) => { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -sec.half, sec.half); g.closePath(); };
      g.fillStyle = 'rgba(255,90,74,.22)'; shape(sec.r); g.fill(); g.strokeStyle = C.bad; g.lineWidth = 0.09; g.stroke();
      g.fillStyle = 'rgba(255,90,74,.45)'; shape(sec.r * k); g.fill();
    } else if (f.kind === 'ray' || f.kind === 'boss' || f.kind === 'clam') {
      if (f.kind === 'boss' && f.move && f.move !== 'ram' && f.move !== 'chain') { g.restore(); continue; }   // the other moves of the boss have their own marks (circles, strips)
      lane(g, dashEnd(s, f, f.kind === 'ray' ? 7.5 : 99), f.kind === 'ray' ? 0.45 : 0.85, k);
    }
    g.restore();
  }
  const boss = s.part.kind === 'boss';
  for (const z of s.zones) circle(g, z.x, z.y, z.r, z.t / z.full, z.rev);
  if (s.bubble) circle(g, s.bubble.x, s.bubble.y, RULES.bubbleR, s.bubble.t / RULES.bubble);
  for (const c of s.cracks) {   // the strips of the second boss: the same red lane, filling along its length
    const l = Math.hypot(c.ex - c.x, c.ey - c.y); g.save(); g.translate(c.x, c.y); g.rotate(c.a); lane(g, l, c.half, Math.min(1, c.t / c.full)); g.restore();
  }
  for (const z of s.zones) if (z.by !== 'stomp') fall(g, boss || z.by === 'rocks' ? 'boulder' : 'spit', z.x, z.y, z.r, Math.min(1, z.t / z.full));   // a stomp comes from the golem's foot, nothing falls
  if (s.bubble) fall(g, 'boulder', s.bubble.x, s.bubble.y, RULES.bubbleR, Math.min(1, s.bubble.t / RULES.bubble));
  for (const b of s.shots || []) drawShot(g, b);
  g.restore();
  cam.top = top0; cam.left = left0;
  pointers(g, s, box, NOW);
  if (stick) {
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = stick.r * 0.06; disc(g, stick.x, stick.y, stick.r); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.5)'; disc(g, stick.x + stick.dx * stick.r * 0.6, stick.y + stick.dy * stick.r * 0.6, stick.r * 0.42); g.fill();
  }
}
function lane(g, l, half, k) {   // a strip from the origin along x: pale fill, red edge, a stronger fill growing to the blow
  g.fillStyle = 'rgba(255,90,74,.2)'; g.fillRect(0, -half, l, half * 2); g.strokeStyle = C.bad; g.lineWidth = 0.09; g.strokeRect(0, -half, l, half * 2);
  if (k > 0) { g.fillStyle = 'rgba(255,90,74,.4)'; g.fillRect(0, -half, l * k, half * 2); }
}
function circle(g, x, y, r, k, rev) {   // rev: turned by the push, it is the hero's now, not red
  g.fillStyle = rev ? 'rgba(159,232,255,.2)' : 'rgba(255,90,74,.2)'; disc(g, x, y, r); g.fill(); g.strokeStyle = rev ? C.own : C.bad; g.lineWidth = 0.09; g.stroke();
  g.fillStyle = rev ? 'rgba(159,232,255,.42)' : 'rgba(255,90,74,.42)'; disc(g, x, y, r * Math.min(1, k)); g.fill();
}
function fall(g, n, x, y, r, k) {   // a drop or a stone falls from above; the shadow on the ground grows as it comes
  g.globalAlpha = 0.15 + 0.35 * k; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y + 0.1, r * (0.2 + 0.5 * k), r * (0.1 + 0.25 * k), 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  const off = 7 * (1 - k) * (1 - k), sz = n === 'boulder' ? 1.0 + r * 0.3 : 1.3;
  if (!ready(n)) return;
  g.save(); g.translate(x, y - off - 0.4); if (n === 'spit') g.rotate(Math.PI / 2); else g.rotate(k * 5);
  const w = sz, h = sz * DIM[n][1] / DIM[n][0]; g.drawImage(IMG[n], -w / 2, -h / 2, w, h); g.restore();
}
function paint(g, e, dt) {
  e.t += dt;
  const k = Math.min(1, e.t / e.life);
  g.globalAlpha = 1 - k * k;
  if (e.k === 'dot') { e.x += e.vx * dt; e.y += e.vy * dt; g.fillStyle = e.c; disc(g, e.x, e.y, e.r * (1 - k * 0.5)); g.fill(); }
  else if (e.k === 'dust') { e.x += e.vx * dt; g.globalAlpha = 0.55 * (1 - k); g.fillStyle = '#e9dcc0'; disc(g, e.x, e.y - k * 0.35, e.r * (0.7 + k)); g.fill(); }
  else if (e.k === 'ring') { g.strokeStyle = e.c; g.lineWidth = 0.16 * (1 - k) + 0.02; disc(g, e.x, e.y, e.r * (0.6 + 0.4 * k)); g.stroke(); }
  else if (e.k === 'blast') { g.globalAlpha *= 0.5; g.fillStyle = e.c; disc(g, e.x, e.y, e.r * (0.45 + 0.55 * Math.sqrt(k))); g.fill(); }
  else if (e.k === 'star') { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = (i % 2 ? 0.35 : 1) * e.r * (0.6 + 0.4 * k), a = i * TAU / 8; g.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r); } g.closePath(); g.fill(); }
  else if (e.k === 'corpse') {   // flattens and flies apart, no blood
    const q = Math.min(1, k * 2.2);
    g.globalAlpha = 1 - Math.max(0, k - 0.4) / 0.6;
    if (e.n) spr(g, e.n, e.x, e.foot, e.h, { flip: e.flip, grow: 1 - 0.8 * q, alpha: g.globalAlpha, flash: 0.6 * (1 - q), flashC: '#fff' });
  } else if (e.k === 'chest') { g.globalAlpha = 1 - k * k; spr(g, 'chest-open', e.x, e.y + 0.62 - k * 0.6, 1.5 * (1 + k * 0.3), { alpha: 1 - k * k }); }
  else if (e.k === 'zap') {
    const dx = e.x - e.ax, dy = e.y - e.ay;
    for (const [c, w] of e.own ? [[BLOOD, 0.5], [STORM, 0.26], ['#fff', 0.09]] : [[STORM, 0.2], ['#fff', 0.07]]) { g.strokeStyle = c; g.lineWidth = w * (1 - k * 0.6); g.beginPath(); g.moveTo(e.ax, e.ay); e.j.forEach((j, i) => { const q = (i + 1) / 3; g.lineTo(e.ax + dx * q - dy * j * 0.3, e.ay + dy * q + dx * j * 0.3); }); g.lineTo(e.x, e.y); g.stroke(); }
  } else if (e.k === 'snap') { g.strokeStyle = '#fff'; g.lineWidth = 0.14; g.beginPath(); g.arc(e.x, e.y, SECTOR.r * 0.9, e.a - SECTOR.half, e.a + SECTOR.half); g.stroke(); }
  else if (e.k === 'crack') {   // lies on the floor: dark edge, orange glow, a pale core
    const dx = e.ex - e.x, dy = e.ey - e.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, n = e.j.length;
    g.lineCap = g.lineJoin = 'round';
    for (const [c, w, al] of [['#1c0c06', 1.1, 0.8], ['#ff7a24', 0.62, 0.9], ['#ffe9a8', 0.2, 1]]) {
      g.globalAlpha = al * (1 - k * k); g.strokeStyle = c; g.lineWidth = e.half * w * (1 - k * 0.7) + 0.02; g.beginPath(); g.moveTo(e.x, e.y);
      for (let i = 1; i < n; i++) { const q = i / (n - 1), j = e.j[i] * e.half * 0.9 * (i === n - 1 ? 0 : 1); g.lineTo(e.x + dx * q + nx * j, e.y + dy * q + ny * j); }
      g.stroke();
    }
  }
  else if (e.k === 'chunk') { e.x += e.vx * dt; e.y += e.vy * dt; e.vz -= 16 * dt; e.z = Math.max(0, e.z + e.vz * dt); if (e.z <= 0) e.vz = 0; e.a += dt * 8; spr(g, e.n, e.x, e.y - e.z, e.s, { tilt: e.a, alpha: 1 - k * k }); }
  else if (e.k === 'heartfly') { g.fillStyle = k < 0.45 ? BLOOD : '#8d8088'; g.globalAlpha = 1 - k * k; heart(g, e.x + Math.sin(k * 10) * 0.18, e.y - k * 1.5, 0.5 * (1 - k * 0.35)); }
  else if (e.k === 'heartto') { const q = k * k * (3 - 2 * k), m = cur ? cur.me : e; g.globalAlpha = k < 0.85 ? 1 : (1 - k) / 0.15; g.fillStyle = '#ff7a8c'; heart(g, e.x + (m.x - e.x) * q, e.y + (m.y - 1.1 - e.y) * q - Math.sin(k * Math.PI) * 0.6, 0.4); }
  else if (e.k === 'shard') { e.x += e.vx * dt; e.y += e.vy * dt; e.a += dt * 9; g.fillStyle = ICE; g.strokeStyle = '#fff'; g.lineWidth = 0.04; g.beginPath(); for (let i = 0; i < 3; i++) { const a = e.a + i * TAU / 3, q = i ? 0.45 : 1.4; g.lineTo(e.x + Math.cos(a) * e.r * q, e.y + Math.sin(a) * e.r * q); } g.closePath(); g.fill(); g.stroke(); }
  else if (e.k === 'wave') {   // a low wave on the ground: two flat rings spreading out
    const q = 1 - (1 - k) * (1 - k);
    g.globalAlpha = (1 - k) * 0.28; g.fillStyle = PART_BROWN; g.beginPath(); g.ellipse(e.x, e.y, e.r * q, e.r * q * 0.42, 0, 0, TAU); g.fill();
    for (const [r, w, al] of [[1, 0.26, 0.95], [0.72, 0.12, 0.6]]) { g.globalAlpha = (1 - k) * al; g.strokeStyle = r < 1 ? '#fff' : PART_BROWN; g.lineWidth = w * (1 - k) + 0.03; g.beginPath(); g.ellipse(e.x, e.y, e.r * q * r, e.r * q * r * 0.42, 0, 0, TAU); g.stroke(); }
  }
  else if (e.k === 'sliver') {   // a thin long rhombus that spins: nothing like a bolt (straight, gold) or an ice triangle
    e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 1 - dt * 2; e.vy *= 1 - dt * 2; e.a += dt * 14; g.globalAlpha = 1 - k * k; g.fillStyle = PART_AMBER; g.strokeStyle = '#fff2d0'; g.lineWidth = 0.035;
    const c = Math.cos(e.a), n = Math.sin(e.a); g.beginPath(); g.moveTo(e.x + c * e.r * 1.5, e.y + n * e.r * 1.5); g.lineTo(e.x - n * e.r * 0.22, e.y + c * e.r * 0.22); g.lineTo(e.x - c * e.r * 1.1, e.y - n * e.r * 1.1); g.lineTo(e.x + n * e.r * 0.22, e.y - c * e.r * 0.22); g.closePath(); g.fill(); g.stroke();
  }
  else if (e.k === 'push' && e.copy) {   // the echo's ring: thin, violet, two lines
    const q = 1 - (1 - k) * (1 - k); g.strokeStyle = ECHO; g.lineWidth = 0.13 * (1 - k) + 0.03; disc(g, e.x, e.y, e.r * q); g.stroke();
    g.globalAlpha = (1 - k) * 0.5; g.lineWidth = 0.05; disc(g, e.x, e.y, e.r * q * 0.86); g.stroke();
  }
  else if (e.k === 'push') {
    const q = 1 - (1 - k) * (1 - k);
    g.globalAlpha = (1 - k) * 0.4; g.fillStyle = C.own; disc(g, e.x, e.y, e.r * q); g.fill();
    g.globalAlpha = (1 - k) * 0.5; g.strokeStyle = '#0a3550'; g.lineWidth = 0.5 * (1 - k) + 0.08; disc(g, e.x, e.y, e.r * q); g.stroke();
    g.globalAlpha = 1 - k; g.strokeStyle = C.own; g.lineWidth = 0.36 * (1 - k) + 0.05; disc(g, e.x, e.y, e.r * q); g.stroke();
    g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = '#fff'; g.lineWidth = 0.09; disc(g, e.x, e.y, e.r * q * 0.78); g.stroke();
  }
  else if (e.k === 'slash') {   // a stroke from top left to bottom right, drawn quickly, then it fades
    const a = [e.x - 1.1, e.y - 0.9], d = [2.2, 1.5], head = Math.min(1, k * 4), tail = Math.max(0, (k - 0.2) * 1.25);
    g.lineCap = 'round'; g.globalAlpha = 1 - k;
    for (const [c, w] of [[e.c || TINT.hunt, 0.55], ['#fff', 0.17]]) { g.strokeStyle = c; g.lineWidth = w * (1 - k * 0.5); g.beginPath(); g.moveTo(a[0] + d[0] * tail, a[1] + d[1] * tail); g.lineTo(a[0] + d[0] * head, a[1] + d[1] * head); g.stroke(); }
  }
  else if (e.k === 'spark') {   // a four-point glint
    const r = e.r * (1 - k * 0.5); g.fillStyle = e.c; g.beginPath();
    for (let i = 0; i < 8; i++) { const q = i % 2 ? 0.2 * r : r, a = i * TAU / 8; g.lineTo(e.x + Math.cos(a) * q, e.y + Math.sin(a) * q); }
    g.closePath(); g.fill(); g.fillStyle = '#fff'; disc(g, e.x, e.y, r * 0.2); g.fill();
  }
  else if (e.k === 'jaws') {   // a gin shutting: two toothed jaws come together over a flash
    const q = Math.min(1, k * 3.5), open = 1 - q * q; jaws(g, e.x, e.y, open); g.globalAlpha = (1 - k) * 0.5; g.fillStyle = TINT.trap; disc(g, e.x, e.y - 0.1, 0.9 * (0.5 + k)); g.fill();
  }
  else if (e.k === 'wire') {
    g.lineCap = 'round'; g.strokeStyle = '#c8a2ff'; g.globalAlpha = 0.6 * (1 - k); g.lineWidth = 1.0 * (1 - k) + 0.15; g.beginPath(); g.moveTo(e.ax, e.ay); g.lineTo(e.bx, e.by); g.stroke();
    g.strokeStyle = '#fff'; g.globalAlpha = 1 - k; g.lineWidth = 0.16 * (1 - k) + 0.03; g.stroke();
  }
  else if (e.k === 'fan') {
    g.fillStyle = '#ffb070'; g.globalAlpha = 0.55 * (1 - k); g.beginPath(); g.moveTo(e.x, e.y); g.arc(e.x, e.y, 1.7 * (0.5 + k), e.a - POWER.shotFan / 2, e.a + POWER.shotFan / 2); g.closePath(); g.fill();
  }

  else if (e.k === 'num') { g.fillStyle = e.c; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.1; g.font = `800 ${e.big ? 0.62 : 0.4}px system-ui, sans-serif`; g.textAlign = 'center'; g.strokeText(e.s, e.x, e.y - k * 0.7); g.fillText(e.s, e.x, e.y - k * 0.7); }
  g.globalAlpha = 1;
}

// ---------- signs of the fork: a board with the picture and the name ----------
function heart(g, x, y, r) {
  g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.1, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.8, y - r * 1.1, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); g.fill();
}
function drawSign(g, o, y) {   // what the next part gives, large enough to read from a phone
  const sg = o.sign, x = o.x, bob = Math.sin(NOW * 2.2 + x) * 0.05, w = 2.9, h = w * DIM.board[1] / DIM.board[0], foot = y + 1.6 + bob;
  let c = C.gold, name = '';
  if (sg.k === 'card') { c = TINT[sg.way]; name = t(sg.way === 'breath' ? 'breath' : 'a.' + sg.way); }
  else if (sg.k === 'danger') { c = C.bad; name = t('sign.danger'); }
  else if (sg.k === 'spring') { c = '#ff7a5c'; name = '+2'; }
  else { c = C.bad; name = t('sign.boss'); }
  shadow(x, foot, 0.9, 0.3);
  spr(g, 'board', x, foot, h, null);
  const cx = x - w / 2 + 0.46 * w, cy = foot - h + 0.51 * h;   // the round plate of the board
  g.fillStyle = c; g.textAlign = 'center';
  if (sg.k === 'card') { const im = pic(sg.way, c); if (im.complete) g.drawImage(im, cx - 0.55, cy - 0.55, 1.1, 1.1); }
  else if (sg.k === 'danger') { g.font = '900 1.25px system-ui, sans-serif'; g.fillText('!', cx, cy + 0.42); }
  else if (sg.k === 'spring') { heart(g, cx - 0.3, cy, 0.3); heart(g, cx + 0.3, cy, 0.3); }
  else if (ready('golem')) { g.drawImage(IMG.golem, 185, 10, 170, 165, cx - 0.55, cy - 0.55, 1.1, 1.07); }
  g.font = `800 ${sg.k === 'spring' ? 0.75 : 0.5}px system-ui, sans-serif`; g.lineWidth = 0.16; g.strokeStyle = '#2a1608'; g.fillStyle = '#fff';
  g.strokeText(name, x, foot - 0.25, w); g.fillText(name, x, foot - 0.25, w);
}

// ---------- arrows at the edge of the screen: the prize, then the gates, and the creatures that are awake out of sight ----------
function pointers(g, s, box, now) {
  const top = box.top, bot = box.h - box.bot, d = box.dpr || 1, at = (x, y) => [box.x + (x - cam.left) * box.k, (y - cam.top) * box.k];
  const one = (x, y, c, size) => {
    const [sx, sy] = at(x, y), inY = sy >= top && sy <= bot, inX = sx >= 0 && sx <= box.w;
    if (inY && inX) return;
    const m = size * 2, up = sy < top, side = inY || (sy >= top && sy <= bot) ? (sx < 0 ? -1 : 1) : 0;
    // sideways: at the edge, below the row of cards (and the pause button above it), above the push button on the right
    let px, py, rot = 0;
    if (!inY) { px = Math.max(m, Math.min(box.w - m, sx)); if (!up) px = Math.min(px, box.w - 96 * d - size); py = up ? top + size : bot - size; rot = up ? 0 : Math.PI; }
    else {
      const lo = top + 42 * d + size, hi = bot - size - (side > 0 ? 104 * d : 0);
      px = side < 0 ? m : box.w - m; rot = side < 0 ? -Math.PI / 2 : Math.PI / 2;
      if (side > 0 && hi < lo) { px = box.w - 96 * d - size - m; py = Math.max(lo, Math.min(bot - size, sy)); }   // a low screen: no room between the row of cards and the push button, so the arrow stands left of the button
      else py = Math.max(lo, Math.min(hi, sy));
    }
    const bob = Math.sin(now * 6) * size * 0.2;
    g.save(); g.translate(px + (inY ? -side * bob : 0), py + (inY ? 0 : up ? -bob : bob)); g.rotate(rot);
    g.fillStyle = c; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = size * 0.2; g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.9, size * 0.7); g.lineTo(0, size * 0.25); g.lineTo(-size * 0.9, size * 0.7); g.closePath(); g.stroke(); g.fill();
    g.restore();
  };
  const u = box.k;
  if (s.prize) one(s.prize.x, s.prize.y, C.gold, u * 0.7);
  else if (s.fork) { const o = s.fork.reduce((a, b) => (Math.abs(b.x - s.me.x) < Math.abs(a.x - s.me.x) ? b : a)); one(o.x, s.part.top, '#fff4c8', u * 0.7); }
  let n = 0;
  for (const f of s.foes) if (!f.sleep && f.born <= 0 && n < 6) { one(f.x, f.y, C.bad, u * 0.32); n++; }
}
