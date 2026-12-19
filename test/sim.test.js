// The run: careful play with cards can win, lazy play never does; the cards themselves are in ways.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { READY, WAYS, SLOTS, ways, RULES, ROOMS, KINDS, LAYOUTS, W, create, step, choose, offer, play, bot, picker, mesh, layoutRocks, gateRow, dashEnd, targets, hit, reroll } from '../public/sim.js';

const wins = (who, cards, n) => Array.from({ length: n }, (_, i) => play(who, cards, i + 1)).filter((g) => g.over === 'won').length;
test('standing still, running round and running back blindly never win, whatever the cards', () => {
  assert.equal(wins('stand', 'focus', 4), 0);
  assert.ok(wins('circle', 'focus', 8) <= 1);
  assert.ok(wins('flee', 'focus', 8) <= 1);
});
test('careful play wins with cards and not without them', () => {
  assert.ok(Array.from({ length: 12 }, (_, i) => play('play', 'focus', i + 1, 1200, { bow: 'stride', act: 'push' })).some((g) => g.over === 'won'));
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
  for (let k = 0; k < LAYOUTS.length; k++) for (const mirror of [false, true]) for (const len of [24, 28, 32]) for (const ops of [[{ x: W / 2 - 3 }, { x: W / 2 + 3 }], [{ x: W / 2 }]]) {
    const hw = ops.length > 1 ? 1.1 : 1.5, p = { top: -len, bottom: 0, len, rocks: layoutRocks(k, mirror, 0, len - 24), gate: { y: -len, ops, hw } }, m = mesh(p, 1.1);
    for (const o of ops) assert.ok(m.reach[m.at(o.x, p.top + 1.2)], `layout ${k} ${mirror} ${len}: passage ${o.x}`);
    assert.ok(m.reach[m.at(W / 2, p.top + 2.2)], `layout ${k} ${mirror} ${len}: prize`);
    for (const o of p.rocks) assert.ok(o.y - o.r > p.top + 2.9 && o.y + o.r < -2.9 , `layout ${k}: rock ${o.x},${o.y}`);
  }
  assert.ok(LAYOUTS.length >= 6 && LAYOUTS.length <= 8);
});
test('built parts: lengths, no layout twice in a row, every creature right after the building on ground the entrance gets to, the first group 7 or more from the entrance', () => {
  const bad = [];
  for (let s = 1; s <= 40; s++) {
    let last = -1;
    for (let at = 0; at < ROOMS.length; at++) {   // a new game in that part, before the first step: how the part is built, not how the creatures have moved
      const g = create(s, at), p = g.part;
      assert.ok(p.kind === 'boss' ? p.len === 13.5 : p.len >= 24 && p.len <= 32, `len ${p.len}`);
      if (p.kind !== 'room') continue;
      const m = mesh(p, 0.9);
      for (const f of g.foes) if (!m.reach[m.at(f.x, f.y)]) bad.push(`seed ${s} part ${at} creature at ${f.x},${f.y}`);
      const near = Math.min(...g.foes.filter((f) => f.grp === 0).map((f) => p.bottom - f.y));
      if (near < 7) bad.push(`seed ${s} part ${at} first group at ${near}`);
    }
  }
  assert.deepEqual(bad, []);
  for (let s = 1; s <= 30; s++) {   // and in a run: no layout twice in a row through the parts
    const g = create(s); choose(g, 0); g.me.hp = 99;
    let last = -1;
    for (let i = 0; i < 4; i++) {
      const p = g.part; if (p.kind === 'room') { assert.notEqual(p.layout, last); last = p.layout; }
      const was = p.i; g.foes = []; step(g, 0, 0, 1 / 60); g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, 1 / 60);
      while (g.pick) choose(g, 0);
      g.me.x = g.fork[0].x; g.me.y = g.part.top + 0.5;
      for (let k = 0; k < 90 && g.part.i === was; k++) step(g, 0, -1, 1 / 60);
      assert.equal(g.part.i, was + 1);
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
            if (x.k === 'card' && x.way !== 'breath') assert.ok(READY.includes(x.way));
          }
        }
        if (e.k === 'pick' && g.part.sign && g.part.sign.k === 'card' && !seen[g.part.i]) { seen[g.part.i] = 1; assert.ok(g.pick.some((c) => c.way === g.part.sign.way), `card ${g.part.sign.way}`); }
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
test('a reroll keeps the way a sign promised; the second card of a danger has no promise', () => {
  const g = create(5, 3, { k: 'card', way: 'trap' }); choose(g, 0); toGate(g);
  assert.ok(g.pick.every((c) => c.way === 'trap'));
  reroll(g); assert.ok(g.pick.every((c) => c.way === 'trap')); reroll(g); assert.ok(g.pick.every((c) => c.way === 'trap'));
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

test('into the next part: the second charge of blood, the doubles and the second rays do not go along', () => {
  const g = create(4), b = bot('play', 'focus'), p = picker('focus');
  let guard = 0;
  while (!g.next && guard++ < 60 * 1500) frame(g, b, p);
  assert.ok(g.next, 'the gate is open');
  const before = g.part.i;
  while (g.part.i === before && guard++ < 60 * 1800) {
    g.me.over = 0.7; g.twins.push({ id: ++g.id, x: g.me.x, y: g.me.y, t: 0, life: 5, cd: 0.3 }); g.echoRays.push({ copy: true });
    frame(g, b, p);
  }
  assert.equal(g.part.i, before + 1);
  assert.equal(g.me.over, 0, 'no charge left over'); assert.equal(g.twins.length, 0); assert.equal(g.echoRays.length, 0);
});

test('a card of the same way a step higher keeps the counters of its place; another card clears them', () => {
  const g = create(2); g.own.shot = { way: 'hunt', step: 1 }; g.cnt.shot = 5;
  g.pick = [{ way: 'hunt', slot: 'shot', step: 2 }, { way: 'pack', slot: 'shot', step: 1, swap: 'hunt' }, { id: 'breath' }];
  choose(g, 0); assert.equal(g.cnt.shot, 5);
  g.pick = [{ way: 'pack', slot: 'shot', step: 2, swap: 'hunt' }, { id: 'breath' }, { id: 'breath' }];
  choose(g, 0); assert.equal(g.cnt.shot, 0);
});
