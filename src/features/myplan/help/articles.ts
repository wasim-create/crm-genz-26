// My Plan help: the articles, the glossary and the one-time hints.
// Words follow docs/ui-kit.md ("One name for each thing"). Each article is
// short, says what to tap, and names buttons exactly as they appear.

export type ArticleId =
  | 'day'
  | 'getting-there'
  | 'logging'
  | 'unplanned'
  | 'adding'
  | 'late'
  | 'order'
  | 'messages'
  | 'basket'
  | 'todos'
  | 'offline'
  | 'points'
  | 'words'
  | 'managers';

export interface HelpArticle {
  id: ArticleId;
  title: string;
  /** 3–6 short lines. **Bold** marks a button or a place on screen. */
  lines: string[];
  /** Everyday words people use when they mean this. */
  keywords: string[];
  managersOnly?: boolean;
}

export const ARTICLES: HelpArticle[] = [
  {
    id: 'day',
    title: 'Your day at a glance',
    lines: [
      'The top card says when to **Leave home by**, and when you\'ll be home.',
      '**Next up** is your next stop, with the buttons you need for it.',
      '**Still to log** lists anything whose time has passed. Say how it went, or that it didn\'t happen.',
      'Below that is the whole day in order, with the drive between stops.'
    ],
    keywords: ['today', 'my day', 'leave', 'leave home', 'home around', 'next up', 'still to log', 'timeline', 'where am i', 'what next', 'overview', 'glance', 'good day', 'busy day']
  },
  {
    id: 'getting-there',
    title: 'Getting to a visit',
    lines: [
      'On **Next up**, tap **Start driving** for directions.',
      'Tap **I\'ve arrived** when you get there. That time becomes the visit\'s start.',
      'Need longer? Tap **I need 15 more min**. Everything after it moves later.',
      'When you\'re done, tap **Done — how did it go?**'
    ],
    keywords: ['drive', 'driving', 'directions', 'map', 'arrive', 'arrived', 'check in', 'check-in', 'more time', 'longer', '15 more', 'extend', 'overrun', 'running over']
  },
  {
    id: 'logging',
    title: 'Logging a visit or call',
    lines: [
      'Tap **How did it go?** on the visit (or **Done — how did it go?** after **I\'ve arrived**).',
      'Pick a result for each thing you did, and tick who you spoke with.',
      'Add a note if you like. You can type or tap **Speak**.',
      '**What\'s next with them?** is filled in from your note. Tap **Change** to pick another day, or **Plan later**.',
      'Open to-dos for the dealership are listed; tick any you did. Then tap **Save**.',
      'You can change what you logged for 24 hours.'
    ],
    keywords: ['log', 'logging', 'how did it go', 'result', 'outcome', 'record visit', 'save visit', 'note', 'notes', 'speak', 'voice', 'what\'s next', 'next step', 'follow up', 'follow-up', 'edit log', 'change log', 'correct', 'mistake']
  },
  {
    id: 'unplanned',
    title: 'Logging something you didn\'t plan',
    lines: [
      'Tap **Log a visit or call** at the top of your day.',
      'If your phone knows where you are, the dealership you\'re at is shown first. Otherwise, search for it.',
      'The form says which dealership you\'re logging. Tap **Not this one?** if it\'s wrong.',
      'Not in the list? Tap **Add a new dealership** and carry on logging.'
    ],
    keywords: ['unplanned', 'not planned', 'not on my plan', 'popped in', 'drop in', 'dropped in', 'walk in', 'log a visit or call', 'wrong dealership', 'not this one', 'new dealership', 'add dealership', 'surprise visit']
  },
  {
    id: 'adding',
    title: 'Adding to your plan',
    lines: [
      'Tap **Add** and choose **Dealership work** or **A meeting or time block**.',
      'For a dealership: pick it, check the details we filled in, then choose a day and time.',
      'Meetings, training and personal time (a dentist, a school run) are time blocks.',
      'To-dos live under **To do**. They don\'t take time on your day unless you block time for them.'
    ],
    keywords: ['add', 'new visit', 'plan a visit', 'schedule', 'book', 'meeting', 'time block', 'block time', 'personal', 'appointment', 'dentist', 'training', 'add visit', 'add call', 'add meeting', 'friday', 'afternoon']
  },
  {
    id: 'late',
    title: 'Running late or can\'t make it',
    lines: [
      '**Running late?** Tap **Re-plan the rest of my day**. It shows your stops from where you are now; booked times stay put. Tap **Apply these times** if it looks right.',
      '**Can\'t make a visit?** Tap **Can\'t make it?** on the stop. Move it to later today or another day, turn it into a phone call, put it in your basket, or skip it with a reason.',
      '**Already missed it?** It\'s in **Still to log**. Tap **Didn\'t happen** and choose what to do next.'
    ],
    keywords: ['late', 'running late', 'behind', 'traffic', 'delayed', 'replan', 're-plan', 'cancel', 'cancelled', 'canceled', 'can\'t make', 'cant make', 'reschedule', 'move', 'tomorrow', 'another day', 'phone call instead', 'call instead', 'skip', 'missed', 'didn\'t happen', 'can\'t reach', 'cant reach', 'won\'t make it', 'yellow', 'warning', 'tight']
  },
  {
    id: 'order',
    title: 'Changing the order and times',
    lines: [
      'Tap **▲** or **▼** on a stop to swap it with the one above or below.',
      'Hold **⋮⋮** and drag to fine-tune its time.',
      'Tap **Move** to change the time on the same day, or **Set time** to fix it to a clock time.',
      'Tap the lunch row to change lunch for that day only.'
    ],
    keywords: ['order', 'swap', 'reorder', 'drag', 'earlier', 'later', 'time', 'set time', 'fixed time', 'exact time', 'lunch', 'change lunch', 'move up', 'move down', 'first', 'last']
  },
  {
    id: 'messages',
    title: 'Emails and texts',
    lines: [
      'Planned emails and texts don\'t take time out of 10–4. They go out at the time shown.',
      'Tap **Review & send** (email) or **Send text** to open it ready to send.',
      'Then tap **Mark as sent** so the dealership\'s record is up to date.'
    ],
    keywords: ['email', 'emails', 'text', 'texts', 'sms', 'message', 'messages', 'send', 'sent', 'mark as sent']
  },
  {
    id: 'basket',
    title: 'Your basket and planning your week',
    lines: [
      'Tap **Plan later** on any dealership to keep it in your **Basket** until you pick a day.',
      'Open **Basket** and tap **Put on a day**, or open **Plan my week** and drag it onto a day.',
      'A reminder each week asks you to plan the week ahead. Change it in **My Plan settings**.'
    ],
    keywords: ['basket', 'plan later', 'later', 'put on a day', 'week', 'plan my week', 'weekly', 'next week', 'reminder', 'sunday', 'monday']
  },
  {
    id: 'todos',
    title: 'To-dos and Google Tasks',
    lines: [
      'Tap **To do**, type what needs doing, and pick a due date.',
      'Tick a to-do when it\'s done. To-dos sync with your Google Tasks.',
      'When you log a visit, to-dos the visit took care of are ticked for you. Untick any that still need doing.'
    ],
    keywords: ['to do', 'to-do', 'todo', 'to-dos', 'todos', 'task', 'tasks', 'google tasks', 'tick', 'remind me', 'brochure', 'due']
  },
  {
    id: 'offline',
    title: 'Working with no signal',
    lines: [
      'Everything you log is saved on your phone first.',
      'With no signal, a bar says you\'re offline. Keep working as normal.',
      'It all syncs when you\'re back online. Nothing is lost.'
    ],
    keywords: ['offline', 'no signal', 'signal', 'no internet', 'internet', 'sync', 'syncing', 'lost', 'wifi', 'data']
  },
  {
    id: 'points',
    title: 'Points',
    lines: [
      'Logging visits, calls and results earns points. The amount is shown on each stop.',
      'Visits, calls and Google Meets are suggested between 10 AM and 4 PM, when dealerships are easiest to reach.',
      'See the full list under **Points rules** in the main menu.'
    ],
    keywords: ['points', 'pts', 'score', 'leaderboard', 'earn', '10-4', '10 to 4', 'streak', 'why 10']
  },
  {
    id: 'words',
    title: 'Words we use',
    lines: [
      'Words with a dotted underline can be tapped for a one-line explanation.',
      'The full list is below.'
    ],
    keywords: ['word', 'words', 'mean', 'meaning', 'glossary', 'what is', 'what\'s', 'stands for']
  },
  {
    id: 'managers',
    title: 'For managers',
    lines: [
      'Pick a rep in **Whose plan to view** to see their day, read-only: **Next up**, **Still to log** and the timeline.',
      'Tap **Suggest a priority** to ask them to visit a dealership this week.',
      'Open a logged visit to correct it. Your change and reason are kept with it.'
    ],
    keywords: ['manager', 'rep', 'reps', 'team', 'view rep', 'kelley', 'suggest a priority', 'priority', 'correct', 'whose plan', 'my team'],
    managersOnly: true
  }
];

