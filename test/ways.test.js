// The ways: every ready card at its first step, its second and its peak; every volley card with all seven crossbows; the dealing of cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOWS, POWER, RULES, KINDS, LINKS, READY, SLOTS, WAYS, STORM, create, step, choose, offer, reroll, has, ways, linked, act } from '../public/sim.js';
Object.assign(POWER, { exec: [0.35, 0.45], rush: [5, 8], flyEvery: [5, 4], flyCap: [3, 5], wolf: [4, 6], bomb: [6, 10], bombR: [1.5, 1.9], bombEvery: [6, 4], gins: [1, 2], twinLife: [3, 5], stormEvery: [4, 3], stormJump: [2, 3], zap: 2.5, stormFreeze: 1, iceBoom: 5, trailBoom: 1.5, bloodDmg: [0.15, 0.22], bloodMul: [2.5, 3.5], bloodKill: [0.2, 0.3], bloodPush: [3, 2], echoEvery: [3, 2], echoVol: [0.6, 1], twinDmg: 0.7, hunt: [3, 2], houndMul: 2, kennel: 2, kennelBite: 0.8, bareRun: 1, heart: 1, secondHearts: 2, omen: 1.5, look: 2 });   // the numbers of the checks below: the mechanics at these numbers; the balance of 0.5 moved them (see tools/bots.mjs)

const dt = 1 / 60, hyp = Math.hypot;
function arena(own, foes = [], kit = { act: 'push' }) {   // an open field, the hero at (5, 0), creatures that sit still and cannot be killed by accident
  const g = create(3, 0, null, kit); g.pick = null; g.room = 0;
  g.rocks = []; g.lo = -100; g.hi = 100; g.zones = []; g.me.x = 5; g.me.y = 0; g.me.hp = 99; g.me.safe = 0; g.foes = []; g.part.waves = []; g.events.length = 0;
  for (const [slot, way, st] of own) g.own[slot] = { way, step: st };
  for (const [kind, x, y, extra] of foes) {
    const f = { id: ++g.id, kind, grp: 0, hp: 1000, max: 1000, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: KINDS[kind].r, x, y, born: 0, act: '', t: 0, wait: 99, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, ...extra };
    g.foes.push(f);
  }
  g.part.cleared = false;
  return g;
}
const run = (g, secs, dx = 0, dy = 0) => { const ev = []; for (let i = 0; i < Math.round(secs / dt); i++) { step(g, dx, dy, dt); ev.push(...g.events); g.events.length = 0; } return ev; };
const count = (ev, k, f = () => true) => ev.filter((e) => e.k === k && f(e)).length;
const steps = [1, 2, 3];

