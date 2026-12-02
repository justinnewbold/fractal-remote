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

/** The card in the column under the top bar, where there is room for the whole of it. */
export const CLOSE_TO_UPDATE = 'A new version of the app is ready. Close the app completely and open it again to use it.'

/**
 * The card floating over Play: no longer than the line it stands in for
 * ("A new version is ready. Restart to use it.", 42 characters, measured at
 * two lines on a 320-wide phone in a wide font), so it never reaches down
 * over the scenes.
 */
export const CLOSE_TO_UPDATE_SHORT = 'New version ready. Close and reopen app.'

/** Settings → About → Updates, with a version waiting. */
export const CLOSE_TO_UPDATE_ROW = 'Ready — close the app and open it again'

/** The same, as the title of what a tap on that row says. */
export const CLOSE_TO_UPDATE_TITLE = 'A new version is ready'

/** The log's line where the app would have switched by itself. */
export const NOT_BY_ITSELF =
  'not switching to the new version from inside the app: on an iPhone or iPad that restart can leave Bluetooth unable to connect until the app is closed, so it goes in the next time the app is closed and opened'
