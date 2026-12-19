// The meta (profile, deeds, choices) and the talismans and vows of a run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOWS, KINDS, LINKS, POWER, RULES, TALIS, VOWS, WAYS, create, step, choose, reroll, offer, play } from '../public/sim.js';
import { CAP, CAP_MAX, DEEDS, DEED_IDS, BOW_IDS, TALIS_IDS, fresh, mend, profileOf, settle, deal, pickOpen, wear, pickBow, vow, kitOf, used } from '../public/meta.js';

const dt = 1 / 60;
const seeded = (s = 7) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const run = (g, secs, dx = 0, dy = 0) => { const ev = []; for (let i = 0; i < Math.round(secs / dt); i++) { step(g, dx, dy, dt); ev.push(...g.events); g.events.length = 0; } return ev; };
function arena(kit, foes = [], at = 0) {   // an open field, the hero at (5, 0), creatures that sit still (wait 99)
  const g = create(3, at, null, kit); g.pick = null; g.room = at;
  g.rocks = []; g.lo = -100; g.hi = 100; g.zones = []; g.me.x = 5; g.me.y = 0; g.me.safe = 0; g.foes = []; g.part.waves = []; g.events.length = 0;
  for (const [kind, x, y, extra] of foes) g.foes.push({ id: ++g.id, kind, grp: 0, hp: 500, max: 500, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: KINDS[kind].r, x, y, born: 0, act: '', t: 0, wait: 99, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: 1, stuck: 0, n: 0, side: 0, ...extra });
  g.part.cleared = false;
  return g;
}
function advance(g, want = () => 0) {   // from a part with nothing left in it, through the prize and the chosen passage into the next part; returns the fork it saw
  g.pick = null; g.foes = []; g.part.waves = []; step(g, 0, 0, dt);
  g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, dt);
  while (g.pick) choose(g, 0);
  const fork = g.fork, p = g.part, i = want(fork);
  g.me.x = fork[i].x; g.me.y = p.top - 0.3; step(g, 0, 0, dt);
  g.me.y = p.top - 1.5; step(g, 0, 0, dt); g.events.length = 0;
  return fork;
}
const hurtNow = (g) => { g.me.safe = 0; g.zones.push({ x: g.me.x, y: g.me.y, r: 1.15, t: 0, full: 0.001 }); step(g, 0, 0, dt); };   // a pop under her
const fakeRun = (o = {}, bow = '') => ({ over: 'lost', bow, vows: new Set(), part: { i: 3 }, ...o, log: { shoved: 0, dares: 0, streak: 0, best: 0, bossHp: [], maxStep: 0, maxWays: 0, links: [], ...(o.log || {}) } });

