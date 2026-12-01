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
 * AND NEVER ONE THAT IS IN USE AS THE SAVE LANDS (`busy`): a knob with a
 * finger on it (a knob writes when it is let go, so shutting it mid-turn
 * loses the turn), a list open over the pop-up (its captures, its Swap
 * list, a model's), or the pop-up gone on to its captures' library. That
 * pop-up stays up and says Saved in its own head, as it did before this.
 * (An independent read, 1 December 2026: the first cut shut all three, and
 * for the library said Saved on Play, behind the sheet, where nobody saw
 * it.)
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
