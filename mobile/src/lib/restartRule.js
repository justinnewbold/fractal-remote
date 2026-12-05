/*
 * THE APP'S OWN RESTART FOR A NEW VERSION, AND THE ONE CASE IT CAN LEAVE
 * BEHIND.
 *
 * Restart now refreshes the app into a new version in a second, on every
 * phone and tablet, and the app switches by itself after a break off the rig
 * (lib/update-rule). That is how it has worked since October 2026.
 *
 * From 2.6.5 to 2.6.8 an iPhone or iPad with Bluetooth MIDI did neither: it
 * asked the player to close the app and open it again. Two copies of the app
 * that could not find their Bluetooth adapter (Justin's, 22 November and 1
 * December 2026) had both begun with the app's own restart, and a real close
 * cured each. Justin, shown that card on his iPhone (5 December 2026):
 *
 * > "This is weird. I've never seen an app tell me how to close itself. We
 * > just need to set it up so that when we hit close, it refreshes the app
 * > and everything works like normal. They shouldn't have to force close it
 * > unless there's a problem"
 *
 * So Restart now is back everywhere (2.6.9), and closing the app is asked
 * for only where there IS a problem: a copy that began with the app's own
 * restart, on an iPhone or iPad, with Bluetooth switched on and not
 * connected once in this copy after AFTER_RESTART_WAIT_MS of trying. Right
 * after an ordinary refresh the adapter comes back in a second or two, so
 * the card is never said then. Before the refresh the app lets go of its
 * adapter itself (lib/bluetooth letGoBeforeRestart), which is what a close
 * does on the app's side; whether that alone keeps Bluetooth from sticking
 * is NOT KNOWN, and every report's head says how its copy began (`began:`,
 * lib/howItBegan), so the next stuck copy says whether it began with a
 * restart.
 *
 * Pure: a test runs it.
 */

/**
 * Where a restart from inside the app has been seen to leave Bluetooth
 * unable to connect: an iPhone or iPad whose build has Bluetooth MIDI.
 * Android has not been seen stuck, and makes its Bluetooth connection
 * itself. Only a plain yes counts as having Bluetooth.
 *
 * @param {string} os          React Native's Platform.OS
 * @param {boolean} bluetooth  the build carries Bluetooth MIDI and the device has it
 */
export const restartMayStick = ({ os = '', bluetooth = false } = {}) => os === 'ios' && bluetooth === true

/** Whether the update library's count says this copy began with a restart from inside the app. */
export const beganWithRestart = (count) => Number.isFinite(count) && count > 0

/**
 * How long Bluetooth is tried, with no connection at all in this copy,
 * before the card says to close the app. Right after an ordinary refresh
 * the adapter is back in a second or two (the iPhone keeps it connected;
 * the app only opens its port again), and a launch from closed found it
 * 2.5 s after Connect in his 22 November log.
 */
export const AFTER_RESTART_WAIT_MS = 20000

/** Bluetooth's phases that are still trying (lib/bleLink): an adapter being looked for, or none chosen. */
const TRYING = new Set(['connecting', 'no-adapter'])

/**
 * The trying clock, one step at a time: `seen` is what this copy has seen of
 * Bluetooth so far ({ since, joined }), `phase` the phase now, `at` the time.
 * `since` is when the phase last went into trying (kept while it stays
 * there, between its two words too), null when it is not trying; `joined`
 * is whether Bluetooth has connected at all in this copy, and once it has,
 * the restart did not break it, so the card is never said in this copy.
 */
export const stepTrying = (seen = {}, phase = '', at = 0) => {
  const joined = seen.joined === true || phase === 'connected'
  if (!TRYING.has(phase)) return { since: null, joined }
  return { since: Number.isFinite(seen.since) ? seen.since : at, joined }
}

/**
 * Whether the card is said: only where the restart can stick (`may`), only
 * in a copy that began with it (`restarted`), only with Bluetooth switched
 * on and still trying (`phase` 'connecting' or 'no-adapter'), only once it
 * has tried for AFTER_RESTART_WAIT_MS (`waitedMs`) without connecting once
 * in this copy (`joined`), and never:
 *
 * - for a unit on a USB cable (`cable`), which waits for a plug, not for the app;
 * - while Bluetooth's own trouble is what is in the way (`trouble`:
 *   Bluetooth switched off on the device, the app not allowed it), which
 *   the page says and closing the app does not cure;
 * - once it has been put away with its own ✕ (`dismissed`).
 *
 * Bluetooth switched off in the app is never asked: on a first setup the
 * Bluetooth page itself says to close the app after a look that finds
 * nothing (lib/offerWords SEEN_NOT_HERE).
 */
export const saysAfterRestart = ({ may = false, restarted = false, bluetoothOn = false, phase = '', joined = false, waitedMs = 0, cable = false, trouble = null, dismissed = false } = {}) => {
  if (may !== true || restarted !== true || dismissed === true || cable === true || trouble || joined === true) return false
  if (bluetoothOn !== true || !TRYING.has(phase)) return false
  return Number.isFinite(waitedMs) && waitedMs >= AFTER_RESTART_WAIT_MS
}

/*
 * THE WORDS, in the new-version card's two places and no bigger than it:
 * floating over Play no longer than "A new version is ready. Restart to use
 * it." (42), in the column no longer than its 73. A test holds both.
 */

/** In the column. */
export const AFTER_RESTART = 'Bluetooth not connecting? Close the app completely and open it again.'

/** Floating over Play: two lines at most. */
export const AFTER_RESTART_SHORT = 'Not connecting? Close and reopen the app.'

/** The card's one button. */
export const HOW_TO_CLOSE = 'How to close the app'

export const AFTER_RESTART_TITLE = 'Close the app and open it again'

/** What its button says. (A restart from inside the app is nearly always for a new version; the app's own recovery from a fault is the other, so the words name neither.) */
export const afterRestartSaid = (how = '') =>
  `The app restarted itself without being closed. After a restart like that, Bluetooth can fail to connect until the app is closed. ${how}`.trim()
