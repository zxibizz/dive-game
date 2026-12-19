// The four new creatures: the hog that shoots, the bugs, the turtle with a shield, the owl; the shots and the push that turns them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES, ROOMS, KINDS, MOVES, POWER, BASH, W, create, choose, step, hit, act, busy, danger, targets, bot, reflex } from '../public/sim.js';

const dt = 1 / 60;
function field(part = 0) {   // an open field, the hero at (8, 0), no creatures and no waves to come
  const g = create(1, part); choose(g, 0);
  g.rocks = []; g.lo = -40; g.hi = 40; g.foes = []; g.part.waves = []; g.events.length = 0; g.me.x = 8; g.me.y = 0; g.me.shot = 1e9;
  return g;
}
function add(g, kind, x, y, extra = {}) {
  const K = KINDS[kind], f = { id: ++g.id, kind, grp: 0, hp: 500, max: 500, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: K.r, x, y, born: 0, bornMax: 0.9, halt: 0, act: '', t: 0, wait: 0, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, daze: 0, armor: 0, armorMax: 0, move: '', ...(kind === 'turtle' ? { guard: 1, regrow: 0, a: Math.PI } : {}), ...extra };
  g.foes.push(f);
  return f;
}
const run = (g, sec, dx = 0, dy = 0, each) => { const ev = []; for (let i = 0; i < Math.round(sec / dt); i++) { step(g, dx, dy, dt); if (each) each(); ev.push(...g.events.map((e) => ({ ...e, at: g.t }))); g.events.length = 0; } return ev; };
const of = (ev, k) => ev.filter((e) => e.k === k);
const gap = (g, f) => Math.hypot(f.x - g.me.x, f.y - g.me.y);
const idle = (g) => add(g, 'crab', 1, -30, { wait: 99, stun: 999 });   // one far off, so that the part is not cleared
const shotAt = (g, x, y, a, extra = {}) => g.shots.push({ id: ++g.id, kind: 'needle', x, y, a, v: 8, r: 0.16, far: 12, go: 0, rev: false, ...extra });

