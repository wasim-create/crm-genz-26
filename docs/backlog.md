# To-do list (ideas agreed, not built yet)

- **Monday morning summary by email or notification.** Send each manager their weekly team summary (the one on My team) automatically on Monday morning, so they don't have to open the app first. Needs a real email or push-notification service connected.
- **Get ready for real use: shared database and sign-in.** Replace the per-browser demo storage with a proper shared database, real logins instead of the "Viewing as" switcher, and data that follows each person across devices (check-ins, notes, team rules, weekly snapshots, plans, logs). Needs decisions first: which service, and how AI Studio fits in.
- **Before go-live: turn off the demo clock.** Set `DEMO_CLOCK_ENABLED = false` in `src/utils/simClock.ts` (or show it only to admins).
- **Read the Keyfetch sheets straight from Google.** For now they're uploaded as CSV in Keyfetch stock → Sheets. Needs the shared database and sign-in.
- **Office stock 'data' tab.** The app works out office stock from deliveries and dispatches; once live, compare it with the group sheet's 'data' tab.
- **Google Meet attendance.** Once reps sign in with Google, read each meeting's attendance record (Google Meet API: who joined, and when they joined and left). Use it to mark internal meetings done or not with real times, and to spot dealers who didn't join a Google Meet. Covers reps who join from a phone or email notification rather than My Plan. Needs the shared database and sign-in, each rep's permission, and a decision on what managers see (only the result, or the join and leave times).
- **Before go-live: hide demo tools in My Plan settings** ("Demo tools", "Pretend I have no signal", "Show the reminder now (demo)").
- **Idea to discuss: relationship / account mapping.** A simple map of the people at each dealership and dealer group, and how they connect. Covers:
  - **Who they are.** Dealer principal, GM, F&I manager, used-car manager, service director and, at group level, the people who decide for every rooftop.
  - **What role each plays.** Decides, influences, uses the product, or blocks.
  - **How they relate.** Who reports to whom, and who influences whom.
  - **Our side.** How strong our relationship is with each person, and which rep owns it.
  
  Builds on what's there: contacts with a decision-maker flag, relationship temperature, dealer groups and ownership transfers. Possible uses:
  - Warn when a deal hangs on one person.
  - Flag when a champion leaves or changes dealership.
  - Show "who to see" in the pre-visit brief and in My Plan's "Who will you speak with?".
  - Make handovers easier when a dealership moves to another rep.
  - Show managers where a group-level conversation would open several rooftops.
  
  Needs decisions first: how much reps should enter themselves versus what's inferred from logged visits, and who can see the map.
