import * as C from './core.js';
import { art } from './art.js';
import { boards } from './boards.js';
import { questions, stories, decks, cards, chapters } from '../data/index.js';

const KEY = 'twenty-four';
const view = document.getElementById('view');
const tabs = document.getElementById('tabs');
const byId = new Map([...questions, ...cards].map(x => [x.id, x]));
const COLORS = { 1: 'cerise', 2: 'teal', 3: 'orange', 4: 'purple', 5: 'blue' };

const blank = () => ({ style: null, testDate: null, mem: {}, read: {}, mocks: [], missed: {}, current: null });
let db = load();
let session = null; // the drill or card run in progress

function load() {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { alert('This phone is not letting the app save progress. Turn off Private Browsing or free some space.'); }
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const today = () => C.dayNum(new Date());
const testDay = () => C.dayNum(C.parseDate(db.testDate));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const plural = (n, w) => `${n} ${n === 1 ? w : w.endsWith('y') ? w.slice(0, -1) + 'ies' : w + 's'}`;
const visual = () => db.style === 'visual';
const seen = list => list.filter(i => db.mem[i.id]).length;
const queueOf = items => C.todayQueue(items, db.mem, today(), testDay());
const go = path => { if (location.hash === '#' + path) render(); else location.hash = path; };
const mark = (id, ok) => { db.mem[id] = C.review(db.mem[id], ok, today()); };
const weak = () => questions.filter(q => db.missed[q.id]);

/* ---------- Screens ---------- */

function setup(editing) {
  const draft = { style: db.style, date: db.testDate || iso(inDays(28)) };
  const draw = err => {
    view.innerHTML = `${editing ? '<div class="bar"><a class="back" href="#/">Back</a></div>' : ''}
      <h1>${editing ? 'Settings' : 'Pass the Life in the UK test, first time'}</h1>
      <h2>How do you like to learn?</h2>
      <div class="stack">
        <button class="pick" data-style="visual" aria-pressed="${draft.style === 'visual'}"><b>Pictures and repetition</b>Flashcards, posters and quick drills until it sticks.</button>
        <button class="pick" data-style="story" aria-pressed="${draft.style === 'story'}"><b>Stories and context</b>Short reads on why things happened, then questions.</button>
      </div>
      <h2>When is your test?</h2>
      <label class="field"><span class="soft">A best guess is fine. You can change it.</span><input type="date" id="date" value="${draft.date}" min="${iso(inDays(1))}"></label>
      ${err ? `<p class="err" role="alert">${err}</p>` : ''}
      <button class="btn" id="save">${editing ? 'Save' : 'Start'}</button>
      ${editing ? about() : ''}`;
    view.querySelectorAll('[data-style]').forEach(b => b.onclick = () => { draft.date = view.querySelector('#date').value; draft.style = b.dataset.style; draw(); });
    view.querySelector('#save').onclick = () => {
      draft.date = view.querySelector('#date').value;
      const d = C.parseDate(draft.date);
      if (!draft.style) return draw('Choose how you like to learn.');
      if (!d || C.dayNum(d) <= today()) return draw('Choose a date after today.');
      db.style = draft.style; db.testDate = draft.date; save();
      navigator.storage?.persist?.();
      go('/');
    };
    const reset = view.querySelector('#reset');
    if (reset) reset.onclick = () => { if (confirm('Erase all progress on this phone? This cannot be undone.')) { db = blank(); save(); go('/'); render(); } };
  };
  draw();
}

const about = () => `
  <h2>About the real test</h2>
  <ul class="facts"><li>24 questions, 45 minutes. 18 right is a pass.</li><li>It costs £50 each time, and you book at least 3 days ahead.</li>
  <li>Bring the same original ID you booked with.</li><li><a class="ext" href="https://www.gov.uk/life-in-the-uk-test" target="_blank" rel="noopener">Book on GOV.UK</a>, the only official site.</li></ul>
  <h2>About these questions</h2>
  <p>They are original questions, with every fact taken from the official guide: <i>Life in the United Kingdom: A Guide for New Residents</i>, 3rd edition, 2022 impression, © Crown copyright 2013. The real test questions are never published. The guide names Queen Elizabeth II as monarch, so the app says “the monarch” instead. This app is not connected with the Home Office.</p>
  <h2>Start again</h2><button class="btn bad" id="reset">Erase my progress</button>`;

function home() {
  if (!db.style || !C.parseDate(db.testDate)) return setup(false);
  const left = testDay() - today();
  if (left < 0) return after();
  const t = [];
  const qs = queueOf(questions).length, cs = queueOf(cards).length;
  const next = stories.find(s => !db.read[s.id]);
  const readToday = Object.values(db.read).filter(d => d === today()).length;
  const unread = stories.filter(s => !db.read[s.id]).length;
  const readGoal = C.newPerDay(unread + readToday, today(), testDay());
  const task = (done, href, title, sub, tail) => `<li>${done ? `<div class="off ok"><b>${title}</b><span>${sub}</span><i>Done</i></div>` : `<a href="#${href}"><b>${title}</b><span>${sub}</span><i>${tail}</i></a>`}</li>`;
  const cardTask = task(!cs, '/cards/run', 'Flashcards', cs ? `${plural(cs, 'card')} today` : 'All of today’s cards', 'Start');
  const quizTask = task(!qs, '/drill/today', 'Questions', qs ? `${qs} left today, in short rounds` : 'All of today’s questions', 'Start');
  const storyTask = next ? task(readToday >= readGoal, '/story/' + next.id, readToday >= readGoal ? 'Read' : esc(next.title), readToday >= readGoal ? `${plural(readToday, 'story')} today` : `Read ${readToday + 1} of ${readGoal} today, 2 minutes`, 'Read')
    : task(true, '', 'Read', 'All 18 stories');
  t.push(...(visual() ? [cardTask, quizTask] : [storyTask, quizTask]));
  const lastMock = db.mocks.at(-1)?.day ?? null;
  const share = seen(questions) / questions.length;
  if (db.current) t.unshift(task(false, '/mock', 'Finish your mock test', 'The clock is still running', 'Resume'));
  else if (lastMock === today()) t.push(task(true, '', 'Mock test', `Best today: ${Math.max(...db.mocks.filter(m => m.day === today()).map(m => m.score))} of 24`));
  else if (C.mockDue({ seen: share, last: lastMock, today: today(), testDay: testDay() })) t.push(task(false, '/mock', 'Mock test', '24 questions, 45 minutes', 'Start'));
  view.innerHTML = `
    <section class="cover c-orange"><div class="band"><span>Twenty-Four</span><a href="#/settings">Settings</a></div>
      <div class="mid"><div class="huge">${left}</div><p>${left === 0 ? 'Test day. You have done the work.' : `${left === 1 ? 'day' : 'days'} until your test`}</p></div>
      <div class="band"><span>${C.parseDate(db.testDate).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div></section>
    <h2>Today</h2><ul class="tasks">${t.join('')}</ul>${verdict(share)}`;
}

function after() {
  view.innerHTML = `<h1>How did it go?</h1><p style="margin:12px 0 20px">Your test date has passed. If you passed, well done: you can delete this app. If you have a new date, set it here and your progress carries on.</p><a class="btn" href="#/settings">Set a new date</a>`;
}

function verdict(share) {
  const scores = db.mocks.map(m => m.score);
  const { level } = C.readiness(scores, share);
  const pct = Math.floor(share * 100);
  const text = {
    start: ['Not enough to tell yet', 'Take mock tests to see where you stand.'],
    building: ['Keep going', 'Aim for three mocks in a row at 18 or more.'],
    nearly: ['Nearly ready', 'You are passing. Aim for three in a row at 21 or more, for a safe margin.'],
    ready: ['Ready', 'Three strong mocks in a row. Keep doing a few questions each day.'],
  }[level];
  return `<section class="verdict" aria-label="Are you ready?"><b>${text[0]}</b><p>${text[1]}</p>
    ${scores.length ? `<div class="scores" aria-label="Recent mock scores">${scores.slice(-5).map(s => `<span class="${C.passed(s) ? 'p' : ''}">${s}</span>`).join('')}</div>` : ''}
    <p class="soft" style="margin-top:10px">You have seen ${pct}% of the questions.</p></section>`;
}

/* ---------- Flashcards ---------- */

function cardsHome() {
  const n = queueOf(cards).length;
  view.innerHTML = `<h1>Cards</h1>
    <div style="margin:16px 0 4px"><a class="btn" href="#/cards/run">${n ? `Today’s ${plural(n, 'card')}` : 'Practise any 20 cards'}</a></div>
    <h2>Posters</h2><div class="tiles">${boards.map(b => `<a class="tile c-${b.color}" href="#/poster/${b.id}">${art[b.art]}<b>${b.name}</b></a>`).join('')}</div>
    <h2>Decks</h2><ul class="tasks">${decks.map(d => { const l = cards.filter(c => c.deck === d.id); const k = l.filter(c => (db.mem[c.id]?.box ?? 0) >= 2).length;
      return `<li class="swatch c-${d.color}"><a href="#/cards/${d.id}"><b>${d.name}</b><span>${k} of ${l.length} known</span><i>Start</i></a></li>`; }).join('')}</ul>`;
}

function startCards(which) {
  let list = which === 'run' ? queueOf(cards) : C.shuffle(cards.filter(c => c.deck === which));
  if (!list.length) list = C.shuffle(cards).slice(0, 20);
  session = { kind: 'cards', route: location.hash, list, i: 0, turned: false, total: list.length, known: 0, again: new Set() };
}

function cardsRun(which) {
  if (session?.route !== location.hash) startCards(which);
  const s = session;
  if (s.i >= s.list.length) {
    session = null;
    view.innerHTML = `<h1>${plural(s.total, 'card')} done</h1><p style="margin:12px 0 22px">${s.again.size ? `${s.again.size} needed another look. They will come back tomorrow.` : 'You knew every one.'}</p><a class="btn" href="#/">Back to today</a>`;
    return;
  }
  const c = s.list[s.i], deck = decks.find(d => d.id === c.deck);
  const isNum = /\d/.test(c.front) && c.front.length <= 8;
  const face = s.turned
    ? `${c.art ? art[c.art] : ''}<div class="prompt">${esc(c.front)}</div><div class="answer">${esc(c.back)}</div>`
    // On the front, art shows only where it is the prompt itself; elsewhere it would give the answer away.
    : `${c.deck === 'emblems' && c.art ? art[c.art] : ''}<div class="${isNum ? 'num' : 'big'}">${esc(c.front)}</div>`;
  view.innerHTML = `<div class="bar"><a class="back" href="#/cards">Stop</a><div class="meter" aria-hidden="true"><i style="width:${(s.i / s.list.length) * 100}%"></i></div><span>${s.i + 1} of ${s.list.length}</span></div>
    <button class="cover flip c-${deck.color} ${s.turned ? 'turned' : ''}" id="flip"><span class="band">${deck.name}</span><span class="mid" aria-live="polite">${face}</span><span class="band">${s.turned ? '' : 'Tap to turn'}</span></button>
    <div class="row" style="margin-top:14px">${s.turned ? '<button class="btn bad" id="again">Not yet</button><button class="btn good" id="got">Got it</button>' : '<button class="btn" id="turn" style="grid-column:1/-1">Turn over</button>'}</div>`;
  const turn = () => { s.turned = !s.turned; cardsRun(which); };
  view.querySelector('#flip').onclick = turn;
  view.querySelector('#turn')?.addEventListener('click', turn);
  const answer = ok => {
    mark(c.id, ok); save();
    if (!ok) { s.again.add(c.id); s.list.splice(Math.min(s.list.length, s.i + 5), 0, c); }
    s.i++; s.turned = false; cardsRun(which);
  };
  view.querySelector('#again')?.addEventListener('click', () => answer(false));
  view.querySelector('#got')?.addEventListener('click', () => answer(true));
}

function poster(id) {
  const b = boards.find(x => x.id === id);
  if (!b) return go('/cards');
  view.innerHTML = `<div class="bar"><a class="back" href="#/cards">Cards</a></div><h1>${b.name}</h1><div class="c-${b.color}" style="margin-top:14px">${b.html(cards.filter(c => c.deck === 'dates'))}</div>`;
}

/* ---------- Stories ---------- */

function storiesHome() {
  view.innerHTML = `<h1>Stories</h1>${chapters.map(ch => `<h2>${ch.name}</h2><ul class="tasks">${stories.filter(s => s.ch === ch.n).map(s =>
    `<li class="swatch c-${COLORS[ch.n]}"><a class="${db.read[s.id] ? 'ok' : ''}" href="#/story/${s.id}"><b>${esc(s.title)}</b><i>${db.read[s.id] ? 'Read' : '2 min'}</i></a></li>`).join('')}</ul>`).join('')}`;
}

function story(id) {
  const s = stories.find(x => x.id === id);
  if (!s) return go('/stories');
  const n = questions.filter(q => q.story === id).length;
  view.innerHTML = `<div class="bar"><a class="back" href="#/stories">Stories</a></div><article class="story c-${COLORS[s.ch]}"><h1>${esc(s.title)}</h1>
    <ul class="strip">${s.dates.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>
    ${s.body.map(p => `<p>${rich(p)}</p>`).join('')}</article>
    <button class="btn" id="done">Answer its ${n} questions</button>`;
  view.querySelector('#done').onclick = () => { db.read[id] ??= today(); save(); session = null; go('/drill/story-' + id); };
}

/* ---------- Drills ---------- */

const ROUND = 15;
function drillSet(which) {
  if (which === 'today') return queueOf(questions).slice(0, ROUND);
  if (which === 'weak') return C.shuffle(weak()).slice(0, ROUND);
  if (which.startsWith('story-')) return questions.filter(q => q.story === which.slice(6));
  if (which.startsWith('ch-')) return C.shuffle(questions.filter(q => q.ch === +which.slice(3))).sort((a, b) => (db.mem[a.id]?.box ?? -1) - (db.mem[b.id]?.box ?? -1)).slice(0, ROUND);
  return [];
}

function drill(which) {
  if (session?.route !== location.hash) {
    const list = drillSet(which);
    session = { kind: 'drill', route: location.hash, list, i: 0, picked: [], checked: false, total: list.length, missed: new Set() };
  }
  const s = session;
  if (s.i >= s.list.length) {
    session = null;
    const more = which === 'today' ? queueOf(questions).length : 0;
    const right = s.total - s.missed.size;
    view.innerHTML = s.total ? `<h1>${right} of ${s.total} right first time</h1><p style="margin:12px 0 22px">${s.missed.size ? 'You then got the others right. They will come back tomorrow.' : 'A clean round.'}</p>
      <div class="stack">${more ? `<button class="btn" id="more">Next round (${more} left today)</button>` : ''}<a class="btn ${more ? 'line' : ''}" href="#/">Back to today</a></div>`
      : `<h1>Nothing to do here</h1><p style="margin:12px 0 22px">${which === 'weak' ? 'Questions you get wrong will collect here.' : 'You have finished today’s questions.'}</p><a class="btn" href="#/">Back to today</a>`;
    view.querySelector('#more')?.addEventListener('click', () => drill(which));
    return;
  }
  const q = s.list[s.i];
  if (s.optsFor !== s.i) { s.opts = C.options(q); s.optsFor = s.i; s.picked = []; s.checked = false; }
  const ok = s.checked && C.isCorrect(q, s.picked);
  const two = q.right.length === 2;
  const why = visual() && ok ? `<details class="why"><summary>Why?</summary><p>${esc(q.why)}</p></details>`
    : `<div class="why"><strong>${ok ? 'Right' : 'Not quite'}</strong><p>${esc(q.why)}</p></div>`;
  view.innerHTML = `<div class="bar c-${COLORS[q.ch]}"><a class="back" href="#/">Stop</a><div class="meter" aria-hidden="true"><i style="width:${(s.i / s.list.length) * 100}%"></i></div><span>${s.i + 1} of ${s.list.length}</span></div>
    <h1 class="q">${esc(q.q)}</h1><div class="stack">${optionButtons(q, s.opts, s.picked, s.checked)}</div>
    <div aria-live="polite">${s.checked ? why : ''}</div>
    ${s.checked ? '<div class="sticky"><button class="btn" id="next">Next</button></div>' : two ? `<div class="sticky"><button class="btn" id="check" ${s.picked.length === 2 ? '' : 'disabled'}>Check</button></div>` : ''}`;
  const check = () => {
    s.checked = true;
    const good = C.isCorrect(q, s.picked);
    mark(q.id, good); noteMiss(q.id, good);
    if (!good) { s.missed.add(q.id); s.list.push(q); }
    save(); drill(which);
  };
  if (!s.checked) view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    const v = s.opts[+b.dataset.i];
    if (!two) { s.picked = [v]; return check(); }
    toggle(s.picked, v, 2); drill(which);
  });
  view.querySelector('#check')?.addEventListener('click', check);
  view.querySelector('#next')?.addEventListener('click', () => { s.i++; drill(which); window.scrollTo(0, 0); });
}

