// The screen knows every kind of damage the rules deal: a colour for its number, a name for the end table; and the words of every card are made of the numbers of POWER.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { play, WAYS, SLOTS } from '../public/sim.js';
import { HOW, DMG_NAME, ruleText } from '../public/cards.js';
import en from '../public/lang/en.js';

const src = readFileSync(new URL('../public/sim.js', import.meta.url), 'utf8');
const hows = new Set([...src.matchAll(/\b(?:hit|blast|slay|burn)\([^;\n]*?'([a-z]+)'\)/g)].map((m) => m[1]).concat([...src.matchAll(/\bhow: '([a-z]+)'/g)].map((m) => m[1]), [...src.matchAll(/how = '([a-z]+)'/g)].map((m) => m[1])));

test('every kind of damage of sim.js has a colour and a name', () => {
  for (const h of ['echo', 'cut', 'fire', 'spark', 'ice', 'burn', 'boom', 'exec', 'gin', 'push', 'wolf', 'fly', 'shot', 'volley']) hows.add(h);
  for (const h of hows) { assert.ok(HOW[h], `colour of ${h}`); assert.ok(DMG_NAME[h], `name of ${h}`); assert.ok(en[DMG_NAME[h]], `words of ${h}`); }
});
test('what a run really deals has a colour and a name', () => {
  const seen = new Set();
  for (const [cards, seed] of [['echo', 3], ['blood', 4], ['storm', 5], ['trap,storm', 6], ['hunt,blood', 7], ['pack,echo', 8], ['focus', 9]]) for (const k of Object.keys(play('play', cards, seed, 200).dealt)) seen.add(k);
  for (const h of seen) { assert.ok(HOW[h], `colour of ${h}`); assert.ok(DMG_NAME[h], `name of ${h}`); }
});
test('every rule line fills all its numbers and leaves no ×N or unit behind', () => {
  for (const w of WAYS) for (const s of SLOTS) for (const step of [1, 2, 3]) {
    const x = ruleText(w, s, step);
    assert.ok(!/\{|undefined|NaN|\u0435\u0434\./.test(x), `${w}.${s}.${step}: ${x}`);
    assert.ok(!/×/.test(x.replace(/<[^>]*>/g, '')) || /hunt|pack/.test(w), `${w}.${s}.${step}: ${x}`);
  }
});
test('every second part has a name, an icon, a colour and a rule line with all its numbers, in every language', async () => {
  const { PARTS } = await import('../public/sim.js');
  const { PART_TINT, partText, partName, partIcon } = await import('../public/cards.js');
  const { GAME_LANGS } = await import('../public/lang.js');
  for (const id of PARTS) {
    assert.ok(PART_TINT[id], `colour of ${id}`); assert.ok(/<(path|circle|rect|ellipse)/.test(partIcon(id)), `icon of ${id}`);
    const x = partText(id);
    assert.ok(!/\{|undefined|NaN/.test(x) && x !== partName(id) && !/^p\./.test(x), `${id}: ${x}`);
    for (const [code, words] of Object.entries(GAME_LANGS)) for (const k of [`p.${id}`, `p.${id}.d`]) assert.ok(words[k], `${code} ${k}`);
  }
  for (const [code, words] of Object.entries(GAME_LANGS)) for (const k of ['part1.title', 'part2.title']) assert.ok(words[k], `${code} ${k}`);
});
test('every talisman, vow and deed has a name, a rule line with all its numbers and an icon, in every language', async () => {
  const { TAL_IDS, VOW_IDS, TAL_TINT, VOW_TINT, talName, talText, talIcon, vowName, vowText, vowIcon, deedName, deedText, DEED_PRIZE } = await import('../public/cards.js');
  const { GAME_LANGS } = await import('../public/lang.js');
  const { DEED_IDS } = await import('../public/meta.js');
  const { TALIS, VOWS } = await import('../public/sim.js');
  assert.deepEqual(TAL_IDS, Object.keys(TALIS)); assert.deepEqual(VOW_IDS, VOWS); assert.equal(DEED_IDS.length, 11);
  const plain = (x) => x.replace(/<[^>]*>/g, '');
  for (const id of TAL_IDS) { assert.ok(TAL_TINT[id], `colour of ${id}`); assert.ok(/<(path|circle|rect|ellipse)/.test(talIcon(id)), `icon of ${id}`); const x = talText(id); assert.ok(!/\{|undefined|NaN/.test(x) && !/^tl\./.test(x) && !/^tl\./.test(talName(id)), `${id}: ${x}`); }
  for (const id of VOW_IDS) { assert.ok(VOW_TINT[id]); assert.ok(/<(path|circle)/.test(vowIcon(id))); const x = vowText(id); assert.ok(!/\{|undefined|NaN/.test(x) && !/^vw\./.test(x) && !/^vw\./.test(vowName(id)), `${id}: ${x}`); }
  for (const id of DEED_IDS) { assert.ok(DEED_PRIZE[id], `prize of ${id}`); assert.ok(!/^dd\./.test(deedName(id)) && !/^dd\./.test(deedText(id)), id); }
  const keys = [...TAL_IDS.flatMap((id) => [`tl.${id}`, id.startsWith('omen.') ? 'tl.omen.d' : `tl.${id}.d`]), ...VOW_IDS.flatMap((id) => [`vw.${id}`, `vw.${id}.d`]), ...DEED_IDS.flatMap((id) => [`dd.${id}`, `dd.${id}.d`]),
    'meta.pick', 'meta.deed.l', 'meta.more', 'meta.slot', 'meta.kind.bow', 'meta.kind.talis', 'meta.kind.cap', 'meta.cap', 'meta.cap.d', 'meta.took.bow', 'meta.took.talis', 'meta.took.cap', 'meta.nofit', 'meta.deeds', 'meta.vows', 'meta.tal', 'meta.lock.pick', 'meta.lock.deed', 'meta.owed'];
  for (const [code, words] of Object.entries(GAME_LANGS)) {
    for (const k of keys) { assert.ok(words[k], `${code} ${k}`); assert.ok(!/undefined/.test(words[k]), `${code} ${k}`); }
    assert.ok(plain(words['meta.deed.l']).includes('{0}') && words['meta.deed.l'].includes('{1}'), code);
  }
});
test('an old save becomes a profile that keeps the record, the wins and the part', async () => {
  const { fresh, mend, kitOf } = await import('../public/meta.js');
  const p = fresh({ best: 6, wins: 2, bow: 'needle', tapped: true });
  assert.equal(p.best, 6); assert.equal(p.wins, 2); assert.equal(p.bow, 'needle'); assert.ok(p.deeds.includes('win')); assert.equal(p.cap, 4);
  const shut = fresh({ best: 1, wins: 0, bow: 'spool' });   // a part that is closed now stays closed
  assert.equal(shut.bow, ''); assert.equal(kitOf(shut).bow, '');
  assert.deepEqual(mend(JSON.parse(JSON.stringify(p))), p);
  assert.equal(mend(undefined).runs, 0);
});

test('every picture that view.js loads is a file of public/art', () => {
  const src = readFileSync(new URL('../public/view.js', import.meta.url), 'utf8'), dim = /const DIM = \{[^\n]*\n([\s\S]*?)\n\};/.exec(src)[1];
  const names = [...dim.matchAll(/(?:^|[\s,])'?([a-z][a-z-]*)'?: \[\d+, \d+\]/g)].map((m) => m[1]);
  assert.ok(names.includes('hog') && names.includes('spikes-on') && names.length > 60, `${names.length} names`);
  for (const n of names) assert.doesNotThrow(() => readFileSync(new URL(`../public/art/${n}.webp`, import.meta.url)), n);
});
