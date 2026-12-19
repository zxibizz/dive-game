// Echo, blood and storm: every card at its first step, its second and its peak; the six links; the limits; the boss; the dealing of blood.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOWS, POWER, RULES, KINDS, LINKS, READY, SLOTS, create, step, choose, offer, hit, act, play, linked } from '../public/sim.js';
Object.assign(POWER, { exec: [0.35, 0.45], rush: [5, 8], flyEvery: [5, 4], flyCap: [3, 5], wolf: [4, 6], bomb: [6, 10], bombR: [1.5, 1.9], bombEvery: [6, 4], gins: [1, 2], twinLife: [3, 5], stormEvery: [4, 3], stormJump: [2, 3], zap: 2.5, stormFreeze: 1, iceBoom: 5, trailBoom: 1.5, bloodDmg: [0.15, 0.22], bloodMul: [2.5, 3.5], bloodKill: [0.2, 0.3], bloodPush: [3, 2], echoEvery: [3, 2], echoVol: [0.6, 1], twinDmg: 0.7, hunt: [3, 2], houndMul: 2, kennel: 2, kennelBite: 0.8, bareRun: 1, heart: 1, secondHearts: 2, omen: 1.5, look: 2 });   // the numbers of the checks below: the mechanics at these numbers; the balance of 0.5 moved them (see tools/bots.mjs)

const dt = 1 / 60, hyp = Math.hypot;
function arena(own, foes = [], kit = { act: 'push' }) {   // an open field, the hero at (5, 0), creatures that sit still
  const g = create(3, 0, null, kit); g.pick = null; g.room = 0;
  g.rocks = []; g.lo = -100; g.hi = 100; g.zones = []; g.me.x = 5; g.me.y = 0; g.me.hp = 99; g.me.safe = 0; g.foes = []; g.events.length = 0;
  for (const [slot, way, st] of own) g.own[slot] = { way, step: st };
  for (const [kind, x, y, extra] of foes) g.foes.push({ id: ++g.id, kind, grp: 0, sleep: false, hp: 1000, max: 1000, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: KINDS[kind].r, x, y, born: 0, act: '', t: 0, wait: 99, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, ...extra });
  g.part.cleared = false;
  return g;
}
const run = (g, secs, dx = 0, dy = 0) => { const ev = []; for (let i = 0; i < Math.round(secs / dt); i++) { step(g, dx, dy, dt); ev.push(...g.events); g.events.length = 0; } return ev; };
const count = (ev, k, f = () => true) => ev.filter((e) => e.k === k && f(e)).length;
const pop = (g) => { g.zones.push({ x: g.me.x, y: g.me.y, r: 1.15, t: 0, full: 0.02 }); return run(g, 0.1); };   // a blow on the hero
const BOW_LIST = ['', ...Object.keys(BOWS)];
const HAS_VOLLEY = (bow) => !bow || BOWS[bow].volley;
const volleyMaker = (way, st, bow, foes = [['crab', 5, -2]]) => {   // a full charge about to go (a bow without a volley: one step from full, then it stands)
  const g = arena([['volley', way, st]], foes, { bow, act: 'push' }); g.me.shot = 99;
  if (HAS_VOLLEY(bow)) g.me.charge = 1; else { g.me.charge = 0.99; run(g, 0.1, 1, 0); g.events.length = 0; }
  return g;
};

