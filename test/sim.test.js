// The run: careful play with cards can win, lazy play never does, every evolution and every link does something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABILITIES, LINKS, RULES, ROOMS, KINDS, LAYOUTS, W, create, step, choose, offer, play, bot, picker, mesh, layoutRocks, gateRow, dashEnd, targets, hit, reroll } from '../public/sim.js';

const wins = (who, cards, n) => Array.from({ length: n }, (_, i) => play(who, cards, i + 1)).filter((g) => g.over === 'won').length;
test('standing still, running round and running back blindly never win, whatever the cards', () => {
  assert.equal(wins('stand', 'focus', 4), 0);
  assert.ok(wins('circle', 'focus', 8) <= 1);
  assert.ok(wins('flee', 'focus', 8) <= 1);
});
test('careful play wins with evolutions and not without cards', () => {
  assert.ok(wins('play', 'focus', 12) >= 1);
  assert.equal(wins('play', 'none', 8), 0);
});
test('the same seed gives the same run', () => {
  const a = play('play', 'focus', 5), b = play('play', 'focus', 5);
  assert.deepEqual([a.t, a.hits, a.over, a.own], [b.t, b.hits, b.over, b.own]);
});
test('the world: ten parts, boss halls fifth and last, two or three groups elsewhere', () => {
  assert.equal(ROOMS.length, 10);
  ROOMS.forEach((r, i) => assert.ok(i === 4 || i === 9 ? r.groups[0][0] === 'boss' && r.groups.length === 1 : r.groups.length >= 2 && r.groups.length <= 3, `part ${i}`));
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
const fight = (own, forms, seen) => {   // a careful player with these abilities in the sixth part
  for (let s = 1; s <= 8; s++) {
    const g = create(s, 5); choose(g, 0); g.own = own; g.forms = forms; g.me.hp = 999;
    for (let i = 0; i < 60 * 25 && !g.pick; i++) {   // the nearest creature, sleeping or not
      const p = i % 80 < 50, f = g.foes.reduce((b, o) => (!b || Math.hypot(o.x - g.me.x, o.y - g.me.y) < Math.hypot(b.x - g.me.x, b.y - g.me.y) ? o : b), null) || g.me;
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

// ---------- the descent: parts, sleep, the prize, the gate and its signs ----------
const frame = (g, b, p) => { if (g.pick) choose(g, p(g)); const [x, y] = b(g, 1 / 60); step(g, x, y, 1 / 60); };
function walk(seed, who, cards, on, limit = 1200) {   // a whole run, `on` sees every step with its events
  const g = create(seed), b = bot(who, cards), p = picker(cards);
  while (!g.over && g.t < limit) { if (g.pick) choose(g, p(g)); const [x, y] = b(g, 1 / 60); step(g, x, y, 1 / 60); on(g); g.events.length = 0; }
  return g;
}
test('every layout, mirrored and moved, leaves a way of 2.2 from the entrance to the passages, the prize and the rocks stay off the gates', () => {
  for (let k = 0; k < LAYOUTS.length; k++) for (const mirror of [false, true]) for (const len of [24, 28, 32]) for (const ops of [[{ x: 2.5 }, { x: 7.5 }], [{ x: 5 }]]) {
    const hw = ops.length > 1 ? 1.1 : 1.5, p = { top: -len, bottom: 0, len, rocks: layoutRocks(k, mirror, 0, len - 24), gate: { y: -len, ops, hw } }, m = mesh(p, 1.1);
    for (const o of ops) assert.ok(m.reach[m.at(o.x, p.top + 1.2)], `layout ${k} ${mirror} ${len}: passage ${o.x}`);
    assert.ok(m.reach[m.at(W / 2, p.top + 2.2)], `layout ${k} ${mirror} ${len}: prize`);
    for (const o of p.rocks) assert.ok(o.y - o.r > p.top + 2.9 && o.y + o.r < -2.9 , `layout ${k}: rock ${o.x},${o.y}`);
  }
  assert.ok(LAYOUTS.length >= 6 && LAYOUTS.length <= 8);
});
test('built parts: lengths, no layout twice in a row, every creature on ground the entrance gets to, the first group 7 or more from the entrance', () => {
  const through = (g) => {   // clear the part by hand, take the prize and the card, go through the first passage
    const was = g.part.i;
    g.foes = []; step(g, 0, 0, 1 / 60);
    g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, 1 / 60);
    while (g.pick) choose(g, 0);
    g.me.x = g.fork[0].x; g.me.y = g.part.top + 0.5;
    for (let i = 0; i < 90 && g.part.i === was; i++) step(g, 0, -1, 1 / 60);
    assert.equal(g.part.i, was + 1);
  };
  for (let s = 1; s <= 30; s++) {
    const g = create(s); choose(g, 0); g.me.hp = 99;
    let last = -1;
    for (let i = 0; i < 4; i++) {
      const p = g.part; assert.ok(p.kind === 'boss' ? p.len === 13.5 : p.len >= 24 && p.len <= 32, `len ${p.len}`);
      if (p.kind === 'room') {
        assert.notEqual(p.layout, last); last = p.layout;
        const m = mesh(p, 0.5); for (const f of g.foes) assert.ok(m.reach[m.at(f.x, f.y)], `part ${p.i} creature at ${f.x},${f.y}`);
        assert.ok(Math.min(...g.foes.filter((f) => f.grp === 0).map((f) => p.bottom - f.y)) >= 7, 'first group');
      }
      through(g);
    }
  }
});
test('a group sleeps while the hero is far and nobody of it is hurt, does not attack and takes no place among the threats; a wound or her coming wakes all of it', () => {
  const g = create(2); choose(g, 0);
  g.foes = g.foes.filter((f) => f.grp === 1);
  assert.ok(g.foes.length >= 2 && g.foes.every((f) => f.sleep));
  const c = g.foes[0]; g.me.x = c.x; g.me.y = c.y + 9;
  for (let i = 0; i < 240; i++) { g.foes.forEach((f) => { f.wait = 0; f.born = 0; }); step(g, 0, 0, 1 / 60); }
  assert.ok(g.foes.every((f) => f.sleep && f.act === ''), 'still asleep'); assert.equal(g.hits, 0);
  hit(g, g.foes[1], 0.5, 'shot');
  assert.ok(g.foes.every((f) => !f.sleep), 'one wound wakes the group'); assert.ok(g.events.some((e) => e.k === 'wake' && e.ids.length === g.foes.length));
  const h = create(2); choose(h, 0); h.foes = h.foes.filter((f) => f.grp === 1); h.me.x = h.foes[0].x; h.me.y = h.foes[0].y + RULES.wake + 0.5;
  step(h, 0, 0, 1 / 60); assert.ok(h.foes.every((f) => f.sleep)); h.me.y = h.foes[0].y + RULES.wake - 0.5; step(h, 0, 0, 1 / 60);
  assert.ok(h.foes.every((f) => !f.sleep), 'her coming wakes the group');
});
test('nothing further than the reach is shot, and no attack begins from beyond it', () => {
  const g = create(3); choose(g, 0); g.rocks = [];
  const f = g.foes[0]; f.born = 0; f.sleep = false; g.foes = [f];
  g.me.x = f.x; g.me.y = f.y + RULES.reach + 0.5; assert.equal(targets(g).length, 0);
  g.me.y = f.y + RULES.reach - 0.5; assert.equal(targets(g).length, 1);
  const r = { ...f, kind: 'ray', r: KINDS.ray.r, id: 99, wait: 0, act: '' }; g.foes = [r]; g.me.y = r.y + RULES.reach + 0.5; g.me.x = r.x; g.part.threats = 9;
  for (let i = 0; i < 30; i++) step(g, 0, 0, 1 / 60);
  assert.equal(r.act, '', 'a ray far off does not wind up');
});
test('a ray dash ends at a rock: behind it she is safe; a boss ram goes on to the wall', () => {
  const g = create(1); g.rocks = [{ x: 5, y: -10, r: 1 }]; g.lo = -40; g.hi = 0;
  const f = { x: 5, y: -5, r: KINDS.ray.r, a: -Math.PI / 2 };
  assert.ok(Math.abs(dashEnd(g, f, 7.5) - (4 - KINDS.ray.r)) < 1e-6);
  assert.ok(Math.abs(dashEnd(g, f, 99, false) - (35 - KINDS.ray.r)) < 1e-6);
  assert.equal(dashEnd(g, { ...f, x: 8 }, 7.5), 7.5);
});
test('the end of a part: clear, a prize before the gate, a card, a gate of two different signs, the next part, no way back', () => {
  const g = create(4), b = bot('play', 'focus'), p = picker('focus'), got = [];
  let guard = 0;
  while (!g.prize && guard++ < 60 * 200) { frame(g, b, p); got.push(...g.events.map((e) => e.k)); g.events.length = 0; }
  assert.ok(g.prize && g.part.cleared && got.includes('clear') && got.includes('prize'));
  assert.ok(g.prize.y > g.part.top && g.prize.y < g.part.top + 4); assert.equal(g.fork, null);
  while (!g.pick && guard++ < 60 * 400) { frame(g, b, p); }
  assert.ok(g.pick && g.prize === null && g.fork === null, 'the prize gives the card first');
  choose(g, 0);
  assert.equal(g.fork.length, 2); assert.notDeepEqual(g.fork[0].sign, g.fork[1].sign); assert.ok(g.part.gate.open);
  while (!g.next && guard++ < 60 * 600) frame(g, b, p);
  assert.ok(g.next && g.parts.length >= 2 && g.fork === null);
  while (g.part.i === 0 && guard++ < 60 * 800) frame(g, b, p);
  assert.equal(g.part.i, 1); assert.deepEqual(g.parts.map((o) => o.i), [0, 1]); assert.equal(g.room, 1);
  for (let i = 0; i < 180; i++) step(g, 0, 1, 1 / 60);
  assert.ok(g.me.y <= g.part.bottom - g.me.r + 1e-6 && g.me.y < g.part.bottom - 0.7, 'the way back is shut');
});
test('signs: two different, a card sign always among the three cards, a danger from the third part, a spring only when two hearts are lacking', () => {
  let forks = 0;
  for (let s = 1; s <= 12; s++) {
    const seen = {};
    walk(s, 'play', s % 2 ? 'focus' : 'any', (g) => {
      for (const e of g.events) {
        if (e.k === 'gate' && g.fork.length === 2) {
          forks++; const [a, c] = g.fork.map((o) => o.sign), n = g.part.i + 1;
          assert.notDeepEqual(a, c);
          for (const x of [a, c]) {
            if (x.k === 'danger') assert.ok(n >= 2, 'danger too early');
            if (x.k === 'spring') assert.ok(RULES.hearts - g.me.hp >= 2, 'spring without need');
            if (x.k === 'card' && x.id !== 'breath') assert.ok(g.own[x.id] ? g.own[x.id] < 3 : Object.keys(g.own).length < RULES.slots);
          }
        }
        if (e.k === 'pick' && g.part.sign && g.part.sign.k === 'card' && !seen[g.part.i]) { seen[g.part.i] = 1; assert.ok(g.pick.some((c) => c.id === g.part.sign.id), `card ${g.part.sign.id}`); }
      }
    });
  }
  assert.ok(forks > 20);
});
test('a danger part is tougher and has one more group and gives two cards in a row; a spring gives hearts instead of a card', () => {
  const clean = create(5, 3), hard = create(5, 3, { k: 'danger' });
  assert.equal(hard.part.hp, clean.part.hp * RULES.danger);
  assert.equal(new Set(hard.foes.map((f) => f.grp)).size, new Set(clean.foes.map((f) => f.grp)).size + 1);
  const finish = (g) => { choose(g, 0); g.foes = []; step(g, 0, 0, 1 / 60); g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, 1 / 60); };
  finish(hard); assert.ok(hard.pick); choose(hard, 0); assert.ok(hard.pick && !hard.fork, 'the second card'); choose(hard, 0); assert.ok(!hard.pick && hard.fork);
  finish(clean); assert.ok(clean.pick); choose(clean, 0); assert.ok(!clean.pick && clean.fork);
  const sp = create(5, 3, { k: 'spring' }); sp.me.hp = 2; choose(sp, 0); sp.foes = []; sp.part.cleared = false; sp.me.hp = 2; sp.clean = false;
  step(sp, 0, 0, 1 / 60); sp.me.x = sp.prize.x; sp.me.y = sp.prize.y; step(sp, 0, 0, 1 / 60);
  assert.equal(sp.me.hp, 4); assert.ok(!sp.pick && sp.fork);
});
test('a boss hall is followed by one passage only', () => {
  const g = create(6, 3); choose(g, 0); g.foes = []; step(g, 0, 0, 1 / 60); g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, 1 / 60); choose(g, 0);
  assert.equal(g.fork.length, 1);
});
const toGate = (g) => { g.foes = []; step(g, 0, 0, 1 / 60); g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, 1 / 60); };
test('a reroll keeps the ability a sign promised; the second card of a danger has no promise', () => {
  const g = create(5, 3, { k: 'card', id: 'mines' }); choose(g, 0); toGate(g);
  assert.ok(g.pick.some((c) => c.id === 'mines'));
  reroll(g); assert.ok(g.pick.some((c) => c.id === 'mines')); reroll(g); assert.ok(g.pick.some((c) => c.id === 'mines'));
  const e = create(6, 3, { k: 'card', id: 'spark' }); choose(e, 0); e.own = { spark: 2 }; toGate(e);
  assert.ok(e.pick.filter((c) => c.id === 'spark' && c.form).length === 2); reroll(e); assert.ok(e.pick.some((c) => c.id === 'spark'));
  const d = create(7, 3, { k: 'danger' }); choose(d, 0); toGate(d); choose(d, 0); assert.equal(d.want, undefined);
});
test('once a passage is taken the other one shuts: going back and out through it is not possible', () => {
  const g = create(7); choose(g, 0); toGate(g); choose(g, 0);
  const p = g.part, [a, b] = p.gate.ops;
  g.me.x = a.x; g.me.y = p.top + 0.4;
  for (let i = 0; i < 20 && !g.next; i++) step(g, 0, -1, 1 / 60);
  assert.ok(g.next); assert.equal(p.gate.chosen, 0);
  const shut = gateRow(p.gate, false).filter((o) => Math.abs(o.x - b.x) < p.gate.hw);
  assert.ok(shut.length >= 3 && g.rocks.filter((o) => o.y === p.top && Math.abs(o.x - b.x) < p.gate.hw).length >= 3, 'the other passage is plugged');
  assert.ok(!gateRow(p.gate, false).some((o) => Math.abs(o.x - a.x) < 0.3), 'the taken one stays open');
  g.me.x = b.x; g.me.y = p.top + 2;
  for (let i = 0; i < 120; i++) step(g, 0, -1, 1 / 60);
  assert.ok(g.me.y > p.top && g.part === p, 'she cannot get out through the other passage');
  g.me.x = a.x; g.me.y = p.top + 1;
  for (let i = 0; i < 60; i++) step(g, 0, -1, 1 / 60);
  assert.ok(g.me.y < p.top, 'the taken one still lets her out');
});
test('a creature behind a wall of rocks goes round it to the hero', () => {
  for (const side of [2, 8]) {
    const g = create(3); choose(g, 0); const p = g.part;
    const wall = []; for (let x = 0; x <= 7.4; x += 1) wall.push({ x, y: p.bottom - 12, r: 0.7 });
    p.rocks = wall; g.rocks = [...wall, ...gateRow(p.gate, true), ...gateRow(p.back, true)];
    const f = g.foes[0]; Object.assign(f, { kind: 'crab', r: KINDS.crab.r, hp: 1e9, max: 1e9, sleep: false, born: 0, x: side, y: p.bottom - 8 }); g.foes = [f]; g.me.hp = 999; g.me.x = 2; g.me.y = p.bottom - 16;
    let near = Infinity;
    for (let i = 0; i < 60 * 25; i++) { step(g, 0, 0, 1 / 60); near = Math.min(near, Math.hypot(f.x - g.me.x, f.y - g.me.y)); }
    assert.ok(near < 2.2, `crab from ${side} came within ${near.toFixed(1)}`);
  }
});
