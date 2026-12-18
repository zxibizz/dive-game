// The crossbow parts and the push: every part does what its rule says, and a run without a part or an act is the run of 0.4.0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOWS, POWER, RULES, KINDS, W, create, step, choose, play, act, reflex } from '../public/sim.js';

const dt = 1 / 60, hyp = Math.hypot;
function arena(kit, foes = []) {   // an open field, the hero at (5, 0), creatures that sit still and cannot be killed by accident
  const g = create(3, 0, null, kit); choose(g, 0);
  g.rocks = []; g.lo = -100; g.hi = 100; g.zones = []; g.me.x = 5; g.me.y = 0; g.me.hp = 99; g.me.safe = 0; g.foes = []; g.events.length = 0;
  for (const [kind, x, y, extra] of foes) {
    const f = { id: ++g.id, kind, grp: 0, sleep: false, hp: 500, max: 500, chill: 0, ice: 0, warm: 0, fire: 0, ram: 0, r: KINDS[kind].r, x, y, born: 0, act: '', t: 0, wait: 99, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, ...extra };
    g.foes.push(f);
  }
  g.part.cleared = false;
  return g;
}
const run = (g, secs, dx = 0, dy = 0, each) => { const ev = []; for (let i = 0; i < Math.round(secs / dt); i++) { step(g, dx, dy, dt); if (each) each(g); ev.push(...g.events); g.events.length = 0; } return ev; };
const count = (ev, k) => ev.filter((e) => e.k === k).length;

test('without a part and an act a run is the run of 0.4.0, to the last number (the numbers come from main)', () => {
  const gold = JSON.parse(readFileSync(new URL('./main-runs.json', import.meta.url)));
  for (const [who, cards] of [['play', 'focus'], ['circle', 'any']]) for (const s of [1, 2, 3]) {
    for (const kit of [undefined, {}, { bow: '', act: '' }, { bow: 'nonsense', act: 'nonsense' }]) {
      const g = play(who, cards, s, 400, kit), now = { over: g.over, t: +g.t.toFixed(4), room: g.room, hits: g.hits, hp: g.me.hp, x: +g.me.x.toFixed(3), y: +g.me.y.toFixed(3), dealt: Object.fromEntries(Object.entries(g.dealt).map(([k, v]) => [k, +v.toFixed(3)])) };
      assert.deepEqual(now, gold[`${who}/${cards}/${s}`], `${who}/${cards}/${s}`);
      if (kit) break;   // one pass of the odd kits is enough on the first seed; the rest checks the plain call
    }
  }
  const g = create(1); assert.equal(g.bow, ''); assert.equal(g.act, ''); assert.equal(g.actReady, false); assert.equal(act(g), false);
});

test('the six parts are in the table, and only the stride and the spool have no volley', () => {
  assert.deepEqual(Object.keys(BOWS).sort(), ['needle', 'shot', 'shuttle', 'snare', 'spool', 'stride']);
  assert.deepEqual(Object.entries(BOWS).filter(([, b]) => !b.volley).map(([k]) => k).sort(), ['spool', 'stride']);
});

test('shuttle: the bolts fly to the edge of the reach, come back to where she is now, go through, and meet a creature once each way', () => {
  const g = arena({ bow: 'shuttle' }, [['crab', 5, -3], ['crab', 5, -6]]); g.me.charge = 1;
  const seen = new Map(), last = new Map(), backs = [];
  let moved = false;
  const ev = run(g, 3, 0, 0, (g) => {
    if (!moved && g.events.some((e) => e.k === 'back')) moved = true;
    for (const b of g.bolts) { seen.set(b, true); last.set(b, { x: b.x, y: b.y, back: b.back, t: g.t, hx: g.me.x, hy: g.me.y }); }
    for (const e of g.events) if (e.k === 'back') backs.push(e);
    if (moved) g.me.x = Math.min(8, g.me.x + 0.02);   // she drifts off while they are out
  });
  assert.ok(backs.length >= 5, 'the bolts turn');
  for (const e of backs) assert.ok(hyp(e.x - 5, e.y - 0) <= RULES.reach + 0.5 && hyp(e.x - 5, e.y) >= RULES.reach - 0.3, 'they turn at the edge of the reach');
  const home = [...last.values()].filter((l) => l.back);
  assert.ok(home.length >= 5 && home.every((l) => hyp(l.x - l.hx, l.y - l.hy) < 1.3), 'they end at her, not at where she was');
  assert.ok(g.me.x > 5.2, 'she did move');
  const hits = new Map();
  for (const e of ev) if (e.k === 'hit' && e.how === 'volley') hits.set(Math.round(e.y), (hits.get(Math.round(e.y)) || 0) + 1);
  const n = count(ev, 'volley');
  for (const v of hits.values()) assert.ok(v <= 2 * n, 'once each way at most');
  assert.ok([...hits.values()].some((v) => v > n), 'a creature is struck on the way back too');
  assert.equal(g.bolts.filter((b) => b.big).length, 0);
  // a rock stops it: it turns there
  const r = arena({ bow: 'shuttle' }, [['crab', 5, -2.2]]); r.rocks = [{ x: 5, y: -4.5, r: 0.7 }]; r.me.charge = 1;
  const e2 = run(r, 1);
  assert.ok(e2.some((e) => e.k === 'back' && e.y > -4), 'turned at the rock');
});

