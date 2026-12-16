// Private usage log for the launch measures (readiness review, section 7).
// Records only which button or step, on which screen, and when. Never the
// contents of notes, messages or to-dos. Kept on this device until the shared
// database exists; never sent anywhere else.

export interface UsageEvent {
  /** When (ms since epoch). */
  t: number;
  /** Whose My Plan. */
  u: string;
  /** What happened: a short fixed name such as "add_start" or "help_open". */
  a: string;
  /** Where, or which kind: a fixed screen or feature name, or another person's id for manager views. */
  s?: string;
}

const KEY = 'apexdrive_usage_v1';
const QKEY = 'apexdrive_help_questions_v1';
const MAX = 5000;

let currentUser = '';
export const setUsageUser = (id: string) => {
  currentUser = id;
};

export function readUsage(): UsageEvent[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as UsageEvent[]) : [];
  } catch {
    return [];
  }
}

export function logUsage(a: string, s?: string) {
  if (!currentUser) return;
  try {
    const list = readUsage();
    list.push(s ? { t: Date.now(), u: currentUser, a, s } : { t: Date.now(), u: currentUser, a });
    localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch {
    /* storage full or blocked: the log is best-effort */
  }
}

/** Questions smart help couldn't answer, so the screens or the help can be improved. */
export function recordUnanswered(question: string) {
  logUsage('help_unanswered');
  try {
    const raw = localStorage.getItem(QKEY);
    const list: { t: number; q: string }[] = raw ? JSON.parse(raw) : [];
    list.push({ t: Date.now(), q: question.slice(0, 200) });
    localStorage.setItem(QKEY, JSON.stringify(list.slice(-200)));
  } catch {
    /* best-effort */
  }
}

export function readUnanswered(): { t: number; q: string }[] {
  try {
    const raw = localStorage.getItem(QKEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** A short, fixed name for an undoable action, from its message ("Moved …" → "moved"). */
export const undoKey = (message: string) => (message.match(/^[A-Za-z]+(?: (?:in|off|back|out))?/)?.[0] ?? 'other').toLowerCase();

// Back presses within one add (Add, the chooser, or a new meeting/time block).
let addBacks = 0;
export const noteAddBack = () => {
  addBacks += 1;
};
export const noteAddEnd = () => {
  logUsage('add_end', addBacks >= 2 ? 'back2' : undefined);
  addBacks = 0;
};
