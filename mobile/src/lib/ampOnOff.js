/*
 * THE AMP'S OWN ON AND OFF, IN THE HOLD POP-UP, WHERE ITS PEDAL IS ITS BOOST.
 *
 * "On the amp since the amp turns the boost on and off when you tap the
 * pedal, can you add a button in the hold to edit menu on the amp only where
 * you can turn the amp block on and off as well as change the channels?"
 * (Justin, 2 December 2026, with the pop-up of his AM4's amp.)
 *
 * On an AM4 the amp's pedal on Play is its Out Boost (lib/am4-boost) and
 * never turns the amp off, so the amp itself was turned on and off in Edit
 * alone. Now the pop-up a hold opens, and the knobs panel of a big screen,
 * have a button that is the amp's own on and off: the block itself, sent by
 * writeBlockBypass as Edit's own On/Off sends it, for the scene the unit is
 * on. Only for an amp whose pedal is NOT its on and off (lib/am4-boost
 * ampPedal: an AM4's amp, its own and a second one alike); every other
 * pedal's tap already is, so it gets none.
 *
 * Pure: the rule and the words, run whole by test/amp-on-off.mjs. The
 * button is components/AmpOnOff.js.
 */
import { ampPedal } from './am4-boost.js'
import { titled } from './blockTitle.js'

/* The words on the button: what the amp is now, as the tile says "Amp off" (lib/am4-boost AMP_OFF). Lit while it is on. */
export const AMP_IS_ON = 'Amp on'
export const AMP_IS_OFF = 'Amp off'

/**
 * Whether the held block gets the button: the account has it (`open`), the
 * block is an amp whose pedal is not its on and off on this unit (`slug`,
 * lib/am4-boost pedalUnit's), and the chain has said whether it is on: a
 * button that guessed would be a guess sent to the unit.
 */
export function ampOnOffFor({ open = false, slug = '', block = null } = {}) {
  if (open !== true || !block) return false
  if (ampPedal(slug, block) === null) return false
  return typeof block.bypassed === 'boolean'
}

/** The button's words and what a screen reader hears, for the amp as it is now. */
export function ampOnOffWords(block) {
  const on = block?.bypassed === false
  const name = titled(block?.name || '') || 'The amp'
  return {
    label: on ? AMP_IS_ON : AMP_IS_OFF,
    a11y: `${name} is ${on ? 'on' : 'off'} in this scene. Turn it ${on ? 'off' : 'on'}`
  }
}
