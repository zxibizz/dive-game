// The meta: what a run opens. No screen, no storage: a profile is a plain object (client.js saves it), chance comes in as a function (rnd() in [0, 1)).
// Nothing is bought, every run (a lost one too) opens something; what is opened changes how she plays, it adds no percents.
// Profile: { runs, wins, best (the most parts reached), open [ids of the opened parts of the crossbow and talismans], cap (the room for talismans, 3..6), worn [talismans, their prices sum to at most cap],
//   bow ('' or an opened part), deeds [done], links [links ever seen], bowWins { part | 'plain': most vows taken in a win }, vows [switched on], owed (choices waiting), choice (the shown three or null: they stay till one is taken) }.
// A choice is a list of ids: a part of the crossbow, a talisman or 'cap' (+1 room).
// fresh(old) · mend(p) · settle(p, g, rnd) -> { p, deeds: [new], owed } · deal(p, rnd) · pickOpen(p, i, rnd?) · wear(p, id) · pickBow(p, id) · vow(p, id) · kitOf(p). None of them touches the profile it is given.
import { BOWS, LINKS, TALIS, VOWS } from './sim.js';

export const START = { bows: ['shuttle', 'needle'], talis: ['look', 'spring'] };   // open from the first run (the plain crossbow is always there)
export const CAP = 3, CAP_MAX = 6, PLAIN = 'plain';
export const BOW_IDS = Object.keys(BOWS), TALIS_IDS = Object.keys(TALIS);
const kindOf = (id) => (id === 'cap' ? 'cap' : BOWS[id] ? 'bow' : TALIS[id] ? 'talis' : '');
const ALL = new Set([...BOW_IDS, ...TALIS_IDS]);
const copy = (p) => JSON.parse(JSON.stringify(p));
const uniq = (a) => [...new Set(a)];

// the deeds: a test of a run (g: the finished run, p: the profile after this run) and a prize: an id, 'cap' (+1 room), or 'pick' (one more choice); an opened prize gives one more choice instead
export const DEEDS = [
  { id: 'firstboss', prize: 'snare', test: (g) => g.log.bossHp.length >= 1 },                 // the first boss beaten
  { id: 'row', prize: 'ripe', test: (g) => g.log.maxStep >= 3 },                               // a card at its third step
  { id: 'link', prize: 'knot', test: (g) => g.log.links.length >= 1 },                         // a link made
  { id: 'four', prize: 'early', test: (g) => g.log.maxWays >= 4 },                             // cards of four ways at once
  { id: 'shove', prize: 'grit', test: (g) => g.log.shoved >= 3 },                              // three killed by the push in a run
  { id: 'dare', prize: 'bold', test: (g) => g.log.dares >= 2 },                                // two dangerous parts cleared in a run
  { id: 'clean', prize: 'stride', test: (g) => g.log.best >= 3 },                              // three parts in a row without a hit
  { id: 'thin', prize: 'second', test: (g) => g.log.bossHp.some((h) => h <= 2) },              // a boss beaten with one or two hearts
  { id: 'win', prize: 'cap', test: (g) => g.over === 'won' },                                  // the first win: room, and the vows
  { id: 'three', prize: 'cap', test: (g, p) => Object.keys(p.bowWins).filter((k) => k !== PLAIN).length >= 3 },   // wins with three different parts of the crossbow
  { id: 'links', prize: 'pick', test: (g, p) => p.links.length >= Object.keys(LINKS).length },   // all six links seen
];
export const DEED_IDS = DEEDS.map((d) => d.id);

const cost = (id) => TALIS[id] || 0;
export const used = (p) => p.worn.reduce((a, id) => a + cost(id), 0);
export const canVow = (p) => p.wins > 0 || p.deeds.includes('win');   // the vows come with the first win

