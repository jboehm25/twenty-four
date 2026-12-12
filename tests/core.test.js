import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../app/js/core.js';

const bank = [1,2,3,4,5].flatMap(ch => Array.from({length:30},(_,i)=>({id:`${ch}-${i}`,ch,right:['a'],wrong:['b','c','d']})));

test('R2.1/2.2 mock has 24 unique questions in the chapter mix', () => {
  for (let s=1;s<50;s++){
    const m = C.pickMock(bank, {}, C.rng(s));
    assert.equal(m.length,24);
    assert.equal(new Set(m.map(q=>q.id)).size,24);
    assert.deepEqual([1,2,3,4,5].map(c=>m.filter(q=>q.ch===c).length),[1,1,9,7,6]);
  }
});
test('mock prefers questions not used in recent mocks', () => {
  const first = C.pickMock(bank,{},C.rng(1));
  const recent = first.map(q=>q.id);
  const second = C.pickMock(bank,{recent},C.rng(1));
  assert.equal(second.filter(q=>recent.includes(q.id)).length,0);
});
test('R2.4 two-answer question needs both and only both', () => {
  const q={right:['a','b'],wrong:['c','d']};
  assert.equal(C.isCorrect(q,['b','a']),true);
  assert.equal(C.isCorrect(q,['a']),false);
  assert.equal(C.isCorrect(q,['a','c']),false);
  assert.equal(C.isCorrect(q,[]),false);
  assert.equal(C.isCorrect(q,undefined),false);
});
test('R2.1 pass mark is 18 of 24', () => {
  assert.equal(C.passed(18),true); assert.equal(C.passed(17),false);
});
test('R2.5 clock is computed from the start time', () => {
  assert.equal(C.secondsLeft(1000,1000),2700);
  assert.equal(C.secondsLeft(0,60_000),2640);
  assert.equal(C.secondsLeft(0,99_999_999),0);
});
test('options: all present, true/false keeps its order', () => {
  const o=C.options({right:['a'],wrong:['b','c','d']},C.rng(3));
  assert.deepEqual([...o].sort(),['a','b','c','d']);
  assert.deepEqual(C.options({right:['False'],wrong:['True']},C.rng(3)),['True','False']);
});
test('correct option is not stuck in one position', () => {
  const pos=new Set(); for(let s=1;s<60;s++) pos.add(C.options({right:['a'],wrong:['b','c','d']},C.rng(s)).indexOf('a'));
  assert.equal(pos.size,4);
});
test('R3.1 right answers climb 1,4,9,16 days; wrong goes back', () => {
  let s, gaps=[];
  for(let i=0,d=0;i<5;i++){ s=C.review(s,true,d); gaps.push(s.due-d); d=s.due; }
  assert.deepEqual(gaps,[1,4,9,16,16]);
  s=C.review(s,false,100);
  assert.equal(s.box,0); assert.equal(s.due,100); assert.equal(s.first,0);
});
test('R3.3 new material is finished 5 days before the test', () => {
  let unseen=300, day=0; const testDay=28;
  while(unseen>0 && day<testDay){ unseen-=C.newPerDay(unseen,day,testDay); day++; }
  assert.equal(unseen,0); assert.ok(day<=testDay-5);
  assert.equal(C.newPerDay(0,0,28),0);
  assert.equal(C.newPerDay(40,27,28),40);
  assert.equal(C.newPerDay(40,30,28),40);
});
test('queue gives shakiest reviews first, then new ones', () => {
  const items=['a','b','c','d','e'].map(id=>({id}));
  const mem={a:{box:2,due:9,first:1,last:5},b:{box:1,due:10,first:1,last:9},c:{box:3,due:50,first:1,last:9}};
  assert.deepEqual(C.todayQueue(items,mem,10,17).map(x=>x.id),['b','a','d']);
});
test('R3.2 after a week away the day is still capped, and stays capped as you work', () => {
  const items=Array.from({length:431},(_,i)=>({id:'x'+i})), mem={};
  for(let i=0;i<300;i++) mem['x'+i]={box:1,due:5,first:1,last:4};
  let q=C.todayQueue(items,mem,12,28); assert.equal(q.length,C.DAILY_MAX);
  for(const i of q.slice(0,30)) mem[i.id]=C.review(mem[i.id],true,12);
  assert.equal(C.todayQueue(items,mem,12,28).length,C.DAILY_MAX-30);
});
test('R5 readiness', () => {
  assert.equal(C.readiness([],0).level,'start');
  assert.equal(C.readiness([24,24],1).level,'building');
  assert.equal(C.readiness([10,18,19,18],.5).level,'nearly');
  assert.equal(C.readiness([22,21,24],.5).level,'nearly');
  assert.equal(C.readiness([22,21,24],.8).level,'ready');
  assert.equal(C.readiness([24,24,24,17],1).level,'building');
});
test('day numbers are local calendar days, safe across clock changes', () => {
  const d=(y,m,x,h)=>C.dayNum(new Date(y,m,x,h));
  assert.equal(d(2027,2,29,1)-d(2027,2,28,0),1);
  assert.equal(d(2026,11,12,23),d(2026,11,12,0));
  assert.equal(C.dayNum(C.parseDate('2027-01-09'))-d(2026,11,12,9),28);
  assert.equal(C.parseDate('nonsense'),null);
});
test('ids are stable and differ', () => {
  assert.equal(C.idOf('Who?'),C.idOf('Who?')); assert.notEqual(C.idOf('Who?'),C.idOf('When?'));
});
test('R5 mock due: not before 30% seen, then every 3 days, then daily in the last week', () => {
  assert.equal(C.mockDue({seen:.1,last:null,today:0,testDay:28}),false);
  assert.equal(C.mockDue({seen:.3,last:null,today:9,testDay:28}),true);
  assert.equal(C.mockDue({seen:.5,last:9,today:11,testDay:28}),false);
  assert.equal(C.mockDue({seen:.5,last:9,today:12,testDay:28}),true);
  assert.equal(C.mockDue({seen:.9,last:21,today:22,testDay:28}),true);
  assert.equal(C.mockDue({seen:.9,last:22,today:22,testDay:28}),false);
  assert.equal(C.mockDue({seen:.1,last:null,today:22,testDay:28}),true);
});
test('R3 daily workload shrinks as you work and reaches zero', () => {
  const items=Array.from({length:46},(_,i)=>({id:'x'+i})); const mem={};
  let q=C.todayQueue(items,mem,0,28); assert.equal(q.length,2);
  for(const i of q) mem[i.id]=C.review(undefined,true,0);
  assert.equal(C.todayQueue(items,mem,0,28).length,0);
  mem.x0=C.review(mem.x0,false,0);
  assert.deepEqual(C.todayQueue(items,mem,0,28).map(i=>i.id),['x0']);
});
test('R3.2 a month at 80% right sees everything, with no pile-up at the end', () => {
  const items=Array.from({length:431},(_,i)=>({id:'x'+i})), mem={}, load=[], r=C.rng(1);
  for(let d=0;d<28;d++){
    const q=C.todayQueue(items,mem,d,28); load.push(q.length);
    for(const i of q){ if(r()>.8) mem[i.id]=C.review(mem[i.id],false,d); mem[i.id]=C.review(mem[i.id],true,d); }
  }
  assert.equal(Object.keys(mem).length,431);
  assert.ok(Math.max(...load)<=C.DAILY_MAX,`loads ${load}`);
});
test('R3.1 cramming the same item twice in a day does not count as knowing it', () => {
  let s=C.review(undefined,true,5); const once={...s};
  assert.deepEqual(C.review(s,true,5),once);
  s=C.review(s,false,5); s=C.review(s,true,5); assert.equal(s.box,1); assert.equal(s.due,6);
});
test('R2.6 a mock abandoned before half way is not recorded; a real one is', () => {
  const a=n=>Array.from({length:24},(_,i)=>i<n?['x']:[]);
  assert.equal(C.abandoned(a(11),true),true);
  assert.equal(C.abandoned(a(12),true),false);
  assert.equal(C.abandoned(a(3),false),false,'finishing on purpose always counts');
});
