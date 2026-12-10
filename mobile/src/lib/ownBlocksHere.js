/*
 * WHERE THE PHONE'S OWN NAMES ARE HANDED TO THE CHAIN READ (lib/ownBlocks).
 *
 * lib/device reads the chain and must not learn about catalogs or accounts
 * (it imports neither, and dozens of tests copy it alone), so it takes a
 * namer instead (setChainNamer), and this file is the one place that sets
 * it: imported once, by App.js, for what it does on the way in.
 *
 * Asked at every read: which unit the computer has (the rig's own slug for
 * it) and whether this account is offered the names: his alone
 * (lib/bluetooth bluetoothAdmin, the sign-in kept on the device) until
 * lib/features OWN_BLOCKS_THROUGH_COMPUTER_FOR_EVERYONE says everybody.
 */
import { setCaptureHold, setChainNamer } from './device'
import { FM9_NAM_NOT_YET } from './nam-install'
import { getState } from './rig'
import { am4NamAddHere, am4NamKnobsOverBluetooth, bluetoothAdmin, fm9NamSeen, noteFm9Nam, ownKnobsLevel } from './bluetooth'
import { AM4_NAM_THROUGH_COMPUTER_FOR_EVERYONE, OWN_BLOCKS_THROUGH_COMPUTER_FOR_EVERYONE } from './features'
import { am4NamInPalette, nameAm4Nam, nameOwnBlocks, ownCellName, ownInChainEditor, ownInPalette, ownUnit } from './ownBlocks'

/* Whether this account is offered the phone's own names for a unit's blocks through the computer. */
const openHere = () => bluetoothAdmin() === true || OWN_BLOCKS_THROUGH_COMPUTER_FOR_EVERYONE

/** The chain editor's list of blocks to add, with the unit's own blocks in it for the accounts they are named for (lib/ownBlocks ownInPalette). */
export const ownPaletteHere = (list) => am4NamInPalette(ownInPalette(list, getState().deviceSlug, openHere(), fm9NamSeen()), getState().deviceSlug, am4NamHere() && am4NamAddHere())

/** The chain as the chain editor takes it: a block named here is one it can move and remove (lib/ownBlocks ownInChainEditor). */
export const ownChainHere = (blocks) => ownInChainEditor(blocks, openHere())

/** A grid cell's name as the phone has it, for Quick build's log line (lib/ownBlocks ownCellName). Log only, so not behind the account's switch: it changes nothing on a screen. */
export const ownCellNameHere = (cell) => ownCellName(cell, getState().deviceSlug)

/* And an AM4's NAM block through the computer (lib/ownBlocks nameAm4Nam): his account, until lib/features AM4_NAM_THROUGH_COMPUTER_FOR_EVERYONE; its knobs by the switch they have over Bluetooth. */
const am4NamHere = () => bluetoothAdmin() === true || AM4_NAM_THROUGH_COMPUTER_FOR_EVERYONE
/* An FM9 that lists a NAM block through the computer has said it knows the block (lib/fm9Nam): NAM is offered on an FM9 on this device from then on. */
const noteNamOnFm9 = (blocks) => {
  if (ownUnit(getState().deviceSlug) === 'fm9' && Array.isArray(blocks) && blocks.some((b) => b && b.slug === 'nam')) noteFm9Nam()
  return blocks
}
setChainNamer((blocks) => nameAm4Nam(noteNamOnFm9(nameOwnBlocks(blocks, getState().deviceSlug, bluetoothAdmin() === true || OWN_BLOCKS_THROUGH_COMPUTER_FOR_EVERYONE, ownKnobsLevel(bluetoothAdmin() === true))), getState().deviceSlug, am4NamHere(), am4NamKnobsOverBluetooth(), am4NamAddHere()))
/* An FM9 that has not shown a NAM block here is asked nothing of its captures (lib/device captureAsksNow), whichever way it is connected. */
setCaptureHold(() => (ownUnit(getState().deviceSlug) === 'fm9' && !fm9NamSeen() ? FM9_NAM_NOT_YET : null))
