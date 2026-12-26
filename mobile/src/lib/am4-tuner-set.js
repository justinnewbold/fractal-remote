/**
 * AN AM4'S (AND, DRIVEN AS ONE, A VP4'S) TUNER SETTING, GIVEN A MIDI NUMBER
 * ON THE PLAYER'S OWN TAP.
 *
 * "On the VP4, it shows the tuner here, but it doesn't open the tuner on the
 * device" (Justin, 26 December 2026). The unit's own tuner opens from outside
 * only by the Control Change under SETUP > MIDI/Remote > Tuner, and that is
 * NONE as a unit comes. So the app's tuner has a button that sets it: read
 * which numbers the unit's other functions listen for, write one of the free
 * ones, and believe only what the unit then says it is on.
 *
 * The computer does the same (ForgeFX server/src/am4TunerSet.ts). THE TWO ARE
 * CHANGED TOGETHER. Pure: the frames, the pick and the words; bleWire sends.
 */
import { AM4, am4Float, am4Frame } from './fractal-sysex.mjs'

/** The settings of the Global block that hold a function's Control Change, the two volumes first. */
export const AM4_CC_SETTINGS = Object.freeze([0x46, 0x47, 0x48, 0x4a, 0x4b, 0x4c, 0x5d, 0x5e, 0x6e, 0x6f, 0x70, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76])
/** A tuner's 0 on one of these is silence: both have to answer, or nothing is written. */
export const AM4_VOLUME_CCS = Object.freeze([0x46, 0x47])
/** The numbers to give it, the likeliest free first: MIDI's own undefined controllers and no others. */
export const AM4_TUNER_CHOICES = Object.freeze([15, 14, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 102, 103, 104, 105, 106, 107, 108, 109, 110])
/** NONE, as the unit stores it: what is written back when it made something else of the number. */
export const AM4_TUNER_NONE = 128

/** The first number none of `taken` (what the other functions said) is on, or null. */
export const freeTunerCc = (taken) => AM4_TUNER_CHOICES.find((n) => !taken.includes(n)) ?? null

/** Ask which number one of those settings is on. */
export function buildAm4CcRead(pidHigh) {
  if (!AM4_CC_SETTINGS.includes(pidHigh)) throw new Error(`setting ${pidHigh} holds no MIDI number`)
  return am4Frame({ pidLow: AM4.GLOBAL, pidHigh, action: AM4.READ_LONG })
}

/** Write the Tuner setting: one of the choices, or back to NONE. */
export function buildAm4TunerSet(n) {
  if (n !== AM4_TUNER_NONE && !AM4_TUNER_CHOICES.includes(n)) throw new Error(`the Tuner setting is never written to ${n}`)
  return am4Frame({ pidLow: AM4.GLOBAL, pidHigh: AM4.TUNER_CC, action: AM4.SET, hdr4: 4, payload: am4Float(n) })
}

/** What the tuner says of the unit's own tuner screen (rig `unitTuner`), and its button, or null for nothing to say. */
export function unitTunerSays(state, name) {
  const unit = name || 'AM4'
  const byHand = `on the ${unit}, go to SETUP > MIDI/Remote > Tuner and choose a CC number nothing else uses, such as CC #15`
  if (state === 'none') return { words: `The ${unit}’s own tuner can’t open from here until its Tuner setting has a MIDI number. The app can choose a free one for you.`, button: `Open it on the ${unit} too` }
  if (state === 'asking') return { words: `Setting it up on the ${unit}…`, button: null }
  if (state === 'given') return { words: `Done. The ${unit}’s own tuner opens with this one from now on.`, tone: 'ok', button: null }
  if (state === 'failed') return { words: `That didn’t work. To do it by hand: ${byHand}.`, tone: 'warn', button: 'Try again' }
  if (state === 'old') return { words: `The computer app has to be updated before it can do that. Or do it by hand: ${byHand}.`, tone: 'warn', button: null }
  return null
}
