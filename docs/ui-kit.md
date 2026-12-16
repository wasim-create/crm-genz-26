# ApexDrive look and feel

Every screen uses the same small set of parts so the system feels like one app.
When you (or AI Studio) add or change a screen, use these instead of hand-styling.

## Rules
- **Plain words, sentence case.** "My prospects", not "The Bench (My Active Prospects)". No ALL CAPS, no typewriter font.
- **Readable sizes.** Body text 14–15px, never under 12px.
- **One blue button per screen** for the main action. Everything else is white (secondary) or plain (ghost).
- **Colour means something:** red = needs attention, amber = waiting / warning, green = done / good, violet = manager assist, blue = action.
- **Dates for people:** "Wed, Nov 11 · 11:00 AM", "3 days ago". Never show `2026-11-11`.
- **Every list gets the Toolbar:** search, the 2–4 filters that matter for that list, quick chips for the common questions, a sort, a count and Clear.

## Parts (`src/components/ui/kit.tsx`)
| Part | Use it for |
|---|---|
| `Page` | Wraps a screen (max width, spacing) |
| `PageHeader` | Title, one-line explanation, actions on the right |
| `SectionTitle` | A heading inside a panel, with an optional action on the right |
| `Btn` | Buttons: `primary`, `secondary`, `ghost`, `danger`, `success`, `attention`; sizes `md` / `sm` |
| `Panel` | White rounded card; `interactive` for clickable cards |
| `Badge` | Small coloured label (`tone`: neutral, blue, green, amber, red, violet, teal) |
| `Stat` | A number with a label; pass `onClick` + `active` to make it a filter |
| `Toolbar` | Search, filters (`defaultValue` for non-"all" defaults), chips, sort, count, Clear. Folds behind "Filters" on phones |
| `Switch` | Small segmented control (Board / Table, sections inside a page) |
| `Dialog` | Centred pop-up with title |
| `EmptyState` | "Nothing here" with a hint |
| `useSticky` | `useState` that remembers the value on this device (sorts, views) |

Also:
- `src/components/ui/NextStepPill.tsx` — the green "Next: …" / red "No next step · Plan it" line, and `nextStepSortKey`.
- `src/utils/format.ts` — `formatDay`, `formatDayTime`, `formatStamp`, `formatRelative`, `lastContactText`, `formatMoney`, `plural`, `matches`.
- `src/utils/stages.ts` — stage names and colours (`stageLabel`, `stageTone`, `PIPELINE_STAGES`).