// ---------- the profile ----------
test('a new profile: the start, the limits', () => {
  const p = fresh();
  assert.deepEqual(p.open.sort(), ['look', 'needle', 'shuttle', 'spring']);
  assert.equal(p.cap, CAP); assert.equal(CAP, 3); assert.equal(CAP_MAX, 6);
  assert.deepEqual([p.runs, p.wins, p.best, p.owed, p.choice, p.bow, p.worn.length, p.deeds.length, p.vows.length], [0, 0, 0, 0, null, '', 0, 0, 0]);
  assert.deepEqual(kitOf(p), { bow: '', act: 'push', talis: [], vows: [] });
  const old = fresh({ best: 7, wins: 2, bow: 'needle' });
  assert.equal(old.best, 7); assert.equal(old.wins, 2); assert.equal(old.bow, 'needle');
  assert.ok(old.deeds.includes('win')); assert.equal(old.cap, CAP + 1);   // a winner already has the room and the vows
  assert.equal(fresh({ bow: 'spool' }).bow, '');   // a closed part is not taken
  assert.equal(fresh({ wins: -4, best: 'x' }).wins, 0);
});
test('a damaged profile is mended', () => {
  for (const bad of [null, undefined, 5, 'x', [], {}, { open: 'x', worn: 7, deeds: {}, bowWins: 4, vows: null, choice: 3 }]) {
    const p = mend(bad);
    assert.deepEqual(p, mend(p));   // mending is steady
    assert.ok(p.cap >= 3 && p.cap <= 6); assert.ok(used(p) <= p.cap);
    assert.ok(['shuttle', 'needle', 'look', 'spring'].every((id) => p.open.includes(id)));
  }
  const p = mend({ runs: 5.9, wins: 2, open: ['look', 'spring', 'heart', 'ripe', 'second', 'nonsense', 'look', 'cap'], cap: 99, worn: ['look', 'ripe', 'second', 'heart', 'x', 'look'], deeds: ['win', 'zzz'], links: ['twice', 'no'], bowWins: { shuttle: 9, qq: 1, plain: -2 }, vows: ['fast', 'nope'], bow: 'snare', owed: 2, choice: ['look', 'cap'] });
  assert.equal(p.runs, 5); assert.equal(p.cap, 6);
  assert.deepEqual(p.open.sort(), ['heart', 'look', 'needle', 'ripe', 'second', 'shuttle', 'spring']);
  assert.deepEqual(p.worn, ['look', 'ripe', 'heart']);   // 1 + 3 = 4; 'second' (3) would make 7 > 6, 'heart' (2) makes 6
  assert.deepEqual(p.deeds, ['win']); assert.deepEqual(p.links, ['twice']);
  assert.deepEqual(p.bowWins, { shuttle: VOWS.length, plain: 0 }); assert.deepEqual(p.vows, ['fast']);
  assert.equal(p.bow, '');   // snare is not open
  assert.equal(p.choice, null);   // 'look' is already open: the shown three are not valid
  const q = mend({ cap: 3, worn: ['look', 'spring', 'knot'], open: ['knot'] });
  assert.deepEqual(q.worn, ['look', 'spring']);   // 1 + 1 + 2 > 3
  assert.deepEqual(mend({ vows: ['fast'] }).vows, []);   // no vows before a win
  const full = mend({ open: [...BOW_IDS, ...TALIS_IDS], cap: 6, owed: 4 });
  assert.equal(full.owed, 0);   // nothing left to give
});
test('the room: what is worn costs its price, it never goes over', () => {
  let p = mend({ open: ['look', 'spring', 'knot', 'ripe', 'bold', 'heart'], cap: 3 });
  p = wear(p, 'knot'); assert.deepEqual(p.worn, ['knot']);
  const before = JSON.stringify(p);
  assert.equal(JSON.stringify(wear(p, 'ripe')), before);   // 2 + 3 > 3: nothing changes
  assert.equal(JSON.stringify(wear(p, 'heart')), before);   // 2 + 2 > 3
  assert.equal(JSON.stringify(wear(p, 'second')), before);   // closed
  assert.equal(JSON.stringify(wear(p, 'nonsense')), before);
  p = wear(p, 'look'); assert.deepEqual(p.worn, ['knot', 'look']); assert.equal(used(p), 3);
  p = wear(p, 'knot'); assert.deepEqual(p.worn, ['look']);   // off again
  p = wear(p, 'ripe'); assert.deepEqual(p.worn, ['look']);   // 1 + 3 > 3
  const big = { ...p, cap: 6 }; assert.deepEqual(wear(big, 'ripe').worn, ['look', 'ripe']);
  assert.deepEqual(kitOf(p).talis, ['look']);
  assert.equal(fresh().worn.length, 0);
  const keep = JSON.stringify(p); wear(p, 'spring'); pickBow(p, 'needle'); vow(p, 'fast'); assert.equal(JSON.stringify(p), keep);   // the given profile is not touched
  assert.equal(pickBow(p, 'needle').bow, 'needle'); assert.equal(pickBow(p, 'snare').bow, '');
  assert.deepEqual(vow(p, 'fast').vows, []);
  assert.deepEqual(vow({ ...p, wins: 1 }, 'fast').vows, ['fast']);
});

