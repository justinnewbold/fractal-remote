/*
 * WHETHER THE BLUETOOTH PAGE IS ON SCREEN NOW.
 *
 * The card for a copy that began with the app's own restart (lib/restartRule
 * saysAfterRestart) is for somebody using Bluetooth. "Bluetooth switched on"
 * was the first test of that, and it left out the very player the card is
 * for: on a first setup the switch stays off until an adapter has been
 * chosen, and choosing one is what a stuck copy cannot do (an independent
 * read, 2 December 2026; it is the Duo's own evening, four Connects with
 * nothing listed). Somebody on the Bluetooth page is about to connect, so
 * the page being up counts.
 *
 * The page says when it is shown and hands back its own way of saying it has
 * gone, which counts once however often it is called. Pure: no unit, no
 * screen.
 */
let up = 0
const watchers = new Set()
const tell = () => {
  for (const fn of watchers) fn()
}

/** The page is on screen. Call what comes back when it goes. */
export function pageShown() {
  up += 1
  tell()
  let gone = false
  return () => {
    if (gone) return
    gone = true
    up -= 1
    tell()
  }
}

/** Whether it is up now. */
export const pageIsUp = () => up > 0

/** Told at every change; returns the stop. */
export const watchPage = (fn) => {
  watchers.add(fn)
  return () => watchers.delete(fn)
}
