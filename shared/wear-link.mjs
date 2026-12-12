/*
 * THE WEAR OS WATCH'S LINK: THE NAMES BOTH ENDS HAVE TO SPELL THE SAME.
 *
 * The Wear OS watch app (wear/, built on GitHub, never by Expo) talks to the
 * Android phone's half (mobile/modules/fractal-wear, in main since release
 * day for store version 3.0.0) over Google's Data Layer. That link has no handshake
 * that says "you misspelt a path": a message sent to "/fractal/cmds" when the
 * other end listens on "/fractal/cmd" is simply never heard, and a watch that
 * advertises one capability while the phone looks for another is a watch the
 * phone never finds. Nothing on either side would say why.
 *
 * So every such string is written down once, here, and test/wear-link.mjs
 * holds the watch's Kotlin, the phone module's Kotlin and its resources to
 * it, word for word. The protocol itself, the picture the phone sends and the
 * eleven things the watch may ask, is NOT here: it is the Apple Watch's,
 * shared/watch-link.mjs, unchanged, and the Wear watch speaks it as the
 * Apple Watch does (the fixtures in mobile/watch-ci/Tests/WatchModelTests are
 * read by the Swift and by the Kotlin alike).
 *
 * Nothing in the app imports this file. It is a record the tests read, so a
 * change here changes no phone and no computer, and is only right when the
 * two Kotlin sides change with it.
 */

/*
 * THE PACKAGE. The watch app is installed under the phone app's own package
 * name: the Data Layer only lets two apps talk when the package name and the
 * signing certificate are the same, and Play only pairs a Wear bundle with a
 * phone listing of the same package. Read from mobile/app.json
 * (expo.android.package) and held to it by a test.
 */
export const WEAR_APPLICATION_ID = 'cloud.newbold.fractalremote'

/* The Kotlin namespace of each end, which is NOT the package: the watch's code, and the phone module's. */
export const WEAR_NAMESPACE = 'cloud.newbold.fractalremote.wear'
export const WEAR_PHONE_NAMESPACE = 'cloud.newbold.fractalremote.wearlink'

/*
 * THE NAME THE JAVASCRIPT ASKS FOR. The Android module takes the iOS
 * module's own name, so watchBridge.js's requireOptionalNativeModule
 * ('FractalWatch') finds whichever one the platform built, and not one line
 * of the bridge has to know which phone it is on.
 */
export const WEAR_JS_MODULE = 'FractalWatch'
export const WEAR_PHONE_MODULE_DIR = 'mobile/modules/fractal-wear'

/*
 * THE CAPABILITIES. Each end advertises its own in res/values/wear.xml
 * (android_wear_capabilities) and looks for the other's: the phone for
 * "fractal_remote_watch", the watch for "fractal_remote_phone". A phone
 * with an older Fractal Remote, or none, has no "fractal_remote_phone",
 * which is how the watch knows to say "Install or update Fractal Remote on
 * your phone" rather than wait for ever.
 */
export const WEAR_CAPABILITY_PHONE = 'fractal_remote_phone'
export const WEAR_CAPABILITY_WATCH = 'fractal_remote_watch'

/*
 * THE PATHS. All under one prefix, so the phone's listener service, which
 * the system starts for any matching message, is started for these and
 * nothing else (its manifest's pathPrefix).
 *
 *   state    phone → watch, MessageClient: the live picture, as often as
 *            watch-link's sender sends it (the Apple Watch's sendMessage).
 *   picture  phone → watch, a DataItem: the last picture kept, so a watch
 *            opened cold draws something at once (the Apple Watch's
 *            application context).
 *   cmd      watch → phone, MessageClient.sendRequest: one command, as
 *            the exact JSON shared/watch-link.mjs's watchCommand reads.
 */
export const WEAR_PATH_PREFIX = '/fractal/'
export const WEAR_PATH_STATE = '/fractal/state'
export const WEAR_PATH_PICTURE = '/fractal/picture'
export const WEAR_PATH_CMD = '/fractal/cmd'
export const WEAR_PATHS = [WEAR_PATH_STATE, WEAR_PATH_PICTURE, WEAR_PATH_CMD]

