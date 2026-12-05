/*
 * THE APP'S OWN RESTART FOR A NEW VERSION.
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
 * So Restart now is back everywhere (2.6.9), and nothing asks for a close to
 * take a new version. Where there IS a problem, a copy whose Bluetooth will
 * not come back, the Bluetooth screens already say to close the app, and say
 * it only once Apple's Bluetooth screen has closed with nothing listed, which
 * is what both stuck copies showed (lib/offerWords SEEN_NOT_HERE on the
 * Bluetooth page, stillAwaySteps on the waiting screen). A card of its own
 * for a stuck restart was tried first and taken out before it went out: on
 * twenty seconds without a connection it also came up after every refresh
 * made with the rig switched off, which is when the app refreshes itself (an
 * independent read).
 *
 * Before the refresh the app lets go of its adapter itself (lib/bluetooth
 * letGoBeforeRestart), which is what a close does on the app's side; whether
 * that alone keeps Bluetooth from sticking is NOT KNOWN. Every report's head
 * says how its copy began (`began:`, lib/howItBegan), so the next stuck copy
 * says whether it began with a restart.
 *
 * Pure: a test runs it.
 */

/** Whether the update library's count says this copy began with a restart from inside the app. */
export const beganWithRestart = (count) => Number.isFinite(count) && count > 0
