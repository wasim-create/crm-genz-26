import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimHint, closeHint, freshVisit } from '../hints';

test('The first hint whose moment comes shows; a second waits', () => {
  let s = freshVisit([]);
  s = claimHint(s, 'H2');
  s = claimHint(s, 'H3');
  assert.equal(s.active, 'H2');
});

test('After Got it, nothing else shows this visit, and that hint never again', () => {
  let s = claimHint(freshVisit([]), 'H2');
  s = closeHint(s, 'H2');
  assert.equal(claimHint(s, 'H3').active, undefined);
  const next = freshVisit(s.seen);
  assert.equal(claimHint(next, 'H2').active, undefined);
  assert.equal(claimHint(next, 'H3').active, 'H3');
});

test('Showing the tips again (empty seen list) brings them all back', () => {
  assert.equal(claimHint(freshVisit([]), 'H2').active, 'H2');
});

test('Closing a hint that is not on screen marks it seen without ending the visit', () => {
  let s = claimHint(freshVisit([]), 'H2');
  s = closeHint(s, 'H7');
  assert.equal(s.active, 'H2');
  assert.equal(s.doneThisVisit, false);
  assert.deepEqual(s.seen, ['H7']);
});