function noteMiss(id, ok) {
  if (!ok) db.missed[id] = true;
  else if (db.mem[id].box >= 2) delete db.missed[id];
}
function toggle(list, v, max) {
  const at = list.indexOf(v);
  if (at >= 0) list.splice(at, 1); else { if (list.length >= max) list.shift(); list.push(v); }
}
function optionButtons(q, opts, picked, checked) {
  return opts.map((o, i) => {
    const r = q.right.includes(o), p = picked.includes(o);
    const cls = checked ? (r ? 'right' : p ? 'wrong' : '') : '';
    const tag = checked ? (r ? '<em>Right</em>' : p ? '<em>Your answer</em>' : '') : '';
    return `<button class="opt ${cls}" data-i="${i}" aria-pressed="${p}" ${checked ? 'disabled' : ''}><span>${esc(o)}</span>${tag}</button>`;
  }).join('');
}

/* ---------- Mock test ---------- */

function testHome() {
  const w = weak().length;
  view.innerHTML = `<h1>Test</h1><div style="margin:16px 0 4px"><a class="btn" href="#/mock">${db.current ? 'Resume your mock test' : 'Take a mock test'}</a></div>
    <p class="soft" style="margin-top:8px">24 questions, 45 minutes, no hints. 18 to pass.</p>
    <h2>Practise</h2><ul class="tasks">
      <li><a href="#/drill/weak"><b>Your weak spots</b><span>${w ? plural(w, 'question') + ' you keep missing' : 'Nothing here yet'}</span><i>Start</i></a></li>
      ${chapters.map(c => { const l = questions.filter(q => q.ch === c.n); const k = l.filter(q => (db.mem[q.id]?.box ?? 0) >= 2).length;
        return `<li class="swatch c-${COLORS[c.n]}"><a href="#/drill/ch-${c.n}"><b>${c.name}</b><span>${k} of ${l.length} known</span><i>Start</i></a></li>`; }).join('')}</ul>
    ${db.mocks.length ? `<h2>Past mock tests</h2><ul class="tasks">${db.mocks.map((m, i) => `<li><a href="#/result/${i}"><b>${m.score} of 24</b><span>${new Date(m.day * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long' })}</span><i>${C.passed(m.score) ? 'Pass' : 'Fail'}</i></a></li>`).reverse().join('')}</ul>` : ''}`;
}

