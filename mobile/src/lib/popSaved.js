/*
 * A SAVE MADE IN PLAY'S HOLD POP-UP TAKES YOU BACK TO PLAY.
 *
 * "After hitting save on this screen, have it go back to the play screen
 * automatically" (Justin, 1 December 2026, with a NAM block's pop-up on his
 * AM4 after a Get: Save, Confirm changes, "saved", and the pop-up still up
 * until its own way out was tapped).
 *
 * So once the save has LANDED (never before: a save that failed, was
 * cancelled or was refused leaves the pop-up up with its reason on it), the
 * pop-up closes, and "Saved to slot 101." is said on Play, under the top
 * bar, where a save made from the top bar's own Save has always said it
 * (components/TopBar `Saved`). The pop-up's own line went with the pop-up.
 *
 * ONLY THE POP-UP THE SAVE WAS CONFIRMED IN IS CLOSED. A save can run late
 * (the computer slow to answer, with its own Cancel), and a player can close
 * the pop-up and hold another pedal meanwhile: that pedal's pop-up stays,
 * and its own head says the save landed, as it always has.
 *
 * AND NEVER ONE THAT IS IN USE AS THE SAVE LANDS (`busy`). The plain case
 * is Save, Confirm changes, and wait: nothing touched, and it goes back to
 * Play. A pop-up whose page has been touched since the save was confirmed
 * is being used for something else (a knob turned, a number tapped, a list
 * or the captures' library opened, a swap asked for or under way), and so
 * is one with a finger on a knob (a knob writes when it is let go, so
 * shutting it mid-turn loses the turn) or a number box still open (it
 * writes when it is finished). That pop-up stays up and says Saved in its
 * own head, as it did before this. (Two independent reads, 1 December
 * 2026: the first cut shut all of them, and each narrower rule after it
 * left another way in.)
 *
 * Pure but for the small store at the foot, which holds what Play is to say.
 */

/** As long as a "Saved" line stays up anywhere in the app (components/SaveToSlot SAID_FOR_MS; a test holds the two equal). */
export const SAVED_SAID_MS = 10000

/**
 * What a landed save does to the pop-up: `from` is the block whose pop-up it
 * was confirmed in (null where that is not known), `now` the block whose
 * pop-up is up as it lands (null: none), `busy` whether that pop-up is in
 * use at that moment (above).
 *   'close': the same pop-up, still up and not in use: it closes, and Play
 *            says Saved.
 *   'said':  no pop-up up any more: nothing closes, Play says Saved.
 *   'stay':  another block's pop-up, or the same one in use: left alone,
 *            with its own Saved line.
 */
export function popSavedDoes({ from = null, now = null, busy = false } = {}) {
  if (now === null || now === undefined) return 'said'
  if (!(from !== null && from !== undefined && from === now)) return 'stay'
  return busy ? 'stay' : 'close'
}

/**
 * What the pop-up's captures' page says of a save that landed, in the small
 * line under its title, in place of that line's own word (CAPTURES_NOTE).
 * A line of its own in the head moved the list of captures under a thumb as
 * it came and as it went, and a wrong Get fills a slot for good. So it is
 * ONE WORD, AND NO LONGER THAN THE WORD IT TAKES THE PLACE OF: a longer line
 * ("Captures · Saved to slot 101.") wrapped at large text sizes and moved
 * the page all the same. The whole line, with the slot, is on the knobs'
 * page for the rest of its ten seconds.
 */
export const CAPTURES_NOTE = 'Captures'
export const SAVED_NOTE = 'Saved'

/** How much longer an entry is news, in ms: nought once it is over, or for none. */
export function savedLeft(entry, at) {
  if (!entry || typeof entry.text !== 'string' || !entry.text) return 0
  const left = SAVED_SAID_MS - (at - entry.at)
  return left > 0 ? Math.min(left, SAVED_SAID_MS) : 0
}

/* What Play is to say, or null. One at a time: a newer save's line takes the older one's place. */
let entry = null
const watchers = new Set()
const tell = () => {
  for (const fn of watchers) fn()
}

/** Say on Play that a save landed: its own words ("Saved to slot 101."), from now. */
export function saySaved(text, at = Date.now()) {
  const said = typeof text === 'string' ? text.trim() : ''
  if (!said) return
  entry = { text: said, tone: 'hint', at }
  tell()
}

/** Put it away: all of it, or only `mine` if that is still the one up (a clock for an older line never takes a newer one down). */
export function clearSaved(mine = null) {
  if (!entry || (mine && mine !== entry)) return
  entry = null
  tell()
}

export const readSaved = () => entry
export const watchSaved = (fn) => {
  watchers.add(fn)
  return () => watchers.delete(fn)
}
