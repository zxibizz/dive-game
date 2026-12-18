// The fight: every way to strike can win, and standing still never does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, create, step, play } from '../public/sim.js';

for (const mode of MODES) {
  test(`${mode}: standing still loses, careful play wins sometimes`, () => {
    for (let s = 1; s <= 6; s++) assert.equal(play(mode, 'stand', s).over, 'lost');
    assert.ok(Array.from({ length: 12 }, (_, i) => play(mode, 'play', i + 1)).some((g) => g.over === 'won'));
  });
}
test('the same seed gives the same fight', () => {
  const a = play('salvo', 'play', 5), b = play('salvo', 'play', 5);
  assert.deepEqual([a.t, a.hits, a.over], [b.t, b.hits, b.over]);
});
test('running into a wall charges nothing', () => {
  const g = create('salvo', 1);
  for (let i = 0; i < 120; i++) step(g, 0, 1, 1 / 60);
  const was = g.me.charge;
  for (let i = 0; i < 30; i++) step(g, 0, 1, 1 / 60);
  assert.equal(g.me.charge, was);
});
