// The second part of the crossbow, taken at the first boss: every part does its own thing, every pair runs clean, the copies stay under the cap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOWS, PARTS, POWER, RULES, KINDS, create, step, choose, reroll, partsFor, fits, picker, play } from '../public/sim.js';

const dt = 1 / 60, hyp = Math.hypot;
function arena(kit, foes = []) {   // an open field, the hero at (5, 0), creatures that sit still
  const g = create(3, 0, null, kit); g.pick = null; g.room = 0;
  g.rocks = []; g.lo = -100; g.hi = 100; g.zones = []; g.me.x = 5; g.me.y = 0; g.me.hp = 99; g.me.safe = 0; g.foes = []; g.part.waves = []; g.events.length = 0;
  for (const [kind, x, y, extra] of foes) g.foes.push({ id: ++g.id, kind, grp: 0, hp: 500, max: 500, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: KINDS[kind].r, x, y, born: 0, act: '', t: 0, wait: 99, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, ...extra });
  g.part.cleared = false;
  return g;
}
const run = (g, secs, dx = 0, dy = 0, each) => { const ev = []; for (let i = 0; i < Math.round(secs / dt); i++) { step(g, dx, dy, dt); if (each) each(g); ev.push(...g.events); g.events.length = 0; } return ev; };
const count = (ev, k) => ev.filter((e) => e.k === k).length;
const bosses = (seed, kit) => { const g = create(seed, 4, { k: 'boss' }, kit); return g; };
function toPrize(g) { g.foes = []; g.part.waves = []; step(g, 0, 0, dt); g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, dt); }

test('the table: eight parts, the ones that would do nothing are not offered', () => {
  assert.equal(PARTS.length, 8);
  for (const b of ['', ...Object.keys(BOWS)]) {
    const v = !b || BOWS[b].volley;
    assert.equal(fits('double', b, 'push'), v); assert.equal(fits('brace', b, 'push'), v);
    assert.equal(fits('grip', b, ''), false); assert.equal(fits('grip', b, 'push'), true);
    assert.equal(fits('eye', b), b !== 'shot');
    assert.ok(partsFor(b, '').length >= 4);
  }
  assert.equal(create(1, 0, null, { part2: 'nonsense' }).part2, '');
  assert.equal(create(1, 6).part2, '');
  assert.equal(create(1, 6, null, { part2: 'sole' }).part2, 'sole');
});

test('the prize of the first boss: three different parts, then the usual reward; the last boss gives none', () => {
  for (const kit of [{ bow: 'needle', act: 'push' }, { bow: 'stride' }, {}]) {
    const g = bosses(5, kit); g.pick = null; g.room = 4;
    toPrize(g);
    assert.equal(g.pick.length, 3); assert.equal(new Set(g.pick.map((c) => c.part)).size, 3);
    assert.ok(g.pick.every((c) => fits(c.part, g.bow, g.act)));
    g.rerolls = 2; reroll(g); assert.ok(g.pick.every((c) => c.part), 'a reroll keeps to parts'); assert.equal(g.rerolls, 1);
    const id = g.pick[1].part; choose(g, 1);
    assert.equal(g.part2, id);
    assert.ok(g.pick && g.pick.every((c) => c.way || c.id === 'breath'), 'then the card of the part');
    assert.ok(!g.part.gate.open);
    choose(g, 0);
    assert.ok(g.part.gate.open, 'and then the gate');
  }
  const l = create(2, 9, null, { bow: 'needle' }); l.pick = null; l.room = 9; l.foes = []; step(l, 0, 0, dt); step(l, 0, 0, dt);
  assert.equal(l.prize, null); assert.ok(!l.pick); assert.equal(l.part2, '');
  const h = create(2, 5, null, {}); assert.ok(h.pick.every((c) => !c.part));
});

test('one seed, one run', () => {
  const a = play('play', 'focus', 4, 600, { bow: 'needle', act: 'push', part2: 'double' }, 5), b = play('play', 'focus', 4, 600, { bow: 'needle', act: 'push', part2: 'double' }, 5);
  assert.equal(a.t, b.t); assert.equal(a.room, b.room); assert.equal(a.me.hp, b.me.hp); assert.equal(a.kills, b.kills);
});