// ---------- the choices ----------
test('a run to the second part gives a choice of three, shown once', () => {
  const p0 = fresh(), rnd = seeded(3);
  const short = settle(p0, fakeRun({ part: { i: 0 } }), rnd);
  assert.equal(short.owed, 0); assert.equal(short.p.choice, null); assert.equal(short.p.runs, 1);
  const r = settle(p0, fakeRun({ part: { i: 1 } }), rnd);
  assert.equal(r.owed, 1); assert.equal(r.p.choice.length, 3); assert.equal(new Set(r.p.choice).size, 3);
  const kinds = new Set(r.p.choice.map((id) => (id === 'cap' ? 'cap' : BOWS[id] ? 'bow' : 'talis')));
  assert.equal(kinds.size, 3);   // different kinds when there are
  for (const id of r.p.choice) assert.ok(id === 'cap' || !p0.open.includes(id));
  assert.deepEqual(deal(r.p, seeded(99)).choice, r.p.choice);   // a page reload shows the same three
  assert.deepEqual(mend(JSON.parse(JSON.stringify(r.p))).choice, r.p.choice);
  const taken = pickOpen(r.p, 1);
  assert.equal(taken.owed, 0); assert.equal(taken.choice, null);
  const id = r.p.choice[1];
  if (id === 'cap') assert.equal(taken.cap, 4); else assert.ok(taken.open.includes(id));
  assert.equal(r.p.choice.length, 3); assert.equal(r.p.owed, 1);   // the old one is whole
  assert.equal(JSON.stringify(pickOpen(r.p, 7)), JSON.stringify(r.p));   // no such card
  const two = settle(r.p, fakeRun({ part: { i: 2 } }), rnd).p;   // one more owed before the first is taken: the same three stay
  assert.equal(two.owed, 2); assert.deepEqual(two.choice, r.p.choice);
  const next = pickOpen(two, 0, seeded(4));
  assert.equal(next.owed, 1); assert.equal(next.choice.length, 3);   // the next three at once when a random function is given
});
test('fewer than three closed: as many as there are; none: no choice', () => {
  const all = [...BOW_IDS, ...TALIS_IDS], rest = (n) => all.slice(0, all.length - n);
  const p2 = settle(mend({ open: rest(2), cap: 6 }), fakeRun({ part: { i: 4 } }), seeded()).p;
  assert.equal(p2.choice.length, 2);
  const p0 = settle(mend({ open: all, cap: 6 }), fakeRun({ part: { i: 4 } }), seeded());
  assert.equal(p0.p.choice, null); assert.equal(p0.owed, 0); assert.equal(p0.p.owed, 0);
  const cap = settle(mend({ open: all, cap: 4 }), fakeRun({ part: { i: 4 } }), seeded()).p;
  assert.deepEqual(cap.choice, ['cap']);
  assert.equal(pickOpen(cap, 0).cap, 5);
});
test('the deeds: each fires on its own and not otherwise', () => {
  const none = fakeRun();
  const cases = {
    firstboss: [{ log: { bossHp: [3] } }, { log: { bossHp: [] } }],
    row: [{ log: { maxStep: 3 } }, { log: { maxStep: 2 } }],
    link: [{ log: { links: ['twice'] } }, { log: { links: [] } }],
    four: [{ log: { maxWays: 4 } }, { log: { maxWays: 3 } }],
    shove: [{ log: { shoved: 3 } }, { log: { shoved: 2 } }],
    dare: [{ log: { dares: 2 } }, { log: { dares: 1 } }],
    clean: [{ log: { best: 3 } }, { log: { best: 2 } }],
    thin: [{ log: { bossHp: [2] } }, { log: { bossHp: [3, 6] } }],
    win: [{ over: 'won' }, { over: 'lost' }],
  };
  assert.deepEqual(Object.keys(cases).concat(['three', 'links']).sort(), [...DEED_IDS].sort());
  const prize = Object.fromEntries(DEEDS.map((d) => [d.id, d.prize]));
  assert.deepEqual(prize, { firstboss: 'snare', row: 'ripe', link: 'knot', four: 'early', shove: 'grit', dare: 'bold', clean: 'stride', thin: 'second', win: 'cap', three: 'cap', links: 'pick' });
  for (const [id, [yes, no]] of Object.entries(cases)) {
    const a = settle(fresh(), fakeRun(yes), seeded()), b = settle(fresh(), fakeRun(no), seeded());
    assert.ok(a.deeds.includes(id), id); assert.ok(!b.deeds.includes(id), id);
    assert.ok(a.p.deeds.includes(id));
    if (id === 'win') { assert.equal(a.p.cap, 4); assert.equal(a.p.wins, 1); assert.ok(kitOf({ ...a.p, vows: ['fast'] }).vows.includes('fast')); }
    else if (id === 'thin') assert.ok(a.p.open.includes('second')); else assert.ok(a.p.open.includes(prize[id]), id);
  }
  assert.deepEqual(settle(fresh(), none, seeded()).deeds, []);
  const twice = settle(settle(fresh(), fakeRun(cases.row[0]), seeded()).p, fakeRun(cases.row[0]), seeded());
  assert.deepEqual(twice.deeds, []);   // once only
  // a deed whose prize is already open: one more choice instead
  const had = settle(mend({ open: ['ripe'], owed: 0 }), fakeRun({ part: { i: 0 }, log: { maxStep: 3 } }), seeded());
  assert.deepEqual(had.deeds, ['row']); assert.equal(had.owed, 1); assert.equal(had.p.choice.length, 3);
  // three wins with three different parts; six links
  let p = fresh();
  for (const bow of ['shuttle', 'needle', 'shuttle']) p = settle(p, fakeRun({ over: 'won', bow, part: { i: 9 } }), seeded()).p;
  assert.ok(!p.deeds.includes('three')); assert.equal(p.cap, 4);
  p = settle(p, fakeRun({ over: 'won', bow: 'snare', part: { i: 9 } }), seeded()).p;
  assert.ok(p.deeds.includes('three')); assert.equal(p.cap, 5);
  p = settle(fresh(), fakeRun({ over: 'won', bow: '', part: { i: 9 } }), seeded()).p;
  assert.deepEqual(p.bowWins, { plain: 0 });
  const some = settle(fresh(), fakeRun({ log: { links: Object.keys(LINKS).slice(0, 5) } }), seeded());
  assert.ok(!some.deeds.includes('links'));
  const six = settle(some.p, fakeRun({ log: { links: Object.keys(LINKS) } }), seeded());
  assert.ok(six.deeds.includes('links')); assert.ok(six.owed >= 2);   // the choice for the run and the choice for the deed
  const vowsWin = settle(fresh(), fakeRun({ over: 'won', vows: new Set(['fast', 'tough']), part: { i: 9 }, bow: 'needle' }), seeded());
  assert.equal(vowsWin.p.bowWins.needle, 2);
  const better = settle(vowsWin.p, fakeRun({ over: 'won', vows: new Set(['fast']), part: { i: 9 }, bow: 'needle' }), seeded());
  assert.equal(better.p.bowWins.needle, 2);   // the most is kept
});
test('the deeds read a real run', () => {
  const g = play('play', 'focus', 2, 1200, { bow: '', act: 'push' });
  assert.ok(g.log.bossHp.length >= 1 && g.log.maxStep >= 1 && g.log.best >= 0);
  const r = settle(fresh(), g, seeded());
  assert.ok(r.p.runs === 1 && r.p.best === g.part.i + 1);
  const a = JSON.stringify(settle(fresh(), g, seeded(5))), b = JSON.stringify(settle(fresh(), g, seeded(5)));
  assert.equal(a, b);
});

