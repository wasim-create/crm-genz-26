import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeMeasures, MeasureInput } from '../measures';
import type { UsageEvent } from '../../data/usage';

const H = 3_600_000;
const D = 24 * H;
const now = Date.parse('2026-11-18T16:00:00Z');
const base = (events: UsageEvent[], extra: Partial<MeasureInput> = {}): MeasureInput => ({
  events,
  slots: [],
  now,
  today: '2026-11-18',
  dayOf: ms => new Date(ms).toISOString().slice(0, 10),
  mondayOf: d => {
    const x = new Date(`${d}T12:00:00Z`);
    x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
    return x.toISOString().slice(0, 10);
  },
  nineAm: d => Date.parse(`${d}T09:00:00Z`),
  repIds: ['r1', 'r2', 'a', 'b', 'c'],
  ...extra
});
const get = (inp: MeasureInput, id: string) => computeMeasures(inp).find(m => m.id === id)!;

test('First-day success and time to first logged visit', () => {
  const t0 = now - 2 * D;
  const ev: UsageEvent[] = [
    { t: t0, u: 'a', a: 'open' },
    { t: t0 + 6 * 60_000, u: 'a', a: 'log_saved' },
    { t: t0, u: 'b', a: 'open' },
    { t: t0 + D, u: 'b', a: 'log_saved' }
  ];
  const first = get(base(ev), 'first_day');
  assert.equal(first.value, '1 of 2 (50%)');
  assert.equal(first.ok, false);
  // Middle of 6 min and 1440 min is the lower one with two values.
  assert.equal(get(base(ev), 'time_to_first').value, '6 min');
});

test("Someone who opened My Plan today and hasn't logged yet isn't counted until their day is over", () => {
  const ev: UsageEvent[] = [{ t: now - H, u: 'c', a: 'open' }];
  assert.equal(get(base(ev), 'first_day').ok, null);
});

test('Still to log counts only past days, not baskets or skipped', () => {
  const slots = [
    { userId: 'r1', date: '2026-11-17', status: 'done', how: 'in_person' },
    { userId: 'r1', date: '2026-11-17', status: 'planned', how: 'in_person' },
    { userId: 'r1', date: '2026-11-17', status: 'skipped', how: 'in_person' },
    { userId: 'r1', status: 'basket', how: 'in_person' },
    { userId: 'r1', date: '2026-11-18', status: 'planned', how: 'in_person' }
  ];
  const m = get(base([], { slots }), 'still_to_log');
  assert.equal(m.value, '50%');
  assert.equal(m.ok, false);
});

test('Abandoned adds and Back pressed twice', () => {
  const ev: UsageEvent[] = [
    ...Array.from({ length: 10 }, (_, i) => ({ t: now - i * H, u: 'a', a: 'add_start' })),
    ...Array.from({ length: 9 }, (_, i) => ({ t: now - i * H, u: 'a', a: 'add_done' })),
    { t: now - H, u: 'a', a: 'add_end', s: 'back2' }
  ];
  assert.equal(get(base(ev), 'abandoned').value, '10%');
  assert.equal(get(base(ev), 'abandoned').ok, true);
  assert.equal(get(base(ev), 'back').value, '10%');
  assert.equal(get(base(ev), 'back').ok, false);
});

test('Help rate needs 10 uses of a feature, and names the worst one', () => {
  const ev: UsageEvent[] = [
    ...Array.from({ length: 20 }, () => ({ t: now - H, u: 'a', a: 'use', s: 'outcome' })),
    { t: now - H, u: 'a', a: 'help_open', s: 'outcome' },
    ...Array.from({ length: 3 }, () => ({ t: now - H, u: 'a', a: 'use', s: 'add' })),
    { t: now - H, u: 'a', a: 'help_open', s: 'add' }
  ];
  const m = get(base(ev), 'help_rate');
  assert.equal(m.value, 'Visit form: 5.0');
  assert.equal(m.ok, false);
});

test('Events older than four weeks are ignored; no data says so', () => {
  const ev: UsageEvent[] = Array.from({ length: 10 }, () => ({ t: now - 40 * D, u: 'a', a: 'add_start' }));
  assert.equal(get(base(ev), 'abandoned').value, 'Not enough data yet');
  assert.equal(get(base(ev), 'abandoned').ok, null);
});

test('Weekly plan by Monday 9 AM uses when items were made', () => {
  const slots = [
    { userId: 'r1', date: '2026-11-18', status: 'planned', how: 'in_person', createdAt: '2026-11-15T20:00:00Z' },
    { userId: 'r2', date: '2026-11-18', status: 'planned', how: 'in_person', createdAt: '2026-11-17T10:00:00Z' }
  ];
  const m = get(base([], { slots }), 'weekly');
  assert.equal(m.value, '50%');
});

test('Manager views: reps looked at in the last week', () => {
  const ev: UsageEvent[] = [{ t: now - D, u: 'm', a: 'manager_view', s: 'r1' }];
  assert.equal(get(base(ev, { repIds: ['r1', 'r2'] }), 'manager_views').value, '1 of 2');
});
