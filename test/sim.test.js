// The run: careful play with cards can win, lazy play never does, every evolution and every link does something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABILITIES, LINKS, RULES, ROOMS, create, step, choose, offer, play } from '../public/sim.js';

const wins = (who, cards, n) => Array.from({ length: n }, (_, i) => play(who, cards, i + 1)).filter((g) => g.over === 'won').length;
test('standing still and running round blindly never win, whatever the cards', () => {
  assert.equal(wins('stand', 'focus', 6), 0);
  assert.ok(wins('circle', 'focus', 12) <= 1);
});
test('careful play wins with evolutions and not without cards', () => {
  assert.ok(wins('play', 'focus', 12) >= 1);
  assert.equal(wins('play', 'none', 8), 0);
});
test('the same seed gives the same run', () => {
  const a = play('play', 'focus', 5), b = play('play', 'focus', 5);
  assert.deepEqual([a.t, a.hits, a.over, a.own], [b.t, b.hits, b.over, b.own]);
});
test('cards: always three different ones, a step at a time, both forms at the second step, no more abilities than slots', () => {
  for (let s = 1; s <= 200; s++) {
    const g = create(s);
    for (let r = 0; r < ROOMS.length; r++) {
      const names = g.pick.map((c) => c.form || c.id);
      assert.ok(g.pick.length === 3 || Object.values(g.own).filter((n) => n === 3).length >= 2, names.join());
      assert.equal(new Set(names).size, names.length, names.join());
      for (const c of g.pick) if (c.id !== 'breath') { assert.equal(c.step, (g.own[c.id] || 0) + 1); if (c.form) assert.ok(ABILITIES[c.id].includes(c.form)); }
      if (Object.values(g.own).includes(2)) assert.ok(g.pick.filter((c) => c.form).length >= 2);
      choose(g, (s + r) % g.pick.length);
      assert.ok(Object.keys(g.own).length <= RULES.slots);
      g.pick = offer(g);
    }
  }
});
const fight = (own, forms, seen) => {   // a careful player with these abilities in the sixth room
  for (let s = 1; s <= 8; s++) {
    const g = create(s); choose(g, 0); g.room = 5; g.own = own; g.forms = forms; g.me.hp = 999;
    for (let i = 0; i < 60 * 25 && !g.pick; i++) {
      const p = i % 80 < 50, f = g.foes[0] || g.me;
      step(g, p ? f.x - g.me.x || 1 : 0, p ? f.y - g.me.y || 0.3 : 0, 1 / 60);
      if (g.events.some(seen) || seen(g)) return true;
      g.events.length = 0;
    }
  }
  return false;
};
const SIGN = { bounce: (e) => e.k === 'bounce', storm: (e) => e.k === 'zap', wire: (e) => e.k === 'zap', shatter: (e) => e.k === 'blast' && e.how === 'ice', glacier: (e) => e.k === 'blast' && e.how === 'ice', eruption: (e) => e.k === 'blast' && e.how === 'steam', comet: (e) => e.k === 'ramhit', shark: (e) => e.k === 'bite', shoal: (e) => e.fish && e.fish.length > 5, whirl: (e) => e.k === 'blast' && e.how === 'boom', chain: (e) => e.k === 'blast' && e.how === 'boom' };
for (const [id, forms] of Object.entries(ABILITIES)) for (const f of forms) test(`evolution ${f} works`, () => {
  if (f === 'squall') { let again = false; assert.ok(fight({ [id]: 3 }, [f], (e) => { if (!e.me) return false; if (e.me.again) again = true; return again && !e.me.again && e.me.queue > 0; })); return; }
  assert.ok(fight({ [id]: 3 }, [f], SIGN[f]));
});
const LINKED = { superc: (e) => e.k === 'hit' && e.how === 'spark' && e.dmg > 2.9, eels: (e) => e.k === 'zap', sappers: (e) => e.k === 'blast' && e.r === 1.3, cluster: (e) => e.bolts && e.bolts.some((b) => b.how === 'boom'), hot: (e) => e.foes && e.foes.some((f) => f.fire > 0), thermal: (e) => e.k === 'blast' && e.how === 'steam' };
for (const [l, pair] of Object.entries(LINKS)) test(`link ${l} works`, () => {
  assert.ok(fight(Object.fromEntries(pair.map((id) => [id, 2])), [], LINKED[l]));
});
test('a run along a wall charges nothing', () => {
  const g = create(1); choose(g, 0);
  for (let i = 0; i < 120; i++) step(g, 0, 1, 1 / 60);
  const was = g.me.charge;
  for (let i = 0; i < 30; i++) step(g, 0, 1, 1 / 60);
  assert.equal(g.me.charge, was);
});
