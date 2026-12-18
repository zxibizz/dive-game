// How the run goes for different players and builds: node tools/bots.mjs [runs] [players|bows|ways] [row]   (ways: a row for every way with the plain bow and two parts, with the push; links: the same for every pair of a link and a line of the best single way beside it)
import { BOWS, LINKS, PARTS, POWER, READY, fits, play } from '../public/sim.js';
const n = Number(process.argv[2]) || 20, what = process.argv[3] || 'players', only = process.argv[4];   // only: one row of `bows`, like shuttle+push
if (process.env.POW) Object.assign(POWER, JSON.parse(process.env.POW));   // for tuning: POW='{"stride":1.5}'
const mid = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0);
function row(name, who, cards, kit = {}, at = 0) {
  const r = Array.from({ length: n }, (_, i) => play(who, cards, i + 1, 1200, kit, at)), won = r.filter((g) => g.over === 'won'), sum = {};
  for (const g of r) for (const [k, v] of Object.entries(g.dealt)) sum[k] = (sum[k] || 0) + v;
  const all = Object.values(sum).reduce((a, b) => a + b, 0);
  const parts = r.reduce((a, g) => a + g.room + (g.over === 'won' ? 1 : 0), 0) / n;
  console.log(name.padEnd(16), `won ${won.length}/${n}`.padEnd(11), `time ${mid(won.map((g) => g.t)).toFixed(0)} s`.padEnd(11), `parts ${parts.toFixed(1)}`.padEnd(11), `all ${(r.reduce((a, g) => a + g.t, 0) / n).toFixed(0)} s`.padEnd(10), Object.entries(sum).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / all * 100)}%`).join(' '));
  return parts;
}
if (what === 'bows') for (const act of ['', 'push']) for (const bow of ['', ...Object.keys(BOWS)]) { const name = `${bow || 'plain'}${act ? '+' + act : ''}`; if (!only || only === name) row(name, 'play', 'focus', { bow, act }); }
else if (what === 'players') for (const [who, cards] of [['stand', 'focus'], ['circle', 'focus'], ['circle', 'any'], ['flee', 'focus'], ['play', 'none'], ['play', 'any'], ['play', 'focus']]) row(`${who} ${cards}`, who, cards);
else if (what === 'ways') {
  const parts = {};
  for (const way of (process.env.WAYS ? process.env.WAYS.split(',') : READY)) for (const bow of ['', 'needle', 'stride']) { const name = `${way} ${bow || 'plain'}`; if (!only || only === name) parts[name] = row(name, 'play', way, { bow, act: 'push' }); }
  for (const way of new Set(Object.keys(parts).map((k) => k.split(' ')[0]))) { const v = Object.entries(parts).filter(([k]) => k.startsWith(way + ' ')).map(([, x]) => x); console.log(`${way}: parts ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}`); }
}
else if (what === 'links') {
  const one = {}, bows = ['', 'needle', 'stride'];
  for (const [id, pair] of Object.entries(LINKS)) {
    if (only && only !== id) continue;
    for (const bow of bows) {
      for (const w of pair) { const k = `${w} ${bow || 'plain'}`; if (!(k in one)) one[k] = row(k, 'play', w, { bow, act: 'push' }); }
      const p = row(`${id} ${bow || 'plain'}`, 'play', pair.join(','), { bow, act: 'push' }), best = Math.max(...pair.map((w) => one[`${w} ${bow || 'plain'}`]));
      console.log(`  ${id} ${bow || 'plain'}: pair ${p.toFixed(1)}, best single ${best.toFixed(1)}, ${p - best >= -0.5 ? 'ok' : 'WEAK'}`);
    }
  }
}
else if (what === 'parts') {   // the second parts: from part 6 (as if taken) and the whole run (taken at the first boss), with the push, the same cards, for three first parts; a row without a part to compare
  const mean = {};
  for (const bow of (process.env.BOWS_ ? process.env.BOWS_.split(',') : ['', 'needle', 'stride'])) for (const from of ['6', 'full']) {
    const at = from === '6' ? 5 : 0, base = row(`none ${bow || 'plain'} ${from}`, 'play', 'focus', { bow, act: 'push' }, at);
    for (const part of PARTS) {
      if (!fits(part, bow, 'push') || (only && only !== part)) continue;
      const v = row(`${part} ${bow || 'plain'} ${from}`, 'play', 'focus', from === '6' ? { bow, act: 'push', part2: part } : { bow, act: 'push', take: part }, at);
      (mean[`${bow} ${from}`] ||= []).push([part, v - base]);
    }
  }
  for (const [k, v] of Object.entries(mean)) { const a = v.reduce((x, [, d]) => x + d, 0) / v.length; console.log(k.padEnd(14), `mean ${a >= 0 ? '+' : ''}${a.toFixed(2)}`, v.map(([p, d]) => `${p} ${d >= 0 ? '+' : ''}${d.toFixed(1)}${d < -0.3 ? ' WORSE' : d - a > 1 ? ' STRONG' : ''}`).join(', ')); }
}
