// Help layers in My Plan (readiness review, section 6): one-time hints, tappable
// words, help articles, and the smart "?" that answers from the articles and
// what's on screen. Help explains and offers buttons that already exist; it
// never changes the plan by itself.

import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, CircleHelp, Lightbulb, MessageCircleQuestion, RotateCcw, Search, X } from 'lucide-react';
import { ARTICLE_BY_ID, ARTICLES, ArticleId, GLOSSARY, glossaryFor, HINTS, HintId } from '../help/articles';
import { askHelp, HelpAction, HelpAnswer, HelpContext } from '../engine/smartHelp';
import { computeMeasures } from '../engine/measures';
import { logUsage, readUnanswered, readUsage, recordUnanswered } from '../data/usage';
import { useMyPlanState } from '../data/store';
import { addDays, formatDayShort, nextWeekday, parseISODate, startOfWeek } from '../engine/time';
import { instantAt } from '../engine/timezones';
import { isMessage } from '../engine/tasks';
import { Button, Card, Sheet } from './primitives';
import { useMyPlan } from './context';

const MANAGER_ROLES = ['manager', 'team_lead', 'owner', 'executive', 'admin'];

/** "**bold** words" → bold spans. Help text only; never user content. */
export const Rich: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
      part.startsWith('**') ? (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    )}
  </>
);

// ---------- One-time hints ----------