let clock = null;
function mock() {
  if (db.current && db.current.ids.some(id => !byId.has(id))) db.current = null;
  if (!db.current) {
    view.innerHTML = `<div class="bar"><a class="back" href="#/test">Back</a></div><h1>Mock test</h1>
      <ul class="facts" style="margin:16px 0 24px"><li>24 questions in 45 minutes.</li><li>18 right is a pass.</li><li>No answers until the end, as on the day.</li><li>The clock keeps running if you leave.</li></ul>
      <button class="btn" id="begin">Start the clock</button>`;
    view.querySelector('#begin').onclick = () => {
      const recent = db.mocks.slice(-5).flatMap(m => m.ids);
      const qs = C.pickMock(questions, { recent });
      db.current = { start: Date.now(), ids: qs.map(q => q.id), opts: qs.map(q => C.options(q)), answers: qs.map(() => []), i: 0 };
      save(); mock();
    };
    return;
  }
  const m = db.current;
  if (C.secondsLeft(m.start, Date.now()) === 0) return finishMock(true);
  const q = byId.get(m.ids[m.i]), two = q.right.length === 2, last = m.i === 23;
  view.innerHTML = `<div class="bar"><span>Question ${m.i + 1} of 24</span><b id="clock" role="timer"></b></div>
    <div class="meter" aria-hidden="true"><i style="width:${((m.i + 1) / 24) * 100}%"></i></div>
    <h1 class="q" style="margin-top:20px">${esc(q.q)}</h1><div class="stack">${optionButtons(q, m.opts[m.i], m.answers[m.i], false)}</div>
    <div class="row" style="margin-top:20px"><button class="btn line" id="prev" ${m.i ? '' : 'disabled'}>Back</button><button class="btn" id="next">${last ? 'Finish' : 'Next'}</button></div>`;
  const tick = () => {
    const s = C.secondsLeft(m.start, Date.now()), el = view.querySelector('#clock');
    if (!s) return finishMock(true);
    if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  clearInterval(clock); clock = setInterval(tick, 1000); tick();
  view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    const v = m.opts[m.i][+b.dataset.i];
    if (two) toggle(m.answers[m.i], v, 2); else m.answers[m.i] = [v];
    save(); mock();
  });
  view.querySelector('#prev').onclick = () => { m.i--; save(); mock(); window.scrollTo(0, 0); };
  view.querySelector('#next').onclick = () => {
    if (!last) { m.i++; save(); mock(); return window.scrollTo(0, 0); }
    const gaps = m.ids.map((id, i) => (m.answers[i].length < byId.get(id).right.length ? i : -1)).filter(i => i >= 0);
    if (gaps.length && !confirm(`${plural(gaps.length, 'question')} not fully answered. Finish anyway?`)) { m.i = gaps[0]; save(); return mock(); }
    finishMock(false);
  };
}

