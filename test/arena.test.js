// The arena: a creature's body costs a heart, and the creatures of a room come in waves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES, ROOMS, MOVES, W, create, choose, step, mesh, inFrame, through, danger } from '../public/sim.js';

const dt = 1 / 60;
function lone(kind, x, y, extra = {}) {   // an open field, the hero at (8, 0), one creature that starts no attack, no waves to come
  const g = create(1); choose(g, 0);
  g.rocks = []; g.lo = -40; g.hi = 40; g.foes = []; g.part.waves = []; g.events.length = 0; g.me.x = 8; g.me.y = 0;
  const f = { id: ++g.id, kind, grp: 0, hp: 500, max: 500, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: kind === 'boss' ? 1.05 : 0.5, x, y, born: 0, bornMax: 0.9, halt: 0, act: '', t: 0, wait: 99, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, daze: 0, armor: 0, armorMax: 0, move: '', ...extra };
  g.foes.push(f); g.me.shot = 1e9;
  return { g, f };
}
const run = (g, sec, dx = 0, dy = 0) => { const ev = []; for (let i = 0; i < Math.round(sec / dt); i++) { step(g, dx, dy, dt); ev.push(...g.events); g.events.length = 0; } return ev; };
const gap = (g, f) => Math.hypot(f.x - g.me.x, f.y - g.me.y);
const touches = (ev) => ev.filter((e) => e.k === 'hurt' && e.by === 'touch').length;

test('a touch costs a heart, throws her off by about 1.2 in 0.12 s and stops the creature for half a second', () => {
  const { g, f } = lone('clam', 8.6, 0);
  const hp = g.me.hp, ev = run(g, dt);
  assert.equal(g.me.hp, hp - 1); assert.equal(touches(ev), 1); assert.equal(g.log.hurts.touch, 1);
  assert.ok(f.halt > 0.45 && f.halt <= RULES.halt);
  run(g, RULES.knockTime + dt, 1, 0);   // the finger does nothing for that moment
  assert.ok(Math.abs(8 - g.me.x - RULES.knock) < 1e-6, `thrown to ${g.me.x}`); assert.equal(g.me.knock, null);
  const c = lone('crab', 8.6, 0, { wait: 0.1 }); run(c.g, RULES.halt); assert.equal(c.f.act, '', 'no new blow while it stands'); assert.equal(c.f.x, 8.6);
});
test('the throw stops at a rock and at a wall', () => {
  const { g } = lone('clam', 8.6, 0); g.rocks = [{ x: 6.6, y: 0, r: 0.5 }];
  run(g, 0.3);
  assert.ok(g.me.x >= 6.6 + 0.5 + g.me.r - 1e-6 && g.me.x < 8, `${g.me.x}`);
  const w = lone('clam', 1.2, 0); w.g.me.x = 0.6; run(w.g, 0.3);
  assert.ok(w.g.me.x >= w.g.me.r - 1e-6, `${w.g.me.x}`);
});
test('while she is safe she runs through, so as not to be stuck', () => {
  const { g, f } = lone('clam', 9.2, 0); g.me.safe = 99;
  const ev = run(g, 0.5, 1, 0);
  assert.equal(touches(ev), 0); assert.ok(g.me.x > f.x + 0.5, 'past it'); assert.equal(f.halt, 0);
});
test('a creature that is not yet out, in the air, dazed, stunned, frozen or thrown does not bump; the boss does', () => {
  for (const extra of [{ born: 5 }, { air: true, act: 'go', fly: 5, sx: 8.3, sy: 0, tx: 8.3, ty: 0 }, { daze: 5 }, { stun: 5 }, { ice: 5 }, { shove: { ux: 1, uy: 0, left: 0, soft: true } }]) {
    const { g } = lone('crab', 8.3, 0, extra);
    if (extra.shove) g.foes[0].shove.left = 50;
    assert.equal(touches(run(g, dt)), 0, Object.keys(extra)[0]);
  }
  const b = lone('boss', 9, 0, { form: 1 }); assert.equal(touches(run(b.g, dt)), 1);
  const d = lone('ray', 8.3, 0, { act: 'go', left: 2, a: Math.PI / 2 }); run(d.g, dt); assert.deepEqual(d.g.log.hurts, { ray: 1 }, 'a dash has its own blow');
});
test('the mushroom comes to the length of its club and strikes from there: it does not walk into her as she stands', () => {
  const { g, f } = lone('crab', 13, 0, { wait: 0 });
  let near = Infinity; const ev = [];
  for (let i = 0; i < 60 * 8; i++) { g.me.still = 0; step(g, 0, 0, dt); ev.push(...g.events); g.events.length = 0; near = Math.min(near, gap(g, f)); }
  assert.equal(touches(ev), 0); assert.ok(ev.some((e) => e.k === 'snap'), 'it struck');
  assert.ok(near >= MOVES.club - 0.1, `came to ${near.toFixed(2)}`);
});
test('blood finishes a wounded creature on the run before the touch', () => {
  const { g, f } = lone('clam', 10.5, 0, { hp: 20 }); g.own.run = { way: 'blood', step: 1 };
  const ev = run(g, 0.5, 1, 0);
  assert.ok(ev.some((e) => e.k === 'exec')); assert.equal(touches(ev), 0); assert.ok(!g.foes.includes(f));
});
test('the bots know of the bodies: a run through one is counted, a run away from it is not', () => {
  const { g } = lone('clam', 10, 0);
  assert.equal(through(g, { x: 12, y: 0 }), 1); assert.equal(through(g, { x: 4, y: 0 }), 0);
  g.me.safe = 1; assert.equal(through(g, { x: 12, y: 0 }), 0);
  g.me.safe = 0; assert.ok(danger(g, 9.5, 0) > 0); assert.equal(danger(g, 6, 0), 0);
});

