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
