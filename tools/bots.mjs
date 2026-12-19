// talis / vows: the plain crossbow with the push, cards `focus` and `any`, the same seeds with and without each talisman (price: the mean parts must not drop, and not rise more than 1.0 per price) or each vow (must drop); meta: a campaign of runs with the meta, how many it takes to open everything.
// hurts: hearts each attack took, by part (a play-focus bot with the push): node tools/bots.mjs [runs] hurts   (the keys: touch crab leap ray clam trail ram stomp rocks cracks, and the bubble)
// How the run goes for different players and builds: node tools/bots.mjs [runs] [players|bows|ways|hurts] [row]   (ways: a row for every way with the plain bow and two parts, with the push; links: the same for every pair of a link and a line of the best single way beside it)
import { BOWS, LINKS, PARTS, POWER, READY, ROOMS, RULES, TALIS, VOWS, fits, play } from '../public/sim.js';
import { fresh, kitOf, settle, pickOpen, wear, pickBow, vow, deal, DEED_IDS, BOW_IDS, TALIS_IDS } from '../public/meta.js';
const n = Number(process.argv[2]) || 20, what = process.argv[3] || 'players', only = process.argv[4];   // only: one row of `bows`, like shuttle+push
if (process.env.RUL) Object.assign(RULES, JSON.parse(process.env.RUL));   // RUL='{"hurt":1.2}'
if (process.env.HP) ROOMS.forEach((r, i) => { r.hp *= Number(process.env.HP.split(',')[i] || process.env.HP.split(',')[0]); });   // HP='1.1' (all) or a list per part
if (process.env.POW) Object.assign(POWER, JSON.parse(process.env.POW));   // for tuning: POW='{"stride":1.5}'
const mid = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0);
function row(name, who, cards, kit = {}, at = 0, quiet = false) {
  const r = Array.from({ length: n }, (_, i) => play(who, cards, i + 1, 1200, kit, at)), won = r.filter((g) => g.over === 'won'), sum = {};
  for (const g of r) for (const [k, v] of Object.entries(g.dealt)) sum[k] = (sum[k] || 0) + v;
  const all = Object.values(sum).reduce((a, b) => a + b, 0);
  const parts = r.reduce((a, g) => a + g.room + (g.over === 'won' ? 1 : 0), 0) / n;
  if (!quiet) console.log(name.padEnd(16), `won ${won.length}/${n}`.padEnd(11), `time ${mid(won.map((g) => g.t)).toFixed(0)} s`.padEnd(11), `parts ${parts.toFixed(1)}`.padEnd(11), `all ${(r.reduce((a, g) => a + g.t, 0) / n).toFixed(0)} s`.padEnd(10), Object.entries(sum).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / all * 100)}%`).join(' '));
  return parts;
}
if (what === 'bows') for (const act of ['', 'push']) for (const bow of ['', ...Object.keys(BOWS)]) { const name = `${bow || 'plain'}${act ? '+' + act : ''}`; if (!only || only === name) row(name, 'play', 'focus', { bow, act }); }
else if (what === 'players') {   // the first run, the plain crossbow with the push; then the same with six prices of talismans (SIX: omen.hunt look spring bold heart)
  for (const [who, cards] of [['stand', 'focus'], ['circle', 'focus'], ['circle', 'any'], ['flee', 'focus'], ['play', 'none'], ['play', 'any'], ['play', 'focus'], ['kite', 'focus']]) row(`${who} ${cards}`, who, cards, { bow: '', act: 'push' });
  for (const [who, cards] of [['play', 'any'], ['play', 'focus'], ['kite', 'focus']]) row(`${who} ${cards} +six`, who, cards, { bow: '', act: 'push', talis: ['omen.hunt', 'look', 'spring', 'bold', 'heart'] });
}
else if (what === 'tune') {   // a short table for tuning: the first run (focus, any), six talismans, stride, every way with the plain bow
  const push = { bow: '', act: 'push' }, six = { ...push, talis: ['omen.hunt', 'look', 'spring', 'bold', 'heart'] }, v = {};
  v.focus = row('focus', 'play', 'focus', push); v.any = row('any', 'play', 'any', push); v.six = row('focus +six', 'play', 'focus', six);
  v.stride = row('focus stride', 'play', 'focus', { bow: 'stride', act: 'push' });
  for (const w of READY) v[w] = row(`way ${w}`, 'play', w, push);
  const m = READY.reduce((a, w) => a + v[w], 0) / READY.length;
  console.log(`any-focus ${(v.any - v.focus).toFixed(2)}  stride-focus ${(v.stride - v.focus).toFixed(2)}  six-focus ${(v.six - v.focus).toFixed(2)}  ways mean ${m.toFixed(2)} min ${Math.min(...READY.map((w) => v[w] - m)).toFixed(2)}`);
}
else if (what === 'hurts') {
  const r = Array.from({ length: n }, (_, i) => play('play', 'focus', i + 1, 1200, { bow: '', act: 'push' })), keys = ['touch', 'crab', 'leap', 'ray', 'clam', 'trail', 'ram', 'stomp', 'rocks', 'cracks', 'bubble'];
  console.log('part'.padEnd(6), 'runs'.padEnd(6), keys.map((k) => k.padStart(7)).join(''), '  (hearts per run that came to the part)');
  const tot = {}; let came = 0;
  for (let i = 0; i < 10; i++) {
    const here = r.filter((g) => g.room >= i || g.over === 'won'), sum = {};
    for (const g of here) for (const [k, v] of Object.entries(g.log.hurtAt[i] || {})) { sum[k] = (sum[k] || 0) + v; tot[k] = (tot[k] || 0) + v; }
    came += here.length;
    console.log(String(i + 1).padEnd(6), String(here.length).padEnd(6), keys.map((k) => (here.length ? (sum[k] || 0) / here.length : 0).toFixed(2).padStart(7)).join(''));
  }
  console.log('all'.padEnd(6), ''.padEnd(6), keys.map((k) => ((tot[k] || 0) / n).toFixed(2).padStart(7)).join(''), `  (per run; ${r.filter((g) => g.over === 'won').length}/${n} won, parts ${(r.reduce((a, g) => a + g.room + (g.over === 'won' ? 1 : 0), 0) / n).toFixed(1)})`);
}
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

if (what === 'talis' || what === 'vows') {
  const list = what === 'talis' ? Object.keys(TALIS) : VOWS, mean = (c, kit) => row('', 'play', c, { bow: '', act: 'push', ...kit }, 0, true);
  const base = Object.fromEntries(['focus', 'any'].map((c) => [c, mean(c, {})]));
  for (const id of list) {
    if (only && only !== id) continue;
    const d = ['focus', 'any'].map((c) => mean(c, what === 'talis' ? { talis: [id] } : { vows: [id] }) - base[c]), price = what === 'talis' ? TALIS[id] : 1, avg = (d[0] + d[1]) / 2;
    const bad = what === 'talis' ? (avg < 0 || avg > price ? (avg < 0 ? 'LOW' : 'HIGH') : 'ok') : avg < 0 ? 'ok' : 'NOT LOWER';
    console.log(id.padEnd(12), `price ${price}`, `focus ${d[0] >= 0 ? '+' : ''}${d[0].toFixed(2)}`.padEnd(14), `any ${d[1] >= 0 ? '+' : ''}${d[1].toFixed(2)}`.padEnd(12), `mean ${avg >= 0 ? '+' : ''}${avg.toFixed(2)}`, bad);
  }
  console.log('base', JSON.stringify(base));
}
else if (what === 'meta') {   // a campaign: each run with what the profile has (every talisman that fits on, a random open part), the choices taken at random
  let s = 12345; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let p = fresh({}), first = {}, all = 0;
  const total = BOW_IDS.length + TALIS_IDS.length;
  for (let i = 1; i <= n; i++) {
    for (const id of TALIS_IDS) if (p.open.includes(id) && !p.worn.includes(id)) p = wear(p, id);
    const bows = ['', ...BOW_IDS.filter((b) => p.open.includes(b))]; p = pickBow(p, bows[Math.floor(rnd() * bows.length)]);
    for (const v of VOWS) if (p.wins && !p.vows.includes(v) && rnd() < 0.2) p = vow(p, v);
    const g = play('play', rnd() < 0.5 ? 'focus' : 'any', 1000 + i, 1200, kitOf(p)), r = settle(p, g, rnd);
    p = r.p;
    for (const d of r.deeds) first[d] = first[d] || i;
    while (p.choice) p = pickOpen(p, Math.floor(rnd() * p.choice.length), rnd);
    const open = p.open.length - 2 + (p.cap - 3);
    if (!all && p.open.length === total && p.cap === 6) all = i;
    if (i % 5 === 0 || all === i) console.log(`run ${i}`.padEnd(8), `${g.over} part ${g.part.i + 1}`.padEnd(14), `open ${p.open.length}/${total} cap ${p.cap} wins ${p.wins} deeds ${p.deeds.length}/${DEED_IDS.length}`);
  }
  console.log('everything opened at run', all || 'not yet', '| deeds first done at', JSON.stringify(first));
}
