import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todosDoneByVisit } from '../todoMatch';

const todos = [
  { id: 'vsc', title: 'Send sample VSC terms' },
  { id: 'kf', title: 'Place Keyfetch order — 20 units' },
  { id: 'call', title: 'Call back about the training date' },
  { id: 'old', title: 'Send VSC brochure', done: true }
];

test('A to-do about a product the visit covered is matched, with the word that matched', () => {
  const r = todosDoneByVisit(todos, ['Pitch products', 'VSC'], 'Big Tex Chevrolet');
  assert.deepEqual(r, [{ id: 'vsc', because: 'VSC' }]);
});

test('Words in the note count too', () => {
  const r = todosDoneByVisit(todos, ['Relationship visit', 'Went over the training plan with Mia'], '');
  assert.deepEqual(r.map(m => m.id), ['call']);
});

test('Common words (send, call, order, units) and numbers never match on their own', () => {
  const r = todosDoneByVisit(todos, ['Send them a call, order 20 units'], '');
  assert.deepEqual(r, []);
});

test("The dealership's own name doesn't make every to-do match", () => {
  const r = todosDoneByVisit([{ id: 'x', title: 'Chevrolet floor plan question' }], ['Visit to Big Tex Chevrolet'], 'Big Tex Chevrolet');
  assert.deepEqual(r, []);
});

test('Done to-dos are left alone', () => {
  const r = todosDoneByVisit(todos, ['brochure'], '');
  assert.deepEqual(r, []);
});

test('Time words like "30-day" are not enough; the matched word is the telling one', () => {
  const r = todosDoneByVisit([{ id: 'r', title: 'Kia: 30-day review with the GM' }], ['Went through the 30-day review with Brian'], 'Commonwealth Kia of Peabody');
  assert.deepEqual(r, [{ id: 'r', because: 'review' }]);
  assert.deepEqual(todosDoneByVisit([{ id: 'r', title: '30-day review' }], ['Back in 30 days'], ''), []);
});