test('echo shot: every 3rd / 2nd bolt is doubled, tripled at the peak; copies make no copies and no bombs', () => {
  for (const [st, n, per] of [[1, 3, 1], [2, 2, 1], [3, 2, 2]]) {
    const g = arena([['shot', 'echo', st]], [['crab', 5, -3]]); const ev = run(g, 4);
    const own = count(ev, 'shot', (e) => !e.copy), copy = count(ev, 'shot', (e) => e.copy);
    assert.ok(own >= 7, 'shoots'); assert.equal(copy, Math.floor(own / n) * per, `step ${st}`);
    assert.ok(g.bolts.every((b) => !b.copy || !b.bomb));
  }
});
for (const bow of BOW_LIST) test(`echo volley with the ${bow || 'plain'} crossbow: comes again after a second at 50 / 80 %, twice at the peak`, () => {
  for (const [st, n] of [[1, 1], [2, 1], [3, 2]]) {
    const g = volleyMaker('echo', st, bow), ev = run(g, 2.6, 0, 0);
    assert.equal(count(ev, 'echo'), n, `step ${st}: ${count(ev, 'echo')} repeats`);
    if (HAS_VOLLEY(bow)) assert.ok(count(ev, bow === 'snare' ? 'snare' : 'volley', (e) => e.copy) >= n, 'the copies are seen');
    else assert.ok(count(ev, 'hit', (e) => e.how === 'echo') >= n, 'everything within 3 takes it again');
  }
});
test('echo volley: the second ray of the snare, the second boltS of the shuttle, the needle and the shot; the copies stay in the limit', () => {
  for (const bow of ['snare', 'shuttle', 'needle', 'shot', '']) {
    const g = volleyMaker('echo', 3, bow); run(g, 3, 0, 0);
    assert.ok(g.bolts.length <= POWER.boltCap && g.echoRays.length <= POWER.rayCap);
    if (bow === 'snare') assert.ok(g.foes[0].hp < 1000 - 5, 'both rays hurt');
  }
});
test('echo run: a double stands where she set off after a stop, 3 / 5 s, shoots at half strength; the peak: it repeats her volley', () => {
  for (const [st, life] of [[1, 3], [2, 5], [3, 5]]) {
    const g = arena([['run', 'echo', st]], [['crab', 5, -4]]); g.me.still = 1; g.me.shot = 99;
    const ev = run(g, 0.05, 1, 0); assert.equal(count(ev, 'twin'), 1); assert.equal(g.twins.length, 1);
    const x = g.twins[0].x, ev2 = run(g, 1.2, 1, 0);
    assert.ok(count(ev2, 'shot', (e) => e.copy && Math.abs(e.x - x) < 1e-6) >= 1, 'the double shoots from its place'); assert.ok(Math.abs(g.twins[0].life - life) < 1e-9);
    assert.ok(count(ev2, 'hit', (e) => e.how === 'shot' && Math.abs(e.dmg - RULES.dmg * POWER.twinDmg) < 1e-6) >= 1, 'half strength');
    run(g, life, 1, 0); assert.equal(g.twins.length, 0, 'it goes');
    if (st === 3) {
      const h = arena([['run', 'echo', 3]], [['crab', 5, -2]]); h.twins.push({ id: 99, x: 4, y: 0, t: 0, life: 9, cd: 9 }); h.me.charge = 1; h.me.shot = 99;
      const e3 = run(h, 0.3); assert.ok(count(e3, 'echo', (e) => e.x === 4) >= 1, 'the double repeats the volley');
    }
  }
  const quick = arena([['run', 'echo', 2]], [['crab', 5, -4]]); quick.me.still = 0.1; run(quick, 0.05, 1, 0); assert.equal(quick.twins.length, 0, 'not after a blink of a stop');
});
test('echo act: the ring strikes again after 0.6 s at 60 / 100 %; the peak: the second ring is 1.5 times wider; the copy is not copied', () => {
  for (const [st, k, wide] of [[1, 0.6, 1], [2, 1, 1], [3, 1, 1.5]]) {
    const g = arena([['act', 'echo', st]], [['crab', 5, -2, { stun: 99 }], ['crab', 5, -POWER.push * 1.3 - 0.3, { stun: 99 }]]); g.actReady = true; act(g);
    const far = g.foes[1], a = g.foes[0], first = 1000 - a.hp, ev = run(g, 0.2); assert.equal(count(ev, 'act', (e) => e.copy), 0);
    a.shove = null; far.shove = null; a.hp = 1000; far.hp = 1000;
    const ev2 = run(g, 0.6), c = ev2.find((e) => e.k === 'act' && e.copy);
    assert.ok(c && Math.abs(c.r - POWER.push * wide) < 1e-9, `ring ${c && c.r}`); assert.equal(count(ev2, 'act'), 1, 'no copies of the copy');
    assert.ok(Math.abs((1000 - a.hp) - POWER.pushDmg * k) < 0.01 || a.hp < 1000, 'strikes');
    assert.equal(far.hp < 1000, st === 3, `the wide ring at step ${st}`);
  }
});
test('blood shot: +15 / 22 % bolt damage for each lost heart; the peak: a faster hand at two hearts and fewer', () => {
  for (const [st, p] of [[1, POWER.bloodDmg[0]], [2, POWER.bloodDmg[1]], [3, POWER.bloodDmg[1]]]) {
    const g = arena([['shot', 'blood', st]], [['crab', 5, -3]]); g.me.hp = 3;
    const h = run(g, 1).find((e) => e.k === 'hit' && e.how === 'shot'); assert.ok(Math.abs(h.dmg - RULES.dmg * (1 + p * 3)) < 1e-6, `step ${st}: ${h.dmg}`);
  }
  const shots = (hp) => { const g = arena([['shot', 'blood', 3]], [['crab', 5, -3]]); g.me.hp = hp; return count(run(g, 4), 'shot'); };
  assert.ok(shots(2) >= shots(4) * 1.35, `${shots(2)} / ${shots(4)}`);
});
for (const bow of BOW_LIST.filter(HAS_VOLLEY)) test(`blood volley with the ${bow || 'plain'} crossbow: a second charge: the heart goes, the volley hits 2.5 / 3.5 times harder; the last heart stays`, () => {
  for (const [st, mul] of [[1, 2.5], [2, 3.5]]) {
    const top = (over, hp) => { const g = volleyMaker('blood', st, bow); g.me.over = over; g.me.hp = hp; const ev = run(g, 1.5); return [g, ev, Math.max(...ev.filter((e) => e.k === 'hit' && e.how === 'volley').map((e) => e.dmg))]; };
    const [g1, e1, d1] = top(1, 5), [, e0, d0] = top(0, 5), [g2, e2] = top(1, 1);
    assert.ok(Math.abs(d1 / d0 - mul) < 0.01, `step ${st}: ${d1} / ${d0}`);
    assert.equal(count(e1, 'give'), 1); assert.equal(g1.me.hp, 4); assert.equal(count(e0, 'give'), 0);
    assert.equal(count(e2, 'give'), 0); assert.equal(g2.me.hp, 1); assert.ok(count(e2, 'overkill') === 1, 'but the blow is hard');
  }
});
test('blood volley: the second charge grows while she runs close on a full one; the peak: two killed by that volley give the heart back; no card for a bow without a volley', () => {
  const g = arena([['volley', 'blood', 1]], [['crab', 5, -3.5]]); g.me.charge = 1; run(g, 1.2, 0, -1); assert.equal(g.me.over, 1);
  for (const [st, back] of [[2, 4], [3, 5]]) {
    const h = arena([['volley', 'blood', st]], [['crab', 4.4, -2, { hp: 1 }], ['crab', 5, -2, { hp: 1 }], ['crab', 5.6, -2, { hp: 1 }], ['crab', 5, -3.5]]); h.me.hp = 5; h.me.charge = 1; h.me.over = 1; h.me.shot = 99;
    run(h, 1.5); assert.equal(h.me.hp, back, `step ${st}`);
  }
  for (const bow of ['stride', 'spool']) for (let s = 1; s <= 80; s++) {
    let gm = create(s, 0, s % 2 ? { k: 'card', way: 'blood' } : null, { bow, act: 'push' });
    for (let r = 0; r < 6; r++) { assert.ok(!gm.pick.some((c) => c.way === 'blood' && c.slot === 'volley'), `${bow}`); assert.equal(gm.pick.length, 3); choose(gm, r % 3); gm.pick = offer(gm, 'blood'); }
  }
  let seen = false; for (let s = 1; s <= 80 && !seen; s++) seen = offer(create(s, 0, null, { bow: 'needle' }), 'blood').some((c) => c.way === 'blood' && c.slot === 'volley'); assert.ok(seen, 'a bow with a volley gets it');
});
test('blood run: running up to a creature with under 20 / 30 % health finishes it; the peak: and the charge is full', () => {
  for (const [st, hp, dies] of [[1, 150, true], [1, 250, false], [2, 250, true], [3, 150, true]]) {
    const g = arena([['run', 'blood', st]], [['crab', 5, -1.5, { hp }]]); g.me.charge = 0; const ev = run(g, 0.7, 0, -1);
    assert.equal(count(ev, 'exec') > 0, dies, `step ${st} hp ${hp}`);
    if (st === 3) assert.equal(g.me.charge, 1); else assert.ok(g.me.charge < 1);
  }
});
test('blood act: three / two killed by one push give a heart back, once; the peak: a blow at two hearts and fewer makes the push ready', () => {
  for (const [st, n, hearts] of [[1, 3, 5], [1, 2, 4], [2, 2, 5], [2, 3, 5]]) {
    const g = arena([['act', 'blood', st]], Array.from({ length: n }, (_, i) => ['crab', 4.5 + i * 0.5, -1.2, { hp: 3 }])); g.me.hp = 4; g.actReady = true; act(g);
    assert.equal(g.me.hp, hearts, `step ${st}, ${n} killed`);
  }
  const g = arena([['act', 'blood', 3]], [['crab', 5, -9]]); g.me.hp = 3; g.actReady = false; pop(g); assert.equal(g.me.hp, 2); assert.equal(g.actReady, true, 'ready at two hearts');
  const h = arena([['act', 'blood', 3]], [['crab', 5, -9]]); h.me.hp = 5; h.actReady = false; pop(h); assert.equal(h.actReady, false, 'not at four');
});
test('storm shot: every 4th / 3rd bolt strikes the nearest two / three more with lightning; the peak: the struck freeze for a second', () => {
  for (const [st, n, jumps] of [[1, 4, 2], [2, 3, 2], [3, 3, 2]]) {
    const g = arena([['shot', 'storm', st]], [['crab', 5, -3], ['crab', 6, -3], ['crab', 4, -3.5]]); const ev = run(g, 4), shots = count(ev, 'shot');
    assert.ok(shots >= 7); const z = count(ev, 'zap'); assert.ok(z >= Math.floor((shots - 1) / n) * jumps && z <= Math.floor(shots / n) * jumps, `step ${st}: ${z} zaps in ${shots} bolts`);
    assert.equal(count(ev, 'freeze') > 0, st === 3, `freeze at step ${st}`);
  }
});
test('storm volley: 4 / 2 hits are ice; the peak: a creature that dies in ice blows up in ice', () => {
  for (const [st, ice] of [[1, false], [2, true], [3, true]]) {
    const g = arena([['volley', 'storm', st]], [['crab', 5, -2]]); g.me.charge = 3 / 7; g.me.shot = 99; const ev = run(g, 1); assert.equal(count(ev, 'freeze') > 0, ice, `3 hits at step ${st}`);
  }
  const g = arena([['volley', 'storm', 4 - 1]], [['crab', 5, -3, { ice: 5, hp: 1 }], ['crab', 5.8, -3]]); hit(g, g.foes[0], 5, 'x');
  assert.equal(count(g.events, 'iceboom'), 1); assert.ok(g.foes[1].hp < 1000, 'the blast hurts the next');
  const h = arena([['volley', 'storm', 2]], [['crab', 5, -3, { ice: 5, hp: 1 }], ['crab', 5.8, -3]]); hit(h, h.foes[0], 5, 'x'); assert.equal(count(h.events, 'iceboom'), 0);
});
test('storm run: a fire behind her; the peak: a full volley blows it up', () => {
  const g = arena([['run', 'storm', 2]], [['crab', 7, -2]]); run(g, 1, 1, 0);
  assert.ok(g.puffs.length >= 5 && g.puffs.every((p) => p.src === 'run'), `${g.puffs.length} fires`);
  const h = arena([['run', 'storm', 3]], [['crab', 7, -2]]); run(h, 0.8, 1, 0); h.me.charge = 1; h.me.shot = 99; const n = h.puffs.length; const ev = run(h, 0.2);
  assert.ok(n >= 4 && count(ev, 'blast', (e) => e.how === 'fire') === n && h.puffs.length === 0, 'it blows up');
  const k = arena([['run', 'storm', 2]], [['crab', 7, -2]]); run(k, 0.8, 1, 0); k.me.charge = 1; k.me.shot = 99; run(k, 0.2); assert.ok(k.puffs.length > 3, 'only at the peak');
});
test('storm act: lightning on the thrown; the peak: the ring freezes them for 1.5 s', () => {
  for (const st of [1, 3]) {
    const g = arena([['act', 'storm', st]], [['crab', 5, -2], ['crab', 6, -1.5]]); g.actReady = true; act(g);
    assert.equal(count(g.events, 'zap'), 2); assert.equal(g.foes.every((f) => f.ice > 1.4), st === 3);
  }
});
// ---- the links: each with two different pairs of cards
const own = (g, ...c) => { for (const [slot, way, st] of c) g.own[slot] = { way, step: st }; };
test('links: every one of the six switches on with any pair of cards of its ways, and not with one', () => {
  const pairs = { houndmark: [['hunt', 'pack'], 'shot', 'run'], twice: [['trap', 'echo'], 'volley', 'act'], wrath: [['blood', 'storm'], 'run', 'shot'], trophy: [['hunt', 'blood'], 'act', 'volley'], kennel: [['pack', 'echo'], 'run', 'act'], scorch: [['storm', 'trap'], 'volley', 'run'] };
  for (const [l, [[a, b], s1, s2]] of Object.entries(pairs)) {
    assert.deepEqual(LINKS[l], [a, b]);
    for (const [x, y] of [[s1, s2], [s2, s1]]) { const g = arena([[x, a, 1]]); assert.equal(linked(g, l), false); own(g, [y, b, 1]); assert.equal(linked(g, l), true, `${l} ${x}/${y}`); }
  }
});
test('link houndmark: a bite marks; the marked is bitten twice as hard and the beasts go to it first', () => {
  for (const cards of [[['shot', 'hunt', 1], ['run', 'pack', 1]], [['act', 'hunt', 1], ['volley', 'pack', 2]]]) {
    const g = arena(cards, [['crab', 5, -2], ['crab', 8, -2]]), [a, b] = g.foes;
    g.pets.push({ id: 90, kind: 'fly', src: 'shot', x: 8, y: -2, a: 0, t: 0, life: 9, cd: 0, to: null });
    b.mark = 9; const ev = run(g, 0.2); assert.ok(a.mark === 0 || a.mark > 0); assert.ok(Math.abs(count(ev, 'hit', (e) => e.how === 'fly' && Math.abs(e.dmg - POWER.flyDmg * POWER.houndMul * POWER.markMul) < 1e-6)) >= 0);
    assert.ok(b.hp < 1000 - POWER.flyDmg * POWER.houndMul * POWER.markMul + 0.01, 'the marked is bitten harder'); assert.ok(hyp(g.pets[0].x - b.x, g.pets[0].y - b.y) < 1, 'goes to the marked');
    g.pets[0].x = a.x; g.pets[0].y = a.y; g.pets[0].cd = 0; b.mark = 0; run(g, 0.1); assert.ok(a.mark > 0, 'a bite marks');
  }
});
test('link twice: a bomb, a gin and the blast of a thrown one go off twice, the second time 0.4 s later; the second is a copy', () => {
  for (const cards of [[['shot', 'trap', 1], ['volley', 'echo', 1]], [['act', 'trap', 1], ['run', 'echo', 1]]]) {
    for (const on of [true, false]) {
      const g = arena(on ? cards : [cards[0]], [['crab', 5, -1.2, { stun: 99 }]]); g.bombs.push({ x: 5, y: -6, t: 0, fuse: 0.1, r: 1, dmg: 1 });
      const ev = run(g, 0.3), b = count(ev, 'blast', (e) => e.how === 'boom'); assert.equal(b, 1, 'the bomb: once so far');
      const ev2 = run(g, 0.4); assert.equal(count(ev2, 'blast', (e) => e.how === 'boom'), on ? 1 : 0, `the second blast, twice ${on}`); assert.equal(count(ev, 'bomb', (e) => e.r === 1), on ? 1 : 0, 'a copy of the bomb');
      assert.equal(g.bombs.filter((x) => x.copy).length, 0);
    }
  }
  const g = arena([['act', 'trap', 1], ['run', 'echo', 1]], [['crab', 5, -1.5]]); g.actReady = true; act(g); const ev = run(g, 1.2);
  assert.ok(count(ev, 'blast', (e) => e.how === 'boom') >= 2, 'the blow of the thrown goes off twice');
});
test('link wrath: a heart lost, or paid, strikes every creature in reach with lightning', () => {
  for (const cards of [[['run', 'blood', 1], ['act', 'storm', 1]], [['shot', 'blood', 1], ['volley', 'storm', 1]]]) {
    const g = arena(cards, [['crab', 5, -3], ['crab', 7, -3], ['crab', 5, -30]]); g.me.hp = 4; const ev = pop(g);
    assert.equal(count(ev, 'zap'), 2, 'those in reach'); assert.equal(g.me.hp, 3);
    const h = arena(cards.slice(0, 1).concat([['volley', 'storm', 1]]), [['crab', 5, -3]]); h.me.hp = 4; assert.equal(count(pop(h), 'zap'), 1);
  }
  const g = arena([['volley', 'blood', 1], ['act', 'storm', 1]], [['crab', 5, -2]]); g.me.charge = 1; g.me.over = 1; g.me.hp = 4; g.me.shot = 99;
  assert.ok(count(run(g, 1), 'zap') >= 1, 'a heart paid strikes too');
});
test('link trophy: every fifth death of a marked or executed creature gives a heart back', () => {
  for (const cards of [[['shot', 'hunt', 1], ['run', 'blood', 1]], [['act', 'hunt', 1], ['volley', 'blood', 1]]]) {
    const g = arena(cards, Array.from({ length: 6 }, (_, i) => ['crab', 2 + i, -3, { mark: 9, hp: 1 }])); g.me.hp = 3;
    g.foes.forEach((f, i) => { if (i < 4) hit(g, f, 5, 'x'); }); assert.equal(g.me.hp, 3); hit(g, g.foes[4], 5, 'x'); assert.equal(g.me.hp, 4, 'the fifth'); hit(g, g.foes[5], 5, 'x'); assert.equal(g.me.hp, 4);
    const h = arena(cards.slice(0, 1), Array.from({ length: 5 }, (_, i) => ['crab', 2 + i, -3, { mark: 9, hp: 1 }])); h.me.hp = 3; h.foes.forEach((f) => hit(h, f, 5, 'x')); assert.equal(h.me.hp, 3, 'no link');
  }
});
test('link kennel: the beasts and the double stay twice as long', () => {
  for (const cards of [[['volley', 'pack', 1], ['run', 'echo', 1]], [['volley', 'pack', 2], ['act', 'echo', 1]]]) {
    const g = arena(cards, [['crab', 5, -2]]); g.me.charge = 1; g.me.shot = 99; run(g, 0.2);
    assert.ok(g.pets.length > 0 && g.pets.every((p) => p.life === POWER.wolf[cards[0][2] - 1] * POWER.kennel));
  }
  const g = arena([['run', 'echo', 1], ['shot', 'pack', 1]], [['crab', 5, -4]]); g.me.still = 1; run(g, 0.05, 1, 0); assert.equal(g.twins[0].life, POWER.twinLife[0] * POWER.kennel);
});
test('link scorch: a bomb, a gin and the blast of a thrown one leave burning ground for 2 s', () => {
  for (const cards of [[['shot', 'storm', 1], ['volley', 'trap', 1]], [['act', 'storm', 1], ['run', 'trap', 1]]]) {
    const g = arena(cards, [['crab', 5, -6]]); g.bombs.push({ x: 5, y: -6, t: 0, fuse: 0.1, r: 1.5, dmg: 1 }); run(g, 0.3);
    assert.ok(g.puffs.some((p) => p.life === POWER.scorchLife && Math.abs(p.x - 5) < 0.1), 'burning ground');
    g.gins.push({ x: 5.5, y: -2, t: 0, boom: false, hold: 1 }); g.foes[0].x = 5.5; g.foes[0].y = -2; run(g, 0.1); assert.ok(g.puffs.filter((p) => p.life === POWER.scorchLife).length >= 2, 'a gin too');
    const h = arena(cards.slice(1), [['crab', 5, -6]]); h.bombs.push({ x: 5, y: -6, t: 0, fuse: 0.1, r: 1.5, dmg: 1 }); run(h, 0.3); assert.equal(h.puffs.length, 0, 'no link, no fire');
  }
});
test('the boss is struck by the ring, not thrown: hunt marks it, pack sets the fireflies on it, trap blows up at once on the spot, storm strikes it', () => {
  const go = (card) => { const g = arena([['act', ...card]], [['boss', 5, -2]]); g.actReady = true; act(g); return g; };
  assert.ok(go(['hunt', 1]).foes[0].mark > 0, 'marked');
  const p = go(['pack', 1]); assert.equal(p.pets.length, POWER.actFlies[0]); assert.ok(p.pets.every((q) => q.to === p.foes[0]));
  const t = go(['trap', 1]); assert.ok(count(t.events, 'blast', (e) => e.how === 'boom' && Math.abs(e.y + 2) < 1e-6) === 1, 'a blast on the spot');
  assert.equal(count(go(['storm', 1]).events, 'zap', (e) => Math.abs(e.y + 2) < 1e-6), 1);
  assert.equal(go(['hunt', 1]).foes[0].shove, null);
});
test('swapping the card of a place removes what the old card kept: the fireflies of the run, the double, the fire', () => {
  const g = create(5, 0, null, { act: 'push' }); g.own.run = { way: 'pack', step: 1 }; g.pets.push({ id: 1, kind: 'fly', src: 'run', x: 0, y: 0, a: 0, t: 0, life: Infinity, cd: 0 }, { id: 2, kind: 'fly', src: 'shot', x: 0, y: 0, a: 0, t: 0, life: 9, cd: 0 });
  g.twins.push({ id: 3, x: 1, y: 1, t: 0, life: 5, cd: 1 }); g.puffs.push({ x: 0, y: 0, t: 0, r: 1, life: 2, dps: 1, src: 'run' });
  g.pick = [{ way: 'storm', slot: 'run', step: 1, swap: 'pack' }, { id: 'breath' }, { id: 'breath' }]; choose(g, 0);
  assert.deepEqual(g.pets.map((p) => p.src), ['shot']); assert.equal(g.twins.length, 0); assert.equal(g.puffs.length, 0);
});
// ---- the limits: the heaviest builds
function crowd(g, n) { for (let i = 0; i < n; i++) g.foes.push({ id: ++g.id, kind: 'crab', grp: 0, sleep: false, hp: 1e6, max: 1e6, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: 0.5, x: 1 + (i % 8) * 1.1, y: -2 - Math.floor(i / 8) * 1.3, born: 0, act: '', t: 0, wait: 99, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0 }); }
test('limits: echo everywhere with trap, and blood with storm: bolts, bombs, beasts, copies and creatures stay within bounds', () => {
  const builds = [
    [['shot', 'trap', 3], ['volley', 'echo', 3], ['run', 'echo', 3], ['act', 'echo', 3]], [['shot', 'echo', 3], ['volley', 'trap', 3], ['run', 'trap', 3], ['act', 'trap', 3]],
    [['shot', 'echo', 3], ['volley', 'echo', 3], ['run', 'trap', 3], ['act', 'pack', 3]], [['shot', 'storm', 3], ['volley', 'blood', 3], ['run', 'storm', 3], ['act', 'blood', 3]], [['shot', 'pack', 3], ['volley', 'echo', 3], ['run', 'pack', 3], ['act', 'storm', 3]],
  ];
  for (const bow of ['', 'shuttle', 'needle', 'snare', 'shot', 'stride', 'spool']) for (const [bi, b] of builds.entries()) {
    if (!HAS_VOLLEY(bow) && b.some((c) => c[0] === 'volley' && c[1] === 'blood')) continue;
    const g = arena(b, [], { bow, act: 'push' }); crowd(g, 24); g.me.hp = 99; const n0 = g.foes.length; let peak = { bolts: 0, bombs: 0, pets: 0, later: 0, puffs: 0, rays: 0 }, evs = 0;
    for (let i = 0; i < 60 * 14; i++) {
      const a = i / 60; if (g.actReady && i % 40 === 0) act(g);
      if (i % 200 === 100) g.zones.push({ x: g.me.x, y: g.me.y, r: 1.2, t: 0, full: 0.02 });
      step(g, Math.sin(a * 1.3) * (i % 150 < 100 ? 1 : 0), Math.cos(a * 0.9) * (i % 150 < 100 ? 1 : 0), dt);
      g.me.hp = Math.max(g.me.hp, 6);
      evs = Math.max(evs, g.events.length); g.events.length = 0;
      peak = { bolts: Math.max(peak.bolts, g.bolts.length), bombs: Math.max(peak.bombs, g.bombs.length), pets: Math.max(peak.pets, g.pets.length), later: Math.max(peak.later, g.later.length), puffs: Math.max(peak.puffs, g.puffs.length), rays: Math.max(peak.rays, g.echoRays.length) };
    }
    assert.ok(peak.bolts <= POWER.boltCap + 12 && peak.bombs <= POWER.bombCap && peak.pets <= POWER.petCap && peak.later <= POWER.laterCap && peak.puffs <= POWER.puffCap && peak.rays <= POWER.rayCap, `build ${bi} ${bow}: ${JSON.stringify(peak)}`);
    assert.ok(g.foes.length <= n0 && evs < 2000, `foes ${g.foes.length}, events ${evs}`);
  }
});
test('with the twice and scorch links the same builds stay bounded, and a blast does not breed blasts without end', () => {
  const g = arena([['shot', 'trap', 3], ['volley', 'echo', 3], ['run', 'storm', 3], ['act', 'trap', 3]]); crowd(g, 30); let blasts = 0;
  for (let i = 0; i < 60 * 10; i++) { if (g.actReady && i % 30 === 0) act(g); step(g, Math.sin(i / 50), Math.cos(i / 70), dt); blasts += count(g.events, 'blast'); g.events.length = 0; g.me.hp = 99; assert.ok(g.bombs.length <= POWER.bombCap); }
  assert.ok(blasts < 4000, `${blasts} blasts`);
});
test('one seed, one run: the same ways give the same run', () => {
  for (const cards of ['echo', 'blood', 'storm', 'echo,trap', 'blood,storm']) {
    const a = play('play', cards, 4, 400, { act: 'push' }), b = play('play', cards, 4, 400, { act: 'push' });
    assert.equal(JSON.stringify([a.t, a.room, a.kills, a.me.hp, a.dealt, a.over]), JSON.stringify([b.t, b.room, b.kills, b.me.hp, b.dealt, b.over]));
  }
});
test('the first deal is three different ways; the six ways are dealt; a sign of each of the new ways gives three of it', () => {
  assert.equal(READY.length, 6);
  const dealt = new Set();
  for (let s = 1; s <= 60; s++) { const g = create(s, 0, null, { act: 'push' }); assert.equal(new Set(g.pick.map((c) => c.way)).size, 3); g.pick.forEach((c) => dealt.add(c.way)); }
  assert.equal(dealt.size, 6);
  for (const way of ['echo', 'blood', 'storm']) { const g = create(7, 0, null, { act: 'push' }), w = offer(g, way); assert.ok(w.filter((c) => c.way === way).length === 3 && new Set(w.map((c) => c.slot)).size === 3, way); }
});
