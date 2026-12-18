// The abilities on the screen: their colours and icons, the three cards, the row of what the diver has.
import { t } from './kit/i18n.js';
import { ABILITIES, LINKS } from './sim.js';

export const TINT = { swarm: '#ffc857', spark: '#b9a2ff', cold: '#8fe3ff', trail: '#ffb27a', fish: '#7ef0b0', mines: '#f59ad6', breath: '#ff7a5c' };
const ICON = {   // 24 × 24, drawn in the colour of the ability
  swarm: '<path d="M12 2l2 7-2 3-2-3zM4 6l5 5-.5 3.300-3-1.500zM20 6l-5 5 .5 3.300 3-1.500zM12 14l1.600 4L12 22l-1.600-4z"/>',
  spark: '<path d="M14 1L5 13h5l-2 10 10-13h-5.500z"/>',
  cold: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M12 6l-2.500-2.500M12 6l2.500-2.500M12 18l-2.500 2.500M12 18l2.500 2.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  trail: '<circle cx="5" cy="18" r="2.500"/><circle cx="10.500" cy="13.500" r="3.200"/><circle cx="17" cy="7.500" r="4.500"/>',
  fish: '<path d="M2 7l5 3.500C9.500 7 13 6 16 7c3 1 5 3.500 6 5-1 1.500-3 4-6 5-3 1-6.500 0-9-3.500L2 17l1.500-5z"/>',
  mines: '<circle cx="12" cy="13" r="6"/><path d="M12 7V3M6 13H2.500M22 13h-3.500M7.800 8.800L5.300 6.300M16.200 8.800l2.500-2.500M7.800 17.200l-2.500 2.500M16.200 17.200l2.500 2.500" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  breath: '<path d="M12 21C5 15.500 2.500 12 2.500 8.500A5 5 0 0112 6a5 5 0 019.500 2.500C21.500 12 19 15.500 12 21z"/>',
};
export const icon = (id) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[id]}</svg>`;
const pips = (n) => `<span class="pips">${[1, 2, 3].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
const other = (l, id) => LINKS[l].find((x) => x !== id);

export function cardHtml(c, hp) {
  if (c.id === 'breath') return `<span class="ic">${icon('breath')}</span><span class="tx"><b>${t('breath')}</b><span>${t('breath.d')} · ${t('have')} ${hp}</span></span>`;
  const evo = c.step === 3, name = evo ? t('f.' + c.form) : t('a.' + c.id), text = evo ? t(`f.${c.form}.d`) : t(`a.${c.id}.${c.step}`);
  const top = evo ? `${t('evolution')} · ${t('a.' + c.id)}` : c.step === 1 ? t('new') : t('stronger');
  const link = !c.link ? '' : c.now ? c.now.map((l) => `<em class="now">${t('link')}: ${t('l.' + l)} — ${t(`l.${l}.d`)}</em>`).join('') : `<em>${t('leads')} ${t('a.' + other(c.link, c.id))} → ${t('l.' + c.link)}</em>`;
  return `<span class="ic">${icon(c.id)}${pips(c.step)}</span><span class="tx"><small>${top}</small><b>${name}</b><span>${text}</span>${link}</span>`;
}
export const ownHtml = (g) => Object.entries(g.own).map(([id, n]) => `<span class="own${n === 3 ? ' evo' : ''}" style="color:${TINT[id]}">${icon(id)}${pips(n)}</span>`).join('');
// the evolutions seen so far, dark until they have been taken once
export const bookHtml = (seen) => Object.entries(ABILITIES).map(([id, forms]) => forms.map((f) => `<span class="bk${seen[f] ? ' got' : ''}" style="color:${TINT[id]}">${icon(id)}<small>${seen[f] ? t('f.' + f) : '?'}</small></span>`).join('')).join('');