export function fresh(old = {}) {
  const wins = Math.max(0, Math.floor(Number(old && old.wins)) || 0), won = wins > 0;
  return mend({
    runs: 0, wins, best: Math.max(0, Math.floor(Number(old && old.best)) || 0), open: [...START.bows, ...START.talis], cap: won ? CAP + 1 : CAP, worn: [],
    bow: old && old.bow, deeds: won ? ['win'] : [], links: [], bowWins: {}, vows: [], owed: 0, choice: null,
  });
}
// the profile out of a saved game: a `meta` that is not an object (a string, a number, a list) falls back to the record and the wins of the save
export function profileOf(saved) {
  const plain = (o) => o && typeof o === 'object' && !Array.isArray(o), s = plain(saved) ? saved : {};
  return plain(s.meta) ? mend(s.meta) : fresh(s);
}
// repair a profile that is missing things or damaged: unknown ids go, what is worn beyond the room comes off
export function mend(q) {
  q = q && typeof q === 'object' ? q : {};
  const n = (v, d = 0, hi = Infinity) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(hi, Math.max(0, v)) : d; };
  const list = (v) => (Array.isArray(v) ? v : []);
  const p = { runs: n(q.runs), wins: n(q.wins), best: n(q.best) };
  p.open = uniq([...START.bows, ...START.talis, ...list(q.open).filter((id) => ALL.has(id))]);
  p.cap = Math.min(CAP_MAX, Math.max(CAP, n(q.cap, CAP)));
  p.deeds = uniq(list(q.deeds).filter((id) => DEED_IDS.includes(id)));
  p.links = uniq(list(q.links).filter((id) => LINKS[id]));
  p.bowWins = {};
  if (q.bowWins && typeof q.bowWins === 'object') for (const [k, v] of Object.entries(q.bowWins)) if (k === PLAIN || BOWS[k]) p.bowWins[k] = n(v, 0, VOWS.length);
  p.bow = typeof q.bow === 'string' && p.open.includes(q.bow) && BOWS[q.bow] ? q.bow : '';
  p.worn = [];
  for (const id of uniq(list(q.worn))) if (TALIS[id] && p.open.includes(id) && used(p) + cost(id) <= p.cap) p.worn.push(id);
  p.vows = canVow(p) ? uniq(list(q.vows).filter((id) => VOWS.includes(id))) : [];
  p.owed = n(q.owed, 0, 99);
  const pool = closed(p), ch = list(q.choice);
  p.choice = p.owed > 0 && ch.length && ch.length <= 3 && uniq(ch).length === ch.length && ch.every((id) => pool.includes(id)) ? ch.slice() : null;
  if (!pool.length) { p.owed = 0; p.choice = null; }   // nothing left to give
  return p;
}

// what is still closed: parts of the crossbow, talismans, the room (while it is below the limit)
function closed(p) {
  return [...BOW_IDS.filter((id) => !p.open.includes(id)), ...TALIS_IDS.filter((id) => !p.open.includes(id)), ...(p.cap < CAP_MAX ? ['cap'] : [])];
}
// three different ones, of different kinds if they can be; fewer if there are fewer
function draw(p, rnd) {
  const pool = closed(p), by = { bow: [], talis: [], cap: [] };
  for (const id of pool) by[kindOf(id)].push(id);
  const mixed = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const lists = mixed(['bow', 'talis', 'cap']).map((k) => mixed(by[k])), out = [];
  while (out.length < Math.min(3, pool.length)) for (const l of lists) if (l.length && out.length < 3) out.push(l.shift());
  return out;
}
// make the choice there if one is owed and none is shown
export function deal(p, rnd) {
  p = copy(p);
  if (p.owed > 0 && !p.choice) {
    const c = draw(p, rnd);
    if (c.length) p.choice = c; else p.owed = 0;
  }
  return p;
}

function give(p, id) {   // a prize: an opened one gives a choice instead
  if (id === 'pick') { p.owed++; return; }
  if (id === 'cap') { if (p.cap < CAP_MAX) p.cap++; else p.owed++; return; }
  if (p.open.includes(id)) p.owed++; else p.open.push(id);
}
export function settle(p0, g, rnd) {
  const p = mend(p0), parts = g.part.i + 1, won = g.over === 'won', news = [];
  p.runs++; p.best = Math.max(p.best, parts);
  if (won) { p.wins++; const key = g.bow || PLAIN; p.bowWins[key] = Math.max(p.bowWins[key] || 0, g.vows ? g.vows.size : 0); }
  p.links = uniq([...p.links, ...g.log.links]);
  if (parts >= 2) p.owed++;   // a run that got to the second part gives a choice
  for (const d of DEEDS) if (!p.deeds.includes(d.id) && d.test(g, p)) { p.deeds.push(d.id); news.push(d.id); give(p, d.prize); }
  const q = deal(mend({ ...p, choice: p.choice }), rnd);
  return { p: q, deeds: news, owed: q.owed };
}

export function pickOpen(p0, i, rnd) {
  const p = copy(p0);
  const id = p.choice && p.choice[i];
  if (!id || p.owed < 1) return p;
  if (id === 'cap') p.cap = Math.min(CAP_MAX, p.cap + 1); else if (!p.open.includes(id)) p.open.push(id);
  p.owed--; p.choice = null;
  return rnd ? deal(mend(p), rnd) : mend(p);
}
// put a talisman on or take it off; it does not fit — nothing changes
export function wear(p0, id) {
  const p = copy(p0);
  if (p.worn.includes(id)) p.worn = p.worn.filter((x) => x !== id);
  else if (TALIS[id] && p.open.includes(id) && used(p) + cost(id) <= p.cap) p.worn.push(id);
  return p;
}
export function pickBow(p0, id) { const p = copy(p0); if (id === '' || (BOWS[id] && p.open.includes(id))) p.bow = id; return p; }
export function vow(p0, id) {
  const p = copy(p0);
  if (!canVow(p) || !VOWS.includes(id)) return p;
  p.vows = p.vows.includes(id) ? p.vows.filter((x) => x !== id) : [...p.vows, id];
  return p;
}
export function kitOf(p) {
  p = mend(p);
  return { bow: p.bow, act: 'push', talis: [...p.worn], vows: canVow(p) ? [...p.vows] : [] };
}
