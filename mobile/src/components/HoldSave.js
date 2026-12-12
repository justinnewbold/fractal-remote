import { useEffect } from 'react'

import { logDebug } from '../lib/debugLog'
import { saySaved } from '../lib/popSaved'
import { holdSavedDoes } from '../lib/playHolds'
import { useSaveAfterGet } from './SaveAfterGet'

/**
 * SAVE, BESIDE THE TITLE OF A HELD MENU ON PLAY (components/SceneHold and
 * PresetHold): the app's one Save (components/SaveAfterGet), with what a
 * menu that is ALWAYS MOUNTED has to add to it.
 *
 * The hold pop-up's Save lives and dies with its pop-up. These two menus
 * are drawn by Play for as long as Play is (only their sheet opens and
 * closes), so the Save's own state outlives every closing: a warning brought
 * up and never confirmed, or the red line of a save that failed, was still
 * there when the NEXT scene's menu opened, three songs later (an independent
 * read, 12 December 2026). So:
 *
 *   - A save that LANDS: back to Play, which says Saved (lib/popSaved),
 *     unless something in the menu is still going (`busy()`), when the menu
 *     stays up with its own Saved line (lib/playHolds holdSavedDoes).
 *   - The menu goes AWAY: the warning is taken back, and an answer already
 *     given is put away. A save still out is left to answer.
 *   - A save FAILS with the menu away: nothing can show it there, so it is
 *     written in the log and put away, never kept for the next menu. The
 *     preset is still marked changed, so Save stays lit on Play's top bar.
 *
 * `what` names the menu in the log.
 */
export function useHoldSave({ open, busy = () => false, onClose, what }) {
  const keep = useSaveAfterGet(null)
  const { landed, failed, saving } = keep
  useEffect(() => {
    if (!landed) return
    const does = holdSavedDoes({ open, busy: busy() === true })
    if (does === 'stay') return
    saySaved(landed.text)
    keep.clear()
    if (does === 'close') {
      logDebug('play', `${what} closed itself`, 'its save landed: back to Play')
      onClose()
    }
  }, [landed])
  useEffect(() => {
    if (open) return
    keep.disarm()
    if (!saving) keep.clear()
  }, [open])
  /* Only as the failure ARRIVES: one that came while the menu was up was read there, and is put away by the closing above. */
  useEffect(() => {
    if (!failed || open) return
    logDebug('play', `a save made in ${what} failed with the menu away`, failed.text)
    keep.clear()
  }, [failed])
  return keep
}
