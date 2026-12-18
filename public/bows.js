// The parts of the crossbow and the push on the screen: a 24 × 24 icon of each, in the colour of its own, for the home screen and the button.
import { t } from './kit/i18n.js';

export const BOW_IDS = ['', 'shuttle', 'needle', 'snare', 'shot', 'stride', 'spool'];
export const BOW_TINT = { '': '#f2ead8', shuttle: '#6fe0c0', needle: '#ffe27a', snare: '#c8a2ff', shot: '#ff9a5a', stride: '#7ad0ff', spool: '#ff6f8f', push: '#ffd9a0' };
const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  '': `<path d="M3 7c3 7 15 7 18 0M3 7l9 6 9-6M12 4v17" ${S}/><path d="M12 1.500l3 4.500H9z"/>`,   // a crossbow with a bolt in it
  shuttle: `<path d="M5 8h13M19 8l-3-3M19 8l-3 3" ${S}/><path d="M19 16H6M5 16l3-3M5 16l3 3" ${S}/>`,   // there and back
  needle: `<path d="M3 12h17" ${S}/><path d="M21.500 12l-5-3.500v7z"/><circle cx="8" cy="12" r="2" fill="none" stroke="currentColor" stroke-width="1.600"/><circle cx="13" cy="12" r="2" fill="none" stroke="currentColor" stroke-width="1.600"/>`,
  snare: `<path d="M3 17L21 7" ${S}/><circle cx="3" cy="17" r="2"/><circle cx="21" cy="7" r="2"/><path d="M9 10l1.500 2.500M14 8l-1 3M7 14l2 1" ${S} stroke-width="1.400"/>`,
  shot: `<path d="M12 21V12M12 21L6 14M12 21l6-7" ${S} stroke-width="1.200" opacity=".5"/><path d="M12 2l2.500 5H9.500zM5 5l3.500 3.500-3 1.500zM19 5l-3.500 3.500 3 1.500z"/><circle cx="12" cy="17" r="2.600"/>`,
  stride: `<path d="M4 12h6M2 7h5M2 17h5" ${S}/><path d="M13 5l7 7-7 7v-4h-2V9h2z"/>`,
  spool: `<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M12 12L12 5.500M12 12l5 3" ${S}/><path d="M12 12m-3 0a3 3 0 106 0a3 3 0 10-6 0" opacity=".4"/>`,
  push: `<circle cx="12" cy="12" r="3.500"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100" ${S} stroke-width="2.400"/>`,
};
export const bowIcon = (id) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[id || '']}</svg>`;
export const bowKey = (id) => (id ? 'bow.' + id : 'bow.none');
export const bowName = (id) => t(bowKey(id));
export const bowText = (id) => t(bowKey(id) + '.d');
export const bowTile = (id, on) => `<button class="bw${on ? ' on' : ''}" data-b="${id}" style="color:${BOW_TINT[id || '']}" aria-label="${bowName(id)}" aria-pressed="${!!on}">${bowIcon(id)}</button>`;