function finishMock(timedOut) {
  clearInterval(clock);
  const m = db.current;
  if (C.abandoned(m.answers, timedOut)) {
    db.current = null; save();
    view.innerHTML = `<h1>The clock ran out</h1><p style="margin:12px 0 22px">You left this one early, so it has not been counted.</p><div class="stack"><a class="btn" href="#/test">Back to tests</a></div>`;
    return;
  }
  const marks = m.ids.map((id, i) => C.isCorrect(byId.get(id), m.answers[i]));
  m.ids.forEach((id, i) => { if (m.answers[i].length) { mark(id, marks[i]); noteMiss(id, marks[i]); } });
  db.mocks.push({ day: today(), score: marks.filter(Boolean).length, ids: m.ids, answers: m.answers, timedOut });
  db.current = null; save();
  go('/result/' + (db.mocks.length - 1));
}

function result(n) {
  const m = db.mocks[n];
  if (!m) return go('/test');
  const wrong = m.ids.map((id, i) => [byId.get(id), m.answers[i]]).filter(([q, a]) => q && !C.isCorrect(q, a));
  view.innerHTML = `<section class="cover c-${C.passed(m.score) ? 'green' : 'cerise'}"><div class="band"><span>Mock test</span><a href="#/test">Close</a></div>
    <div class="mid"><div class="huge">${m.score}</div><p>of 24. You needed 18.</p></div><div class="band"><span>${m.timedOut ? 'Time ran out. ' : ''}${C.passed(m.score) ? 'Pass' : 'Not this time'}</span></div></section>
    ${wrong.length ? `<h2>${plural(wrong.length, 'question')} to learn from</h2>${wrong.map(([q, a]) => `<div class="why"><strong>${esc(q.q)}</strong>
      <p style="font-family:var(--display);color:var(--right)"><b>${q.right.map(esc).join('<br>')}</b></p>
      <p style="font-family:var(--display);color:var(--wrong);margin-bottom:8px">You chose: ${a.length ? a.map(esc).join(', ') : 'nothing'}</p><p>${esc(q.why)}</p></div>`).join('')}` : '<h2>Every question right</h2>'}
    <a class="btn" href="#/">Back to today</a>`;
}

