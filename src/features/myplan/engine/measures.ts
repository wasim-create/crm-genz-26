// The launch measures (readiness review, section 7), counted from the private
// usage log and the plans themselves. Targets are for the first four weeks.

import type { UsageEvent } from '../data/usage';

export interface Measure {
  id: string;
  label: string;
  value: string;
  target: string;
  /** Meets the target; null when there isn't enough to say yet, or there's no pass mark. */
  ok: boolean | null;
}

export interface MeasureSlot {
  userId: string;
  date?: string;
  status: string;
  how: string;
  createdAt?: string;
}

export interface MeasureInput {
  events: UsageEvent[];
  slots: MeasureSlot[];
  now: number;
  today: string;
  /** The local date (YYYY-MM-DD) of an instant. */
  dayOf: (ms: number) => string;
  /** Monday of the week a date is in. */
  mondayOf: (date: string) => string;
  /** The instant of 9 AM local on a date. */
  nineAm: (date: string) => number;
  /** Reps a manager could view. */
  repIds: string[];
}

const DAY = 86_400_000;
const pct = (n: number, d: number) => `${Math.round((n / d) * 100)}%`;
const none = (id: string, label: string, target: string): Measure => ({ id, label, value: 'Not enough data yet', target, ok: null });

const FEATURE_LABEL: Record<string, string> = {
  add: 'Adding',
  outcome: 'Visit form',
  move: "Can't make it?",
  logpick: 'Log a visit or call',
  todo: 'To do',
  basket: 'Basket',
  block: 'Meetings and time blocks',
  day: 'Day',
  week: 'Plan my week'
};

