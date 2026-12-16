// Smart help (the "?"): answers a question in everyday words from the help
// articles and what's on screen. Code works it out; nothing here changes the
// plan. Answers may offer a button that already exists elsewhere in My Plan.

import { ARTICLES, ArticleId, GLOSSARY, GlossaryEntry } from '../help/articles';

export interface HelpItem {
  slotId: string;
  name: string;
  /** visit, call (phone or Google Meet), message, or block (meeting, personal time). */
  kind: 'visit' | 'call' | 'message' | 'block';
  /** Its time has passed and it isn't logged yet. */
  toLog: boolean;
}

export interface HelpContext {
  /** Today's items on screen. */
  items: HelpItem[];
  /** Today's yellow notes, by stop. */
  warnings: { slotId: string; message: string }[];
  isManager: boolean;
  /** Where the "?" was tapped, to break ties ("logging" in the visit form). */
  topic?: ArticleId;
  yesterday: string;
  /** How the next working day reads on the Can't make it? button ("Thu, Nov 19"). */
  nextWorkday?: string;
}

export type HelpAction =
  | { kind: 'move'; slotId: string; label: string }
  | { kind: 'log'; slotId: string; label: string }
  | { kind: 'replan'; label: string }
  | { kind: 'openDay'; date: string; label: string }
  | { kind: 'settings'; label: string }
  | { kind: 'logpick'; label: string }
  | { kind: 'add'; label: string }
  | { kind: 'todo'; label: string }
  | { kind: 'basket'; label: string }
  | { kind: 'week'; label: string };

export type HelpAnswer =
  | { kind: 'answer'; text: string; actions: HelpAction[]; articleId?: ArticleId }
  | { kind: 'unsure'; articles: ArticleId[] };

const norm = (s: string) =>
  ` ${s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9&' -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
const hasWord = (q: string, re: RegExp) => re.test(q);

// Words in dealership names that don't pick one out on their own.
const GENERIC = new Set([
  'of', 'the', 'and', 'motors', 'motor', 'auto', 'autos', 'group', 'dealership', 'cars', 'sales', 'north', 'south', 'east', 'west',
  'ford', 'honda', 'toyota', 'chevrolet', 'chevy', 'nissan', 'hyundai', 'kia', 'subaru', 'bmw', 'lexus', 'jeep', 'ram', 'dodge',
  'chrysler', 'gmc', 'buick', 'cadillac', 'mazda', 'volkswagen', 'vw', 'audi', 'mercedes', 'acura', 'infiniti', 'volvo', 'mitsubishi', 'genesis', 'lincoln'
]);

/** The stop the question is about: a distinctive word of its name, or its whole name. */
export function itemMentioned(question: string, items: HelpItem[]): HelpItem | undefined {
  const q = norm(question);
  const scored = items
    .map(it => {
      const name = norm(it.name).trim();
      if (q.includes(` ${name} `)) return { it, score: 100 };
      const words = name.split(' ').filter(w => w.length >= 3 && !GENERIC.has(w));
      const hits = words.filter(w => q.includes(` ${w} `) || q.includes(` ${w}'s `)).length;
      return { it, score: hits };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return undefined;
  // Two stops equally likely: don't guess.
  if (scored[1] && scored[1].score === scored[0].score && scored[0].score < 100) return undefined;
  return scored[0].it;
}

