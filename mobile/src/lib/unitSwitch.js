/*
 * SWITCH UNIT IN ONE TAP, WHILE BLUETOOTH IS ON. Pure: a test runs it.
 *
 * "Users need to be able to switch almost immediately from Bluetooth device
 * to a new Bluetooth device" (Justin, 19 November 2026, reports bf90bfd6 and
 * d9a2f5fe). Changing unit was Stop, pick the unit, Connect, and with the
 * other unit's adapter not connected, Apple's screen as well.
 *
 * So the page that is drawn while Bluetooth is on has the units on it, and a
 * tap on another one switches. BLUETOOTH ALWAYS STOPS FIRST: the page keeps
 * its unit chips shut while it is on because a new unit's messages sent to
 * whatever is on the adapter froze an AM4 once. It comes straight back on
 * ONLY where that is safe and can work: the unit tapped has an adapter of
 * its own, it is another adapter than the one just in use, it is a Bluetooth
 * adapter and not a cable, and it is connected to the device now, or the app
 * can connect it by itself (since 28 December 2026). Anything else lands on
 * Connect with the unit already picked, one tap from there.
 */
import { CONNECTED_TAG, playingLines } from './relay-rules.js'

export { switchPlan } from './bleAdapters.js'

/** Over the units, while it is on. */
export const SWITCH_UNIT = 'Switch unit'
/** Under them: what a tap does, with nothing promised that the tap may not do. */
export const SWITCH_UNIT_HINT = 'Tap another unit to switch to it. Bluetooth stops first, then connects through that unit’s own adapter, if it has one.'

/*
 * AND EACH UNIT WITH AN ADAPTER OF ITS OWN AS A CARD UNDER WHICH UNIT.
 *
 * "Is there a way to set this up so it shows Bluetooth connections from
 * multiple devices as well?" (Justin, 28 December 2026, with Which unit
 * showing his three computers.) The phone keeps an adapter for each unit it
 * has reached over Bluetooth, so each is one card beside the computers', and
 * one tap goes to it. Drawn by the computers' own card (components/UnitCard).
 *
 * THE TAG SAYS ONLY WHAT IS KNOWN. READY is the adapter connected to the
 * device now; it says nothing of the unit behind it, which only answers once
 * it is asked. With no tag the adapter is not connected yet, or the device
 * cannot say. What the unit is on is known only for the one in use.
 */
export const READY_TAG = 'READY'
/**
 * The cards. `kept`: [{ unit, name, adapter, connected }], the units with a
 * Bluetooth adapter of their own; `using`: the unit in use over Bluetooth, or
 * null; `up`: whether it is connected; `here`: what it is on (relay-rules
 * playingOf).
 */
export function bluetoothCards({ kept = [], using = null, up = false, here = null } = {}) {
  return kept.map((k) => {
    const on = k.unit === using
    const tag = on ? (up ? CONNECTED_TAG : null) : k.connected ? READY_TAG : null
    const lines = on && up ? playingLines(here) : []
    const where = 'over Bluetooth'
    const heard = [k.name, where, k.adapter, tag ? tag.toLowerCase() : null, ...lines.map((l) => `${l.label} ${l.value}`)].filter(Boolean)
    return { key: `bluetooth:${k.unit}`, unit: k.unit, label: k.name, where, note: k.adapter || null, tag, on, plugged: on || k.connected === true, lines, said: heard.join(', ') }
  })
}