// ---------- forty runs in a row ----------
function campaign(n, from = 1000) {
  const rnd = seeded(12345), trail = [];
  let p = fresh(), all = 0;
  for (let i = 1; i <= n; i++) {
    for (const id of TALIS_IDS) if (p.open.includes(id) && !p.worn.includes(id)) p = wear(p, id);
    const bows = ['', ...BOW_IDS.filter((b) => p.open.includes(b))];
    p = pickBow(p, bows[Math.floor(rnd() * bows.length)]);
    for (const v of VOWS) if (p.wins && rnd() < 0.2) p = vow(p, v);
    const kit = kitOf(p), g = play('play', rnd() < 0.5 ? 'focus' : 'any', from + i, 1200, kit);
    assert.ok(g.over, `run ${i} is over`);
    assert.ok(g.me.hp <= g.max && Number.isFinite(g.t));
    p = settle(p, g, rnd).p;
    assert.deepEqual(mend(p), p, `run ${i}: the profile is whole`);
    assert.equal(p.choice !== null, p.owed > 0, `run ${i}: a choice is shown when one is owed`);
    while (p.choice) p = pickOpen(p, Math.floor(rnd() * p.choice.length), rnd);
    assert.equal(p.owed, 0, `run ${i}: nothing left waiting`);
    if (!all && p.open.length === BOW_IDS.length + TALIS_IDS.length && p.cap === CAP_MAX) all = i;
    trail.push(JSON.stringify(p));
  }
  return { trail, all, p };
}
test('forty runs of a bot: everything opens, nothing sticks, the same seed — the same order', () => {
  const a = campaign(40);
  assert.ok(a.all > 0 && a.all <= 40, `everything opened at run ${a.all}`);
  assert.equal(a.p.deeds.length > 5, true);
  const b = campaign(6);
  assert.deepEqual(b.trail, a.trail.slice(0, 6));
});