/* The kept picture's DataItem: the picture's JSON under one key and when it was put there under the other (the Apple Watch's ["state": json]). */
export const WEAR_PICTURE_KEY = 'state'
export const WEAR_PICTURE_AT_KEY = 'at'
/*
 * At most one kept picture every two seconds, the last always written:
 * Google's battery advice is not to sync a DataItem that changes fast, and
 * the live picture still goes as a message at the sender's own pace.
 */
export const WEAR_PICTURE_EVERY_MS = 2000

/*
 * THE CLOCKS, each the Apple Watch's own, so one watch behaviour is all
 * there is (test/wear-link.mjs reads each out of the Swift):
 *
 *   WEAR_RETRY_MS       a command that did not go is tried once more after
 *                       this, except the ones in WEAR_ONCE (PhoneLink.swift).
 *   WEAR_AWAY_MS        the phone unheard for this long, and the watch shows
 *                       its waiting page (PhoneLink.swift `grace`).
 *   WEAR_HELD_MS        a command that came while no JavaScript listened is
 *                       kept this long for it (FractalWatchModule.swift),
 *   WEAR_HELD_MAX       and at most this many of them.
 *   WEAR_HOLD_MS        how long a pedal is held before it opens its
 *                       channels or quick edit: the Play screen's own hold.
 */
export const WEAR_RETRY_MS = 1000
export const WEAR_AWAY_MS = 8000
export const WEAR_HELD_MS = 15000
export const WEAR_HELD_MAX = 8
export const WEAR_HOLD_MS = 450

/*
 * SENT ONCE OR NOT AT ALL: the commands never tried a second time. A tap that
 * lands a second late is a beat that was never played, a check-in has the
 * next one two seconds off, and a knob turn a second late would land over a
 * newer one (Model.swift, WatchCommand.once).
 */
export const WEAR_ONCE = ['tap', 'here', 'knobs', 'knob']

/*
 * WHAT THE PHONE ANSWERS A COMMAND WITH. Play services starts the phone's
 * listener for a request whether or not Fractal Remote's JavaScript is
 * running, so the answer says which: this one byte when Play heard the
 * command, nothing at all when the app is shut (the command only held for a
 * moment). The watch brings up "Open Fractal Remote on your phone" on an
 * answer of nothing, rather than tiles whose taps go nowhere.
 */
export const WEAR_REPLY_LISTENING = 1

/*
 * The largest picture the phone can build, every field at its longest, has
 * to stay under this. MessageClient takes 100 KB; the link to a watch over
 * Bluetooth may give a few KB a second, and a picture goes up to four times
 * a second. The room left is for fields to come.
 */
export const WEAR_PICTURE_MAX_BYTES = 16384

/*
 * THE NAMES THE WATCH'S KOTLIN DECLARES, as `const val NAME = value`, each
 * with the value it must have. Most are shared/watch-link.mjs's own numbers
 * under their own names; the last are this file's. A Kotlin constant of one
 * of these names with any other value fails test/wear-link.mjs, wherever in
 * wear/ it is written. Which are REQUIRED, and from when, is the test's
 * (each group binds once the file that needs it exists).
 */
export const WEAR_KOTLIN_MODEL_CONSTS = [
  'WATCH_LINK_VERSION',
  'WATCH_PEDALS_MAX',
  'WATCH_CHANNELS_MAX',
  'WATCH_IN_TUNE_CENTS',
  'WATCH_QUICK_MAX',
  'WATCH_KNOB_MS',
  'WATCH_KNOB_SETTLE_MS',
  'WATCH_KNOBS_ASK_MS',
  'WATCH_KNOBS_ASKS',
  'WATCH_HERE_MS',
  'WATCH_HERE_TICK_MS'
]
export const WEAR_KOTLIN_LINK_CONSTS = ['WEAR_RETRY_MS', 'WEAR_AWAY_MS', 'WEAR_REPLY_LISTENING']
export const WEAR_KOTLIN_UI_CONSTS = ['WEAR_HOLD_MS']
