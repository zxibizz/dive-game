// The traps of the places: the puffball of the forest, the spike plate of the ruins, the flame head of the dungeon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, KINDS, TRAPS, W, create, choose, step, hit, mesh, targets, clear, danger, footing } from '../public/sim.js';

const dt = 1 / 60;
function field(part = 0) {   // an open field, the hero at (8, 0), no creatures, no waves to come, no traps of its own
  const g = create(1, part); choose(g, 0);
  g.rocks = []; g.lo = -40; g.hi = 40; g.foes = []; g.traps = []; g.part.waves = []; g.events.length = 0; g.me.x = 8; g.me.y = 0; g.me.shot = 1e9; g.me.hp = g.max = 50;
  return g;
}
function add(g, kind, x, y, extra = {}) {   // a creature that stands where it is put
  const f = { id: ++g.id, kind, grp: 0, hp: 500, max: 500, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: KINDS[kind].r, x, y, born: 0, bornMax: 0.9, halt: 0, act: '', t: 0, wait: 99, stun: 999, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, daze: 0, armor: 0, armorMax: 0, move: '', ...extra };
  g.foes.push(f);
  return f;
}
const idle = (g) => add(g, 'crab', 1, -30);   // one far off, so that the part is not cleared
function trap(g, kind, x, y, extra = {}) {
  const T = TRAPS[kind], t = { id: ++g.id, i: g.part.i, kind, x, y, state: 'idle', t: 0, full: 0, rest: 0, ...(kind === 'puff' ? { r: T.r } : kind === 'spikes' ? { w: T.w, h: T.h } : { r: T.r, a: 0, len: T.len, half: T.half, next: 0.5 }), ...extra };
  g.traps.push(t);
  return t;
}
const run = (g, sec, dx = 0, dy = 0, each) => { const ev = []; for (let i = 0; i < Math.round(sec / dt); i++) { step(g, dx, dy, dt); if (each) each(); ev.push(...g.events.map((e) => ({ ...e, at: g.t }))); g.events.length = 0; } return ev; };
const of = (ev, k) => ev.filter((e) => e.k === k);
const shown = (ev, warn) => {   // every strike came after its warning, not sooner than the warning lasts
  const go = of(ev, 'trapgo');
  assert.ok(go.length > 0, 'it struck');
  for (const e of go) { const w = of(ev, 'trapwarn').filter((o) => o.id === e.id && o.at < e.at).pop(); assert.ok(w && e.at - w.at >= warn - 1e-6, `${e.at - (w && w.at)}`); }
};

