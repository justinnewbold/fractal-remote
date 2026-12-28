import { Platform } from 'react-native'

import { bluetoothAdmin } from './bluetooth'
import { deviceKind } from './device-word'
import { WEAR_WATCH_FOR_EVERYONE } from './features'

/*
 * A WEAR OS WATCH, FROM THE ANDROID PHONE'S SIDE: WHO IT IS OPEN TO, AND ITS
 * WORDS.
 *
 * The Android phone's half of the watch link is a native module that takes
 * the Apple Watch module's own name, FractalWatch, and its own calls, so the
 * bridge (lib/watchBridge), the picture and the requests (shared/watch-link)
 * run on Android as they are. That module comes with the 3.0 Android build
 * (mobile/modules/fractal-wear). Every Android copy before 3.0.0 has none, so
 * `requireOptionalNativeModule` answers null there and nothing below is ever
 * reached.
 *
 * THE ONE PLACE ANDROID AND THE SWITCH MEET. Once a copy does carry the
 * module, it is still his account's, by the sign-in kept on the phone
 * (lib/bluetooth bluetoothAdmin, the same answer every "his account first"
 * switch reads: never the account server, which says nobody with no signal),
 * until features WEAR_WATCH_FOR_EVERYONE says everybody. `wearShut` is the
 * bridge's one guard, and so the emergency off: the switch back to false in
 * an update and every other account's phone sends its watch nothing that
 * day. On an iPhone nothing here is ever true: the Apple Watch's gates and
 * words are untouched, and pinned byte for byte by their tests.
 *
 * And its words, beside the switch: an Android phone's watch is a Wear OS
 * watch, never an Apple Watch, and the phone is "your phone" (a Wear OS
 * watch pairs with a phone, not a tablet), never "this phone".
 */

/*
 * The rule, with nothing read: an Android PHONE, and his account or the
 * switch. Pure, so test/wear-phone.mjs runs it as it is.
 *
 * NEVER A TABLET (the final review before 3.0, 11 December 2026): a Wear OS
 * watch pairs with a phone, so on an Android tablet the Settings row and Tap
 * on the watch could only ever lead with a red "no watch is connected to
 * your phone" on a device that is not a phone and can have no watch. The
 * Apple Watch's rows leave an iPad out the same way.
 */
export function wearAllowedFor({ os, his = false, everyone = false, tablet = false, foldable = false } = {}) {
  return os === 'android' && (tablet !== true || foldable === true) && (his === true || everyone === true)
}

/*
 * A FOLDABLE PHONE IS A PHONE (17 December 2026). The device's kind is
 * measured once, from the whole screen at launch (lib/thisDevice), so a
 * Pixel Fold or a Galaxy Z Fold opened when the app starts reads as a tablet,
 * and the watch link was shut on it. Justin's Pixel Fold and his Wear OS
 * watch: "count foldables as phones so the watch link stays on when the Fold
 * is open; change only the watch-link check". Told by the model React Native
 * already reports (Platform.constants.Model): a name with Fold or Flip in it
 * (Pixel Fold, Pixel 9 Pro Fold), or Samsung's
 * Z Fold and Z Flip model numbers (SM-F…). Only this check reads it: what the
 * app calls the device elsewhere ("this tablet") is unchanged.
 */
export function foldableModel(model) {
  const m = typeof model === 'string' ? model.trim() : ''
  return /\b(fold|flip)/i.test(m) || /^SM-F\d/i.test(m)
}
const foldableHere = () => {
  try {
    return Platform.OS === 'android' && foldableModel(Platform.constants?.Model)
  } catch {
    return false
  }
}

/** Whether this is the Android phone, where a watch is a Wear OS watch. */
export const onWear = () => Platform.OS === 'android'

/** Whether this account may use a Wear OS watch here: his, until the switch says everybody. */
export const wearAllowed = () =>
  wearAllowedFor({ os: Platform.OS, his: bluetoothAdmin() === true, everyone: WEAR_WATCH_FOR_EVERYONE, tablet: deviceKind() === 'tablet', foldable: foldableHere() })

/** The bridge's guard: an Android phone whose account the watch is not open to. Never true on an iPhone. */
export const wearShut = () => onWear() && !wearAllowed()

/* ------------------------------------------------------------- words */

/** The Settings row and its page, and the metronome page's heading. */
export const WEAR_TITLE = 'Wear OS watch'
export const WEAR_ROW_OFF = 'Scenes, pedals, presets, tempo and the tuner on your wrist'
export const WEAR_ROW_ON = 'On your watch · how to use it'
export const WEAR_PAIRED = 'Fractal Remote is on your Wear OS watch.'
export const WEAR_NOT_PAIRED = 'No Wear OS watch with Fractal Remote on it is connected to your phone yet.'

/*
 * HOW THE WATCH APP GETS ONTO THE WATCH. Unlike an Apple Watch's, it is not
 * carried inside the phone app: it is its own app on Google Play, under the
 * same name, and Play offers it on a watch paired with a phone that has
 * Fractal Remote. So: from the watch's own Play Store, or from Play on the
 * phone. Wear OS 3 or later (the watch app's minSdk 30).
 */
export const WEAR_SETUP = [
  'Install Fractal Remote on the watch from the Play Store on the watch, or from Google Play on your phone: open Fractal Remote there, tap the arrow beside Install and choose your watch.',
  'The watch app works with Fractal Remote on your phone. Open it on the phone first.',
  'Needs Wear OS 3 or later.'
]

/*
 * KEEPING IT ON SCREEN. A Wear OS watch goes back to its watch face a little
 * while after the wrist drops, and those are the wearer's own settings, as
 * on an Apple Watch. The watch app keeps its screen on by itself only while
 * its tuner is on or its wrist metronome runs.
 */
export const WEAR_KEEP = [
  'On the watch: Settings → Display → Screen timeout, for how long it stays on while you look at it.',
  'The tuner and the wrist metronome keep the screen on by themselves while they run.'
]

/** The watch's check (lib/watchCheck), while no watch has been found: the two apps only talk when both are Google Play's. */
export const WEAR_CHECK_MISSING = 'Not found yet. Check that the watch is connected to your phone, and that Fractal Remote is from Google Play on both.'

/** The metronome page's switch, under its heading. */
export const WEAR_TAP_LINE = 'A buzz on every beat, and the edge of the screen lights up, while the Fractal Remote app is open on the watch.'

/** The one-time tip on Play: its title over the same how-to lines Settings shows. */
export const WEAR_TIP_TITLE = 'Your Wear OS watch'

/**
 * The watch's own Settings rows (Watch pages, and Tuner on your watch) were
 * written for the Apple Watch, and their sentences are pinned word for word
 * (components/WatchPageOrder, WatchTunerStays). A Wear OS watch draws the same
 * rows once its hello says it knows pages and stay, so on Android the two
 * names in them are said plainly: "your watch" and "your phone". On an iPhone
 * a sentence comes back exactly as it went in.
 */
export const wearWords = (text) =>
  onWear() ? String(text).split('your Apple Watch').join('your watch').split('your iPhone').join('your phone') : text
