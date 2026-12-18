// The ways on the screen: colours and icons of the six ways and the four places, the three cards, the row of what the heroine has.
// The words of a rule are made of a template (lang/*.js) and the numbers of POWER, so they never drift from the rules.
import { t, lang } from './kit/i18n.js';
import { W, POWER, SLOTS, LINKS } from './sim.js';

export const TINT = { hunt: '#ff9a3c', pack: '#ffe066', trap: '#7ddc6a', echo: '#b79bff', blood: '#ff4d6d', storm: '#62d0ff', breath: '#ff3d9a' };
const S = 'fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {   // 24 × 24, drawn in the colour of the way: one big simple shape
  hunt: `<circle cx="12" cy="12" r="7.500" ${S}/><path d="M12 1.500v6M12 16.500v6M1.500 12h6M16.500 12h6" ${S}/><circle cx="12" cy="12" r="2.200"/>`,   // a sight
  pack: '<ellipse cx="12" cy="16" rx="5.500" ry="4.700"/><ellipse cx="4.500" cy="11" rx="2.200" ry="3" transform="rotate(-20 4.500 11)"/><ellipse cx="9" cy="5.800" rx="2.300" ry="3.200" transform="rotate(-6 9 5.800)"/><ellipse cx="15" cy="5.800" rx="2.300" ry="3.200" transform="rotate(6 15 5.800)"/><ellipse cx="19.500" cy="11" rx="2.200" ry="3" transform="rotate(20 19.500 11)"/>',   // a paw
  trap: `<path d="M4 8a9 9 0 0116 0M4 16a9 9 0 0016 0" ${S}/><path d="M5.500 11.500l3.500 2-3.500 2zM18.500 11.500l-3.500 2 3.500 2zM8.500 6.700l1.500 3.600 1.500-3.600zM12.500 6.700l1.500 3.600 1.500-3.600zM8.500 17.300l1.500-3.600 1.500 3.600zM12.500 17.300l1.500-3.600 1.500 3.600z"/><circle cx="12" cy="12" r="1.800"/>`,   // a gin from above: two jaws with teeth round a trigger
  echo: `<circle cx="12" cy="12" r="10" ${S}/><circle cx="12" cy="12" r="5.500" ${S}/><circle cx="12" cy="12" r="1.600"/>`,   // a double ring
  blood: '<path d="M12 1.500C9 6 4.500 10.500 4.500 15a7.500 7.500 0 0015 0C19.500 10.500 15 6 12 1.500z"/>',   // a drop
  storm: '<path d="M14.500 1L4.500 13.500h6l-2 9.500 11-13.500h-6z"/>',   // a lightning
  breath: '<path d="M12 21C5 15.500 2.500 12 2.500 8.500A5 5 0 0112 6a5 5 0 019.500 2.500C21.500 12 19 15.500 12 21z"/>',
};
const SLOT_ICON = {   // the four places, 24 × 24 too
  shot: `<path d="M3 21L15 9" ${S}/><path d="M21 3l-1 8.500-3.500-3.500-3.500-3.500z"/><path d="M3 21l3-1M3 21l1-3" ${S} stroke-width="1.600"/>`,   // a bolt
  volley: '<path d="M12 22V13" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" fill="none" opacity=".5"/><path d="M12 2l3 6h-6zM4 6.500l4.500 4-3.500 2zM20 6.500l-4.500 4 3.500 2z"/><circle cx="12" cy="17.500" r="3"/>',   // a fan
  run: '<ellipse cx="8" cy="17.500" rx="3" ry="4.200" transform="rotate(-10 8 17.500)"/><ellipse cx="16" cy="8" rx="3" ry="4.200" transform="rotate(10 16 8)"/><circle cx="16.500" cy="19" r="1.200" opacity=".5"/><circle cx="7.500" cy="9.500" r="1.200" opacity=".5"/>',   // a track
  act: `<circle cx="12" cy="12" r="3.500"/><circle cx="12" cy="12" r="8.500" ${S} stroke-width="1.800"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3" ${S} stroke-width="1.800"/>`,   // a ring
};
const svg = (body) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;
export const icon = (id) => svg(ICON[id] || ICON.hunt);
export const slotIcon = (s) => svg(SLOT_ICON[s]);
const wayIcon = (way) => `<span class="wi" style="color:${TINT[way]}">${icon(way)}</span>`;
const pips = (n) => `<span class="pips">${[1, 2, 3].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;

// ---------- the numbers of the rules: all from POWER, so a phrase never drifts from the rules ----------
const pct = (p) => p.map((x) => Math.round(x * 100));
const P = POWER, two = (x) => [x, x], wide = (p) => p.map((x) => Math.round(x / W * 100));   // two: a number that does not change with the step; wide: units of the field as a share of its width
const NUMS = {   // the numbers a rule line takes, in the order of {0} {1}: pairs for the first and the second step
  'hunt.shot': () => [P.hunt], 'hunt.volley': () => [pct(P.exec)], 'hunt.run': () => [P.rush], 'hunt.act': () => [P.actMark],
  'pack.shot': () => [P.flyEvery, two(P.flyLife)], 'pack.volley': () => [P.wolf], 'pack.run': () => [P.runFlies], 'pack.act': () => [P.actFlies],
  'trap.shot': () => [P.bombEvery], 'trap.volley': () => [P.gins, P.ginHold], 'trap.run': () => [wide(P.runBomb)], 'trap.act': () => [P.shoveBoom],
  'echo.shot': () => [P.echoEvery], 'echo.volley': () => [pct(P.echoVol), two(P.echoGap)], 'echo.run': () => [P.twinLife, two(Math.round(P.twinDmg * 100))], 'echo.act': () => [pct(P.echoAct), two(P.echoActGap)],
  'blood.shot': () => [pct(P.bloodDmg)], 'blood.volley': () => [P.bloodMul], 'blood.run': () => [pct(P.bloodKill)], 'blood.act': () => [P.bloodPush],
  'storm.shot': () => [P.stormEvery, P.stormJump], 'storm.volley': () => [P.chillNeed, two(P.ice)], 'storm.run': () => [two(P.puffLife)], 'storm.act': () => [two(P.actZap)],
};
const PEAKS = {   // the numbers of a peak line
  'hunt.volley': () => [Math.round(P.execBack * 100)], 'hunt.act': () => [Math.round(P.bumpKill * 100)], 'trap.act': () => [P.shoveHold],
  'echo.run': () => [Math.round(P.twinDmg * 100)], 'echo.act': () => [P.echoWide],
  'blood.shot': () => [P.bloodTempo, P.bloodLow], 'blood.volley': () => [P.bloodKills], 'blood.act': () => [P.bloodLow],
  'storm.shot': () => [P.stormFreeze], 'storm.volley': () => [P.iceBoom], 'storm.run': () => [P.trailBoom], 'storm.act': () => [P.actFreeze],
};
const LINKNUMS = { houndmark: [P.houndMark], twice: [P.twiceGap], wrath: [P.wrath], trophy: [P.trophy], kennel: [], scorch: [P.scorchLife] };
const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toLocaleString(lang === 'ru' ? 'ru' : 'en', { maximumFractionDigits: 2 }));
let rules = null;
const form = (n, forms) => {   // `{0|enemy|enemies}`: the number and the word in the form the number asks for (one / few / many; two forms: one / the rest)
  rules = rules && rules.l === lang ? rules : { l: lang, r: new Intl.PluralRules(lang) };
  const c = rules.r.select(n), i = forms.length === 2 ? (c === 'one' ? 0 : 1) : c === 'one' ? 0 : c === 'few' ? 1 : 2;
  return forms[Math.min(i, forms.length - 1)];
};
const fill = (s, vals, mark) => s.replace(/\{(\d)(?:\|([^}]*))?\}/g, (_, i, f) => {
  const n = fmt(vals[i]), v = mark && mark[i] ? `<b class="n">${n}</b>` : n;
  return f ? `${v} ${form(vals[i], f.split('|'))}` : v;
});
// the rule of a card at a step: step 2 marks the numbers that are new; the peak line is only what the peak adds
export function ruleText(way, slot, step) {
  const id = way + '.' + slot;
  if (step >= 3) return fill(t(`w.${id}.3`), (PEAKS[id] || (() => []))());
  const pairs = NUMS[id](), s = Math.min(2, step) - 1;
  return fill(t(`w.${id}.1`), pairs.map((p) => p[s]), step === 2 ? pairs.map((p) => p[0] !== p[1]) : null);
}
export const linkText = (l) => fill(t(`l.${l}.d`), LINKNUMS[l]);
export const HOW = { shot: '#fff', volley: '#ffc857', spark: TINT.storm, ice: '#d4f3ff', burn: '#ff8a3c', boom: '#ffb04a', exec: TINT.hunt, gin: TINT.trap, wolf: TINT.pack, fly: TINT.pack, push: '#9fe8ff', echo: TINT.echo, cut: TINT.blood, fire: '#ff6a2a' };   // the colour of the number of each kind of damage
export const DMG_NAME = { shot: 'd.shot', volley: 'd.volley', spark: 'w.storm.shot', ice: 'd.ice', burn: 'w.storm.run', boom: 'd.boom', exec: 'w.hunt.volley', gin: 'w.trap.volley', push: 'd.push', wolf: 'w.pack.volley', fly: 'w.pack.shot', echo: 'd.echo', cut: 'd.cut', fire: 'd.fire' };   // a name for every `how` of sim.js
export const wayName = (way) => t('a.' + way);
export const cardName = (way, slot) => t(`w.${way}.${slot}`);
const linkLine = (l) => `${t('l.' + l)} — ${linkText(l)}`;

export function cardHtml(c, hp) {
  if (c.id === 'breath') return `<span class="ic">${icon('breath')}</span><span class="tx"><b>${t('breath')}</b><span>${t('breath.d')} · ${t('have')} ${hp}</span></span>`;
  const peak = c.step === 3;
  const top = `${wayName(c.way)} · ${t('s.' + c.slot)}${peak ? ` · <i class="peak">${t('evolution')}</i>` : ''}`;
  const swap = c.swap ? `<em class="swap">${t('instead')}: ${wayIcon(c.swap)}${cardName(c.swap, c.slot)}</em>` : '';
  const link = c.link ? `<em class="now">${t('link')}: ${linkLine(c.link)}</em>` : '';
  return `<span class="ic">${icon(c.way)}${pips(c.step)}</span><span class="tx"><small>${top}</small><b>${cardName(c.way, c.slot)}</b><span>${ruleText(c.way, c.slot, c.step)}</span>${swap}${link}</span>`;
}
// what she has: four places in the order of SLOTS; the way's icon in its colour with the pips of the step, an empty place is a pale icon of the place
// the badge of a link that has just come on: both ways' icons and the name
export const linkBadge = (l) => `<small>${t('link.on')}</small><span class="r">${wayIcon(LINKS[l][0])}<b>${t('l.' + l)}</b>${wayIcon(LINKS[l][1])}</span>`;
export const ownHtml = (g) => SLOTS.map((s) => {
  const o = g.own[s];
  return o ? `<span class="own${o.step === 3 ? ' evo' : ''}" style="color:${TINT[o.way]}">${icon(o.way)}${pips(o.step)}</span>` : `<span class="own none">${slotIcon(s)}${pips(0)}</span>`;
}).join('');
// the pause: the same four places as lines with the name and the rule, and the links that are on
export function pauseHtml(g) {
  const lines = SLOTS.map((s) => {
    const o = g.own[s];
    if (!o) return `<li class="none"><span class="sl">${slotIcon(s)}</span><span class="tx"><small>${t('s.' + s)}</small><span>${t('empty')}</span></span></li>`;
    return `<li><span class="sl" style="color:${TINT[o.way]}">${icon(o.way)}</span><span class="tx"><small style="color:${TINT[o.way]}">${wayName(o.way)} · ${t('s.' + s)}${pips(o.step)}</small><b>${cardName(o.way, s)}</b><span>${ruleText(o.way, s, o.step)}</span></span></li>`;
  });
  const have = new Set(SLOTS.filter((s) => g.own[s]).map((s) => g.own[s].way));
  for (const l of Object.keys(LINKS)) if (LINKS[l].every((w) => have.has(w))) lines.push(`<li class="lk"><span class="sl">${LINKS[l].map(wayIcon).join('')}</span><span class="tx"><small>${t('link')}</small><b>${t('l.' + l)}</b><span>${linkText(l)}</span></span></li>`);
  return lines.join('');
}

// ---------- the second part of the crossbow: eight parts, a card and a line of the pause for each; the numbers are from POWER too ----------
export const PART_TINT = { brace: '#f4c76a', double: '#ffb59a', weight: '#c9a37a', grip: '#a6e3b4', sole: '#d8f0ff', eye: '#fff3a8', shard: '#d9a066', crank: '#ff8fb0' };
const PS = 'fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"';
const PART_ICON = {
  brace: `<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" ${PS}/><circle cx="12" cy="12" r="10.500" ${PS} opacity=".5"/>`,   // a ring that grows outward
  double: `<path d="M8 21V6M8 6l-3.500 3.500M8 6l3.500 3.500M16 21V10M16 10l-3.500 3.500M16 10l3.500 3.500" ${PS}/>`,   // two bolts one after the other
  weight: `<path d="M7.500 9h9l3.500 11H4z"/><circle cx="12" cy="5.500" r="2.600" ${PS} stroke-width="1.800"/>`,   // a weight on a loop
  grip: `<rect x="8.500" y="3" width="7" height="18" rx="3.500" ${PS}/><path d="M8.500 8.500h7M8.500 12h7M8.500 15.500h7" ${PS} stroke-width="1.400" opacity=".6"/>`,   // a handle
  sole: `<ellipse cx="9" cy="14" rx="3.600" ry="6" transform="rotate(-8 9 14)"/><circle cx="8" cy="5" r="1.500"/><path d="M16.500 8h5M15.500 12.500h6M16.500 17h5" ${PS} stroke-width="1.600" opacity=".7"/>`,   // a light step
  eye: `<path d="M1.500 12S6 5 12 5s10.500 7 10.500 7S18 19 12 19 1.500 12 1.500 12z" ${PS}/><circle cx="12" cy="12" r="3.600"/>`,
  shard: '<path d="M12 1.500l2.800 9.500-2.800 3.500L9.200 11zM3.500 10l5.500 4.500-1 3.500-5.500-2.500zM20.500 10L15 14.500l1 3.500 5.500-2.500z"/>',   // three splinters
  crank: `<circle cx="9.500" cy="14.500" r="6" ${PS}/><path d="M9.500 14.500L18.500 5.500" ${PS}/><circle cx="19" cy="5" r="2.400"/>`,
};
export const partIcon = (id) => svg(PART_ICON[id] || PART_ICON.eye);
export const partName = (id) => t('p.' + id);
const wideP = (x) => Math.round(x / W * 100);
const PART_NUMS = {   // the numbers of a part line, in the order of {0} {1}
  brace: () => [Math.round(P.braceMul * 100)], double: () => [Math.round(P.doubleMul * 100), P.doubleGap], weight: () => [wideP(P.weightR)],
  grip: () => [P.gripNeed, P.actNeed], sole: () => [P.soleLen, P.soleGap], eye: () => [wideP(P.eyeR), Math.round((P.eyeMul - 1) * 100)],
  shard: () => [P.shardN, P.shardDmg], crank: () => [P.crankMul],
};
export const partText = (id) => fill(t(`p.${id}.d`), (PART_NUMS[id] || (() => []))());
export const partCardHtml = (c) => `<span class="ic">${partIcon(c.part)}</span><span class="tx"><small>${t('part2.title')}</small><b>${partName(c.part)}</b><span>${partText(c.part)}</span></span>`;
// a line of the pause: the first part (the crossbow) and, once it is taken, the second
export function partsPauseHtml(g, bowIcon, bowName, bowText, bowTint) {
  const row = (color, ic, small, name, text) => `<li class="pt" style="--c:${color}"><span class="sl" style="color:${color}">${ic}</span><span class="tx"><small style="color:${color}">${small}</small><b>${name}</b><span>${text}</span></span></li>`;
  const b = g.bow || '';
  return row(bowTint, bowIcon(b), t('part1.title'), bowName(b), bowText(b)) + (g.part2 ? row(PART_TINT[g.part2], partIcon(g.part2), t('part2.title'), partName(g.part2), partText(g.part2)) : '');
}
// the two parts as two icons with names, for the end of a run
export const partsChips = (g, bowIcon, bowName, bowTint) => `<span class="own pt" style="color:${bowTint}" title="${bowName(g.bow || '')}">${bowIcon(g.bow || '')}</span>` + (g.part2 ? `<span class="own pt" style="color:${PART_TINT[g.part2]}" title="${partName(g.part2)}">${partIcon(g.part2)}</span>` : '');