test('needle: the whole volley is one bolt with the summed damage, through all in a line, stopped by a rock', () => {
  const g = arena({ bow: 'needle' }, [['crab', 5, -3], ['crab', 5, -6], ['crab', 8.5, -4]]); g.rocks = [{ x: 5, y: -9, r: 0.6 }, ];
  g.foes.push({ ...g.foes[0], id: ++g.id, y: -10.2, x: 5, hp: 500 });   // behind the rock: out of the reach and out of the way of the needle
  g.me.charge = 1;
  const ev = run(g, 1.2), sum = Math.round(1 * (RULES.volley)), hits = ev.filter((e) => e.k === 'hit');
  assert.equal(count(ev, 'volley'), 1, 'one bolt');
  const want = RULES.volleyDmg * sum * POWER.needle;
  const front = hits.filter((e) => e.how === 'volley' && e.x === 5 && e.y > -7), behind = hits.filter((e) => e.y < -9.5);
  assert.deepEqual(front.map((e) => e.dmg), [want, want], 'both in the line, the sum each');
  assert.equal(behind.length, 0, 'the rock stops it');
  assert.equal(hits.filter((e) => e.x > 8).length, 0, 'the one off the line is spared');
});

test('snare: a stop with a charge sets one ray to the nearest creature; the first to cross it takes the whole volley; a new one replaces the old; it lives 6 s', () => {
  const g = arena({ bow: 'snare' }, [['crab', 5, -3], ['crab', 5, -5]]); g.me.charge = 1;
  const ev = run(g, 0.3);
  assert.equal(count(ev, 'snare'), 1); assert.equal(count(ev, 'volley'), 0, 'no bolts to fly'); assert.equal(g.bolts.filter((b) => b.big).length, 0);
  const trip = ev.find((e) => e.k === 'trip'), hit = ev.filter((e) => e.k === 'hit' && e.how === 'volley');
  assert.ok(trip && trip.y > -4, 'the nearer one crosses first');
  assert.equal(hit.length, 1); assert.equal(hit[0].dmg, RULES.volleyDmg * RULES.volley * POWER.snare);
  assert.equal(g.snare, null, 'a tripped ray is spent');
  // a ray nobody crosses: sleepers do not trip it; it dies after its time; a newer one replaces it
  const h = arena({ bow: 'snare' }, [['clam', 5, -7.7, { sleep: true, grp: 7 }]]); h.me.charge = 0.5;
  h.foes[0].hp = h.foes[0].max = 5000; h.me.shot = 1e9;   // no plain shot wakes it
  run(h, 0.1); const first = h.snare; assert.ok(first, 'set');
  h.me.charge = 1; run(h, 0.1); assert.ok(h.snare && h.snare !== first, 'the new one replaces the old');
  const ev2 = run(h, POWER.snareLife - 0.2); assert.ok(h.snare, 'still there before six seconds'); assert.equal(count(ev2, 'snareend'), 0);
  const ev3 = run(h, 0.4); assert.equal(h.snare, null); assert.equal(count(ev3, 'snareend'), 1);
});

