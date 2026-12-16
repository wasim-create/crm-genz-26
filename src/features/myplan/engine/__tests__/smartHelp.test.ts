import { test } from 'node:test';
import assert from 'node:assert/strict';
import { askHelp, HelpContext, itemMentioned, rankArticles } from '../smartHelp';
import { ARTICLES, GLOSSARY } from '../../help/articles';

const ctx: HelpContext = {
  items: [
    { slotId: 'a', name: 'Blackstone Valley Subaru', kind: 'visit', toLog: false },
    { slotId: 'b', name: 'Trinity Ford', kind: 'visit', toLog: false },
    { slotId: 'c', name: 'Commonwealth Ford of Quincy', kind: 'visit', toLog: true },
    { slotId: 'd', name: 'Commonwealth Kia of Peabody', kind: 'visit', toLog: false },
    { slotId: 'e', name: 'Route 1 Nissan', kind: 'message', toLog: true }
  ],
  warnings: [{ slotId: 'b', message: 'Your stop before it runs until 12:40 PM, and the drive takes 55 min.' }],
  isManager: false,
  yesterday: '2026-11-17',
  nextWorkday: 'Thu, Nov 19'
};

test('Moving a named stop to tomorrow offers its Can\'t make it?', () => {
  const r = askHelp('How do I move Blackstone to tomorrow?', ctx);
  assert.equal(r.kind, 'answer');
  if (r.kind !== 'answer') return;
  assert.match(r.text, /Can't make it\? on Blackstone Valley Subaru/);
  assert.deepEqual(r.actions[0], { kind: 'move', slotId: 'a', label: "Open Can't make it?" });
  assert.match(r.text, /then Move to Thu, Nov 19\.$/);
});

test("Why a stop can't be reached gives the engine's own reason and offers Re-plan", () => {
  const r = askHelp("Why does it say I can't reach Trinity Ford?", ctx);
  assert.equal(r.kind, 'answer');
  if (r.kind !== 'answer') return;
  assert.equal(r.text, ctx.warnings[0].message);
  assert.equal(r.actions[0].kind, 'replan');
});

test('Glossary words are explained in one line', () => {
  const r = askHelp("What's HOT?", ctx);
  assert.deepEqual(r.kind === 'answer' && r.text, `HOT: ${GLOSSARY[0].text}`);
  const k = askHelp('what does keyfetch mean', ctx);
  assert.equal(k.kind === 'answer' && k.text.startsWith('Keyfetch:'), true);
});

test('Forgot to log yesterday opens yesterday', () => {
  const r = askHelp("I forgot to log yesterday's visit", ctx);
  assert.equal(r.kind === 'answer' && r.actions[0].kind, 'openDay');
  assert.equal(r.kind === 'answer' && r.actions[0].kind === 'openDay' && r.actions[0].date, '2026-11-17');
});

test('Stopping the Sunday reminder points to settings', () => {
  const r = askHelp('How do I stop the Sunday reminder?', ctx);
  assert.equal(r.kind === 'answer' && r.actions[0].kind, 'settings');
});

test('Turning a visit into a call', () => {
  const r = askHelp('Can I make Peabody a phone call instead?', ctx);
  assert.equal(r.kind === 'answer' && r.actions[0].kind === 'move' && r.actions[0].slotId, 'd');
});

test('Words shared by two stops ("Commonwealth") pick neither; a brand alone picks nothing', () => {
  assert.equal(itemMentioned('move commonwealth to tomorrow', ctx.items), undefined);
  assert.equal(itemMentioned('the Ford visit', ctx.items), undefined);
  assert.equal(itemMentioned('quincy', ctx.items)?.slotId, 'c');
});

test('Logging a message stop says Mark as sent', () => {
  const r = askHelp('log Route 1 Nissan', ctx);
  assert.equal(r.kind === 'answer' && r.text, 'Tap Mark as sent on Route 1 Nissan.');
});

test('A clear general question gets its article; a vague one gets up to three articles', () => {
  const r = askHelp('how do I work with no signal offline', ctx);
  assert.equal(r.kind === 'answer' && r.articleId, 'offline');
  const v = askHelp('banana', ctx);
  assert.equal(v.kind, 'unsure');
  assert.ok(v.kind === 'unsure' && v.articles.length > 0 && v.articles.length <= 3);
});

test("Manager help is only offered to managers", () => {
  assert.ok(!rankArticles('suggest a priority to my rep', { isManager: false }).some(r => r.id === 'managers'));
  assert.equal(rankArticles('suggest a priority to my rep', { isManager: true })[0].id, 'managers');
});

test('Every article is 2–6 lines and has keywords', () => {
  assert.equal(ARTICLES.length, 14);
  for (const a of ARTICLES) {
    assert.ok(a.lines.length >= 2 && a.lines.length <= 6, a.id);
    assert.ok(a.keywords.length >= 3, a.id);
  }
});