/** Asks for a hint when its moment comes; true while it's the one on screen. */
export function useHint(id: HintId, due: boolean): boolean {
  const { hints } = useMyPlan();
  useEffect(() => {
    if (due) hints.claim(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due, id, hints.visit]);
  return due && hints.active === id;
}

/** A hint card next to the thing it's about, with Got it. */
export const Hint: React.FC<{ id: HintId; due: boolean; className?: string }> = ({ id, due, className = '' }) => {
  const on = useHint(id, due);
  return on ? <HintCard id={id} className={className} /> : null;
};

/** The hint itself, for places that already asked with useHint. */
export const HintCard: React.FC<{ id: HintId; className?: string }> = ({ id, className = '' }) => {
  const { hints } = useMyPlan();
  return (
    <div role="note" className={`flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-[15px] text-blue-950 ${className}`}>
      <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" aria-hidden />
      <span className="min-w-0 flex-1">
        <Rich text={HINTS[id]} />
      </span>
      <button
        type="button"
        onClick={() => hints.close(id, false)}
        className="-my-1.5 inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-3 text-[15px] font-semibold text-blue-800 hover:bg-blue-100"
      >
        Got it
      </button>
    </div>
  );
};

/** Doing what a hint pointed at counts as following it. */
export function useFollowHint() {
  const { hints } = useMyPlan();
  return (id: HintId) => {
    if (hints.active === id) hints.close(id, true);
  };
}

// ---------- Words with a one-line explanation ----------

/** A sales word with a dotted underline; tapping shows its meaning just below. Not a pop-up. */
export const Term: React.FC<{ word: string; children?: React.ReactNode; className?: string }> = ({ word, children, className = '' }) => {
  const entry = glossaryFor(word);
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!entry) return <>{children ?? word}</>;
  return (
    <span className={`inline ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={e => {
          e.stopPropagation();
          setOpen(o => !o);
        }}
        data-term=""
        className="cursor-help underline decoration-dotted decoration-2 underline-offset-4"
      >
        {children ?? word}
      </button>
      {open && (
        <span id={id} role="note" className="mt-1 block rounded-lg bg-slate-100 px-2.5 py-1.5 text-[14px] font-normal normal-case tracking-normal text-slate-700">
          {entry.text}
        </span>
      )}
    </span>
  );
};

/** Plain text with its sales words made tappable (only where the text isn't already inside a button). */
const TERM_WORDS = ['Manager Assist meeting', 'Record product interest', 'Prospect pool', 'Keyfetch', 'rooftops', 'Rooftops', 'Radar'];
export const TermText: React.FC<{ text: string }> = ({ text }) => {
  const hit = TERM_WORDS.map(w => ({ w, i: text.indexOf(w) }))
    .filter(x => x.i >= 0)
    .sort((a, b) => a.i - b.i)[0];
  if (!hit) return <>{text}</>;
  return (
    <>
      {text.slice(0, hit.i)}
      <Term word={hit.w} />
      {text.slice(hit.i + hit.w.length)}
    </>
  );
};

// ---------- Smart help ----------

function useHelpContext(topic?: ArticleId): HelpContext {
  const ctx = useMyPlan();
  const day = ctx.daySlots(ctx.today);
  const lay = ctx.layout(ctx.today);
  return {
    items: day
      .filter(s => s.status === 'planned' || s.status === 'in_progress')
      .map(s => ({
        slotId: s.id,
        name: s.target.name,
        kind: s.target.kind === 'block' ? 'block' : isMessage(s.how) ? 'message' : s.how === 'in_person' ? 'visit' : 'call',
        toLog: (lay.timings[s.id]?.end ?? 24 * 60) <= ctx.nowMin
      })),
    warnings: lay.warnings.filter(w => w.slotId).map(w => ({ slotId: w.slotId!, message: w.message })),
    isManager: MANAGER_ROLES.includes(ctx.user.role),
    topic,
    yesterday: addDays(ctx.today, -1),
    nextWorkday: formatDayShort(nextWeekday(ctx.today))
  };
}

function useRunAction() {
  const ctx = useMyPlan();
  return (a: HelpAction) => {
    logUsage('help_action', a.kind);
    switch (a.kind) {
      case 'move':
        return ctx.openSheet({ kind: 'move', slotId: a.slotId });
      case 'log':
        return ctx.openSheet({ kind: 'outcome', slotId: a.slotId });
      case 'replan':
        return ctx.openSheet({ kind: 'replan', date: ctx.today });
      case 'openDay':
        ctx.closeSheet();
        ctx.setView('day');
        return ctx.setDate(a.date);
      case 'settings':
        return ctx.openSheet({ kind: 'settings' });
      case 'logpick':
        return ctx.openSheet({ kind: 'logpick' });
      case 'add':
        return ctx.openSheet({ kind: 'addchoose', date: ctx.date });
      case 'todo':
        return ctx.openSheet({ kind: 'todo' });
      case 'basket':
        return ctx.openSheet({ kind: 'basket' });
      case 'week':
        ctx.closeSheet();
        return ctx.setView('week');
    }
  };
}

/** "Ask a question" box with its answer. */
export const AskBox: React.FC<{ topic?: ArticleId; onOpenArticle: (id: ArticleId) => void; autoFocus?: boolean }> = ({ topic, onOpenArticle, autoFocus }) => {
  const helpCtx = useHelpContext(topic);
  const run = useRunAction();
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState<HelpAnswer | null>(null);
  const [asked, setAsked] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) input.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  const ask = () => {
    const text = q.trim();
    if (!text) {
      input.current?.focus();
      return;
    }
    const a = askHelp(text, helpCtx);
    logUsage('help_ask', a.kind);
    if (a.kind === 'unsure') recordUnanswered(text);
    setAsked(text);
    setAnswer(a);
  };
  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={e => {
          e.preventDefault();
          ask();
        }}
      >
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Ask a question</span>
          <MessageCircleQuestion className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            ref={input}
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-[16px]"
            placeholder="Ask in your own words"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
        </label>
        <Button variant="primary" type="submit">
          Ask
        </Button>
      </form>
      {answer && (
        <div aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-1 text-[13px] font-medium text-slate-500">“{asked}”</div>
          {answer.kind === 'answer' ? (
            <>
              <p className="text-[16px] text-slate-900">{answer.text}</p>
              {(answer.actions.length > 0 || answer.articleId) && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {answer.actions.map(a => (
                    <Button key={`${a.kind}${'slotId' in a ? a.slotId : ''}`} variant="secondary" onClick={() => run(a)}>
                      {a.label}
                    </Button>
                  ))}
                  {answer.articleId && (
                    <Button variant="ghost" onClick={() => onOpenArticle(answer.articleId!)}>
                      More on this
                    </Button>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <p className="text-[16px] text-slate-900">I'm not sure. These might help:</p>
              <ul className="mt-1">
                {answer.articles.map(id => (
                  <li key={id}>
                    <button type="button" onClick={() => onOpenArticle(id)} className="inline-flex min-h-[44px] items-center text-left text-[16px] font-semibold text-blue-700 underline">
                      {ARTICLE_BY_ID[id].title}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-[13px] text-slate-500">We've noted the question so we can make this clearer.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
};

const ArticleBody: React.FC<{ id: ArticleId }> = ({ id }) => {
  const a = ARTICLE_BY_ID[id];
  return (
    <div className="space-y-1.5 text-[16px] leading-relaxed text-slate-700">
      {a.lines.map(l => (
        <p key={l}>
          <Rich text={l} />
        </p>
      ))}
      {id === 'words' && (
        <dl className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {GLOSSARY.map(g => (
            <div key={g.word} className="px-3 py-2">
              <dt className="font-semibold text-slate-900">{g.word}</dt>
              <dd className="text-[15px] text-slate-600">{g.text}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
};

/** The "?" inside a form: the article for this screen, and the ask box. Opens in place, so nothing typed is lost. */
export const HelpPanel: React.FC<{ topic: ArticleId; onClose: () => void }> = ({ topic, onClose }) => {
  const [id, setId] = useState<ArticleId>(topic);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    logUsage('help_open', FEATURE_OF[topic] ?? topic);
    box.current?.scrollIntoView({ block: 'start' });
    box.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={box} tabIndex={-1} className="mb-5 space-y-3 rounded-2xl border border-blue-200 bg-white p-4 outline-none" role="region" aria-label="Help">
      <div className="flex items-start gap-2">
        <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" aria-hidden />
        <div className="min-w-0 flex-1 text-[17px] font-bold text-slate-900">{ARTICLE_BY_ID[id].title}</div>
        <button type="button" aria-label="Close help" onClick={onClose} className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
          <X className="h-5 w-5" />
        </button>
      </div>
      <ArticleBody id={id} />
      <AskBox topic={topic} onOpenArticle={setId} />
    </div>
  );
};

/** Which feature a form's help belongs to, for the help-per-100-uses measure. */
const FEATURE_OF: Partial<Record<ArticleId, string>> = { logging: 'outcome', adding: 'add', late: 'move', unplanned: 'logpick', todos: 'todo', basket: 'basket', day: 'day' };

/** ⋯ → Help: ask, browse the articles, replay the tour, bring the tips back. */
export const HelpSheet: React.FC<{ topic?: ArticleId; onClose: () => void }> = ({ topic, onClose }) => {
  const ctx = useMyPlan();
  const isManager = MANAGER_ROLES.includes(ctx.user.role);
  const [open, setOpen] = useState<ArticleId | null>(topic ?? null);
  const [tipsBack, setTipsBack] = useState(false);
  useEffect(() => {
    logUsage('help_open', ctx.view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const openArticle = (id: ArticleId) => {
    setOpen(id);
    setTimeout(() => document.getElementById(`help-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 0);
  };
  return (
    <Sheet title="Help" onClose={onClose} closeOnOutside>
      <div className="space-y-5">
        <Card className="space-y-2 p-4">
          <div className="flex items-center gap-2 text-[17px] font-bold text-slate-900">
            <Search className="h-5 w-5 text-blue-700" aria-hidden /> Ask a question
          </div>
          <p className="text-[14px] text-slate-600">For example: “How do I move Blackstone to tomorrow?” or “What's HOT?”</p>
          <AskBox onOpenArticle={openArticle} autoFocus={!topic} />
        </Card>

        <div>
          <h3 className="mb-2 text-[16px] font-bold text-slate-900">How to…</h3>
          <Card className="divide-y divide-slate-100">
            {ARTICLES.filter(a => !a.managersOnly || isManager).map(a => {
              const on = open === a.id;
              return (
                <div key={a.id} id={`help-${a.id}`} className="scroll-mt-4">
                  <button
                    type="button"
                    aria-expanded={on}
                    onClick={() => setOpen(on ? null : a.id)}
                    className="flex min-h-[52px] w-full items-center gap-2 px-4 text-left text-[16px] font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    <span className="flex-1">{a.title}</span>
                    {on ? <ChevronUp className="h-5 w-5 text-slate-500" /> : <ChevronDown className="h-5 w-5 text-slate-500" />}
                  </button>
                  {on && (
                    <div className="px-4 pb-4">
                      <ArticleBody id={a.id} />
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
        </div>

        {!ctx.readOnly && (
          <Card className="space-y-2 p-4">
            <div className="text-[17px] font-bold text-slate-900">Show me again</div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => ctx.openSheet({ kind: 'walkthrough' })}>
                Take the 1-minute tour
              </Button>
              <Button
                variant="secondary"
                icon={<RotateCcw className="h-5 w-5" />}
                onClick={() => {
                  ctx.hints.reset();
                  setTipsBack(true);
                }}
              >
                Show the tips again
              </Button>
            </div>
            {tipsBack && <p role="status" className="text-[15px] text-emerald-800">Done. Tips will show again, one at a time, as you use My Plan.</p>}
          </Card>
        )}

        <p className="text-[14px] text-slate-500">
          My Plan keeps a private usage log: which button, which screen and when. Never what you write. It shows us which screens need to be clearer.
        </p>
      </div>
    </Sheet>
  );
};

// ---------- Launch measures (managers and owners) ----------

export const UsageMeasures: React.FC = () => {
  const ctx = useMyPlan();
  const state = useMyPlanState();
  const [showQs, setShowQs] = useState(false);
  const zone = ctx.repZone;
  const dayOf = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { timeZone: zone });
  const measures = computeMeasures({
    events: readUsage(),
    slots: state.slots,
    now: Date.now(),
    today: ctx.today,
    dayOf,
    mondayOf: d => startOfWeek(d),
    nineAm: d => instantAt(d, 9 * 60, zone).getTime(),
    repIds: ctx.users.filter(u => u.role === 'veteran_rep' || u.role === 'new_rep').map(u => u.id)
  });
  const qs = readUnanswered().slice(-20).reverse();
  return (
    <Card className="space-y-3 p-4">
      <div className="text-[17px] font-bold text-slate-900">How My Plan is being used</div>
      <p className="-mt-2 text-[14px] text-slate-600">Last 4 weeks, counted on this device until the shared database is set up.</p>
      <ul className="divide-y divide-slate-100">
        {measures.map(m => (
          <li key={m.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2">
            <span className="min-w-[12rem] flex-1 text-[15px] text-slate-800">{m.label}</span>
            <span className={`text-[15px] font-semibold ${m.ok === true ? 'text-emerald-800' : m.ok === false ? 'text-amber-800' : 'text-slate-600'}`}>
              {m.value}
              {m.ok === true ? ' ✓' : m.ok === false ? ' · below target' : ''}
            </span>
            <span className="w-full text-[13px] text-slate-500">Target: {m.target}</span>
          </li>
        ))}
      </ul>
      {qs.length > 0 && (
        <div>
          <button type="button" aria-expanded={showQs} onClick={() => setShowQs(s => !s)} className="inline-flex min-h-[44px] items-center gap-1 text-[15px] font-semibold text-blue-700 underline">
            {showQs ? 'Hide' : 'Show'} questions help couldn't answer ({qs.length})
          </button>
          {showQs && (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[15px] text-slate-700">
              {qs.map(x => (
                <li key={x.t}>
                  “{x.q}” <span className="text-slate-500">· {parseISODate(dayOf(x.t)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
};