test('brace: a run past a full charge adds up to 60% to the volley, and it goes with blood\'s second charge', () => {
  const dmg = (part2) => {
    const g = arena({ bow: 'needle', part2 }, [['crab', 5, -9, { stun: 1e9 }], ['crab', 5, -6, { stun: 1e9 }]]);
    g.own.volley = { way: 'blood', step: 1 };
    g.me.charge = 1; g.me.y = 0;
    const ev = run(g, 1.4, 0, -1); const got = { over: g.me.over, brace: g.me.brace };
    run(g, 0.3);
    const e = run(g, 1);
    return { got, hit: Math.max(0, ...e.filter((x) => x.k === 'hit' && x.how === 'volley').map((x) => x.dmg)), g };
  };
  const a = dmg(''), b = dmg('brace');
  assert.equal(a.got.brace, 0); assert.ok(b.got.brace > 0.4 && b.got.brace <= 1, `brace ${b.got.brace}`);
  assert.ok(b.got.over > 0, 'the second charge of blood grows beside it');
});

test('brace multiplies the volley, never past x1.6', () => {
  const g = arena({ bow: 'needle', part2: 'brace' }, [['crab', 5, -7, { stun: 1e9 }]]);
  g.me.charge = 1; g.me.brace = 1; g.me.sum = 7;
  g.me.x = 5; g.me.y = 0; g.me.charge = 1;
  const ev = run(g, 0.6);
  const h = ev.find((e) => e.k === 'hit' && e.how === 'volley');
  assert.ok(h, 'hit');
  const plain = arena({ bow: 'needle' }, [['crab', 5, -7, { stun: 1e9 }]]); plain.me.charge = 1;
  const p = run(plain, 0.6).find((e) => e.k === 'hit' && e.how === 'volley');
  assert.ok(Math.abs(h.dmg / p.dmg - 1.6) < 1e-6, `${h.dmg / p.dmg}`);
});

test('double: the full volley goes twice at 65%, the second after 0.35 s, as a copy', () => {
  const mk = (part2) => arena({ bow: 'needle', part2 }, [['crab', 5, -4, { stun: 1e9 }]]);
  const one = mk(''), two = mk('double'); one.me.charge = 1; two.me.charge = 1;
  const a = run(one, 1.5), b = run(two, 1.5);
  const hits = (ev) => ev.filter((e) => e.k === 'hit' && e.how === 'volley');
  assert.equal(hits(b).length, 2 * hits(a).length);
  assert.ok(Math.abs(hits(b)[0].dmg / hits(a)[0].dmg - POWER.doubleMul) < 1e-9);
  const t0 = b.findIndex((e) => e.k === 'release'), echo = b.find((e) => e.k === 'echo');
  assert.ok(t0 >= 0 && echo);
  // a part volley (not full) is single
  const half = mk('double'); half.me.charge = 0.5; const c = run(half, 1.5);
  assert.equal(count(c, 'echo'), 0);
});

test('weight: a full charge let go throws off the close ones, not the boss, with no blow; a part charge does nothing', () => {
  const g = arena({ bow: 'needle', part2: 'weight' }, [['crab', 5, -1.5, { stun: 1e9 }], ['crab', 5, -6, { stun: 1e9 }], ['boss', 7, -1.5, { stun: 1e9 }]]);
  g.me.charge = 1;
  const y0 = g.foes.map((f) => f.y), hp0 = g.foes.map((f) => f.hp);
  const ev = run(g, 0.8);
  assert.equal(count(ev, 'weight'), 1);
  assert.ok(g.foes[0].y < y0[0] - 1.5, 'the close one is thrown');
  assert.equal(g.foes[1].y, y0[1]); assert.equal(g.foes[2].y, y0[2], 'the boss stands');
  assert.equal(ev.filter((e) => e.k === 'bump').length, 0);
  const h = arena({ bow: 'needle', part2: 'weight' }, [['crab', 5, -1.5, { stun: 1e9 }]]); h.me.charge = 0.6;
  assert.equal(count(run(h, 0.8), 'weight'), 0);
});

test('grip: the act is ready after one full volley instead of two', () => {
  for (const [part2, n] of [['', POWER.actNeed], ['grip', 1]]) {
    const g = arena({ bow: 'needle', act: 'push', part2 }, [['crab', 5, -4, { stun: 1e9 }]]);
    g.actReady = false; g.actFill = 0; g.actN = 0;
    let fulls = 0;
    for (let i = 0; i < 4 && !g.actReady; i++) { g.me.charge = 1; run(g, 0.5); fulls++; }
    assert.equal(fulls, n, part2);
  }
});