## Logging a visit
There is one way to log a visit, call, Meet, email or text: My Plan's "How did it go?" form.
From anywhere else, call `onLogVisit(dealership)`; it opens that form (today's planned stop if there is one, otherwise an unplanned one).
Don't build a second visit form.

## Light and dark mode

- Choice is Auto (follows the device), Light or Dark. Top-bar menu and Settings → Appearance & data. Saved per device in `apexdrive_theme`; `src/utils/theme.ts` holds the logic.
- Write screens with the normal palette (`bg-white`, `text-slate-700`, `bg-amber-50`). `src/index.css` swaps the palette values in dark mode, so nothing is written twice. Do not hard-code hex colours.
- Colours that must not flip have their own names: `bg-brand`, `bg-danger`, `bg-success` (solid buttons), `text-onaccent` (text on them, never `text-white`), `bg-ink` / `bg-ink-2` (dark toast), `bg-scrim` (dialog backdrop).

## Layers and the Back button

- Nothing navigates away to show a form. The dealership record is a pop-in; My Plan forms (log a visit, add to plan, edit a slot, next step) open on top of whatever screen you are on: a right-hand panel on a computer, full screen on a phone. Closing or saving returns you to where you were (usually the record).
- My Plan is always mounted; `pageVisible` decides whether its page shows. Its forms open from anywhere via `planRequest` in `App.tsx`.
- Every screen change and every overlay adds a browser-history step (`src/utils/backStack.ts`). Back closes the top layer, steps back inside multi-step forms, then returns to the previous screen with its scroll position. New overlays: wrap them in `Dialog`/`FormShell`/`Sheet`, or add `<BackLayer onBack={close} />`.

## My team (who needs help)

- `src/features/team/signals.ts` holds the rules (pure code, tested). One report per rep; the manager's screen and the rep's "Worth a look" card read the same report.
- Status: Needs help if any rule says so or three things need an eye at once; Keep an eye if anything is open; otherwise On track. Acting on a flag (nudge, offer to join, note, check-in, "It's fine") quietens it for a week unless it gets worse.
- Owners and admins change the numbers in Settings → Team rules. Check-ins, notes and handled flags live in `src/features/team/store.ts`.
- Demo: Jason's team has Marcus (gone quiet), Priya (losing at Negotiation, one deal stuck), Ellie (new starter), Kelley (keep an eye) and Kevin (on track). See `REP_SITUATIONS` in `src/data/demo/places.ts`.
- Weekly summary (`src/features/team/summary.ts`, `WeeklySummary.tsx`): opens by itself on the manager's first visit each week, then folds to one line. Compares with a snapshot of statuses taken at the start of the previous week. "Copy" gives plain text for email or chat.

## Logging in the field

- **Log a visit** in My Plan (button on a computer, floating pill on a phone) opens `LogPickerSheet`. `engine/whereAmI.ts` picks the likely dealership: one of the rep's within 300 m of the phone, else the stop on today's plan that's happening now (or starts within 20 minutes), else the next stop. Planned stops open "How did it go?"; anything else is logged as unplanned.
- **Speak** in the outcome form keeps listening until Stop, showing words as they come; finished sentences are added to the note, which the note reader then uses for next steps.
- **No signal:** `public/sw.js` keeps a copy of the app on the phone so it opens offline (live site only, not previews). Logs were already saved on the phone and queued for sync.

## Demo clock (test phase)

- Clock button in the top bar (amber when on). Pick a day and time or a shortcut; the app reloads and runs as if it's that moment, with the clock ticking on from there. `src/utils/simClock.ts` shifts `new Date()` / `Date.now()` and must be the first import in `main.tsx`. Turn off for go-live with `DEMO_CLOCK_ENABLED = false`.

## Keyfetch stock

- `src/features/inventory/stock.ts` (rules, tested): on hand = opening stock or latest count + deliveries/office dispatches − contracts (each contract number once) since the tracking start date. Pace = contracts per week (or the drop between counts for stores where not every contract uses a keychain). Factory-supplied stores: Order now under lead time + cushion (9 + 1 weeks), Order soon under 14. Office-supplied stores (the held group): Send from office under 3 weeks. Office stock: the group's whole pace against office + store stock.
- Sheets: `csv.ts` reads the order tracking sheet, the weekly contracts sheet (replaces the last upload) and the group's "Form Responses 1" by header name. `demo.ts` builds the same shapes from the CRM; `store.ts` keeps uploads, counts, switches and rules.
- Screens: Keyfetch stock (Inventory Manager home), the Keyfetch card on a dealership's Products tab, and stock flags in reps' "Worth a look" and on My team.

## Adding to My plan

- Every general "+ Add" opens "What are you adding?" (`ui/BlockSheets.tsx`): Dealership work (the Add flow), A meeting or time block, A to-do, or Something that already happened. Adding from a dealership still goes straight to the Add flow.
- Meetings and time blocks are block slots with `blockType` (meeting, training, travel, admin, personal, focus), a fixed time or all day, optional place, people, notes, weekly repeats and an optional dealership. They hold their time on the timeline, earn no points, and only count as dealership contact (an Activity) when linked to a dealership and done.

## Ease-of-use rules (from the My Plan review, stage 1)

- **Today comes first.** "Worth a look" is one tappable line at the top on phones (`mode="line"`) and the full card below the day on bigger screens (`mode="full"`). Week and month show the line.
- **Date row:** the arrows, date and Today stay on one line; Log a visit and Add drop to the next line when there isn't room. On phones Today only shows once you've moved off today.
- **Header:** To do and Basket always show their words. Less-used things (How My Plan works, My Plan settings) sit in the ⋯ menu.
- **No unexplained greyed-out buttons.** The main button stays usable; pressing it with something missing says what, next to the field, and moves the cursor there.
- **Short messages** (the app's toasts) appear top centre, so they never cover the + button.
- **Contrast and size:** text at least 12 px and 4.5 : 1 against its background in light and dark. Forms and slide-ins respect the device's reduce-motion setting.
- **Top bar on phones:** only the initials show for "Viewing as"; the chip is the picker. Nothing in the top bar may make the page wider than a 344-pixel folded phone.

## Ease-of-use rules, stage 2

- **Next up means next** (`engine/nextUp.ts`, tested): the visit you've checked in to, else the first planned item that isn't over yet. Anything over and not logged goes in **Still to log** below it (How did it go? / Didn't happen). The timeline shows the Next up item as a short "Next" marker with ▲▼, not a second full card.
- **Slide-in panels** (`Sheet`): the cursor moves into the panel when it opens, Tab stays inside, Escape closes it, and the cursor goes back to the button that opened it. Read-only panels (dealership details, basket) also close on a click outside (`closeOnOutside`); forms don't, so typing isn't lost.
- **Tap areas** are at least 44 × 44 px. Tick boxes sit in a 44-px label. The month grid on phones is the one exception until the bottom bar replaces the icon menu (stage 3).
- **Skip to main content** is the first thing Tab reaches on every screen.

## Ease-of-use rules, stage 3

- **Phones (under 768 px wide):** labelled tabs along the bottom (`BottomNav` in `components/layout/Sidebar.tsx`): four per role (`PRIMARY`) plus **More**, which lists the whole menu. The side menu only shows from 768 px up. Both read `navSectionsFor()`, so a new page goes in one place. Anything fixed to the bottom of a phone screen must sit above the bar (`bottom-[calc(4.75rem+env(safe-area-inset-bottom))]`).
- **Short screens (under 500 px tall, e.g. a phone sideways):** the side menu stays narrow, and slide-in forms scroll as a whole, button included.
- **Visit cards:** points sit on the time line; the bottom line only shows when it has something in it.
- **First visit:** a one-line "New to My Plan?" offer instead of opening the tour unasked. The tour stays under ⋯.
- **Very wide screens (1536 px+):** My Plan widens a little and the side column grows to 380 px.

## Logic rules (logic review, stage A)

- **Lateness fits the item** (`engine/schedule.ts`, tests in `lateness.test.ts`): calls and Meets with a set time after the last visit are taken where the rep is, before the drive home; a flexible lunch never goes where it would make a set time late; the first item of the day is never "late" (the rep just starts earlier). Messages: "You can't reach …" for visits, "… overlaps …" for calls, Meets and meetings, "Running behind …" for stops held after a late check-in.
- **Re-plan** only suggests moves that help (late items, or held items that can now be earlier) and never moves a call or Meet the rep set with a dealer.
- **Meetings and time blocks** (`target.kind === 'block'`, including calendar items): no points, no customer activity, the "Did it happen?" sheet, no Start driving / I've arrived / Call now, no "turn into a call" or basket. "Join meeting" uses the meeting's own `meetUrl`; without one, the card says to use the calendar invite. Counted as "meetings" in the day summary.
- **Turning a visit into a call today** places the call from now on.

## Logic rules (logic review, stage B)

- **After the leave time** today, the day card's headline is "Home around …" (with "Planned to leave by …" beside it).
- **Emails and texts** past their send time and not marked sent go to Still to log ("Mark as sent" / "Not sent"); Next up only offers ones still to go out (`engine/nextUp.ts`).
- **Empty days** show "Nothing planned" only; "All done for today. Nice work!" needs something to have been planned and logged.
- **Fits earlier** (`suggestEarlierGap` in `engine/schedule.ts`, tests in `dayflow.test.ts`): when a flexible visit or call ends after 4 PM their time and fits in free time earlier without making anything else late, the day offers "Move it earlier". One tap, never automatic, never before now.
- **Evenings and midnight:** ending after 6 PM their time reads "too late in the day"; times past midnight show "(next day)" and the day says it can't all happen.
- **Card points** are estimated from the planned time, so an evening visit shows the outside-10–4 rate.

## Logic rules (logic review, stage C)

- **Rep's own time zone** (`engine/timezones.ts`: `wallClock`, `instantAt`): My Plan reads every time of day (now, today, check-ins, logged times) in the viewed rep's home zone (from their region), wherever the device is. Stored times stay real instants. In context: `nowMin`, `weekday`, `repZone`; `LayoutContext.zone`.
- **Demo clock** picks and shows times in the signed-in person's zone, with the zone shown (e.g. "10:55 AM EST").
- **Appointments as places** (`layoutDay`): an in-person meeting with an address (or map point) adds a drive like a visit; personal time with no address (dentist, school pickup) is taken to be near home. Other meetings with no address don't move the rep.
- **Managers joining far away** (`managerJoinHow`, `FAR_JOIN_MILES = 150`): an in-person join more than 150 miles from the manager's home goes on their plan as a Google Meet, with a note saying they can switch it to in person.
- Demo data version is now `story-2026-11-v7` (the managers' joins changed), so the demo data rebuilds once.

## Log a visit or call

- Every dealership in the picker shows what it is to us (`RelChip`: Prospect, Signing up, Client, Prospect pool, Lost) and its street, so neighbours on the same road can't be mixed up.
- "You're here" needs the phone to be sure of its position (accuracy within 300 m). When two of the rep's dealerships are equally close, both are offered and the rep picks (`whereAmI` → `alsoHere`).
- Search (`engine/logSearch.ts`) matches name, city, street, ZIP, contact name and group name. Matches that aren't on the rep's list come back under "Not on your list" with the reason and what tapping does: lost ("Log it anyway"), prospect pool ("Claim it and log"), a teammate's ("Log it for Kevin", noted on the visit).
- "Not in the list? Add a new dealership" opens the prospect form and carries straight on to logging.
- The form says "Logging for <name> · <relationship> · <street>" with "Not this one?" back to the picker.

## One name for each thing (readiness stage 2)

Use these words everywhere in My Plan, the dealership page and My team:

| Thing | Say | Don't say |
|---|---|---|
| Where dealerships wait to be planned | **Basket**; the action is **Plan later** | plan-later basket |
| Putting a basket item or next step on a day | **Put on a day** | Plan it, Plan it now |
| Changing the time on the same day | **Move** | Earlier / later |
| Moving to another day, a call, or skipping | **Can't make it?** | Can't do it?, Move or change |
| Something to get done | **To-do** | action point, task (Google Tasks keeps its name) |
| Signing-up dealerships | **Signing up** | Sign-up & Onboarding |
| What to do after a visit | **What's next with them?** | Next step (Next up is the day's next stop) |
| Video call | **Google Meet** (Meet only on small buttons) | Call / Meet |
| A fixed time | **Set time**; confirmed with the dealer: **Booked** | Exact time, Locked |
| Not doing it | Past: **It didn't happen**; still to come: **Skip it** | |

Distances from home read "14 mi from home". A decision maker reads "★ Decision maker". The month key sits above the calendar. Points on cards are quiet grey, not orange.

## Fewer steps, less noise (readiness stage 3)

- **Add, dealership first:** pick the dealership → **Check the details** (How, What you'll do, Who you'll speak with, each filled in and opened with "Change") → When → done. Emailing or texting several dealerships starts from the message instead (link on the pick step).
- **Phones keep the day first:** to-dos and the basket are one line each ("4 to-dos today", "Basket · 3 waiting to plan"); bigger screens show them in full.
- **Visit form:** "What's next with them?" is one line ("Phone call — Check the first deals · Wed, Nov 25 ~10:00 AM") with **Change**; the full planner opens in place. Open to-dos for the dealership are listed under "Already on your list"; ones the visit mentions are ticked, with the word that matched (`engine/todoMatch.ts`), and are ticked off on save.
- **To-do entry:** "What needs doing?" and Due. "About a dealership?" and "Block time for it instead" appear once something is typed.
- **Meetings (agreed rule):** joining from My Plan marks a meeting done ("You joined at 10:01 AM"). Internal meetings count as done once their time has passed; dealer Google Meets still ask how it went. "It didn't happen" is always one tap away. A banner offers Join 5 minutes before a Google Meet.
- **Managers** see a rep's Next up ("Next up for Kelley", with "Checked in at …" or "Not started yet") and Still to log, read-only. My Plan opens on today when a manager comes back to it.
- **Dealership list in Add:** one row of tabs, then search, then a single **Filter** button (quick filters, State, Type, F&I system). The stage shows once, as a chip ("Negotiation · Hot").
- **Settings:** test-only tools sit in a dashed "Testing tools" card that disappears with the demo clock at go-live.

## Help layers (readiness stage 4)

Help comes in four layers, each a safety net for the one above. If people keep reaching for help in one place, fix that screen; don't add more help.

- **Empty screens say what goes there**, with one button: today ("Nothing planned today" · Add · Open basket), a future day, the weekend ("Want to get next week ready?" · Plan my week), a past day, a rep's empty day for managers (Suggest a priority), the basket, to-dos, an empty week, and Log a visit or call with nothing to go on (the search box gets the cursor).
- **One-time hints** (`help/articles.ts` → `HINTS`, rules in `engine/hints.ts`):
  - Each hint shows once, next to the thing it's about.
  - Only one hint shows per visit to My Plan.
  - Each has **Got it**. Doing what a hint says also counts as following it.
  - **Help → Show the tips again** brings them all back.
  - H1 is the tour, H2 Next up, H3 Still to log, H4 the result buttons, H5 the timeline, H6 the first yellow note, H7 when something goes in the basket.
- **Tappable words:** sales words with a dotted underline show a one-line meaning just below when tapped (`Term`, `TermText`). They appear only where the word isn't already inside a button. The full list is in Help → Words we use.
- **Help articles:** 14 articles, under ⋯ → **Help**. Each is a few lines that name the buttons exactly.
- **The ? on every form** opens that form's article in place, so nothing typed is lost, with an "Ask in your own words" box.
- **Smart help** (`engine/smartHelp.ts`) is worked out in code, from the articles and today's plan:
  - It moves, logs or explains a named stop, quoting the yellow note's own reason.
  - It explains a sales word, and covers forgetting to log yesterday, the weekly reminder and running late.
  - Otherwise it gives the best article, or up to three articles plus a note of the question.
  - It only offers buttons that already exist, and never changes the plan by itself.
- **Usage log** (`data/usage.ts`): which button, which screen and when, never what anyone writes. It stays on the device until the shared database exists. Managers and owners see the launch measures in My Plan settings → "How My Plan is being used" (`engine/measures.ts`), with the questions help couldn't answer.
