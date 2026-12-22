/**
 * THE SAVED CARD: "When saving presets, make it pop up more prominent that the preset has been
 * saved, like on the main part of the screen, like a toast notification ... an overlay on top of
 * the screen" (Justin, 21 December 2026). A save that LANDED (components/SaveToSlot, its answer
 * marked `done`) is shown here, over the middle of the screen, for SAVED_CARD_MS, and goes by itself.
 * Nothing else is: a save that failed keeps its line where it was asked. Imports nothing, so a test
 * runs it as it is; components/SavedToast draws it.
 */
export const SAVED_CARD_MS = 2200
let shown = null
let count = 0
const hear = new Set()

export function showSaved(text) {
  count += 1
  shown = { text: String(text || 'Saved.'), at: count }
  for (const f of hear) f(shown)
}
export const savedNow = () => shown
export function clearSaved(at) {
  if (shown && shown.at === at) {
    shown = null
    for (const f of hear) f(null)
  }
}
export function onSaved(f) {
  hear.add(f)
  return () => hear.delete(f)
}