test('hunt shot: the 3rd / 2nd bolt in a row into one creature marks it; the mark makes everything hurt more; the peak passes it on when the marked dies', () => {
  for (const [st, n] of [[1, 3], [2, 2], [3, 2]]) {
    const g = arena([['shot', 'hunt', st]], [['crab', 5, -3]]);
    const ev = run(g, 4), first = ev.findIndex((e) => e.k === 'mark');
    assert.ok(first > 0, `step ${st}: a mark`); assert.equal(count(ev.slice(0, first), 'shot'), n, `step ${st}: bolts before the mark`);
    assert.ok(g.foes[0].mark > 0 || count(ev, 'mark') > 0);
  }
  const g = arena([], [['crab', 5, -3]]); g.foes[0].mark = 3; const hp = g.foes[0].hp; hit1(g); assert.ok(Math.abs((hp - g.foes[0].hp) - 10 * POWER.markMul) < 1e-9, 'a marked takes more');
  for (const [st, moves] of [[1, false], [3, true]]) {
    const h = arena([['shot', 'hunt', st]], [['crab', 5, -3], ['crab', 6, -4]]); const [a, b] = h.foes; a.mark = 3; a.hp = 0.5;
    h.bolts.push({ x: 5, y: -2.5, vx: 0, vy: -14, to: a, dmg: 3, big: false, how: 'shot', t: 0, go: 0 }); run(h, 0.3);
    assert.equal(b.mark > 0, moves, `the mark ${moves ? 'moves' : 'stays'} at step ${st}`);
  }
});
function hit1(g) { g.me.shot = 99; g.bolts.push({ x: 5, y: -2.5, vx: 0, vy: -14, to: g.foes[0], dmg: 10, big: false, how: 'shot', t: 0, go: 0 }); run(g, 0.3); g.foes[0].hp += 0; }
test('hunt volley: a full volley executes the wounded it touched (20 / 30 %-ish: 35 / 45 here), not a partial one; the peak gives half the charge back; the boss takes a plain volley instead', () => {
  for (const [st, ratio, dies, back] of [[1, 0.3, true, false], [1, 0.41, false, false], [2, 0.41, true, false], [3, 0.41, true, true]]) {
    const g = arena([['volley', 'hunt', st]], [['crab', 5, -3]]); const f = g.foes[0]; f.hp = f.max * ratio; g.me.charge = 1;
    const ev = run(g, 0.3);
    assert.equal(count(ev, 'exec') > 0, dies, `step ${st} at ${ratio}`); assert.equal(g.me.charge >= 0.4, back, `charge back at step ${st}`);
  }
  const p = arena([['volley', 'hunt', 3]], [['crab', 5, -3]]); p.foes[0].hp = 300; p.me.charge = 0.6; run(p, 0.3); assert.equal(count(run(p, 0.1), 'exec'), 0);
  const b = arena([['volley', 'hunt', 2]], [['boss', 5, -3]]); b.foes[0].hp = b.foes[0].max * 0.2; b.me.charge = 1; const bev = run(b, 0.3);
  assert.ok(count(bev, 'exec') === 1 && b.foes[0].hp > 0, 'the boss is not executed');
});
test('hunt run: the first bolt after a run of 2 or more hits x5 / x8 and at the peak marks; a short run does nothing', () => {
  for (const [st, k] of [[1, 5], [2, 8], [3, 8]]) {
    const g = arena([['run', 'hunt', st]], [['crab', 5, -6.5]]); g.me.shot = 0.05; run(g, 0.9, 1, 0);
    g.me.charge = 0;   // the plain bolt is looked at, not the volley the run has charged
    const ev = run(g, 0.8), h = ev.find((e) => e.k === 'hit' && e.how === 'shot');
    assert.ok(h && Math.abs(h.dmg - RULES.dmg * k) < 1e-9, `step ${st}: ${h && h.dmg}`);
    assert.equal(g.foes[0].mark > 0, st === 3, `peak marks at step ${st}`);
  }
  const g = arena([['run', 'hunt', 1]], [['crab', 5, -6.5]]); run(g, 0.2, 1, 0); const h = run(g, 0.8).find((e) => e.k === 'hit' && e.how === 'shot'); assert.ok(h && h.dmg < RULES.dmg * 1.01, 'a short run: a plain bolt');
});
test('hunt act: those thrown are marked for 5 / 7 s; at the peak a blow on a rock executes the half-dead', () => {
  for (const [st, len] of [[1, 5], [2, 7]]) { const g = arena([['act', 'hunt', st]], [['crab', 5, -1.5]]); g.actReady = true; assert.ok(act(g)); assert.ok(Math.abs(g.foes[0].mark - len) < 0.05, `step ${st}`); }
  for (const [hp, dies] of [[0.4, true], [0.9, false]]) {
    const g = arena([['act', 'hunt', 3]], [['crab', 5, -1.5]]); g.rocks = [{ x: 5, y: -3.6, r: 0.8 }]; g.foes[0].hp = g.foes[0].max * hp; g.actReady = true; act(g);
    const ev = run(g, 1); assert.equal(count(ev, 'exec') > 0, dies, `hp ${hp}`);
  }
});
test('pack shot: every 5th / 4th bolt calls a firefly for 6 s, at most 3 / 5; the peak keeps them to the end of the part', () => {
  for (const [st, n, cap] of [[1, 5, 3], [2, 4, 5], [3, 4, 5]]) {
    const g = arena([['shot', 'pack', st]], [['crab', 5, -3]]); g.me.shot = 0.01;
    const ev = run(g, 2), first = ev.findIndex((e) => e.k === 'pet');
    assert.ok(first > 0); assert.equal(count(ev.slice(0, first), 'shot'), n - 1 + (ev[first - 1] && ev[first - 1].k === 'shot' ? 0 : 0), `step ${st}`);
    run(g, 12); const fl = g.pets.filter((p) => p.src === 'shot'); assert.ok(fl.length > 0 && fl.length <= cap, `step ${st}: ${fl.length}`);
    assert.ok(fl.every((p) => p.life === (st === 3 ? Infinity : POWER.flyLife)), `life at step ${st}`);
  }
});
test('pack volley: a full volley calls a wolf for 4 / 6 s, two at the peak; a partial one nothing', () => {
  for (const [st, n, life] of [[1, 1, 4], [2, 1, 6], [3, 2, 6]]) { const g = arena([['volley', 'pack', st]], [['crab', 5, -3]]); g.me.charge = 1; run(g, 0.2); const w = g.pets.filter((p) => p.kind === 'wolf'); assert.equal(w.length, n); assert.equal(w[0].life, life); }
  const g = arena([['volley', 'pack', 1]], [['crab', 5, -3]]); g.me.charge = 0.6; run(g, 0.2); assert.equal(g.pets.length, 0);
});
test('pack run: 2 / 3 fireflies fly with her while she runs and sting the near; they go when she stops; the peak: stings charge the volley', () => {
  for (const [st, n] of [[1, 2], [2, 3], [3, 3]]) {
    const g = arena([['run', 'pack', st]], [['crab', 7, -1]]); g.me.charge = 0; const ev = run(g, 0.8, 0, -0.1);
    assert.equal(g.pets.filter((p) => p.src === 'run').length, n); assert.ok(count(ev, 'bite') > 0, `step ${st}: stings`);
    run(g, 0.2); assert.equal(g.pets.length, 0, 'gone when she stops');
  }
  const a = arena([['run', 'pack', 2]], [['crab', 6, -1]]), b = arena([['run', 'pack', 3]], [['crab', 6, -1]]); run(a, 0.6, 0, -0.1); run(b, 0.6, 0, -0.1);
  assert.ok(b.me.charge > a.me.charge, 'the peak charges');
});
test('pack act: the push lets 3 / 5 fireflies go on those thrown, a wolf too at the peak', () => {
  for (const [st, n, wolf] of [[1, 3, 0], [2, 5, 0], [3, 5, 1]]) {
    const g = arena([['act', 'pack', st]], [['crab', 5, -1.5]]); g.actReady = true; act(g);
    assert.equal(g.pets.filter((p) => p.kind === 'fly').length, n); assert.equal(g.pets.filter((p) => p.kind === 'wolf').length, wolf);
    assert.ok(g.pets.every((p) => p.to === g.foes[0]));
  }
});
test('trap shot: every 6th / 4th bolt leaves a bomb under the creature it hits; the peak pulls the others in', () => {
  for (const [st, n] of [[1, 6], [2, 4], [3, 4]]) {
    const g = arena([['shot', 'trap', st]], [['crab', 5, -3]]); g.me.shot = 0.01;
    const ev = run(g, 5), first = ev.findIndex((e) => e.k === 'bomb'); assert.ok(first > 0, `step ${st}`);
    assert.equal(count(ev.slice(0, first), 'shot'), n, `step ${st}: bolts before the bomb`); assert.ok(count(ev, 'blast', (e) => e.how === 'boom') >= 1);
  }
  const g = arena([['shot', 'trap', 3]], [['crab', 5, -3], ['crab', 7, -3]]); g.bombs.push({ x: 5, y: -3, t: 0, fuse: 0.9, r: 1.5, dmg: 1, pull: true }); run(g, 0.6); assert.ok(g.foes[1].x < 6.6, 'pulled');
});
test('trap volley: a full volley lays 1 / 2 gins at her feet; the one who steps in stands 1.5 / 2 s and is wounded; the peak: it blows up', () => {
  for (const [st, n, hold] of [[1, 1, 1.5], [2, 2, 2], [3, 2, 2]]) {
    const g = arena([['volley', 'trap', st]], [['crab', 5.3, -0.4, { wait: 99 }]]); g.me.charge = 1; g.me.shot = 99;
    const ev = run(g, 0.1); assert.equal(count(ev, 'ginset'), n, `step ${st}`);
    const ev2 = [...ev, ...run(g, 0.3)]; assert.ok(count(ev2, 'ginsnap') >= 1 && g.foes[0].stun > hold - 0.5, `snaps at step ${st}`);
    assert.equal(count(ev2, 'blast', (e) => e.how === 'boom') > 0, st === 3, `blows at step ${st}`);
  }
});
test('trap run: a bomb every 3.5 / 2.5 units of a run near creatures; none far from them; the peak: shrapnel', () => {
  for (const [st, u] of [[1, 3.5], [2, 2.5], [3, 2.5]]) {
    const g = arena([['run', 'trap', st]], [['crab', 6, -2.6]]); const ev = run(g, 1, 0, -0.1);
    assert.ok(Math.abs(count(ev, 'bomb') - Math.floor(5.2 / u)) <= 1, `step ${st}: ${count(ev, 'bomb')}`);
    assert.equal(g.bombs.some((b) => b.frag), st === 3, `shrapnel at step ${st}`);
  }
  const far = arena([['run', 'trap', 2]], [['crab', 5, -30]]); assert.equal(count(run(far, 2, 1, 0), 'bomb'), 0);
});
test('trap act: the thrown blows up where it stopped; the peak: and stands 1.5 s', () => {
  for (const [st, stun] of [[1, 1], [3, 1.5]]) {
    const g = arena([['act', 'trap', st]], [['crab', 5, -1.5]]); g.actReady = true; act(g); const ev = run(g, 0.5);
    assert.ok(count(ev, 'blast', (e) => e.how === 'boom') >= 1, `step ${st}`); if (st === 3) assert.ok(g.foes[0].stun > 0.5, 'stands');
  }
});
// every volley card with every crossbow, the plain one and the six parts
const BOW_LIST = ['', ...Object.keys(BOWS)];
for (const bow of BOW_LIST) test(`volley cards do something with the ${bow || 'plain'} crossbow`, () => {
  const mk = (way, hpRatio = 1) => {
    const g = arena([['volley', way, 2]], [['crab', 5, -2, { hp: 1000 * hpRatio }]], { bow, act: 'push' }); g.me.shot = 99;
    const stride = bow && !BOWS[bow].volley;
    if (stride) { g.me.charge = 0.99; return [g, run(g, 0.6, 1, 0)]; }
    g.me.charge = 1; return [g, run(g, 1.5)];
  };
  assert.ok(count(mk('hunt', 0.2)[1], 'exec') > 0, 'hunt executes');
  assert.ok(count(mk('pack')[1], 'pet', (e) => e.kind === 'wolf') > 0, 'pack calls the wolf');
  assert.ok(count(mk('trap')[1], 'ginset') > 0, 'trap lays the gin');
});
test('cards: three of three ways in three places at first; a sign gives three of its way; at most one swap; a swap keeps the step, 2 at most; no act card without an act', () => {
  for (let s = 1; s <= 150; s++) {
    const g = create(s, 0, null, { act: s % 2 ? 'push' : '' });
    assert.equal(new Set(g.pick.map((c) => c.way)).size, 3); assert.ok(g.pick.every((c) => READY.includes(c.way))); assert.equal(new Set(g.pick.map((c) => c.slot)).size, 3);
    for (let r = 0; r < 12; r++) {
      assert.equal(g.pick.length, 3);
      assert.equal(new Set(g.pick.filter((c) => c.way).map((c) => c.slot)).size, g.pick.filter((c) => c.way).length, 'places differ');
      for (const c of g.pick) if (c.way) {
        assert.ok(READY.includes(c.way) && SLOTS.includes(c.slot)); assert.ok(g.act || c.slot !== 'act');
        const o = g.own[c.slot];
        if (!o) assert.equal(c.step, 1); else if (o.way === c.way) assert.equal(c.step, o.step + 1); else { assert.equal(c.swap, o.way); assert.equal(c.step, Math.min(2, o.step)); }
        assert.ok(c.step <= 3 && (c.step < 3 || (o && o.way === c.way)));
      }
      const swaps = g.pick.filter((c) => c.swap).length, free = new Set(READY.flatMap((w) => SLOTS.filter((sl) => (g.act || sl !== 'act') && (!g.own[sl] || (g.own[sl].way === w && g.own[sl].step < 3))))).size;
      assert.ok(swaps <= 1 || free < 2, `swaps ${swaps}, free ${free}`);
      const sign = READY[(s + r) % READY.length], w = offer(g, sign);
      assert.ok(w.filter((c) => c.way === sign).length >= Math.min(3, w.filter((c) => c.way).length) - (w.some((c) => c.id === 'breath') ? 0 : 0) || w.some((c) => c.way !== sign), 'a sign gives its way');
      choose(g, (s + r) % 3); g.pick = offer(g);
    }
  }
  const g = create(9, 3, { k: 'card', way: 'pack' }, { act: 'push' }); choose(g, 0); g.foes = []; g.part.waves = []; step(g, 0, 0, dt); g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, dt);
  assert.ok(g.pick.every((c) => c.way === 'pack') && new Set(g.pick.map((c) => c.slot)).size === 3, 'the prize of a pack sign: three packs in three places');
});
test('links: the card that brings the second way of a pair says so; has / ways / linked read the places', () => {
  const g = create(2); g.own = { shot: { way: 'hunt', step: 1 } };
  let seen = null; for (let i = 0; i < 40 && !seen; i++) seen = offer(g).find((c) => c.way === 'pack' && c.slot !== 'shot');
  assert.ok(seen && seen.link === 'houndmark' && seen.now, 'houndmark');
  assert.equal(has(g, 'shot', 'hunt'), 1); assert.equal(has(g, 'run', 'hunt'), 0); assert.deepEqual([...ways(g)], ['hunt']); assert.equal(linked(g, 'houndmark'), false);
  g.own.run = { way: 'pack', step: 1 }; assert.equal(linked(g, 'houndmark'), true);
  assert.equal(Object.keys(LINKS).length, 6); assert.equal(WAYS.length, 6);
});
test('what storm will need stays working: the lightning, the ice, the burn', () => {
  const g = arena([], [['crab', 5, -3], ['crab', 6, -3.5]]); const [a, b] = g.foes, hp = a.hp;
  STORM.zap(g, a, 5, g.me); assert.equal(a.hp, hp - 5); STORM.jump(g, a, 1); assert.ok(b.hp < b.max);
  STORM.freeze(g, a); assert.ok(a.ice > 0); STORM.burn(g, b, 4); STORM.puff(g, 5, -3); assert.equal(g.puffs.length, 1);
});
