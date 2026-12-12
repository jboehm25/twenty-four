// Pure logic: no DOM, no storage. Covered by tests/core.test.js.
export const MOCK = { size: 24, pass: 18, strong: 21, seconds: 45 * 60, mix: { 1: 1, 2: 1, 3: 9, 4: 7, 5: 6 } };
export const GAPS = [0, 1, 4, 9, 16];
export const BUFFER_DAYS = 5;
export const DAILY_MAX = 80;

export function idOf(text) {
  let h = 5381;
  for (const c of text) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function options(q, rand = Math.random) {
  const all = [...q.right, ...q.wrong];
  if (all.includes('True') && all.includes('False')) return ['True', 'False'];
  return shuffle(all, rand);
}

export function isCorrect(q, picked) {
  return !!picked && picked.length === q.right.length && q.right.every(r => picked.includes(r));
}

export function pickMock(bank, { recent = [] } = {}, rand = Math.random) {
  const used = new Set(recent);
  const picked = Object.entries(MOCK.mix).flatMap(([ch, n]) => {
    const pool = shuffle(bank.filter(q => q.ch === Number(ch)), rand);
    return [...pool.filter(q => !used.has(q.id)), ...pool.filter(q => used.has(q.id))].slice(0, n);
  });
  return shuffle(picked, rand);
}

export const passed = score => score >= MOCK.pass;

// Ran out of time with under half answered: the person walked away, so it says nothing about them.
export const abandoned = (answers, timedOut) => timedOut && answers.filter(a => a.length).length < MOCK.size / 2;

export const secondsLeft = (startMs, nowMs) =>
  Math.max(0, MOCK.seconds - Math.floor((nowMs - startMs) / 1000));

// Memory schedule. Days are whole numbers from dayNum().
export function review(state, right, today) {
  if (right && state?.last === today && state.box > 0) return state;
  const box = right ? Math.min((state?.box ?? 0) + 1, GAPS.length - 1) : 0;
  return { box, due: today + GAPS[box], first: state?.first ?? today, last: today };
}

export function newPerDay(unseen, today, testDay) {
  const days = testDay - BUFFER_DAYS - today;
  return days <= 1 ? unseen : Math.ceil(unseen / days);
}

export function readiness(scores, seenShare) {
  if (!scores.length) return { level: 'start' };
  const last = scores.slice(-3);
  if (last.length < 3 || last.some(s => s < MOCK.pass)) return { level: 'building' };
  return { level: last.every(s => s >= MOCK.strong) && seenShare >= 0.8 ? 'ready' : 'nearly' };
}

// Calendar day number in local time; UTC arithmetic keeps it safe across clock changes.
export const dayNum = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

export function parseDate(text) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

// Today's work: today's share of unseen items always fits, then reviews up to a daily
// maximum, least-known first, so missed days never turn into an impossible pile.
export function todayQueue(items, mem, today, testDay, max = DAILY_MAX) {
  const own = items.filter(i => mem[i.id]);
  const unseen = items.filter(i => !mem[i.id]);
  const isDone = i => mem[i.id].last === today && mem[i.id].due > today;
  const done = own.filter(isDone).length;
  const started = own.filter(i => mem[i.id].first === today).length;
  const fresh = unseen.slice(0, Math.max(0, newPerDay(unseen.length + started, today, testDay) - started));
  const due = own.filter(i => mem[i.id].due <= today)
    .sort((a, b) => mem[a.id].box - mem[b.id].box || mem[a.id].due - mem[b.id].due);
  const retry = due.filter(i => mem[i.id].last === today);
  const rest = due.filter(i => mem[i.id].last !== today);
  return [...retry, ...rest.slice(0, Math.max(0, max - done - retry.length - fresh.length)), ...fresh];
}

export function mockDue({ seen, last, today, testDay }) {
  const lastWeek = testDay - today <= 7;
  if (last === today) return false;
  if (lastWeek) return true;
  return seen >= 0.3 && (last === null || today - last >= 3);
}
