/*
 * HOW MANY SHEETS ARE OPEN NOW (components/Sheet).
 *
 * A sheet can open another over itself: the hold pop-up's Swap list, and an
 * AM4 NAM block's Capture list. Something that would close the sheet underneath
 * by itself (lib/popSaved: a save that landed) asks here first, so a list is
 * never shut under the thumb that is going down it.
 *
 * Every sheet says when it opens and hands back its own way of saying it has
 * shut, which counts once however often it is called. A swap of the held
 * block that is under way (components/AmpToNam, SwapBlock) counts itself
 * the same way for as long as it works: it says how it went on the pop-up
 * that asked for it. Pure: no unit, no screen.
 */
let up = 0

/** A sheet has opened. Call what comes back when it shuts. */
export function sheetUp() {
  up += 1
  let shut = false
  return () => {
    if (shut) return
    shut = true
    up -= 1
  }
}

/** How many are open: more than one means a sheet is open over another. */
export const sheetsUp = () => up
