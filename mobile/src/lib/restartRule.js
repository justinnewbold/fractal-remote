/*
 * WHETHER THE APP MAY RESTART ITSELF TO TAKE A NEW VERSION.
 *
 * "Very hard to connect over Bluetooth" (Justin's report 5562f04d, 1
 * December 2026, his iPhone Duo and his Axe-Fx III's WIDI Master). His log
 * had two copies of the app that evening. The one that could not connect,
 * through four tries and four and a half minutes, with Apple's own
 * Bluetooth screen up for most of it, had begun one second after the copy
 * before it ended, straight after a new version finished downloading: the
 * app had restarted ITSELF into it. He closed the app and opened it, and
 * the next copy connected at its first try, the unit answering 47 ms later.
 * The time before (22 November) reads the same: the copy that listed no
 * adapter through six trips to Apple's screen had restarted itself for a
 * new version that morning, and a real close cured it.
 *
 * A restart from inside the app keeps the same process and makes the app's
 * own side afresh in it. What that leaves behind on an iPhone, for
 * Bluetooth MIDI to trip over, is NOT KNOWN (making the app's view of MIDI
 * afresh, and asking the phone to restart its MIDI drivers, did not cure
 * the stuck copy: four tries of each in that log). What is known is that a
 * copy opened from closed has not been seen stuck, and that both stuck
 * copies whose beginning is in a log began with that restart.
 *
 * So on an iPhone or iPad whose build has Bluetooth MIDI, the app does not
 * restart itself for a new version at all: not by itself after a time away,
 * and not from a button. The new version goes in the next time the app is
 * closed and opened, which is how every app takes its updates, and the
 * card says so. Android is as it was (it has not been seen stuck, and it
 * makes its Bluetooth connection itself).
 *
 * Pure: a test runs it.
 */

/**
 * @param {string} os          React Native's Platform.OS
 * @param {boolean} bluetooth  the build carries Bluetooth MIDI and the device has it
 */
export const restartsInApp = ({ os = '', bluetooth = false } = {}) => !(os === 'ios' && bluetooth === true)

/*
 * THE WORDS. The card stands in for the one with Restart now, in its two
 * places, and is never bigger than it: the same one note over the same one
 * row of a button and What's new. The frame the two sides are measured in
 * (App.js SidesFrame) is under the column's card, so a taller card there took
 * the second half away from an iPhone Duo and from a phone on its side (an
 * independent read found the first cut doing exactly that). So each sentence
 * is no longer than the one it replaces, a test holds both lengths, and how
 * to close an app is behind the button, not on the card.
 */

/** The card in the column under the top bar. No longer than "A new version of the app is ready. Restart to use it — it takes a second." (73). */
export const CLOSE_TO_UPDATE = 'A new version is ready. Close the app completely and open it again.'

/**
 * The card floating over Play: no longer than the line it stands in for
 * ("A new version is ready. Restart to use it.", 42 characters, measured at
 * two lines on a 320-wide phone in a wide font), so it never reaches down
 * over the scenes.
 */
export const CLOSE_TO_UPDATE_SHORT = 'New version ready. Close and reopen app.'

/** The card's one button, where Restart now was. */
export const HOW_TO_CLOSE = 'How to close the app'

/** Settings → About → Updates, with a version waiting. */
export const CLOSE_TO_UPDATE_ROW = 'Ready — close the app and open it again'

/** The title of what the button, and a tap on that row, say. */
export const CLOSE_TO_UPDATE_TITLE = 'A new version is ready'

/** And its words: what closing is for, then how (lib/closeApp's own sentence for the device). */
export const closeToUpdateSaid = (how = '') => `The app takes it the next time it is opened from closed. ${how}`.trim()

/*
 * A COPY THAT BEGAN WITH THE APP'S OWN RESTART. The fix above cannot reach
 * the restart that brings it: the version before it, and the copy built into
 * a store build made before it, still restart themselves into a new version,
 * so the first run of this code on a phone can itself be such a copy. The
 * update library counts those restarts since the app was opened from closed
 * (expo-updates `latestContext.restartCount`), so the copy can tell, and
 * where Bluetooth is switched on and not connected it says the cure before
 * anybody has to find it: close the app and open it again.
 */

/** Whether the update library's count says this copy began with a restart from inside the app. */
export const beganWithRestart = (count) => Number.isFinite(count) && count > 0

/**
 * Whether the card for such a copy is shown: only where the app no longer
 * restarts itself (an iPhone or iPad with Bluetooth MIDI), only with
 * Bluetooth switched on and not connected (connected, it is not stuck), and
 * not once it has been put away.
 */
export const saysAfterRestart = ({ restarts = true, restarted = false, bluetoothOn = false, phase = '', dismissed = false } = {}) =>
  restarts === false && restarted === true && bluetoothOn === true && phase !== 'connected' && dismissed !== true

/** In the column: no longer than the sentence it shares the place with. */
export const AFTER_RESTART = 'Bluetooth not connecting? Close the app completely and open it again.'

/** Floating over Play: two lines at most, as above. */
export const AFTER_RESTART_SHORT = 'Not connecting? Close and reopen the app.'

export const AFTER_RESTART_TITLE = 'Close the app and open it again'

export const afterRestartSaid = (how = '') =>
  `The app restarted itself to take a new version. After a restart like that, Bluetooth can fail to connect until the app is closed. ${how}`.trim()

/** The log's line where the app would have switched by itself. */
export const NOT_BY_ITSELF =
  'not switching to the new version from inside the app: on an iPhone or iPad that restart can leave Bluetooth unable to connect until the app is closed, so it goes in the next time the app is closed and opened'
