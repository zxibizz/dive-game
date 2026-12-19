// The wide field: W = 16, the screen shows VIEW = 12 round the hero; the charge comes at any distance; nothing off the sides of the screen is shot or starts an attack.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RULES, W, VIEW, EDGE_SEEN, LAYOUTS, create, choose, step, targets, play, mesh, layoutRocks, inFrame, frameLeft } from '../public/sim.js';

const dt = 1 / 60;
const arrive = (g) => {   // every wave of the part at once
  g.pick = null; const all = [];
  while (g.part.waves.length) { g.part.waveT = 0; step(g, 0, 0, 1e-6); all.push(...g.foes); g.foes = []; }
  if (all.length) g.foes = all;
  return g;
};
const lone = (kind, fx, fy, hx = 3) => {   // one awake creature, nothing else, no rocks; the hero at (hx, 0)
  const g = create(1); choose(g, 0);
  const f = arrive(g).foes[0]; Object.assign(f, { kind, born: 0, wait: 0, x: fx, y: fy, r: 0.5 });
  g.foes = [f]; g.rocks = []; g.me.x = hx; g.me.y = 0; g.me.hp = 99; g.me.safe = 999; g.lo = -40; g.hi = 10;
  return { g, f };
};
test('the field is 16 wide, the screen 12; the gates stand at W/2 ± 3, a single one in the middle', () => {
  assert.equal(W, 16); assert.equal(VIEW, 12);
  for (let s = 1; s <= 6; s++) {
    const g = create(s, 0);
    for (const p of g.parts) for (const o of p.gate.ops) assert.ok(o.x - p.gate.hw >= 0 && o.x + p.gate.hw <= W, `gate ${o.x}`);
    assert.deepEqual(g.parts[0].gate.ops.map((o) => o.x), [W / 2 - 3, W / 2 + 3]);
  }
});
test('a run charges the same near the creatures and far from them, with none out not at all; a full charge is a run of chargeRun', () => {
  const run = (fy) => {   // runs to and fro until the charge is full
    const { g, f } = lone('crab', 8, fy); f.stun = 999;
    let way = 0, dir = 1;
    for (let i = 0; i < 60 * 4 && g.me.charge < 1; i++) { const l = g.me.x; if (g.me.x > 11) dir = -1; if (g.me.x < 5) dir = 1; step(g, dir, 0, dt); way += Math.abs(g.me.x - l); }
    assert.ok(g.me.charge >= 1, `full after a run of ${way.toFixed(1)}`);
    return way;
  };
  const near = run(-2), far = run(-7);
  assert.ok(Math.abs(near - far) < 1e-6, `${near} near, ${far} far`);
  assert.ok(near >= RULES.chargeRun - 0.1 && near <= RULES.chargeRun + 0.2, `a run of ${near.toFixed(2)}`);
  const s = lone('crab', 14, -12); s.f.born = 9;
  for (let i = 0; i < 60; i++) step(s.g, 1, 0, dt); assert.equal(s.g.me.charge, 0, 'a mark on the ground charges nothing');
});
test('blood (the second charge) and the brace go on as fast far from the creatures as near', () => {
  const near = lone('crab', 8, -2), far = lone('crab', 8, -7);
  for (const { g, f } of [near, far]) { f.stun = 999; g.own.volley = { way: 'blood', step: 1 }; g.me.charge = 1; g.me.over = 0; }
  for (let i = 0; i < 30; i++) { step(near.g, 0.2, 0, dt); step(far.g, 0.2, 0, dt); }
  assert.ok(far.g.me.over > 0, `over ${far.g.me.over}`);
  assert.ok(Math.abs(near.g.me.over - far.g.me.over) < 1e-6, `${near.g.me.over} against ${far.g.me.over}`);
});
test('what is on the screen is seen: in the middle of the field half the view each way, at the left wall up to the edge of the camera, with g.view the wider screen', () => {
  assert.equal(targets(lone('crab', 8 + VIEW / 2 + 0.5, -1, 8).g).length, 0);
  assert.equal(targets(lone('crab', 8 + VIEW / 2 - 0.5, -1, 8).g).length, 1);
  assert.equal(targets(lone('crab', 8 - VIEW / 2 - 0.5, -1, 8).g).length, 0, 'to the left too');
  assert.equal(targets(lone('crab', 8, -1, 1).g).length, 1, 'at the left wall a creature 7 away is on the screen');
  assert.equal(targets(lone('crab', 6.5 + 8, -1, 8).g).length, 0, 'dx 6.5 in the middle: not');
  const w = lone('crab', 15.5, -1, 8); assert.equal(targets(w.g).length, 0, 'dx 7.5 is off the screen of 12'); w.g.view = 20; assert.equal(targets(w.g).length, 1, 'g.view = 20: the whole field');
  const n = lone('crab', 13, -1, 8); n.g.view = 8; assert.equal(targets(n.g).length, 0, 'a narrow screen');
});
test('inFrame: the edge is the camera\'s (frameLeft, which view.js follow uses too), the whole field when the screen is wider than it', () => {
  const g = { me: { x: 1 }, view: 12 };
  assert.ok(inFrame(g, -EDGE_SEEN + 0.01) && inFrame(g, 12 - EDGE_SEEN - 0.01) && !inFrame(g, 12 - EDGE_SEEN + 0.01));
  g.me.x = W - 1; assert.ok(inFrame(g, W - 12 + EDGE_SEEN + 0.01) && !inFrame(g, W - 12 + EDGE_SEEN - 0.01));
  g.view = W; assert.ok(inFrame(g, -5) && inFrame(g, 30));
  assert.equal(frameLeft(8, 12), 2);
  assert.match(readFileSync(new URL('../public/view.js', import.meta.url), 'utf8'), /frameLeft\(g\.me\.x, vw\)/, 'follow takes the left edge from frameLeft');   // view.js cannot be imported in node (the canvas), so the camera is checked in its text
});
test('a creature off the screen starts no attack, one on it does (also at the left wall, dx 7); a boss is not held', () => {
  const winds = (kind, fx, hx) => { const { g, f } = lone(kind, fx, 0, hx); f.hp = f.max = 1e6; let n = 0; for (let i = 0; i < 20; i++) { step(g, 0, 0, dt); n += g.events.filter((e) => e.k === 'wind' || e.k === 'mstart').length; g.events.length = 0; } return n; };
  assert.equal(winds('ray', 8 + 6.5, 8), 0, 'a ray off the screen (dx 6.5 in the middle)');
  assert.ok(winds('ray', 8 + 5, 8) > 0, 'a ray on it');
  assert.ok(winds('ray', 1 + 7, 1) > 0, 'at the left wall dx 7 is on the screen: it attacks');
  assert.equal(winds('crab', 8 + 6.5, 8), 0);
  const b = lone('boss', 14, 0, 2); b.f.form = 1; b.f.hp = b.f.max = 1e6; b.f.r = 1.05; let n = 0;
  for (let i = 0; i < 60; i++) { step(b.g, 0, 0, dt); n += b.g.events.filter((e) => e.k === 'wind' || e.k === 'mstart' || e.k === 'ram').length; b.g.events.length = 0; }
  assert.ok(n > 0 || b.f.act !== '' || b.f.move !== '', 'the boss wakes to its moves from the far side');
});
test('every layout keeps its rocks and gates inside the field and leaves ways of 2.5 and more (mirrored, shifted, both gates)', () => {
  for (let k = 0; k < LAYOUTS.length; k++) for (const mirror of [false, true]) for (const len of [24, 28, 32]) for (const ops of [[{ x: W / 2 - 3 }, { x: W / 2 + 3 }], [{ x: W / 2 }]]) {
    const hw = ops.length > 1 ? 1.1 : 1.5, p = { top: -len, bottom: 0, len, rocks: layoutRocks(k, mirror, 0, len - 24), gate: { y: -len, ops, hw } }, m = mesh(p, 1.25);
    for (const o of p.rocks) assert.ok(o.x >= -1e-9 && o.x <= W + 1e-9, `layout ${k}: rock at x ${o.x}`);
    for (const o of ops) assert.ok(m.reach[m.at(o.x, p.top + 1.2)], `layout ${k} ${mirror} ${len}: passage ${o.x}`);
    assert.ok(m.reach[m.at(W / 2, p.top + 2.2)], `layout ${k} ${mirror} ${len}: prize`);
  }
  assert.ok(LAYOUTS.every((l) => l.some(([x]) => x < W / 2 - 3) && l.some(([x]) => x > W / 2 + 3)), 'rocks on both sides, not in the middle strip alone');
});
test('waves come all over the width', () => {
  let lo = W, hi = 0;
  for (let s = 1; s <= 12; s++) { const g = arrive(create(s, 0)); for (const f of g.foes) { assert.ok(f.x > 0 && f.x < W); lo = Math.min(lo, f.x); hi = Math.max(hi, f.x); } }
  assert.ok(lo < 3 && hi > W - 3, `x from ${lo.toFixed(1)} to ${hi.toFixed(1)}`);
});
test('the bots, plain, kite and the rest, play 100 seeds without a hang or a NaN', () => {
  for (const who of ['kite', 'play']) for (let s = 1; s <= 100; s++) {
    const g = play(who, 'focus', s, 20, { bow: '', act: 'push' });
    for (const v of [g.t, g.me.x, g.me.y, g.me.charge, g.me.hp, ...g.foes.flatMap((f) => [f.x, f.y, f.hp])]) assert.ok(Number.isFinite(v), `${who} seed ${s}`);
    assert.ok(g.me.x >= 0 && g.me.x <= W, `${who} seed ${s}: x ${g.me.x}`);
  }
});

test('client.js declares the run before the shell calls resize()', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../public/client.js', import.meta.url), 'utf8'), at = src.search(/^let g = null/m);
  assert.ok(at > 0 && at < src.indexOf('initShell({ resize })'));
});