/* ---------- Routing ---------- */

const TABS = [['/', 'Today'], ['/cards', 'Cards'], ['/stories', 'Stories'], ['/test', 'Test']];
function render() {
  clearInterval(clock);
  const path = location.hash.slice(1) || '/';
  const [, a, b] = path.split('/');
  const ready = db.style && C.parseDate(db.testDate);
  if (!ready) { tabs.hidden = true; view.className = 'bare'; return setup(false); }
  if (session && session.route !== location.hash) session = null;
  const focusMode = a === 'drill' || a === 'mock' || (a === 'cards' && b);
  tabs.hidden = !!focusMode;
  view.className = focusMode ? 'bare' : '';
  const on = { cards: '/cards', poster: '/cards', stories: '/stories', story: '/stories', test: '/test', result: '/test' }[a] || '/';
  tabs.innerHTML = TABS.map(([h, n]) => `<a href="#${h}" ${h === on ? 'aria-current="page"' : ''}>${n}</a>`).join('');
  window.scrollTo(0, 0);
  if (!a) home();
  else if (a === 'settings') setup(true);
  else if (a === 'cards') b ? cardsRun(b) : cardsHome();
  else if (a === 'poster') poster(b);
  else if (a === 'stories') storiesHome();
  else if (a === 'story') story(b);
  else if (a === 'drill') drill(b || 'today');
  else if (a === 'test') testHome();
  else if (a === 'mock') mock();
  else if (a === 'result') result(+b);
  else go('/');
  view.focus({ preventScroll: true });
}
window.addEventListener('hashchange', render);
// Coming back to the app on a new day: refresh the plan if sitting on a tab.
let shownDay = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== shownDay) { shownDay = today(); if (!session) render(); } });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