const WHAT_IS = /\b(what'?s|what is|what are|what does|whats|meaning of|mean|means|define)\b/;

function glossaryMentioned(question: string): GlossaryEntry | undefined {
  const q = norm(question);
  // Longest alias first, so "manager assist" beats "assist".
  const all = GLOSSARY.flatMap(g => [g.word.toLowerCase(), ...g.aliases].map(a => ({ g, a }))).sort((x, y) => y.a.length - x.a.length);
  return all.find(({ a }) => q.includes(` ${a} `))?.g;
}

/** Article relevance: whole phrases count 3, single words 1. */
export function rankArticles(question: string, ctx: Pick<HelpContext, 'isManager' | 'topic'>): { id: ArticleId; score: number }[] {
  const q = norm(question);
  const words = new Set(q.trim().split(' '));
  return ARTICLES.filter(a => !a.managersOnly || ctx.isManager)
    .map(a => {
      let score = 0;
      for (const k of a.keywords) {
        if (k.includes(' ')) score += q.includes(` ${k} `) ? 3 : 0;
        else score += words.has(k) ? 1 : 0;
      }
      if (ctx.topic === a.id && score > 0) score += 1;
      return { id: a.id, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function askHelp(question: string, ctx: HelpContext): HelpAnswer {
  const q = norm(question);
  if (!q.trim()) return { kind: 'unsure', articles: defaultArticles(ctx) };
  const item = itemMentioned(question, ctx.items);

  // "What's HOT?" — the glossary, before anything else.
  const term = glossaryMentioned(question);
  if (term && (hasWord(q, WHAT_IS) || q.trim().split(' ').length <= 3)) {
    return { kind: 'answer', text: `${term.word}: ${term.text}`, actions: [], articleId: 'words' };
  }

  // About one stop on today's plan.
  if (item) {
    const warning = ctx.warnings.find(w => w.slotId === item.slotId);
    if (warning && hasWord(q, /\b(why|reach|late|warning|yellow|tight|won'?t|can'?t get|cut-?off|outside)\b/)) {
      return {
        kind: 'answer',
        text: warning.message,
        actions: [{ kind: 'replan', label: 'Re-plan the rest of my day' }, { kind: 'move', slotId: item.slotId, label: "Open Can't make it?" }],
        articleId: 'late'
      };
    }
    if (hasWord(q, /\b(call|phone|ring)\b/) && hasWord(q, /\b(instead|turn|make it|change|switch|into)\b/) && item.kind === 'visit') {
      return {
        kind: 'answer',
        text: `Tap Can't make it? on ${item.name}, then Turn it into a phone call.`,
        actions: [{ kind: 'move', slotId: item.slotId, label: "Open Can't make it?" }],
        articleId: 'late'
      };
    }
    if (hasWord(q, /\b(move|tomorrow|another day|reschedul\w*|cancel\w*|can'?t make|cant make|push|postpone|skip|later|monday|tuesday|wednesday|thursday|friday)\b/)) {
      const tomorrow = /\btomorrow\b/.test(q);
      return {
        kind: 'answer',
        text: `Tap Can't make it? on ${item.name}, then ${tomorrow ? `Move to ${ctx.nextWorkday ?? 'the next working day'}` : 'pick what suits: later today, another day, a phone call, your basket, or skip it'}.`,
        actions: [{ kind: 'move', slotId: item.slotId, label: "Open Can't make it?" }],
        articleId: 'late'
      };
    }
    if (hasWord(q, /\b(log|logged|record|how did it go|done|finished|went|result)\b/)) {
      return {
        kind: 'answer',
        text: item.kind === 'message' ? `Tap Mark as sent on ${item.name}.` : `Tap How did it go? on ${item.name}.`,
        actions: [{ kind: 'log', slotId: item.slotId, label: item.kind === 'message' ? `Mark ${item.name} as sent` : `Log ${item.name}` }],
        articleId: 'logging'
      };
    }
  }

  // Forgot to log an earlier day.
  if (hasWord(q, /\b(forgot|forget|missed|didn'?t log|yesterday)\b/) && hasWord(q, /\b(log|logging|yesterday|record)\b/)) {
    return {
      kind: 'answer',
      text: 'Go to yesterday (‹ next to the date) and tap How did it go? on the visit.',
      actions: [{ kind: 'openDay', date: ctx.yesterday, label: 'Open yesterday' }],
      articleId: 'logging'
    };
  }

  // The weekly reminder.
  if (hasWord(q, /\b(reminder|remind|sunday|notification)\b/) && hasWord(q, /\b(stop|off|turn|change|disable|no|time|day|move)\b/)) {
    return {
      kind: 'answer',
      text: '⋯ → My Plan settings → Weekly planning reminder. Untick it to stop it, or change the day and time.',
      actions: [{ kind: 'settings', label: 'Open settings' }],
      articleId: 'basket'
    };
  }

  // Running late, in general.
  if (hasWord(q, /\b(late|behind|traffic|delayed|stuck)\b/)) {
    return {
      kind: 'answer',
      text: 'Tap Re-plan the rest of my day. It shows your stops from where you are now; booked times stay put. Tap Apply these times if it looks right.',
      actions: [{ kind: 'replan', label: 'Re-plan the rest of my day' }],
      articleId: 'late'
    };
  }

  // Logging a visit that wasn't on the plan.
  if (hasWord(q, /\b(unplanned|not planned|not on my plan|popped|drop(ped)? in|walk(ed)? in|wasn'?t (on|planned))\b/)) {
    return {
      kind: 'answer',
      text: "Tap Log a visit or call at the top of your day, then pick the dealership you're at.",
      actions: [{ kind: 'logpick', label: 'Log a visit or call' }],
      articleId: 'unplanned'
    };
  }

  // Otherwise, the best article if it's a clear match.
  const ranked = rankArticles(question, ctx);
  const best = ranked[0];
  if (best && best.score >= 3 && (!ranked[1] || best.score >= ranked[1].score + 2)) {
    const a = ARTICLES.find(x => x.id === best.id)!;
    return { kind: 'answer', text: a.lines.slice(0, 2).join(' ').replace(/\*\*/g, ''), actions: articleActions(best.id), articleId: best.id };
  }
  const ids = ranked.slice(0, 3).map(r => r.id);
  return { kind: 'unsure', articles: ids.length ? ids : defaultArticles(ctx) };
}

function articleActions(id: ArticleId): HelpAction[] {
  switch (id) {
    case 'adding':
      return [{ kind: 'add', label: 'Add to my plan' }];
    case 'unplanned':
      return [{ kind: 'logpick', label: 'Log a visit or call' }];
    case 'todos':
      return [{ kind: 'todo', label: 'Open To do' }];
    case 'basket':
      return [{ kind: 'basket', label: 'Open Basket' }];
    case 'late':
      return [{ kind: 'replan', label: 'Re-plan the rest of my day' }];
    default:
      return [];
  }
}

function defaultArticles(ctx: Pick<HelpContext, 'topic'>): ArticleId[] {
  const base: ArticleId[] = ['day', 'logging', 'late'];
  return ctx.topic && !base.includes(ctx.topic) ? [ctx.topic, 'day', 'logging'] : base;
}