test('hog: it aims 0.75 s, the line stops 0.25 s before the needle, then a pause of 2 to 3 s', () => {
  const g = field(), f = add(g, 'hog', 13.5, 0);
  let at = null, frozen = null;
  run(g, dt);
  assert.equal(f.move, 'aim'); assert.equal(f.fan, 1); assert.ok(f.aimLen > 5);
  const ev = run(g, 0.8, 0, 0, () => { g.me.safe = 9; if (f.act === 'wind') { g.me.y += 0.01; if (f.t <= MOVES.hog.lock && frozen === null) frozen = f.a; if (f.t > MOVES.hog.lock) at = f.a; else at = f.a; } });
  assert.equal(at, frozen, 'the direction does not move in the last quarter');
  const s = of(ev, 'shoot'); assert.equal(s.length, 1); assert.equal(s[0].kind, 'needle'); assert.ok(Math.abs(s[0].at - 0.75) < 0.05, `${s[0].at}`);
  assert.ok(f.wait > 1.9 && f.wait <= 3, `${f.wait}`); assert.equal(f.move, '');
});
test('hog: from part 6 three needles in a fan; a needle hurts, stops at a rock, and dies after 12', () => {
  const g = field(5), f = add(g, 'hog', 13.5, 0);
  const ev = run(g, 0.8); assert.equal(f.fan, 3); assert.equal(of(ev, 'shoot').length, 3);
  const hp = g.me.hp; run(g, 0.8); assert.equal(g.me.hp, hp - 1); assert.equal(g.log.hurts.needle, 1);
  const r = field(); idle(r); r.rocks = [{ x: 11, y: 0, r: 0.6 }]; shotAt(r, 13.5, 0, Math.PI);
  const er = run(r, 1); assert.equal(of(er, 'shotend')[0].why, 'rock'); assert.equal(r.shots.length, 0); assert.equal(r.me.hp, r.max);
  const o = field(); idle(o); o.lo = -99; o.hi = 99; shotAt(o, 2, -20, Math.PI / 2); o.me.y = 40;
  const eo = run(o, 1.45); assert.equal(o.shots.length, 1); eo.push(...run(o, 0.1)); assert.equal(of(eo, 'shotend')[0].why, 'far');
});
test('hog: no shot without a clear line; it backs off from near her, not into a wall, and keeps off', () => {
  const g = field(), f = add(g, 'hog', 13.5, 0); g.rocks = [{ x: 11, y: 0, r: 1.5 }];
  run(g, dt); assert.equal(f.act, '');
  const n = field(), h = add(n, 'hog', 10, 0, { wait: 99 });
  run(n, 2.5); assert.ok(gap(n, h) >= 4 && gap(n, h) <= 7, `${gap(n, h)}`);
  const w = field(), c = add(w, 'hog', 15.4, 0, { wait: 99 }); w.me.x = 13;
  run(w, 3); assert.ok(gap(w, c) >= 4 && c.x <= W - c.r + 1e-6, `${gap(w, c)} ${c.x} ${c.y}`);
});
test('bug: it weaves up, sits, leaps 1.8 in a straight line and hurts on the way', () => {
  const g = field(), f = add(g, 'bug', 10, 0, { hp: 3 });
  run(g, dt); assert.equal(f.move, 'hop'); assert.equal(f.act, 'wind'); assert.ok(Math.abs(f.t - MOVES.bug.sit) < 1e-9);
  const x = f.x; run(g, MOVES.bug.sit + dt); assert.equal(f.act, 'go'); assert.equal(f.air, true);
  const hp = g.me.hp; run(g, MOVES.bug.fly + dt);
  assert.equal(g.me.hp, hp - 1); assert.equal(g.log.hurts.hop, 1); assert.equal(f.air, false); assert.ok(Math.abs(x - f.x - MOVES.bug.hop) < 0.05, `${x - f.x}`);
  const far = field(), b = add(far, 'bug', 14, 0, { wait: 99 }); run(far, 1); assert.ok(gap(far, b) < 4);
});
test('bug: no more than two leap at once, and they are no threat of the part', () => {
  const g = field();
  for (let i = 0; i < 6; i++) add(g, 'bug', 8 + Math.cos(i) * 2, Math.sin(i) * 2);
  let most = 0;
  run(g, 4, 0, 0, () => { g.me.safe = 9; g.me.still = 0; most = Math.max(most, g.foes.filter((f) => f.act).length); assert.equal(busy(g), 0); });
  assert.equal(most, 2);
});
test('turtle: a bolt at the shield bounces, from behind it wounds, and everything that is not a bolt wounds too', () => {
  const g = field(), f = add(g, 'turtle', 12, 0, { wait: 99 });
  hit(g, f, 5, 'shot'); assert.equal(f.hp, 500); assert.equal(of(g.events, 'block').length, 1);
  for (const how of ['burn', 'spark', 'boom', 'push', 'wolf', 'fly', 'gin', 'echo']) { const hp = f.hp; hit(g, f, 2, how); assert.equal(f.hp, hp - 2, how); }
  f.a = 0; const hp = f.hp; hit(g, f, 5, 'shot'); assert.equal(f.hp, hp - 5);
});
test('turtle: the shield turns after her at 1.6 rad/s', () => {
  const g = field(), f = add(g, 'turtle', 12, 0, { a: 0, wait: 99 });
  run(g, 1); assert.ok(Math.abs(Math.abs(f.a) - MOVES.turtle.turn) < 0.03, `${f.a}`);
});
test('turtle: a full volley in front breaks the shield; open for 1.8 s at half as much more; whole again in 6 s', () => {
  const g = field(), f = add(g, 'turtle', 12, 0, { wait: 99 });
  g.me.charge = 1; g.me.shot = 0;
  const ev = run(g, 0.9);
  assert.equal(of(ev, 'guardbreak').length, 1); assert.equal(f.guard, 0); assert.ok(f.daze > 1); assert.ok(f.hp < 500);
  g.me.shot = 1e9; run(g, 1.6); assert.equal(f.daze, 0);
  const hp = f.hp; f.daze = 1; hit(g, f, 2, 'shot'); assert.equal(f.hp, hp - 3); f.daze = 0;
  run(g, MOVES.turtle.regrow); assert.equal(f.guard, 1);
  const p = field(), t = add(p, 'turtle', 12, 0, { wait: 99 }); p.me.charge = 0.4; p.me.shot = 0; run(p, 0.6);
  assert.ok(t.guard > 0 && t.guard < 1, `${t.guard}`); assert.equal(t.hp, 500);
});
test('turtle: the blow is a sector before it, shown 0.75 s', () => {
  const g = field(), f = add(g, 'turtle', 9.8, 0);
  run(g, dt); assert.equal(f.move, 'bash'); assert.deepEqual(BASH, { r: 2, half: 0.7 });
  assert.ok(danger(g, g.me.x, g.me.y) > 0 && danger(g, 12, 0) === 0);
  const hp = g.me.hp; run(g, MOVES.turtle.wind + dt); assert.equal(g.me.hp, hp - 1); assert.equal(g.log.hurts.bash, 1);
  const b = field(), o = add(b, 'turtle', 9.8, 0, { a: 0 }); run(b, dt); assert.equal(o.act, '', 'no blow behind its back');
});
test('turtle: behind its shield it is the last the hero aims at', () => {
  const g = field(), t = add(g, 'turtle', 10, 0, { wait: 99 }), c = add(g, 'crab', 14, 0, { wait: 99 });
  assert.equal(targets(g)[0], c); t.a = 0; assert.equal(targets(g)[0], t);
});
for (const bow of ['', 'shuttle', 'needle', 'snare', 'shot', 'stride', 'spool']) {
  test(`turtle: the ${bow || 'plain'} crossbow can kill it`, () => {
    const g = create(3, 3, null, { bow, act: 'push' }); choose(g, 0); g.own = {}; g.part.waves = []; g.foes = []; g.pick = null;
    add(g, 'turtle', g.me.x, g.me.y - 5, { hp: 54, max: 54, a: Math.PI / 2, wait: 1 });
    const b = bot('play', 'none', bow);
    for (let i = 0; i < 60 * 60 && g.foes.length && !g.over; i++) { g.me.safe = 1; reflex(g); const [x, y] = b(g, dt); step(g, x, y, dt); g.events.length = 0; }
    assert.equal(g.foes.length, 0, `hp left ${g.foes[0] && g.foes[0].hp.toFixed(0)}`);
  });
}
test('owl: it gives an ally armour of 35 % of its health; not to a bug, not to the boss, not more than two', () => {
  const g = field(5), o = add(g, 'owl', 13.8, 0), c = add(g, 'crab', 11, -2, { wait: 99, hp: 20, max: 20 });
  add(g, 'bug', 11, 3, { wait: 99, stun: 99 }); add(g, 'boss', 4, -5, { wait: 99, stun: 99, form: 1 });
  run(g, dt); assert.equal(o.move, 'ward'); assert.equal(o.to, c.id); assert.equal(busy(g), 0);
  const ev = run(g, 1); assert.equal(of(ev, 'ward')[0].to, c.id); assert.ok(Math.abs(c.armor - 7) < 1e-9 && c.armorMax === c.armor);
  const more = [add(g, 'crab', 11, -4, { wait: 99 }), add(g, 'crab', 11, 4, { wait: 99 })];
  run(g, 11); assert.equal(g.foes.filter((f) => f.armor > 0).length, 2); assert.equal(more.filter((f) => f.armor > 0).length, 1);
});
test('owl: 2 damage or the push breaks the ward; it keeps off; alone it lobs a slow orb', () => {
  for (const how of ['shot', 'push']) {
    const g = field(), o = add(g, 'owl', 13.8, 0), c = add(g, 'crab', 11, -2, { wait: 99 });
    run(g, dt); hit(g, o, 1.5, 'shot'); assert.equal(o.move, 'ward');
    if (how === 'shot') hit(g, o, 0.6, 'shot'); else { g.me.x = 14; g.act = 'push'; g.actReady = true; act(g); }
    assert.equal(o.move, ''); run(g, 1); assert.equal(c.armor, 0);
  }
  const k = field(), o = add(k, 'owl', 10, 0, { wait: 99 }); add(k, 'crab', 14, -3, { wait: 99, stun: 99 });
  run(k, 4); assert.ok(gap(k, o) >= 5.8, `${gap(k, o)}`);
  const a = field(), l = add(a, 'owl', 13.8, 0); const ev = run(a, 1); assert.equal(l.hp, 500);
  const s = of(ev, 'shoot'); assert.equal(s[0].kind, 'orb'); assert.equal(a.shots[0].v, 4); assert.equal(a.shots[0].r, 0.3);
});
test('the push turns the shots round: they fly back and wound creatures by 4 times the health of the part', () => {
  const g = field(3), f = add(g, 'crab', 13, 0, { wait: 99, stun: 99 }); shotAt(g, 9.5, 0, Math.PI); g.act = 'push'; g.actReady = true;
  act(g); assert.equal(g.shots[0].rev, true); assert.equal(g.shots[0].a, 2 * Math.PI);
  const ev = run(g, 1); assert.ok(Math.abs(f.max - f.hp - POWER.shotBack * g.part.hp) < 1e-9, `${f.max - f.hp}`); assert.equal(of(ev, 'shotend')[0].why, 'hit'); assert.equal(g.me.hp, g.max);
});
test('a dead creature takes its aim with it, what it shot flies on', () => {
  const g = field(), f = add(g, 'hog', 13.5, 0, { hp: 1 }); add(g, 'crab', 1, -9, { wait: 99, stun: 99 });
  run(g, 0.8); assert.equal(g.shots.length, 1); hit(g, f, 9, 'burn'); run(g, dt); assert.ok(!g.foes.includes(f)); assert.equal(g.shots.length, 1);
  assert.ok(danger(g, g.me.x, g.me.y) > 0, 'the bots see the needle'); const hp = g.me.hp; run(g, 1); assert.equal(g.me.hp, hp - 1);
});
test('the bots see the aim of a hog and the leap of a bug', () => {
  const g = field(), f = add(g, 'hog', 14, 0); run(g, dt);
  assert.ok(danger(g, 8, 0) > 0 && danger(g, 8, 2) === 0); g.foes = [];
  add(g, 'bug', 10, 0); run(g, dt); assert.ok(danger(g, 8.4, 0) > 0 && danger(g, 8.4, 2) === 0); assert.ok(f);
});
test('the waves: who comes in which part', () => {
  const kinds = (i) => ROOMS[i].sets.flat(2), from = { bug: 2, turtle: 4, owl: 6 };
  for (const set of ROOMS[0].sets) { assert.ok(set[0].every((k) => k === 'crab')); assert.equal(set[1].filter((k) => k === 'hog').length, 1); assert.ok(set.flat().every((k) => k === 'crab' || k === 'hog')); }
  for (const [kind, part] of Object.entries(from)) { assert.ok(kinds(part - 1).includes(kind), kind); for (let i = 0; i < part - 1; i++) assert.ok(!kinds(i).includes(kind), `${kind} in part ${i + 1}`); }
  ROOMS.forEach((r, i) => {
    for (const w of r.sets.flat(1)) {
      assert.ok(w.filter((k) => k === 'hog' || k === 'clam').length <= 2 && w.filter((k) => k === 'owl').length <= 1, `part ${i + 1}: ${w}`);
      const n = w.filter((k) => k === 'bug').length; assert.ok(n === 0 || (n >= 4 && n <= 7 && (i < 2 || w.length > n)), `part ${i + 1}: ${n} bugs`);
    }
    if (r.sets.length > 1) assert.notDeepEqual(r.sets[0], r.sets[1]);
  });
});
test('the last hall: the call brings bugs in place of a part of the mushrooms; a wave brings no second owl', () => {
  const g = field(ROOMS.length - 1); add(g, 'boss', 8, -6, { form: 2, hp: 300, max: 500, calls: 0 }); g.me.safe = 9;
  run(g, 0.1);
  assert.equal(g.foes.filter((f) => f.kind === 'crab').length, 1); assert.equal(g.foes.filter((f) => f.kind === 'bug').length, 3);
  const w = create(1, 5); choose(w, 0); w.foes = []; add(w, 'owl', 8, w.part.top + 3, { wait: 99 }); w.part.waves = [['owl', 'crab']]; w.part.waveT = 0; step(w, 0, 0, dt);
  assert.equal(w.foes.filter((f) => f.kind === 'owl').length, 1);
});
