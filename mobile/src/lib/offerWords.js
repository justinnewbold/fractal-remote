import { adapterKind, restartWords } from './bluetooth-gear.js'

/*
 * ANOTHER UNIT'S ADAPTER, THE ONLY ONE CONNECTED: the words that make the
 * offer the first thing on the page. Pure: a test runs it.
 *
 * "I can't switch over Bluetooth either." (Justin, 19 November 2026, report
 * bf90bfd6.) He stopped Bluetooth on his Axe-Fx III, picked the AM4 and then
 * the FM3, and tapped Connect eight times. Each time Apple's screen showed
 * the one adapter connected, the Axe-Fx III's WIDI Master, the app would not
 * take another unit's adapter without a tap (the 7 November rule), and the
 * one tap that moves it was a smaller button UNDER Connect and its hint,
 * which he never pressed. A customer the same morning, with one adapter and
 * two units: "couldn't find an option to change device".
 *
 * The rule stands: never taken by itself. What changes is where the answer
 * is. With such an adapter here the page says so in a sentence, the button
 * that uses it is the big one, and Connect under it becomes what it does
 * then: look for a different adapter.
 *
 * Kept on the phone, not in shared/bluetooth-gear, which is inside the
 * computer app: a browser has no Bluetooth to say this of.
 */

/** Over the button: why Connect chose nothing, and what the button does. `noun` is the device in hand (shared/device-word). */
export const offerNote = (adapter, unit, other, noun = 'phone') =>
  `${adapter || 'The adapter'} is the only adapter connected to this ${noun}, and it was set up for your ${other || 'other unit'}. If it is plugged into your ${unit || 'unit'} now, use it here.`

/** Connect's own label while the offer is up: what a tap on it does then. */
export const OFFER_LOOK = 'Look for a different adapter'

/**
 * This unit has an adapter of its own and it is not connected (report
 * d9a2f5fe: an FM3 whose WIDI Uhost the iPhone did not have, offered the
 * Axe-Fx III's WIDI Master). Said in the fault's colour over Connect, which
 * stays the big button; the other unit's adapter is offered small, under it.
 */
export const ownAwayNote = (own, unit, noun = 'phone') =>
  `${own || 'Its adapter'}, your ${unit || 'unit'}’s adapter, isn’t connected to this ${noun}. Tap Connect and choose it. If it isn’t there, it is switched off, or another phone, tablet or computer is connected to it.`

/*
 * APPLE'S SCREEN CLOSED TWICE WITH NOTHING THE APP CAN SEE (19 November
 * 2026, his third report that morning). His FM3's WIDI Uhost was connected
 * to the iPhone and the app's list never had it, through six trips to
 * Apple's screen; the app closed and opened again listed it at once, already
 * connected. So after a second miss in a row on an iPhone the page says the
 * step that worked. "Sometimes", because that is all that is known: why the
 * list goes stale is not, and mending it is native work.
 */
export const SEEN_NOT_HERE =
  'First, close the app completely (swipe it away) and open it again, then tap Connect. That usually brings the adapter back.'
/** How many times in a row Apple's screen has to close with nothing connected before that is said. */
export const SEEN_NOT_HERE_AFTER = 1

/*
 * LOOK FOR THE ADAPTER AGAIN, AND IT IS STILL NOT THERE (22 November 2026,
 * report 934e02be: "After update it can't connect.", an FM9 through a
 * Yamaha MD-BT01 on an iPhone). The adapter had answered for half an hour;
 * the app went to the background for twenty minutes, and from then on three
 * trips to Apple's screen each closed with no adapter connected to the
 * iPhone at all. The waiting screen said only "Finding MD-BT01 Bluetooth…"
 * and offered the same button again: the steps that have brought an adapter
 * back (restart it by what powers it, close the app, forget the pairing)
 * were on the Bluetooth page's card, which is only drawn for an adapter that
 * IS connected and silent.
 *
 * So after a look that ends with the adapter still away, the waiting screen
 * says what to try, in the order that costs least. WHY the adapter would not
 * come back is not known from the log (not listed in Apple's screen, listed
 * and not connecting, or connected and not seen by the app all end the same
 * way), so the steps cover the three.
 */

/** Over the steps. */
export const stillAwayHead = (adapter, noun = 'phone') => `${adapter || 'The adapter'} still isn’t connected to this ${noun}. Try these in order, then look again:`

/**
 * The steps, as { key, text }. `misses` is how many looks in a row have
 * ended with the adapter away: closing the app comes first from the second,
 * since by then Apple's screen has been through twice.
 */
export function stillAwaySteps({ adapter = null, unit = null, misses = 1 } = {}) {
  const kind = adapterKind(adapter)
  const restart = { key: 'restart', text: `${restartWords(unit, kind, adapter ? `the ${String(adapter).replace(/\s+Bluetooth$/i, '')}` : 'the adapter').long} Check the unit is switched on.` }
  const close = { key: 'close', text: 'Close the app completely and open it again. That usually brings the adapter back.' }
  const forget = { key: 'forget', text: 'Still nothing: open Settings, then Bluetooth, tap the ⓘ beside the adapter and Forget This Device. Then look again and tap it in Apple’s screen.' }
  const taken = { key: 'taken', text: 'An adapter connects to one device at a time. If another phone, tablet or computer has used it, turn Bluetooth off on that one. On an iPhone or iPad, turn it off in Settings → Bluetooth: Disconnect and Control Center often don’t let go of it.' }
  /* Closing the app is first, always: "the first thing to try should be force closing the app, that usually fixes it for me" (Justin, 22 November 2026). Another device holding the adapter next, in the reset steps' own words: "that isn't listed as something to check at all" (2 December 2026, report 544decf5). */
  return [close, taken, restart, forget]
}
