/**
 * WHETHER THIS DEVICE'S AXE-FX III IS A MARK II, kept on the device.
 *
 * The rule, and why it cannot be asked of the unit, is lib/slots (the
 * browser's file too): an Axe-Fx III Mark II or Turbo holds 1,024 presets
 * and the original 512, and both answer as an Axe-Fx III. This is only
 * where the answer is kept: the player said so in Settings → My rig, or the
 * unit itself said it was on a preset from 512 up (lib/rig takePreset).
 *
 * One flag for the device, not one for each unit: a player has one Axe-Fx
 * III, and an original read as a Mark II only offers presets it then does
 * not have (the Bluetooth wire leaves its first 512 names alone: bleWire
 * gen3StoredName). Nothing here asks a unit anything.
 */
import { hydrate, sync } from './store'
import { loadMarkTwo, saveMarkTwo } from './slots'

/** As the device has it now; false until its storage has been read. */
export const markTwoKnown = () => loadMarkTwo(sync)

/** The same, once the storage has been read: what a unit being read is shaped by (lib/device detect). */
export async function markTwoSettled() {
  await hydrate()
  return loadMarkTwo(sync)
}

export const rememberMarkTwo = (on) => saveMarkTwo(on, sync)
