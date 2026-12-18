// How the three strikes compare: node tools/bots.mjs [fights]
import { MODES, play } from '../public/sim.js';
const n = Number(process.argv[2]) || 20;
for (const mode of MODES) for (const who of ['stand', 'circle', 'play']) {
  const r = Array.from({ length: n }, (_, i) => play(mode, who, i + 1));
  const won = r.filter((g) => g.over === 'won'), mid = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0);
  console.log(mode.padEnd(8), who.padEnd(7), `won ${won.length}/${n}`, `time ${mid(won.map((g) => g.t)).toFixed(0)} s`, `hearts left ${mid(won.map((g) => g.me.hp))}`, `waves ${mid(r.map((g) => g.wave + 1))}`);
}