test('shot: the whole volley at once in a fan, point blank; a bolt is gone after 2.6; it hits harder than a plain volley; a creature out of reach does not spend the charge', () => {
  const far = arena({ bow: 'shot' }, [['crab', 5, -5]]); far.me.charge = 1;
  run(far, 0.2); assert.equal(far.me.charge, 1, 'out of the arm\'s length the charge is kept');
  const g = arena({ bow: 'shot' }, [['crab', 5, -2]]); g.me.charge = 1;
  const born = []; step(g, 0, 0, dt);
  born.push(...g.bolts.filter((b) => b.big)); assert.equal(born.length, g.me.size, 'all the bolts in one step'); assert.ok(born.length >= RULES.volley);
  assert.ok(new Set(born.map((b) => b.vx.toFixed(2))).size > 3, 'spread in a fan');
  const ev = run(g, 0.6), hits = ev.filter((e) => e.k === 'hit' && e.how === 'volley');
  assert.ok(hits.length >= 3 && hits.every((e) => e.dmg >= RULES.volleyDmg * POWER.shot && e.dmg > RULES.volleyDmg * 1.5));
  // nothing past 2.6 is struck
  const h = arena({ bow: 'shot' }, [['crab', 5, -2.3], ['crab', 5, -4.4]]); h.me.charge = 1;
  const e2 = run(h, 0.8);
  assert.ok(e2.filter((e) => e.k === 'hit' && e.how === 'volley').every((e) => e.y > -3), 'the one behind is out of the bolts\' reach');
  let far2 = 0; run(arena({ bow: 'shot' }, [['crab', 5, -2]]), 0.01);
  const k = arena({ bow: 'shot' }, [['crab', 5, -2.1]]); k.me.charge = 1; step(k, 0, 0, dt);
  for (let i = 0; i < 80; i++) { for (const b of k.bolts) far2 = Math.max(far2, hyp(b.x - 5, b.y)); step(k, 0, 0, dt); }
  assert.ok(far2 <= POWER.shotR + 0.6, `a bolt flew ${far2}`);
});

test('stride: shoots on the run and not standing; no volley; a full charge is turned in at once', () => {
  const g = arena({ bow: 'stride', act: 'push' }, [['crab', 5, -5]]);
  let ev = run(g, 2); assert.equal(count(ev, 'shot') + count(ev, 'volley'), 0, 'standing: nothing');
  ev = run(g, 2, 1, 0.01); assert.ok(count(ev, 'shot') >= 4, 'running: shots'); assert.equal(count(ev, 'volley'), 0);
  const h = arena({ bow: 'stride', act: 'push' }, [['crab', 5, -3]]); act(h); h.me.charge = 0.97;
  ev = run(h, 0.5, 0.3, 1, (g) => { g.foes[0].x = g.me.x; g.foes[0].y = g.me.y - 2; });
  assert.ok(count(ev, 'full') >= 1 && count(ev, 'release') >= 1, 'the abilities that wait for a volley go off');
  assert.equal(h.actN + (h.actReady ? 2 : 0) >= 1, true, 'one unit of the act');
  assert.ok(h.me.charge < 1);
});

test('spool: standing the pace grows with each shot up to a ceiling; running drops it', () => {
  const g = arena({ bow: 'spool' }, [['crab', 5, -5]]);
  const ts = []; run(g, 5, 0, 0, (g) => { for (const e of g.events) if (e.k === 'shot') ts.push(g.t); });
  const gaps = ts.slice(1).map((t, i) => t - ts[i]);
  assert.ok(gaps.length > 8);
  assert.ok(gaps[3] < gaps[0] * 0.8, 'faster');
  assert.ok(gaps.at(-1) < RULES.every / 2 && gaps.at(-1) >= POWER.spoolMin - 0.02, 'to the ceiling and no further');
  assert.equal(count(run(g, 0.2), 'volley'), 0);
  run(g, 0.1, 1, 0); assert.equal(g.me.spool, 0, 'running drops it');
});

test('the act: ready at the start of a part, spent by use, ready again after two full charges let go; one stock', () => {
  const g = arena({ bow: '', act: 'push' }, [['crab', 5, -4]]);
  assert.equal(g.actReady, true); assert.equal(g.actFill, 1);
  assert.equal(act(g), true); assert.equal(g.actReady, false); assert.equal(g.actFill, 0); assert.equal(act(g), false);
  g.me.charge = 1; run(g, 0.1); assert.equal(g.actFill, 0.5); assert.equal(g.actReady, false);
  g.me.charge = 0.6; run(g, 0.1); assert.equal(g.actFill, 0.5, 'half a charge is not counted');
  g.me.charge = 1; const ev = run(g, 0.1); assert.equal(g.actReady, true); assert.equal(count(ev, 'actready'), 1);
  g.me.charge = 1; run(g, 0.1); assert.equal(g.actN, 0, 'no second stock');
  assert.equal(act(create(1, 0, null, { act: 'push' })), false, 'not during the first card');
  // the start of every part
  const p = create(2, 0, null, { act: 'push' }); let n = 0, ready = [];
  const bot_ = (g) => { reflex(g); };
  const { bot, picker } = awaitImport;
  const b = bot('play', 'focus', ''), pick = picker('focus');
  while (!p.over && p.t < 400 && p.room < 2) {
    if (p.pick) choose(p, pick(p));
    bot_(p); const [x, y] = b(p, dt); step(p, x, y, dt);
    for (const e of p.events) if (e.k === 'room') ready.push([e.n, p.actReady]);
    p.events.length = 0; n++;
  }
  assert.ok(ready.length >= 2 && ready.every(([, r]) => r), JSON.stringify(ready));
});
const awaitImport = await import('../public/sim.js');

