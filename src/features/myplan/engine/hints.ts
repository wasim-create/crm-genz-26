// One-time hints: which one may show now.
// Rules (readiness review, section 6B):
// - each hint shows once, at the moment it's useful, next to the thing it's about;
// - never more than one on screen: if two are due, the second waits until the next visit to My Plan;
// - each has "Got it", and all can be brought back (seen list cleared).

import { HintId } from '../help/articles';

export interface HintState {
  /** Hints the person has already closed. */
  seen: HintId[];
  /** The hint on screen this visit, if any. */
  active?: HintId;
  /** A hint was already shown and closed during this visit: no more until the next visit. */
  doneThisVisit: boolean;
}

export const freshVisit = (seen: HintId[]): HintState => ({ seen, active: undefined, doneThisVisit: false });

/** A hint's moment has come: it shows if it's new and nothing else is showing or has shown this visit. */
export function claimHint(state: HintState, id: HintId): HintState {
  if (state.active || state.doneThisVisit || state.seen.includes(id)) return state;
  return { ...state, active: id };
}

/** "Got it" (or doing what the hint pointed at): never shown again, and no other hint this visit. */
export function closeHint(state: HintState, id: HintId): HintState {
  const seen = state.seen.includes(id) ? state.seen : [...state.seen, id];
  return { seen, active: state.active === id ? undefined : state.active, doneThisVisit: state.doneThisVisit || state.active === id };
}
