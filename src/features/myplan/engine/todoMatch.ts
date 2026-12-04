// Which open to-dos for a dealership look done by the visit being logged.
// Code calculates: a to-do matches when one of its telling words (a product,
// a document, a person) also appears in what the rep did or wrote. The rep
// sees each match with its reason and can untick it before saving.

const COMMON = new Set([
  'the', 'and', 'for', 'with', 'from', 'about', 'their', 'them', 'they', 'our', 'your', 'this', 'that',
  'send', 'sent', 'call', 'email', 'text', 'visit', 'follow', 'up', 'check', 'get', 'ask', 'see', 'book',
  'place', 'order', 'new', 'next', 'week', 'today', 'tomorrow', 'back', 'over', 'again', 'more', 'info',
  'meeting', 'meet', 'talk', 'drop', 'off', 'dealer', 'dealership', 'manager', 'team', 'units', 'unit',
  'day', 'days', 'date', 'time', 'times', 'month'
]);

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3 && !COMMON.has(w) && !/^\d+$/.test(w));

export interface TodoMatch {
  id: string;
  /** The word that matched, as the rep wrote it in the to-do. */
  because: string;
}

/**
 * @param todos open to-dos for this dealership
 * @param did what the visit covered: task labels, product names, the note
 * @param ignore words that say nothing on their own here (the dealership's name)
 */
export function todosDoneByVisit(todos: { id: string; title: string; done?: boolean }[], did: string[], ignore = ''): TodoMatch[] {
  const skip = new Set(words(ignore));
  const seen = new Set(did.flatMap(words).filter(w => !skip.has(w)));
  const out: TodoMatch[] = [];
  for (const t of todos) {
    if (t.done) continue;
    const raw = t.title.split(/\s+/);
    const hit = raw.find(r => {
      const w = words(r)[0];
      return !!w && !skip.has(w) && seen.has(w);
    });
    if (hit) out.push({ id: t.id, because: hit.replace(/[^\w-]/g, '') });
  }
  return out;
}