// ---------- the talismans ----------
test('the table of talismans', () => {
  assert.equal(Object.keys(TALIS).length, 15);
  for (const w of WAYS) assert.equal(TALIS['omen.' + w], 1);
  assert.deepEqual([TALIS.look, TALIS.spring, TALIS.bold, TALIS.knot, TALIS.grit, TALIS.heart, TALIS.early, TALIS.ripe, TALIS.second], [1, 1, 1, 2, 2, 2, 2, 3, 3]);
  assert.equal(create(1, 0, null, { talis: ['nonsense', 'look'] }).talis.size, 1);
  assert.equal(create(1).talis.size, 0); assert.equal(create(1).max, RULES.hearts);
});
test('omen: the card of its way is in the first deal, then it comes half as often again', () => {
  for (const w of WAYS) for (let s = 1; s <= 12; s++) {
    const g = create(s, 0, null, { talis: ['omen.' + w] });
    assert.ok(g.pick.some((c) => c.way === w), `${w} ${s}`);
    reroll(g); assert.ok(g.pick.some((c) => c.way === w), `${w} ${s} after a reroll`);
  }
  const three = create(2, 0, null, { talis: ['omen.hunt', 'omen.echo', 'omen.storm'] });
  for (const w of ['hunt', 'echo', 'storm']) assert.ok(three.pick.some((c) => c.way === w));
  const count = (talis) => { let n = 0; for (let s = 1; s <= 400; s++) { const g = create(s, 0, null, { talis }); choose(g, 0); g.room = 1; if (offer(g).some((c) => c.way === 'blood')) n++; } return n; };
  assert.ok(count(['omen.blood']) > count([]) * 1.1, 'blood comes more often');
});
test('look: two more rerolls', () => {
  assert.equal(create(1, 0, null, { talis: ['look'] }).rerolls, RULES.rerolls + POWER.look); assert.equal(create(1).rerolls, RULES.rerolls);
});
test('spring: a full charge at the start of every part; a part without a volley — the act ready', () => {
  assert.equal(create(1, 0, null, { talis: ['spring'], act: 'push' }).me.charge, 1);
  assert.equal(create(1, 0, null, { act: 'push' }).me.charge, 0);
  const g = create(1, 0, null, { talis: ['spring'], act: 'push' }); g.pick = null; g.room = 0; g.me.charge = 0.2;
  advance(g); assert.equal(g.part.i, 1); assert.equal(g.me.charge, 1);
  const h = create(1, 0, null, { act: 'push' }); h.pick = null; h.room = 0; advance(h); assert.equal(h.me.charge, 0);
  const s = create(1, 0, null, { talis: ['spring'], bow: 'stride', act: 'push' }); s.pick = null; s.room = 0;
  s.actReady = false; s.actFill = 0; advance(s); assert.equal(s.actReady, true); assert.equal(s.me.charge, 0);
});
test('grit: a blow taken gives a full charge', () => {
  const g = arena({ talis: ['grit'] }, [['crab', 5, -30]]); g.me.hp = 4; g.me.charge = 0;
  hurtNow(g); assert.equal(g.me.hp, 3); assert.equal(g.me.charge, 1);
  const h = arena({}, [['crab', 5, -30]]); h.me.hp = 4; hurtNow(h); assert.equal(h.me.charge, 0);
  const s = arena({ talis: ['grit'], bow: 'stride', act: 'push' }, [['crab', 5, -30]]); s.me.hp = 4; s.actReady = false; s.actFill = 0; hurtNow(s); assert.equal(s.actReady, true);
});
test('heart: one more heart, the screen reads g.max', () => {
  const g = create(1, 0, null, { talis: ['heart'] });
  assert.equal(g.max, RULES.hearts + POWER.heart); assert.equal(g.me.hp, g.max);
  g.pick = [{ id: 'breath' }]; g.me.hp = g.max - 1; choose(g, 0); assert.equal(g.me.hp, g.max);
  assert.equal(create(1).max, RULES.hearts);
});
test('bold: a dangerous passage at every fork, a heart for a passed one', () => {
  let forks = 0;
  for (let s = 1; s <= 6; s++) {
    const g = create(s, 0, null, { talis: ['bold'] }); g.pick = null; g.room = 0; g.me.hp = 99; g.max = 99;
    for (let k = 0; k < 3; k++) {
      const fork = advance(g, (f) => Math.max(0, f.findIndex((o) => o.sign.k === 'danger')));
      forks++; assert.ok(fork.some((o) => o.sign.k === 'danger'), `seed ${s} fork ${k}`);
    }
  }
  assert.equal(forks, 18);
  const plain = create(1, 0, null, {}); plain.pick = null; plain.room = 0;
  const dangers = []; for (let s = 1; s <= 12; s++) { const g = create(s); g.pick = null; g.room = 0; dangers.push(advance(g).some((o) => o.sign.k === 'danger')); }
  assert.ok(dangers.some((d) => !d), 'without it not every fork has one');
  const mk = (talis) => { const g = arena({ talis }, [], 2); g.part.sign = { k: 'danger' }; g.me.hp = 2; g.clean = false; step(g, 0, 0, dt); return g; };
  assert.equal(mk(['bold']).me.hp, 3); assert.equal(mk([]).me.hp, 2);
  assert.equal(mk(['bold']).log.dares, 1);
});
test('knot: cards that make a link come twice as often', () => {
  const count = (talis) => {
    let n = 0, all = 0;
    for (let s = 1; s <= 300; s++) {
      const g = create(s, 0, null, { talis }); g.pick = null; g.room = 1; g.own.shot = { way: 'hunt', step: 1 };
      for (const c of offer(g)) if (c.way) { all++; if (c.link) n++; }
    }
    return n / all;
  };
  assert.ok(count(['knot']) > count([]) * 1.2);
});
test('early: the second part after part 2, the usual reward after the boss', () => {
  const take = (g) => { g.pick = null; g.foes = []; g.part.waves = []; g.part.cleared = false; step(g, 0, 0, dt); g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, dt); return g.pick; };
  const early = create(1, 1, null, { talis: ['early'], act: 'push' }); early.room = 1;
  assert.ok(take(early).every((c) => c.part), 'parts after part 2');
  const late = create(1, 1, null, { act: 'push' }); late.room = 1;
  assert.ok(take(late).every((c) => !c.part));
  const boss = create(1, 4, { k: 'boss' }, { talis: ['early'], act: 'push', part2: 'sole' }); boss.room = 4;
  assert.ok(take(boss).every((c) => !c.part));
  const first = create(1, 4, { k: 'boss' }, { act: 'push' }); first.room = 4;
  assert.ok(take(first).every((c) => c.part));
});
test('ripe: the first cards start at the second step', () => {
  const g = create(1, 0, null, { talis: ['ripe'] });
  assert.ok(g.pick.every((c) => c.id || c.step === 2));
  choose(g, 0); g.room = 1;
  assert.ok(offer(g).every((c) => c.id || c.step <= 3));
  const h = create(1); assert.ok(h.pick.every((c) => c.id || c.step === 1));
  assert.equal(create(1, 0, null, { talis: ['ripe'] }).pick[0].step, 2);
});
test('second: instead of dying — two hearts and a push, once', () => {
  const g = arena({ talis: ['second'] }, [['crab', 5.8, 0], ['crab', 5, 1], ['crab', 5, -15]]);
  g.me.hp = 1; hurtNow(g);
  assert.equal(g.over, ''); assert.equal(g.me.hp, POWER.secondHearts); assert.equal(g.secondUsed, true);
  assert.ok(g.me.safe > 1);
  assert.ok(g.foes[0].shove, 'the near one is pushed');
  g.me.safe = 0; g.me.hp = 1; hurtNow(g);   // the second time
  assert.equal(g.over, 'lost');
  const h = arena({ talis: ['second'] }, [['crab', 5.8, 0]]); h.me.hp = 1; step(h, 0, 0, dt); hurtNow(h);
  assert.ok(h.events.some((e) => e.k === 'second'), 'the event'); assert.ok(h.foes[0].shove, 'she pushes the near one');
  assert.equal(arena({}).secondUsed, false);
  const l = arena({}); l.me.hp = 1; hurtNow(l); assert.equal(l.over, 'lost');
});