// ---------- the waves ----------
const enter = (seed, at = 0, sign = null) => { const g = create(seed, at, sign); choose(g, 0); g.me.hp = g.max = 99; g.me.safe = 1e9; return g; };
test('the first wave shows its marks 0.6 s after she enters and is out 0.9 s later; the next comes when one or nobody is left', () => {
  const g = enter(3);
  assert.deepEqual(g.wave, { n: 0, of: g.part.of }); assert.equal(g.foes.length, 0);
  assert.equal(run(g, RULES.waveIn - 0.05).filter((e) => e.k === 'wave').length, 0); assert.equal(g.foes.length, 0);
  const ev = run(g, 0.1);
  assert.deepEqual(ev.filter((e) => e.k === 'wave').map((e) => [e.n, e.of]), [[1, g.part.of]]);
  assert.deepEqual(g.wave, { n: 1, of: g.part.of });
  assert.ok(g.foes.length >= 2 && g.foes.every((f) => f.born > 0 && f.bornMax === RULES.born));
  const hp = g.foes.map((f) => f.hp); g.me.safe = 0; g.me.x = g.foes[0].x; g.me.y = g.foes[0].y;
  assert.equal(touches(run(g, 0.3)), 0, 'a mark does not bump'); assert.deepEqual(g.foes.map((f) => f.hp), hp);
  g.me.safe = 1e9; run(g, RULES.born); assert.ok(g.foes.every((f) => f.born <= 0), 'out');
  const two = g.foes.slice(0, 2); g.foes = two; run(g, 0.1); assert.equal(g.wave.n, 1, 'two left: no new wave yet');
  g.foes = two.slice(0, 1); run(g, dt); assert.equal(g.wave.n, 2, 'one left');
});
test('a part is not cleared before its last wave', () => {
  for (const seed of [1, 2, 5]) {
    const g = enter(seed); const seen = [];
    for (let i = 0; i < 20 && !g.part.cleared; i++) { seen.push(...run(g, 0.7)); g.foes = []; }
    assert.equal(seen.filter((e) => e.k === 'wave').length, g.part.of, `seed ${seed}`);
    assert.ok(g.part.cleared && g.prize && g.part.waves.length === 0);
    assert.ok(seen.findIndex((e) => e.k === 'clear') > seen.map((e) => e.k).lastIndexOf('wave'));
  }
});
test('where a wave comes: on ground the entrance gets to, 4.5 to 10 from her, half of it on the screen, the flower farther off', () => {
  const bad = []; let clams = 0, clamSum = 0, others = 0, otherSum = 0;
  for (let seed = 1; seed <= 60; seed++) for (const at of [0, 1, 3, 5, 8]) {
    const g = enter(seed, at), p = g.part, m = g.me, n = mesh(p, 0.9);
    if (seed % 2) { m.y = p.top + 3 + (seed % 7) * 3; m.x = 1 + (seed % 5) * 3.4; }
    for (let k = 0; k < 4 && p.waves.length; k++) {
      p.waveT = 0; g.foes = []; step(g, 0, 0, 1e-6);
      for (const f of g.foes) {
        const d = gap(g, f);
        if (!n.reach[n.at(f.x, f.y)] || d < RULES.waveNear - 0.3 || d > RULES.waveFar + 0.3) bad.push(`seed ${seed} part ${at} ${f.kind} at ${d.toFixed(1)}`);
        if (f.kind === 'clam') { clams++; clamSum += d; } else { others++; otherSum += d; }
      }
      const shown = g.foes.filter((f) => inFrame(g, f.x) && f.y > m.y - 8.2 && f.y < m.y + 5.7).length;
      if (shown < g.foes.length / 2) bad.push(`seed ${seed} part ${at}: ${shown} of ${g.foes.length} on the screen`);
    }
  }
  assert.deepEqual(bad.slice(0, 5), []);
  assert.ok(clamSum / clams > otherSum / others + 0.5, `${clamSum / clams} against ${otherSum / others}`);
});
test('the set of waves is taken by the seed; a danger sign adds one wave as big as the biggest; a wave has one plated from part 6', () => {
  const key = (g) => JSON.stringify(g.part.waves);
  assert.equal(new Set(Array.from({ length: 20 }, (_, s) => key(create(s + 1, 3)))).size, ROOMS[3].sets.length);
  assert.equal(key(create(7, 3)), key(create(7, 3)));
  const clean = create(7, 5), hard = create(7, 5, { k: 'danger' });
  assert.equal(hard.part.waves.length, clean.part.waves.length + 1);
  assert.equal(hard.part.waves.at(-1).length, Math.max(...clean.part.waves.map((w) => w.length)));
  const g = enter(7, 5); run(g, 0.7); assert.equal(g.foes.filter((f) => f.armor > 0).length, 1);
});
test('the boss halls: the creatures are there from the start, in one wave', () => {
  for (const at of [4, 9]) {
    const g = create(2, at);
    assert.ok(g.foes.some((f) => f.kind === 'boss')); assert.equal(g.part.waves.length, 0); assert.deepEqual(g.wave, { n: 1, of: 1 });
    assert.ok(g.foes.every((f) => f.x > 0 && f.x < W && f.born > 0));
  }
});
function atFork(seed, at) {   // part `at` cleared, the prize taken, the hero just past the gate line: the next part is built, she has not entered
  const g = create(seed, at, null, { act: 'push' }); choose(g, 0); g.part.waves = []; g.foes = []; step(g, 0, 0, dt);
  g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, dt);
  while (g.pick) choose(g, 0);
  g.me.x = g.fork[0].x; g.me.y = g.part.top - 0.05; g.me.safe = 0; step(g, 0, 0, dt); g.events.length = 0;
  return g;
}
test('the boss hall ahead waits for her: in the passage its creatures, their marks and its traps do nothing; they come out after she enters', () => {
  for (const at of [3, 8]) for (let seed = 1; seed <= 10; seed++) {
    const g = atFork(seed, at), hp = g.me.hp, where = `part ${at + 1}, seed ${seed}`;
    assert.ok(g.next && g.foes.length > 0, where);
    const was = g.foes.map((f) => [f.x, f.y, f.born]), ev = run(g, 5);
    assert.deepEqual(g.foes.map((f) => [f.x, f.y, f.born]), was, where);
    assert.ok(g.foes.every((f) => f.born === f.bornMax) && g.me.hp === hp && !ev.some((e) => e.k === 'trapwarn' || e.k === 'shoot' || e.k === 'wind'), where);
    g.me.y = g.part.top - 1.1; step(g, 0, 0, dt); assert.equal(g.next, null, where);
    run(g, 1); assert.ok(g.foes.every((f) => f.born <= 0), where);
  }
});
test('she falls in the same step as the last creature: the run is lost, with no hearts, no prize and no boss beaten', () => {
  const { g, f } = lone('clam', 14, 0, { hp: 0 });
  g.part.kind = 'boss'; g.me.hp = 1; g.zones.push({ x: g.me.x, y: g.me.y, r: 1, t: 0, full: 0.01, by: 'clam' });
  const ev = run(g, dt);
  assert.equal(g.over, 'lost'); assert.equal(g.me.hp, 0); assert.equal(g.part.cleared, false); assert.equal(g.prize, null);
  assert.deepEqual(g.log.bossHp, []); assert.ok(!ev.some((e) => e.k === 'clear' || e.k === 'heal' || e.k === 'prize'));
});
test('a creature that comes round under her feet does not take a heart for the first 0.4 s', () => {
  for (const state of ['stun', 'ice', 'daze']) {
    const { g } = lone('clam', 8.6, 0, { [state]: 0.1 });
    assert.equal(touches(run(g, 0.1 + RULES.groggy - 2 * dt)), 0, state);
    assert.equal(touches(run(g, 4 * dt)), 1, state);
  }
});
test('a mark on the ground pushes nobody and is pushed by nobody', () => {
  const { g, f } = lone('clam', 14, 0, { born: 5 });
  g.foes.push({ ...f, id: ++g.id, born: 0, x: 14.2 });
  run(g, 0.2); assert.deepEqual(g.foes.map((o) => o.x), [14, 14.2]);
});

