import test from 'node:test';
import assert from 'node:assert/strict';
import { questions, stories, cards, decks, chapters } from '../app/data/index.js';
import { art } from '../app/js/art.js';

test('R1.1 at least 300 questions across five chapters, enough for fresh mocks', () => {
  assert.ok(questions.length>=300, `only ${questions.length}`);
  const min={1:12,2:12,3:100,4:80,5:70};
  for (const c in min) assert.ok(questions.filter(q=>q.ch==c).length>=min[c], `chapter ${c}: ${questions.filter(q=>q.ch==c).length}`);
  assert.equal(chapters.length,5);
});
test('R1.2 every question has a valid form, and all four forms occur', () => {
  const n={one:0,two:0,tf:0,pair:0};
  for (const q of questions){
    const shape=`${q.right.length}/${q.wrong.length}`;
    const tf=[...q.right,...q.wrong].sort().join()==='False,True';
    if(tf) n.tf++; else if(shape==='1/3') n.one++; else if(shape==='2/2'){ n.two++; assert.match(q.q,/\bTWO\b/,q.q);} 
    else if(shape==='1/1'){ n.pair++; assert.match(q.q,/statement/i,q.q);} else assert.fail(`${shape}: ${q.q}`);
    if(shape!=='2/2') assert.doesNotMatch(q.q,/\bTWO\b/,q.q);
    const o=[...q.right,...q.wrong]; assert.equal(new Set(o).size,o.length,`repeated option: ${q.q}`);
  }
  for (const k in n) assert.ok(n[k]>=8,`${k}: ${n[k]}`);
});
test('R1.3 every explanation adds something', () => {
  for(const q of questions) assert.ok(q.why && q.why.length>=50, `thin: ${q.q}`);
});
test('R1.5 every question records a guide page inside its chapter', () => {
  // Reading-copy pages. Chapter 2 also draws on the capitals and flag pages.
  const span={1:[[9,12]],2:[[13,14],[39,39],[58,59]],3:[[16,55],[97,97]],4:[[58,94]],5:[[97,127]]};
  for(const q of questions) assert.ok(span[q.ch].some(([a,b])=>q.page>=a&&q.page<=b),`${q.ch} p${q.page}: ${q.q}`);
});
test('R1.5 topics the guide does not cover stay out', () => {
  const all=JSON.stringify([questions.map(q=>[q.q,q.right,q.why]),cards,stories]);
  for(const w of ['1973','Rosalind','Rocket','Runnymede','council tax','smoking ban','Elizabeth II is','King Charles III']) assert.ok(!all.includes(w),w);
});
test('R1.4 no duplicate questions or ids', () => {
  assert.equal(new Set(questions.map(q=>q.q.toLowerCase()+(/^which statement is correct/i.test(q.q)?q.right:''))).size,questions.length);
  assert.equal(new Set([...questions,...cards].map(q=>q.id)).size,questions.length+cards.length);
});
test('true/false answers are reasonably balanced', () => {
  const tf=questions.filter(q=>['True','False'].includes(q.right[0])); const t=tf.filter(q=>q.right[0]==='True').length/tf.length;
  assert.ok(t>.3&&t<.7,`${t}`);
});
test('the right answer is not given away by being longest', () => {
  const one=questions.filter(q=>q.right.length===1&&q.wrong.length===3);
  const longest=one.filter(q=>q.wrong.every(w=>w.length<q.right[0].length)).length/one.length;
  assert.ok(longest<.45,`${longest}`);
});
test('R4.2 every story is a real read and has its own questions', () => {
  assert.ok(stories.length>=14);
  for(const s of stories){ assert.ok(s.body.join(' ').split(/\s+/).length>=220,`${s.title} short`); assert.ok(questions.filter(q=>q.story===s.id).length>=8,`${s.title}: ${questions.filter(q=>q.story===s.id).length}`);}
  for(const q of questions) assert.ok(stories.some(s=>s.id===q.story),`no story for: ${q.q}`);
});
test('R4.1 cards are short, in a known deck, and their art exists', () => {
  assert.ok(cards.length>=120,`${cards.length}`);
  for(const c of cards){ assert.ok(decks.some(d=>d.id===c.deck),c.deck); assert.ok(c.front.length<=60,c.front); assert.ok(c.back.length<=110,c.back); if(c.art) assert.ok(art[c.art],`no art ${c.art}`);}
});
test('timeline poster places every date in exactly one era', async () => {
  const { eras, boards } = await import('../app/js/boards.js');
  for (const c of cards.filter(c=>c.deck==='dates')) assert.equal(eras.filter(e=>e[2].test(c.front)).length,1,c.front);
  for (const b of boards) { assert.ok(art[b.art],b.id); assert.doesNotMatch(b.html(cards.filter(c=>c.deck==='dates')),/undefined/,b.id); }
});
