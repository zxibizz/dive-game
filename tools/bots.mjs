// How the run goes for different players and builds: node tools/bots.mjs [runs] [players|forms|lazy]
import { ABILITIES, play } from '../public/sim.js';
const n = Number(process.argv[2]) || 20, what = process.argv[3] || 'players';
const mid = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0);
function row(name, who, cards) {
  const r = Array.from({ length: n }, (_, i) => play(who, cards, i + 1)), won = r.filter((g) => g.over === 'won'), sum = {};
  for (const g of r) for (const [k, v] of Object.entries(g.dealt)) sum[k] = (sum[k] || 0) + v;
  const all = Object.values(sum).reduce((a, b) => a + b, 0);
  console.log(name.padEnd(16), `won ${won.length}/${n}`.padEnd(11), `time ${mid(won.map((g) => g.t)).toFixed(0)} s`.padEnd(11), `parts ${(r.reduce((a, g) => a + g.room + (g.over === 'won' ? 1 : 0), 0) / n).toFixed(1)}`.padEnd(11), `all ${(r.reduce((a, g) => a + g.t, 0) / n).toFixed(0)} s`.padEnd(10), Object.entries(sum).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / all * 100)}%`).join(' '));
}
if (what === 'players') for (const [who, cards] of [['stand', 'focus'], ['circle', 'focus'], ['circle', 'any'], ['flee', 'focus'], ['play', 'none'], ['play', 'any'], ['play', 'focus']]) row(`${who} ${cards}`, who, cards);
else for (const [id, forms] of Object.entries(ABILITIES)) for (const f of forms) row(f, what === 'lazy' ? 'circle' : 'play', `${id},${f}`);