test('puffball: a touch, 0.7 s of warning, then a burst that takes a heart and wounds, once', () => {
  const g = field(), t = trap(g, 'puff', 8.5, 0), f = add(g, 'crab', 9.8, 0), far = add(g, 'crab', 12, 0);
  const early = run(g, TRAPS.puff.warn - 2 * dt);
  assert.equal(t.state, 'warn'); assert.equal(g.me.hp, 50); assert.equal(f.hp, 500); assert.equal(of(early, 'trapgo').length, 0);
  const ev = [...early, ...run(g, 1.5)];
  shown(ev, TRAPS.puff.warn);
  assert.equal(g.me.hp, 49); assert.equal(g.log.hurts.puff, 1); assert.equal(f.hp, 500 - TRAPS.puff.dmg * g.part.hp); assert.equal(far.hp, 500);
  assert.equal(t.state, 'gone'); assert.equal(of(ev, 'trapgo').length, 1);
});
test('puffball: a creature sets it off, so does a bolt (which flies on) and a blast; the next one catches from it; it is not aimed at', () => {
  const g = field(); idle(g); g.me.x = 2;
  const t = trap(g, 'puff', 10, 0); add(g, 'crab', 10.2, 0); run(g, dt); assert.equal(t.state, 'warn');
  const b = field(); idle(b); b.me.x = 3; b.me.shot = 0;
  const p = trap(b, 'puff', 5.5, 0), q = trap(b, 'puff', 5.5 + TRAPS.puff.r, 0), mark = add(b, 'crab', 9.5, 0, { hp: 500 });
  assert.deepEqual(targets(b).map((f) => f.id), [mark.id], 'only creatures');
  const ev = run(b, 0.6);
  assert.equal(p.state, 'warn'); assert.ok(mark.hp < 500, 'the bolt went through');
  b.me.shot = 1e9; ev.push(...run(b, 1.6));
  assert.ok(of(ev, 'trapwarn').some((e) => e.id === q.id)); assert.equal(q.state, 'gone');
  const k = field(); idle(k); k.me.x = 2;
  const s = trap(k, 'puff', 10, 0); k.zones.push({ x: 10.5, y: 0, r: 1, t: 0, full: 0.01, by: 'clam' }); run(k, 2 * dt); assert.equal(s.state, 'warn');
});
test('spikes: a step, 0.6 s of warning, 0.9 s out: a heart and one wound for each, then 1.2 s of rest', () => {
  const g = field(5); idle(g);
  const t = trap(g, 'spikes', 8, 0), f = add(g, 'crab', 8.9, 0.9);
  const early = run(g, TRAPS.spikes.warn - 2 * dt);
  assert.equal(t.state, 'warn'); assert.equal(g.me.hp, 50); assert.equal(f.hp, 500);
  const ev = [...early, ...run(g, TRAPS.spikes.on + 4 * dt, 0, 0, () => { g.me.safe = 0; g.me.knock = null; g.me.x = 8; g.me.y = 0; })];
  shown(ev, TRAPS.spikes.warn);
  assert.equal(g.log.hurts.spikes, 1, 'once, safe or not'); assert.equal(f.hp, 500 - TRAPS.spikes.dmg * g.part.hp);
  assert.equal(t.state, 'idle');
  const rest = run(g, TRAPS.spikes.rest - 6 * dt); assert.equal(of(rest, 'trapwarn').length, 0);
  assert.equal(of(run(g, 0.3), 'trapwarn').length, 1);
});
test('spikes: a creature in the air does not set them off; one outside the plate is let be', () => {
  const g = field(5); idle(g); g.me.x = 2;
  const t = trap(g, 'spikes', 10, 0); add(g, 'bug', 10, 0, { air: true, act: 'go', fly: 9, stun: 0 }); add(g, 'crab', 12, 0);
  run(g, 0.1); assert.equal(t.state, 'idle');
});
test('flame: a head warns for 1 s, then burns a strip for 1.3 s: a heart, and damage over time; then again 5 s after', () => {
  const g = field(7); idle(g); g.me.x = 8;
  const t = trap(g, 'flame', 4, 0), f = add(g, 'crab', 9.5, 0.4), side = add(g, 'crab', 8, 2.5), behind = add(g, 'crab', 2.2, 0);
  const ev = run(g, 0.5 + TRAPS.flame.warn - 3 * dt);
  assert.equal(t.state, 'warn'); assert.equal(g.me.hp, 50); assert.equal(f.hp, 500);
  ev.push(...run(g, TRAPS.flame.on + 0.1, 0, 0, () => { g.me.knock = null; }));
  shown(ev, TRAPS.flame.warn);
  assert.equal(g.me.hp, 49); assert.equal(g.log.hurts.flame, 1);
  const took = (500 - f.hp) / g.part.hp; assert.ok(took > 0.9 * TRAPS.flame.dps * TRAPS.flame.on && took < 1.2 * TRAPS.flame.dps * TRAPS.flame.on, `${took}`);
  assert.equal(side.hp, 500); assert.equal(behind.hp, 500); assert.equal(t.state, 'idle');
  const next = of(run(g, 3.5), 'trapwarn'); assert.equal(next.length, 1); assert.ok(Math.abs(next[0].at - of(ev, 'trapwarn')[0].at - TRAPS.flame.every) < 0.03);
});
test('flame: in a real part the heads are rocks, take turns, and their strips end at a rock', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const g = create(seed, 7), [a, b] = g.traps;
    assert.equal(g.traps.length, 2); assert.ok(Math.abs(b.next - a.next - TRAPS.flame.shift) < 1e-9);
    for (const t of g.traps) {
      assert.ok(g.rocks.some((k) => k.x === t.x && k.y === t.y && k.r === TRAPS.flame.r), 'a rock');
      assert.ok(!clear(g, t.x - 1.2, t.y, t.x + 1.2, t.y), 'it hides from bolts');
      assert.ok(t.len >= 4.5 && t.len <= TRAPS.flame.len, `${t.len}`);
      for (let l = 1; l < t.len - 0.1; l += 0.2) assert.ok(!g.part.rocks.some((k) => Math.hypot(k.x - t.x - Math.cos(t.a) * l, k.y - t.y - Math.sin(t.a) * l) < k.r - 0.01), 'stops at a rock');
    }
  }
});
test('the boss takes half from a trap; a creature killed by one is counted', () => {
  const g = field(4), b = add(g, 'boss', 9, 0, { form: 1 });
  hit(g, b, 10, 'spikes'); assert.equal(b.hp, 500 - 10 * TRAPS.boss);
  const f = add(g, 'crab', 9, 3, { hp: 1 }); hit(g, f, 9, 'puff'); assert.equal(g.log.trapKills, 1); assert.equal(g.dealt.trap, 10 * TRAPS.boss + 1);
});
test('a cleared part is quiet: every trap off, nothing warns or strikes', () => {
  for (const [part, kind] of [[0, 'puff'], [5, 'spikes'], [7, 'flame']]) {
    const g = field(part); const t = trap(g, kind, 8.3, 0, kind === 'flame' ? { x: 5, next: 0 } : {});
    g.me.x = 8;
    run(g, dt);   // nobody is left and no wave is to come: cleared at once
    assert.ok(g.part.cleared); assert.equal(t.state, 'gone');
    const ev = run(g, 6); assert.equal(of(ev, 'trapwarn').length + of(ev, 'trapgo').length, 0, kind); assert.equal(g.me.hp, 50);
  }
});
test('the bots see a trap that is lit and keep off one that is not', () => {
  const g = field(5), s = trap(g, 'spikes', 10, 0);
  assert.equal(danger(g, 10, 0), 0); assert.ok(footing(g, 10, 0) > 0); assert.equal(footing(g, 13, 0), 0);
  s.state = 'warn'; assert.ok(danger(g, 10, 0) > 0);
  const p = trap(g, 'puff', 3, 0); assert.ok(footing(g, 3, 0) > 0); p.state = 'warn'; assert.ok(danger(g, 3, 1.5) > 0);
  trap(g, 'flame', 0.8, 8, { state: 'warn' }); assert.ok(danger(g, 4, 8) > 0); assert.equal(danger(g, 4, 10), 0);
});
test('200 seeds: two or three traps of the place in every part, far from the entrance and the prize, apart, and the way stays open', () => {
  for (let seed = 1; seed <= 200; seed++) for (let part = 0; part < ROOMS.length; part++) {
    const g = create(seed, part), p = g.part, n = part + 1, kind = n <= 4 ? 'puff' : n <= 7 ? 'spikes' : 'flame', where = `seed ${seed} part ${n}`;
    assert.ok(g.traps.length >= 2 && g.traps.length <= (kind === 'flame' ? 2 : 3), `${where}: ${g.traps.length}`);
    for (const t of g.traps) {
      assert.equal(t.kind, kind, where);
      for (const o of [{ x: W / 2, y: p.bottom - 2.2 }, { x: W / 2, y: p.top + 2.2 }]) assert.ok(Math.hypot(t.x - o.x, t.y - o.y) >= TRAPS.far, `${where}: near the entrance or the prize`);
      for (const o of g.traps) if (o !== t) assert.ok(Math.hypot(t.x - o.x, t.y - o.y) >= 2.2, `${where}: on each other`);
    }
    const q = mesh(p, TRAPS.way / 2, g.traps.map((t) => ({ x: t.x, y: t.y, r: kind === 'puff' ? TRAPS.puff.body : kind === 'spikes' ? TRAPS.spikes.w / 2 : TRAPS.flame.r })));
    for (const o of [{ x: W / 2, y: p.top + 2.2 }, ...p.gate.ops.map((o) => ({ x: o.x, y: p.top + 2 }))]) assert.ok(q.reach[q.at(o.x, o.y)], `${where}: the way is shut`);
    for (const f of g.foes) assert.ok(!g.traps.some((t) => Math.hypot(f.x - t.x, f.y - t.y) < f.r), `${where}: a creature stands on a trap`);
  }
});