// ---------- the vows ----------
test('fast: the wind-up is a fifth shorter', () => {
  const wind = (vows) => { const g = arena({ vows }, [['crab', 5.5, 0, { wait: 0 }]]); step(g, 0, 0, dt); return g.foes[0].full; };
  assert.ok(Math.abs(wind([]) - 0.6) < 1e-9); assert.ok(Math.abs(wind(['fast']) - 0.48) < 1e-9);
  const ray = (vows) => { const g = arena({ vows }, [['ray', 5, -4, { wait: 0 }]]); step(g, 0, 0, dt); return g.foes[0].full; };
  assert.ok(Math.abs(ray(['fast']) - ray([]) * 0.8) < 1e-9);
  const zone = (vows) => { const g = arena({ vows }, [['clam', 5, -4, { wait: 0 }]]); step(g, 0, 0, dt); return g.zones[0].full; };
  assert.ok(Math.abs(zone(['fast']) - zone([]) * 0.8) < 1e-9);
});
test('crowd: one more attacks at once', () => {
  const going = (vows) => { const g = arena({ vows }, [['crab', 5.6, 0, { wait: 0 }], ['crab', 4.4, 0, { wait: 0 }], ['crab', 5, 0.9, { wait: 0 }], ['crab', 5, -0.9, { wait: 0 }]]); g.part.threats = 2; step(g, 0, 0, dt); return g.foes.filter((f) => f.act === 'wind').length; };
  assert.equal(going([]), 2); assert.equal(going(['crowd']), 3);
});
const arrive = (g) => {   // every wave of the part at once
  g.pick = null; const all = [];
  while (g.part.waves.length) { g.part.waveT = 0; step(g, 0, 0, 1e-6); all.push(...g.foes); g.foes = []; }
  if (all.length) g.foes = all;
  return g;
};
test('tough: the creatures are a third stronger', () => {
  const sum = (vows) => arrive(create(5, 0, null, { vows })).foes.reduce((a, f) => a + f.hp, 0);
  assert.ok(Math.abs(sum(['tough']) / sum([]) - 1.3) < 1e-9);
  assert.equal(JSON.stringify(arrive(create(5, 0, null, { vows: ['tough'] })).foes.map((f) => [f.x, f.y])), JSON.stringify(arrive(create(5)).foes.map((f) => [f.x, f.y])));
});
test('dry: half the hearts from the spring and the broth', () => {
  const broth = (vows) => { const g = create(1, 0, null, { vows }); g.me.hp = 2; g.pick = [{ id: 'breath' }]; choose(g, 0); return g.me.hp; };
  assert.equal(broth([]), 2 + RULES.breath); assert.equal(broth(['dry']), 3);
  const spring = (vows) => { const g = arena({ vows }, [], 1); g.part.sign = { k: 'spring' }; g.part.cleared = false; g.me.hp = 1; g.clean = false; step(g, 0, 0, dt); g.me.hp = 1; g.me.x = g.prize.x; g.me.y = g.prize.y; step(g, 0, 0, dt); return g.me.hp; };
  assert.equal(spring([]), 1 + RULES.spring); assert.equal(spring(['dry']), 2);
});
test('narrow: two cards instead of three, no usual rerolls', () => {
  for (let s = 1; s <= 8; s++) {
    const g = create(s, 0, null, { vows: ['narrow'], talis: ['look'] });
    assert.equal(g.pick.length, 2); reroll(g); assert.equal(g.pick.length, 2);
    choose(g, 1); g.room = 1; assert.equal(offer(g).length, 2); assert.equal(offer(g, 'hunt').length, 2);
    g.me.hp = 2; assert.equal(offer(g).length, 2);
    assert.equal(create(s).pick.length, 3);
  }
  assert.equal(create(1, 0, null, { vows: ['narrow'] }).rerolls, 0);
  assert.equal(create(1, 0, null, { vows: ['narrow'], talis: ['look'] }).rerolls, POWER.look);
  assert.equal(create(1, 0, null, { vows: ['fast'] }).rerolls, RULES.rerolls);
  const g = create(1, 0, null, { vows: ['narrow'] }); const was = g.pick; reroll(g); assert.equal(g.pick, was);   // nothing to reroll with
});
test('narrow keeps the cards of the worn omens in the first deal', () => {
  for (const w of WAYS) for (let s = 1; s <= 25; s++) {
    const g = create(s, 0, null, { vows: ['narrow'], talis: ['omen.' + w] });
    assert.equal(g.pick.length, 2); assert.ok(g.pick.some((c) => c.way === w), `${w} ${s}`);
  }
  const two = create(3, 0, null, { vows: ['narrow'], talis: ['omen.hunt', 'omen.echo'] });
  assert.ok(two.pick.some((c) => c.way === 'hunt') && two.pick.some((c) => c.way === 'echo'));
  const three = create(3, 0, null, { vows: ['narrow'], talis: ['omen.hunt', 'omen.echo', 'omen.storm'] });
  assert.equal(three.pick.length, 2);   // three omens, two cards: one of them has to go
});

