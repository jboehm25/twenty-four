// Posters: pictures worth memorising whole.
import { art } from './art.js';
const nations = [
  ['England', 'george', 'rose', 'London', 'St George', '23 April', 'Westminster'],
  ['Scotland', 'andrew', 'thistle', 'Edinburgh', 'St Andrew', '30 November', 'Holyrood'],
  ['Wales', 'dragon', 'daffodil', 'Cardiff', 'St David', '1 March', 'The Senedd'],
  ['Northern Ireland', 'patrick', 'shamrock', 'Belfast', 'St Patrick', '17 March', 'Stormont'],
];
const wives = [
  ['Catherine of Aragon', 'Divorced', 'Mother of Mary I', 'blue'], ['Anne Boleyn', 'Executed', 'Mother of Elizabeth I', 'cerise'],
  ['Jane Seymour', 'Died', 'Mother of Edward VI', 'ink'], ['Anne of Cleves', 'Divorced', 'German princess', 'blue'],
  ['Catherine Howard', 'Executed', 'Cousin of Anne Boleyn', 'cerise'], ['Catherine Parr', 'Survived', 'Outlived the king', 'green'],
];
const eras = [
  ['Invaders', 'teal', /^(10,000|6,000|55 BC|AD|1066)/], ['Middle Ages', 'green', /^(1[234]\d\d)$/], ['Tudors', 'cerise', /^1588$/],
  ['Stuarts', 'purple', /^(16\d\d|1665 and 1666)/], ['Georgians', 'orange', /^(17\d\d|180\d|181\d|183[23])$/],
  ['Victorians', 'blue', /^(1837|184\d|185\d|186\d|1899)/], ['World wars', 'ink', /(1914|1916|^1918|November 1918|1922|1928|1939|1940|1944)$/], ['Modern Britain', 'teal', /^(19(4[5-9]|[6-9]\d)|.*20\d\d)$/],
];
const bg = c => `background:var(--${c})`;
const steps = (rows, c = 'orange') => `<div class="poster steps c-${c}">${rows.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;

export const boards = [
  { id: 'nations', art: 'rose', name: 'Four nations', color: 'cerise', html: () => `<div class="nations">${nations.map(([n, f, w, cap, st, d, p]) =>
    `<div class="nation"><div class="flagbox">${art[f]}</div><div><span class="flower">${art[w]}</span><h3>${n}</h3>${cap}<br>${st}<br><b>${d}</b><br>${p}</div></div>`).join('')}</div>
    <p class="soft">England, Scotland and Northern Ireland are shown by the crosses of their patron saints. Wales has its own official flag, the Welsh dragon.</p>` },
  { id: 'flag', art: 'union', name: 'How the Union Flag is made', color: 'blue', html: () => `<div class="poster sum">
    <div>${art.george}England</div><div>${art.andrew}Scotland</div><div class="all">${art.union1606}The first version, 1606</div>
    <div class="all">${art.patrick}Add St Patrick, for Ireland</div><div class="all">${art.union}The Union Flag, from 1801</div></div>
    <p>No Welsh cross: Wales was already united with England.</p>` },
  { id: 'wives', art: 'crown', name: 'Six wives of Henry VIII', color: 'purple', html: () => `<div class="poster wives">${wives.map(([n, f, w, c], i) =>
    `<div style="${bg(c)}"><span class="num">${i + 1}</span><span><b>${n}</b><br><span class="fate">${f}</span><br>${w}</span></div>`).join('')}</div>
    <p>Divorced, executed, died. Divorced, executed, survived.</p>` },
  { id: 'vote', art: 'ballot', name: 'Who could vote, and when', color: 'orange', html: () => steps([
    ['1832', 'More people, but voting still depends on property'], ['1867', 'Less property is needed. Most men still cannot vote'], ['1918', 'Women over 30'], ['1928', 'Men and women over 21'], ['1969', 'Men and women at 18']]) },
  { id: 'courts', art: 'scales', name: 'Which court?', color: 'green', html: () => `<h2>England and Wales</h2>${steps([
    ['Minor', 'Magistrates’ Court. No jury'], ['Serious', 'Crown Court. Judge and jury of 12'], ['Civil', 'County Court'], ['Age 10–17', 'Youth Court']], 'blue')}
    <h2>Scotland</h2>${steps([['Minor', 'Justice of the Peace Court'], ['Serious', 'Sheriff Court'], ['Gravest', 'High Court. Jury of 15'], ['Civil', 'Sheriff Court']], 'green')}` },
  { id: 'timeline', art: 'stones', name: 'The whole timeline', color: 'teal', html: dates => eras.map(([name, c, re]) =>
    `<div class="poster" style="--accent:var(--${c})"><div class="era">${name}</div><ul class="line">${dates.filter(d => re.test(d.front)).map(d => `<li><b>${d.front}</b><span>${d.back}</span></li>`).join('')}</ul></div>`).join('') },
];
export { eras };
