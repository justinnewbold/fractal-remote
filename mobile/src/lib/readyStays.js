/*
 * THE NEW-VERSION CARD STAYS A FEW SECONDS AFTER THE RIG CONNECTS.
 *
 * "The Restart Now button ... shows up on the home screen when you open the
 * app, and then disappears about a half a second or so later ... Can we have
 * it stay on that home screen for about 5 seconds before it automatically
 * clears off if they don't touch it?" (Justin, 22 December 2026)
 *
 * The card is kept off a connected rig, where Restart now could come up under
 * a thumb mid-song (App readyOverPlay), and the rig connects seconds after
 * the app opens, just as the download lands: the card went the moment it did.
 * So a card ALREADY up when the rig connects stays READY_STAYS_MS more. One
 * that was not up is still never put over a connected rig, and it stays like
 * this once in a run of the app, so a connection that drops and comes back
 * mid-song does not bring it round again.
 *
 * Imports nothing, so a test runs it; lib/readyStaysHere is the clock.
 */
export const READY_STAYS_MS = 5000

/** 'no' | 'up' (shown, rig not connected) | 'staying' (rig connected since) | 'spent'. `ready`: the card has something to say; `onPlay`: Play, or the wait in its place, is the screen. */
export function stayNext(was, { ready, onPlay, connected }) {
  if (was === 'spent') return 'spent'
  if (!ready || !onPlay) return was === 'staying' ? 'spent' : 'no'
  if (!connected) return 'up'
  return was === 'no' ? 'no' : 'staying'
}