// ---------- all together ----------
const finite = (g) => { for (const v of [g.t, g.me.x, g.me.y, g.me.hp, g.me.charge, g.max, g.rerolls]) if (!Number.isFinite(v)) return false; return g.foes.every((f) => Number.isFinite(f.x + f.y + f.hp)) && g.bolts.every((b) => Number.isFinite(b.x + b.y + b.dmg)); };
test('every talisman with every first part: a run without errors or NaN', () => {
  for (const bow of ['', ...Object.keys(BOWS)]) for (const id of Object.keys(TALIS)) {
    const g = play('play', 'focus', 11, 30, { bow, act: 'push', talis: [id] });
    assert.ok(finite(g), `${id} ${bow}`); assert.ok(g.me.hp <= g.max, `${id} ${bow} hearts`);
  }
});
test('every vow and all of them, and the most talismans that fit: a run without errors or NaN', () => {
  for (const v of VOWS) { const g = play('play', 'any', 4, 30, { bow: 'needle', act: 'push', vows: [v] }); assert.ok(finite(g), v); }
  const g = play('play', 'focus', 5, 60, { bow: 'shuttle', act: 'push', vows: VOWS, talis: ['look', 'spring', 'bold', 'heart', 'second', 'omen.hunt'] });
  assert.ok(finite(g)); assert.equal(g.vows.size, VOWS.length);
});
test('without talismans and vows the run is what it was', () => {
  const was = [['', 'focus', 2, 'lost', 342.683, 9, 8, 91], ['shuttle', 'any', 4, 'lost', 208.217, 7, 10, 73], ['needle', 'hunt,pack', 3, 'won', 190.667, 9, 8, 94]];
  for (const [bow, cards, seed, over, t, room, hits, kills] of was) for (const extra of [{}, { talis: [], vows: [] }]) {
    const g = play('play', cards, seed, 1200, { bow, act: 'push', ...extra });
    assert.deepEqual([g.over, g.t.toFixed(3), g.room, g.hits, g.kills], [over, t.toFixed(3), room, hits, kills]);
  }
});

test('a save with a damaged meta falls back to the record and the wins', () => {
  for (const bad of ['junk', 7, [1, 2], true, null]) {
    const p = profileOf({ best: 5, wins: 2, bow: 'needle', meta: bad });
    assert.equal(p.best, 5); assert.equal(p.wins, 2); assert.equal(p.bow, 'needle');
  }
  assert.equal(profileOf({ best: 4, wins: 0, meta: { best: 6, wins: 1 } }).best, 6);   // a good meta is believed
});
test('a save that is not an object does not break the load', () => {
  for (const bad of [null, undefined, 'x', 3, []]) { const p = profileOf(bad); assert.equal(p.best, 0); assert.equal(p.wins, 0); }
});
test('a choice owed with a lost or broken choice is dealt again', () => {
  for (const choice of [null, 'junk', [], ['nope']]) {
    const p = deal(profileOf({ meta: { ...fresh(), owed: 1, choice } }), seeded());
    assert.equal(p.owed, 1); assert.ok(p.choice && p.choice.length > 0);
  }
});