export function computeMeasures(inp: MeasureInput): Measure[] {
  const since = inp.now - 28 * DAY;
  const ev = inp.events.filter(e => e.t >= since && e.t <= inp.now);
  const count = (a: string, s?: string) => ev.filter(e => e.a === a && (s === undefined || e.s === s)).length;
  const out: Measure[] = [];

  // 1–2. First-day success and time to first logged visit (from the whole log: first opens may be older).
  // Reps only, and only once their first day is over (or they've already logged on it).
  const users = Array.from(new Set(inp.events.filter(e => e.a === 'open' && inp.repIds.includes(e.u)).map(e => e.u)));
  const firsts = users
    .map(u => {
      const open = inp.events.filter(e => e.u === u && e.a === 'open').sort((a, b) => a.t - b.t)[0];
      const log = inp.events.filter(e => e.u === u && e.a === 'log_saved' && e.t >= open.t).sort((a, b) => a.t - b.t)[0];
      return { open, log };
    })
    .filter(x => x.open.t >= since)
    .filter(x => inp.dayOf(x.open.t) < inp.today || (x.log && inp.dayOf(x.log.t) === inp.dayOf(x.open.t)));
  if (firsts.length) {
    const ok = firsts.filter(f => f.log && inp.dayOf(f.log.t) === inp.dayOf(f.open.t)).length;
    out.push({ id: 'first_day', label: 'New people who log a visit on their first day', value: `${ok} of ${firsts.length} (${pct(ok, firsts.length)})`, target: '90% or more', ok: ok / firsts.length >= 0.9 });
    const mins = firsts.filter(f => f.log).map(f => (f.log!.t - f.open.t) / 60_000).sort((a, b) => a - b);
    if (mins.length) {
      const median = mins[Math.floor((mins.length - 1) / 2)];
      out.push({ id: 'time_to_first', label: 'Time from first opening My Plan to first logged visit (middle value)', value: `${Math.round(median)} min`, target: 'Under 10 minutes', ok: median < 10 });
    } else out.push(none('time_to_first', 'Time from first opening My Plan to first logged visit (middle value)', 'Under 10 minutes'));
  } else {
    out.push(none('first_day', 'New people who log a visit on their first day', '90% or more'));
    out.push(none('time_to_first', 'Time from first opening My Plan to first logged visit (middle value)', 'Under 10 minutes'));
  }

  // 3. Still to log at the end of the day: past days in the window.
  const fromDay = inp.dayOf(since);
  const past = inp.slots.filter(s => s.date && s.date < inp.today && s.date >= fromDay && s.status !== 'basket' && s.status !== 'skipped');
  if (past.length) {
    const open = past.filter(s => s.status === 'planned' || s.status === 'in_progress').length;
    out.push({ id: 'still_to_log', label: 'Items left unlogged at the end of the day', value: pct(open, past.length), target: "Under 10% of the day's items", ok: open / past.length < 0.1 });
  } else out.push(none('still_to_log', 'Items left unlogged at the end of the day', "Under 10% of the day's items"));

  // 4. Help opens per feature, per 100 uses.
  const rates = Object.keys(FEATURE_LABEL)
    .map(f => ({ f, uses: count('use', f), help: count('help_open', f) }))
    .filter(r => r.uses >= 10)
    .map(r => ({ ...r, rate: (r.help / r.uses) * 100 }))
    .sort((a, b) => b.rate - a.rate);
  if (rates.length) {
    const w = rates[0];
    out.push({ id: 'help_rate', label: 'Help opened per 100 uses (highest feature)', value: `${FEATURE_LABEL[w.f]}: ${w.rate.toFixed(1)}`, target: 'Under 5 for every feature', ok: w.rate < 5 });
  } else out.push(none('help_rate', 'Help opened per 100 uses (highest feature)', 'Under 5 for every feature'));

  // 5. Smart-help questions with no good answer: this week against last week.
  const thisWeek = ev.filter(e => e.a === 'help_unanswered' && e.t >= inp.now - 7 * DAY).length;
  const lastWeek = ev.filter(e => e.a === 'help_unanswered' && e.t < inp.now - 7 * DAY && e.t >= inp.now - 14 * DAY).length;
  out.push({ id: 'unanswered', label: 'Questions smart help couldn’t answer', value: `${thisWeek} this week · ${lastWeek} last week`, target: 'Reviewed weekly; trending down', ok: thisWeek + lastWeek === 0 ? null : thisWeek <= lastWeek });

  // 6. Undo rate per action (worst action with enough uses).
  const keys = Array.from(new Set(ev.filter(e => e.a === 'undoable').map(e => e.s ?? 'other')));
  const undo = keys
    .map(k => ({ k, n: count('undoable', k), u: count('undo', k) }))
    .filter(x => x.n >= 10)
    .sort((a, b) => b.u / b.n - a.u / a.n);
  if (undo.length) out.push({ id: 'undo', label: 'Undo rate (highest action)', value: `“${undo[0].k}”: ${pct(undo[0].u, undo[0].n)}`, target: 'Under 5% for any action', ok: undo[0].u / undo[0].n < 0.05 });
  else out.push(none('undo', 'Undo rate (highest action)', 'Under 5% for any action'));

  // 7 and 9. Adds: abandoned, and lots of going back.
  const starts = count('add_start');
  if (starts >= 5) {
    const done = Math.min(count('add_done'), starts);
    out.push({ id: 'abandoned', label: 'Adds started and closed without adding', value: pct(starts - done, starts), target: 'Under 20%', ok: (starts - done) / starts < 0.2 });
    const back = count('add_end', 'back2');
    out.push({ id: 'back', label: 'Adds with Back pressed twice or more', value: pct(back, starts), target: 'Under 10% of adds', ok: back / starts < 0.1 });
  } else {
    out.push(none('abandoned', 'Adds started and closed without adding', 'Under 20%'));
    out.push(none('back', 'Adds with Back pressed twice or more', 'Under 10% of adds'));
  }

  // 8. "Not this one?" in Log a visit or call.
  const unplanned = count('log_saved', 'unplanned');
  if (unplanned >= 5) {
    const n = count('not_this_one');
    out.push({ id: 'not_this_one', label: '“Not this one?” taps per unplanned log', value: pct(n, unplanned), target: 'Under 5% of logs', ok: n / unplanned < 0.05 });
  } else out.push(none('not_this_one', '“Not this one?” taps per unplanned log', 'Under 5% of logs'));

  // 10. Hints: followed against dismissed.
  const followed = count('hint_followed');
  const dismissed = count('hint_dismissed');
  if (followed + dismissed >= 5) out.push({ id: 'hints', label: 'Hints followed (rather than closed)', value: pct(followed, followed + dismissed), target: 'At least half the time', ok: followed / (followed + dismissed) >= 0.5 });
  else out.push(none('hints', 'Hints followed (rather than closed)', 'At least half the time'));

  // 11. Weekly plan done by Monday 9 AM: weeks that started in the window, per rep with plans.
  const reps = Array.from(new Set(inp.slots.map(s => s.userId)));
  const mondays = Array.from(new Set(inp.slots.filter(s => s.date && s.date >= fromDay && s.date <= inp.today).map(s => inp.mondayOf(s.date!)))).filter(m => inp.nineAm(m) <= inp.now);
  const weekChecks = reps.flatMap(u =>
    mondays.map(m => {
      const fri = addDaysISO(m, 4);
      return inp.slots.some(s => s.userId === u && s.date && s.date >= m && s.date <= fri && s.how !== 'email' && s.how !== 'text' && s.createdAt && Date.parse(s.createdAt) <= inp.nineAm(m));
    })
  );
  if (weekChecks.length && inp.slots.some(s => s.createdAt)) {
    const ok = weekChecks.filter(Boolean).length;
    out.push({ id: 'weekly', label: 'Weeks planned by Monday 9 AM', value: pct(ok, weekChecks.length), target: '70% of reps by week 3', ok: ok / weekChecks.length >= 0.7 });
  } else out.push(none('weekly', 'Weeks planned by Monday 9 AM', '70% of reps by week 3'));

  // 12. Manager views of rep plans in the last 7 days.
  const viewed = new Set(ev.filter(e => e.a === 'manager_view' && e.t >= inp.now - 7 * DAY).map(e => e.s));
  if (inp.repIds.length && ev.some(e => e.a === 'manager_view')) {
    const n = inp.repIds.filter(r => viewed.has(r)).length;
    out.push({ id: 'manager_views', label: 'Reps whose plan a manager looked at this week', value: `${n} of ${inp.repIds.length}`, target: 'Every rep, at least weekly', ok: n === inp.repIds.length });
  } else out.push(none('manager_views', 'Reps whose plan a manager looked at this week', 'Every rep, at least weekly'));

  return out;
}

function addDaysISO(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
