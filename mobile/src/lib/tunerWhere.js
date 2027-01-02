/*
 * WHERE THE TUNER SHOWS: HERE AND ON THE UNIT, OR ON THE UNIT ALONE.
 *
 * "The app should facilitate 'I need the tuner' / 'I'm done with the tuner',
 * the app doesn't need to be the tuner as well" (a customer, 28 December
 * 2026), and Justin: "I like the tuner on the phone as well when you activate
 * it, but maybe we should have an option to turn it off on the phone and the
 * watch". So it is a choice, kept on the device: both, as it always was, or
 * the unit alone. Then Play's Tuner button turns the unit's own tuner on and
 * stays lit until it is tapped again, and nothing is drawn over Play.
 *
 * NEVER WITHOUT A TUNER. An AM4 or a VP4 opens its own only once its Tuner
 * setting has a MIDI number (lib/am4-tuner-set), and says so in the open's
 * answer: where it did not open, the tuner is drawn here whatever was chosen,
 * with the way to set it up. The other units open theirs with no such setting
 * and say nothing. In the demo there is no unit to look at.
 *
 * Pure: the device's half is lib/tunerWhereHere, and test/tuner-where.mjs
 * runs this.
 */
import { isAm4Like } from './device-slug.js'

const KEY = 'fractal.tuner.unitOnly'
/** The choice kept on the device: true for the unit alone. */
export const loadTunerOnly = (storage) => {
  try {
    return storage?.getItem(KEY) === '1'
  } catch {
    return false
  }
}
export function saveTunerOnly(only, storage) {
  try {
    storage?.setItem(KEY, only === true ? '1' : '0')
  } catch {
    /* Kept for this run by whoever asked; the next starts on both. */
  }
}

/* The units whose own tuner screen comes up with the app's: the FM3, FM9 and Axe-Fx III always, an AM4 or a VP4 when it says so. */
const ALWAYS = ['fm3', 'fm9', 'axefxiii']
/** Whether this unit's own tuner can be opened from the app at all, so the choice means something. */
export const unitTunes = (slug) => ALWAYS.includes(slug) || isAm4Like(slug)

/**
 * Where the tuner is now: 'off'; 'both', drawn here (and on the unit where it
 * opens there); 'unit', on the unit alone, nothing drawn here; or 'wait', for
 * the moment an AM4 has not yet said whether its own opened.
 *
 * `unitTuner` and `answered` are the rig's: what the open said of the unit's
 * own tuner, and whether it has been answered. A number the player has just
 * had set ('given') keeps this one drawn, with its "Done" on it: the next
 * open is the unit's alone.
 */
export function tunerWhere({ on = false, only = false, slug = '', unitTuner = null, answered = false, demo = false } = {}) {
  if (!on) return 'off'
  if (!only || demo || !unitTunes(slug)) return 'both'
  if (!isAm4Like(slug) || unitTuner === 'opened') return 'unit'
  return answered ? 'both' : 'wait'
}

/**
 * HOLDING THE TUNER BUTTON BRINGS IT BACK HERE. "How do I get the tuner to show
 * back on the screen? … Maybe we need to do a tap and hold on the tuner button
 * to switch that … right now it's confusing" (Justin, 1 January 2027): with
 * the unit alone chosen, nothing on Play said so, or said where to change it.
 * Now the button says what a hold does, whether it is lit or not, and a hold
 * puts the choice back to both and opens the tuner if it was off.
 *
 * Only where the tuner is not here: everywhere else there is nothing to hold
 * for, so a slow press stays a press (components/Press). `at` is tunerWhere's.
 */
export const tunerHoldShows = ({ at = 'off', only = false, slug = '', demo = false } = {}) => only === true && !demo && unitTunes(slug) && at !== 'both'
/** On the button, under its word (short: a third of a small phone), and as a screen reader says it. */
export const TUNER_HOLD_SAYS = 'Hold to show here'
export const TUNER_HOLD_HINT = 'Hold to show the tuner here'

/* An AM4 lets go of a tuner opened from outside after about this long with nobody keeping it up, and the app keeps none up once it has been off the screen (rig keepUnitTuner, bleWire keepUnitTuner). */
export const LETS_GO_MS = 15_000
/**
 * Back on the screen with the tuner on the unit alone: whether the unit has
 * let go of it by now, so the button must not go on saying it is up. Only an
 * AM4 or a VP4 does; `openedAt` later than `leftAt` is one opened from the
 * watch meanwhile.
 */
export const unitLetGo = ({ where, slug, leftAt = null, openedAt = null, now = Date.now() } = {}) =>
  where === 'unit' && isAm4Like(slug) && Number.isFinite(leftAt) && now - Math.max(leftAt, Number.isFinite(openedAt) ? openedAt : 0) >= LETS_GO_MS

/** The choice's words, by the unit's own name, or "unit" with none known. Two buttons share a small phone's width, and "App and Axe-Fx III" is wider than its half. */
export const TUNER_WHERE = 'Show the tuner on'
export const tunerWhereWords = (name) => {
  if (!name) return { both: 'App and unit', only: 'Unit only' }
  return { both: name.length > 4 ? 'Both' : `App and ${name}`, only: `${name} only` }
}
/** Under the choice on the tuner itself, since choosing the unit alone puts the tuner away, and the choice with it. */
export const tunerWhereBack = (name) => `If you pick ${tunerWhereWords(name).only}, hold the Tuner button to bring it back here.`
/** Under the choice in Settings, for each. */
export const TUNER_WHERE_BOTH_SAYS = 'The tuner opens here and on the unit.'
export const TUNER_WHERE_ONLY_SAYS = 'The Tuner button turns on the unit’s own tuner. Hold it to bring the tuner back here. If the unit’s tuner can’t open, the tuner shows here anyway.'
/** The line under Appearance in Settings while it is shut: the phone app's own, since the browser's Appearance has no such choice (shared/settings-words PLAY_SCREEN_HINT). Nothing there named the tuner, and the choice was not found. */
export const APPEARANCE_HINT = 'Tiles, colors, tuner, light or dark'
/** On the tuner, where the unit alone was chosen and it is drawn here all the same, with nothing else said of why. */
export const tunerHereInstead = (name) => `The ${name || 'unit'}’s own tuner didn’t open, so the tuner is showing here.`
/** Off Play, with the tuner on the unit alone: where it is, beside Stop tuner. */
export const tunerOnUnitSays = (name) => `The ${name || 'unit'}’s tuner is on.`
