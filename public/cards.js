// The abilities on the screen: their colours and icons, the three cards, the row of what the heroine has.
import { t } from './kit/i18n.js';
import { ABILITIES, LINKS } from './sim.js';

export const TINT = { swarm: '#ffc857', spark: '#b9a2ff', cold: '#d4f3ff', trail: '#ff8a3c', fish: '#57bdff', mines: '#ff6f61', breath: '#ff3d9a' };
const ICON = {   // 24 × 24, drawn in the colour of the ability
  swarm: '<path d="M12 1.500l3.500 5H13v9h-2v-9H8.500z"/><path d="M12 1.500l3.500 5H13v9h-2v-9H8.500z" transform="rotate(-32 12 22)"/><path d="M12 1.500l3.500 5H13v9h-2v-9H8.500z" transform="rotate(32 12 22)"/><path d="M9 17h6l-1 5h-4z"/>',
  spark: '<path d="M14 1L5 13h5l-2 10 10-13h-5.500z"/>',
  cold: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M12 6l-2.500-2.500M12 6l2.500-2.500M12 18l-2.500 2.500M12 18l2.500 2.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  trail: '<path d="M12 1.500c.6 4 6.500 6.500 6.500 12.500a6.500 6.500 0 01-13 0c0-3 1.500-5 3-6.500.3 1.800 1 2.800 2 3.500C10 7.500 11.200 4.500 12 1.500zM12 21a2.800 2.800 0 002.800-2.800c0-1.800-1.800-2.800-2.800-4.700-1 1.900-2.800 2.900-2.800 4.700A2.800 2.800 0 0012 21z" fill-rule="evenodd"/>',
  fish: '<ellipse cx="6" cy="8" rx="4.200" ry="2.600" transform="rotate(-35 6 8)"/><ellipse cx="18" cy="8" rx="4.200" ry="2.600" transform="rotate(35 18 8)"/><circle cx="12" cy="15" r="5.500"/><path d="M10.500 7.500L8.500 3M13.500 7.500L15.500 3" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/>',
  mines: '<circle cx="11" cy="14" r="8"/><path d="M16.500 8.500C18 6 19.500 5.500 21 4.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M21.500 1.500v3M19.500 2.500l4 1M23.500 2l-4 2.500" stroke="currentColor" stroke-width="1.400" stroke-linecap="round"/>',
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