export const ARTICLE_BY_ID = Object.fromEntries(ARTICLES.map(a => [a.id, a])) as Record<ArticleId, HelpArticle>;

export interface GlossaryEntry {
  word: string;
  /** Other ways the word shows up or is typed. */
  aliases: string[];
  text: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  { word: 'HOT', aliases: ['hot'], text: 'A prospect likely to sign soon; your manager watches these.' },
  {
    word: 'Claimed, In Progress, Negotiation',
    aliases: ['claimed', 'in progress', 'negotiation', 'stage', 'stages'],
    text: 'Stages a prospect moves through, from first contact to agreeing terms.'
  },
  { word: 'Prospect pool', aliases: ['pool', 'prospect pool'], text: 'Dealerships no rep owns yet. Planning one makes it yours.' },
  { word: 'Radar', aliases: ['radar'], text: 'Finds dealerships near you that aren\'t in the system yet.' },
  { word: 'Rooftops', aliases: ['rooftop', 'rooftops'], text: 'The separate dealerships in one dealer group.' },
  { word: 'F&I system', aliases: ['f&i', 'f and i', 'fi system', 'f&i system'], text: 'The finance and insurance software the dealership uses.' },
  { word: 'Keyfetch', aliases: ['keyfetch', 'key fetch', 'keychain', 'keychains', 'tags'], text: 'Our keychains. Each dealership holds a stock, and every contract sold uses one.' },
  { word: 'Trip day', aliases: ['trip day', 'trip'], text: 'A day of visits far from home, grouped together.' },
  { word: 'Manager Assist meeting', aliases: ['assist', 'manager assist'], text: 'Your manager joins you to help close.' },
  { word: 'Record product interest', aliases: ['product interest'], text: 'Note which products they liked, to pitch later.' },
  { word: 'Basket', aliases: ['basket'], text: 'Where dealerships wait until you pick a day for them.' },
  { word: 'Booked', aliases: ['booked'], text: 'A time agreed with the dealer. Re-planning never moves it.' }
];

export const glossaryFor = (word: string): GlossaryEntry | undefined => {
  const w = word.trim().toLowerCase();
  return GLOSSARY.find(g => g.word.toLowerCase() === w || g.aliases.includes(w));
};

/** One-time hints (H1 tour and H9 weekly reminder live elsewhere). Order = priority when two are due. */
export const HINTS = {
  H1: 'New to My Plan? A 1-minute tour shows the basics.',
  H2: 'This is your next stop. Tap **Start driving** for directions, and **I\'ve arrived** when you get there.',
  H3: 'These times have passed. Say how they went: it takes a few seconds and keeps the dealership\'s record and your points up to date.',
  H4: 'Pick how it went. We suggest a next step; change anything before you save.',
  H5: '▲ ▼ swap stops. Hold ⋮⋮ and drag to fine-tune the time.',
  H6: 'Yellow notes are advice. You can keep your plan as it is.',
  H7: 'Saved for later. Put it on a day from **Basket**, or when you plan your week.'
} as const;

export type HintId = keyof typeof HINTS;
export const HINT_ORDER: HintId[] = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7'];