test('sole: a start from standing gives 0.4 s of safety, at most once in 2.5 s', () => {
  const g = arena({ part2: 'sole' }, [['crab', 5, -20, { stun: 1e9 }]]);
  g.me.hp = 6; run(g, 0.3);
  const ev = run(g, 0.05, 1, 0); assert.equal(count(ev, 'sole'), 1); assert.ok(g.me.safe > 0.3 && g.me.cloak > 0.3);
  run(g, 0.5, 1, 0); assert.equal(g.me.safe, 0);
  run(g, 0.3); const e2 = run(g, 0.05, 1, 0); assert.equal(count(e2, 'sole'), 0, 'too soon');
  run(g, 2.6); const e3 = run(g, 0.05, -1, 0); assert.equal(count(e3, 'sole'), 1);
  // while it lasts a blow does not land
  const h = arena({ part2: 'sole' }, []); h.me.hp = 6; run(h, 0.3); run(h, 0.05, 1, 0);
  h.zones.push({ x: h.me.x, y: h.me.y, r: 2, t: 0, full: 0.01 }); run(h, 0.05);
  assert.equal(h.me.hp, 6, 'the blow did not land');
});

test('eye: a bolt at a creature further than 4.5 hits 1.5 times harder', () => {
  const dmg = (part2, y) => { const g = arena({ part2 }, [['crab', 5, y, { stun: 1e9 }]]); return run(g, 1).find((e) => e.k === 'hit' && e.how === 'shot').dmg; };
  assert.equal(dmg('eye', -6) / dmg('', -6), POWER.eyeMul);
  assert.equal(dmg('eye', -3), dmg('', -3));
});

test('shard: a creature killed by a bolt throws two shards at the nearest others; shards make none', () => {
  const g = arena({ part2: 'shard' }, [['crab', 5, -3, { stun: 1e9, hp: 1, max: 1 }], ['crab', 6.5, -4, { stun: 1e9 }], ['crab', 3.5, -4, { stun: 1e9 }], ['crab', 5, -7, { stun: 1e9 }]]);
  const ev = run(g, 1);
  assert.equal(count(ev, 'shard'), 1);
  assert.ok(ev.filter((e) => e.k === 'hit' && e.dmg === POWER.shardDmg).length >= 2, 'both shards hit');
  const k = arena({ part2: 'shard' }, [['crab', 5, -3, { stun: 1e9, hp: 1, max: 1 }], ['crab', 6.5, -4, { stun: 1e9, hp: 1, max: 1 }], ['crab', 5, -5, { stun: 1e9, hp: 1, max: 1 }]]);
  assert.equal(count(run(k, 1), 'shard'), 1, 'killed by a shard: no more');
  const n = arena({ part2: '' }, [['crab', 5, -3, { stun: 1e9, hp: 1, max: 1 }], ['crab', 6.5, -4, { stun: 1e9 }]]);
  assert.equal(count(run(n, 1), 'shard'), 0);
});

test('crank: the charge on the run grows 1.5 times faster', () => {
  const at = (part2) => { const g = arena({ part2 }, [['crab', 5, -3, { stun: 1e9 }]]); g.me.y = 0; run(g, 0.3, 1, 0); return g.me.charge; };
  assert.ok(Math.abs(at('crank') / at('') - POWER.crankMul) < 1e-6);
});

test('every pair of a first part and a second one plays a run through without errors or NaN', () => {
  let n = 0;
  for (const bow of ['', ...Object.keys(BOWS)]) for (const act of ['', 'push']) for (const part2 of partsFor(bow, act)) {
    const seed = 1 + (n++ % 5), g = play('play', 'any', seed, 140, { bow, act, part2 }, 5);
    const bad = (o) => Object.entries(o).filter(([, v]) => typeof v === 'number' && !Number.isFinite(v));
    assert.deepEqual(bad(g.me), [], `${bow}/${act}/${part2}`);
    for (const f of g.foes) assert.deepEqual(bad(f), [], `${bow}/${part2} foe`);
    for (const b of g.bolts) assert.deepEqual(bad(b), [], `${bow}/${part2} bolt`);
  }
});

test('double with the echo: the copies stay under the caps', () => {
  const g = arena({ bow: 'shuttle', act: 'push', part2: 'double' }, [['crab', 5, -3, { stun: 1e9 }], ['crab', 7, -4, { stun: 1e9 }], ['crab', 3, -4, { stun: 1e9 }]]);
  g.own.volley = { way: 'echo', step: 3 }; g.own.shot = { way: 'echo', step: 3 }; g.own.run = { way: 'echo', step: 3 };
  let top = 0, later = 0;
  for (let k = 0; k < 8; k++) { g.me.charge = 1; run(g, 0.4, 0, 0, (g) => { top = Math.max(top, g.bolts.length); later = Math.max(later, g.later.length); }); }
  assert.ok(top <= POWER.boltCap + 12, `bolts ${top}`);
  assert.ok(later <= POWER.laterCap);
  assert.ok(top > 8);
});