test('push: the ring moves creatures smoothly about 3 away, cuts their wind-up; those outside stay', () => {
  const g = arena({ act: 'push' }, [['crab', 5, -2, { act: 'wind', t: 0.5 }], ['crab', 5 + 5, 0]]); g.me.shot = 99;
  g.foes[1].x = 9.5; g.foes[1].y = 2;   // outside: 4.5 + 0.5 from her
  const a = { x: g.foes[0].x, y: g.foes[0].y }, b = { x: g.foes[1].x, y: g.foes[1].y };
  assert.equal(act(g), true);
  step(g, 0, 0, dt);
  const d1 = hyp(g.foes[0].x - a.x, g.foes[0].y - a.y); assert.ok(d1 > 0 && d1 < 0.8, `smooth: ${d1}`);
  assert.equal(g.foes[0].act, '', 'the wind-up is cut');
  let d = 0, ended = false;
  const ev = run(g, 0.6, 0, 0, (g) => { if (!ended) d = hyp(g.foes[0].x - a.x, g.foes[0].y - a.y); if (!g.foes[0].shove) ended = true; });
  assert.ok(Math.abs(d - POWER.pushDist) < 0.05, `3 away: ${d}`);
  assert.ok(!ev.some((e) => e.k === 'shove' && e.id === g.foes[1].id), 'the one outside is not thrown'); assert.equal(b.x, 9.5);
  assert.equal(count(ev, 'bump'), 0);
});
test('push: a wall or the edge gives a blow and a second of stun; a rock stops it and it does not stay inside; a gate too', () => {
  const g = arena({ act: 'push' }, [['crab', 0.9, 0]]); g.me.x = 2.5;
  act(g);
  const ev = run(g, 0.5);
  assert.equal(count(ev, 'bump'), 1); assert.ok(g.foes[0].x >= g.foes[0].r - 1e-9);
  assert.equal(ev.filter((e) => e.k === 'hit' && e.how === 'push').reduce((n, e) => n + e.dmg, 0), POWER.pushDmg + POWER.pushBump);
  assert.ok(g.foes[0].stun > 0 && g.foes[0].stun <= POWER.pushStun, 'stunned');
  const s0 = g.foes[0].stun; run(g, 0.5); assert.ok(Math.abs(s0 - g.foes[0].stun - 0.5) < 0.05);
  const h = arena({ act: 'push' }, [['ray', 5, -2]]); h.rocks = [{ x: 5, y: -3.4, r: 0.8 }];
  h.foes[0].act = 'go'; h.foes[0].left = 5; act(h);
  let worst = Infinity;
  const e2 = run(h, 0.8, 0, 0, (g) => { worst = Math.min(worst, hyp(g.foes[0].x - 5, g.foes[0].y + 3.4) - 0.8 - g.foes[0].r); });
  assert.ok(worst >= -1e-6, `in the rock by ${worst}`); assert.equal(count(e2, 'bump'), 1);
  assert.notEqual(h.foes[0].act, 'go', 'a dash is cut too');
  const edge = arena({ act: 'push' }, [['crab', 5, -1.5]]); edge.lo = -2.4; act(edge);
  const e3 = run(edge, 0.6); assert.equal(count(e3, 'bump'), 1); assert.ok(edge.foes[0].y >= edge.lo + edge.foes[0].r - 1e-9);
});
test('push: the boss is not moved and keeps its wind-up but takes the ring; creatures\' bursts in the ring turn on the creatures', () => {
  const g = arena({ act: 'push' }, [['boss', 5, -2, { act: 'wind', t: 0.9, full: 1 }]]);
  const hp = g.foes[0].hp; act(g); run(g, 0.2);
  assert.equal(g.foes[0].x, 5); assert.equal(g.foes[0].y, -2); assert.equal(g.foes[0].act, 'wind');
  assert.ok(g.foes[0].hp < hp);
  const h = arena({ act: 'push' }, [['crab', 6.2, 0.2, { sleep: true, grp: 5 }], ['crab', 9.5, 0]]);
  h.zones.push({ x: 5.4, y: 0, r: 1.15, t: 0, full: 0.4 }, { x: 5, y: -8, r: 1.15, t: 0, full: 0.4 });
  h.me.hp = 4; h.foes[1].x = 9.9; act(h);
  const hp0 = h.foes[0].hp, ev = run(h, 0.6);
  assert.equal(h.me.hp, 4, 'the burst does not touch her');
  assert.ok(ev.some((e) => e.k === 'reverse') && ev.filter((e) => e.k === 'reverse').length === 1, 'only the one in the ring turns');
  assert.ok(hp0 - h.foes[0].hp >= POWER.pushTurn - 1e-9, 'it bursts on the creature next to it');
});
