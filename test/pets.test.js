// The cap of the pets: a run of the pack with the pets at their limit must not stall a step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('the pack on the run with the pets at the cap: a step ends', () => {
  const sim = new URL('../public/sim.js', import.meta.url).href;   // in a child, so that a stall fails by the clock and does not freeze the tests
  const code = `import { create, step, POWER } from ${JSON.stringify(sim)};
    const g = create(1); g.pick = null; g.room = 0; g.own.run = { way: 'pack', step: 1 };
    for (let i = 0; i < POWER.petCap; i++) g.pets.push({ id: ++g.id, kind: 'wolf', src: 'volley', x: 5, y: 0, a: 0, t: 0, life: 99, cd: 9, to: null });
    for (let i = 0; i < 5; i++) step(g, 1, 0, 1 / 60);
    if (g.pets.length > POWER.petCap) process.exit(2);
    g.pets = g.pets.filter((p, i) => i > 4);   // room again: the fireflies of the run come
    for (let i = 0; i < 5; i++) step(g, 1, 0, 1 / 60);
    process.exit(g.pets.filter((p) => p.src === 'run').length === 2 ? 0 : 3);`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { timeout: 15000 });
  assert.equal(r.status, 0, `status ${r.status} signal ${r.signal} ${r.stderr}`);
});
