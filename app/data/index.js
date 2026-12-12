import { idOf } from '../js/core.js';
import { ch1, ch2 } from './ch1-2.js';
import ch3a from './ch3a.js';
import ch3b from './ch3b.js';
import ch4 from './ch4.js';
import ch5 from './ch5.js';
import storyList from './stories.js';
import { deckList, cardList } from './cards.js';

export const chapters = [
  { n: 1, name: 'Values and principles', short: 'Values' },
  { n: 2, name: 'What is the UK?', short: 'The UK' },
  { n: 3, name: 'A long history', short: 'History' },
  { n: 4, name: 'A modern society', short: 'Society' },
  { n: 5, name: 'Government and the law', short: 'Law' },
];
const list = x => (Array.isArray(x) ? x : [x]);
const build = (ch, groups) => Object.entries(groups).flatMap(([story, rows]) =>
  rows.map(([q, right, wrong, why, page]) => ({ id: 'q' + idOf(q + list(right).join()), ch, story, q, right: list(right), wrong, why, page })));

export const questions = [...build(1, ch1), ...build(2, ch2), ...build(3, ch3a), ...build(3, ch3b), ...build(4, ch4), ...build(5, ch5)];
export const stories = storyList;
export const decks = deckList;
export const cards = cardList.map(([deck, front, back, art]) => ({ id: 'c' + idOf(deck + front + back), deck, front, back, art }));
