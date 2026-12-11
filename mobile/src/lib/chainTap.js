/**
 * A TAP ON "CHAIN", ON PLAY, OPENS THE CHAIN EDITOR.
 *
 * "On the play screen where it says chains, make it so that if you tap that,
 * it brings up the actual chain and edit. So you can edit the chain directly
 * from that." (Justin, 11 December 2026.) The heading over Play's pedals is a
 * button where Edit has a chain editor to open: one tap, and Edit comes up
 * with Edit chain already open, where it was More, then Edit chain (or the
 * + tile at the end of Edit's strip).
 *
 * WHERE: exactly where Edit itself offers Edit chain (lib/chainOnWire
 * `chainEditorHere`, asked with what Edit asks it with), and only where Play
 * has an Edit to open. Never a VP4, never over another preset's chain, and
 * over Bluetooth or a USB cable only where the wire answers the editor.
 * Everywhere else the heading is the plain word it always was.
 *
 * THE HAND-OFF is Quick build's (lib/quickBuild `askQuickBuild`): Play's tap
 * leaves an ask and opens Edit, and Edit takes it once, where its chain
 * editor is offered. It also says so to whoever is listening, because on a
 * window showing two sides Edit is already open beside Play and is never
 * mounted again. Ten seconds at most, so a tap long ago never opens an
 * editor by itself.
 *
 * It opens a screen and sends nothing: what the editor reads when it opens
 * (over Bluetooth, the preset whole) is the editor's own, as from More.
 *
 * Pure but for lib/chainOnWire, which imports nothing: a test reads it as it
 * is. Phone-only.
 */
import { chainEditorHere } from './chainOnWire.js'

/** Whether Play's CHAIN heading is a button: Play has an Edit to open (`opens`), and Edit offers its chain editor here. */
export const chainTapHere = ({ opens = false, vp4 = false, viaBle = false, caps = null, elsewhere = false } = {}) =>
  opens === true && chainEditorHere({ vp4, viaBle, caps, elsewhere })

/**
 * How far round the word a tap is taken. Hardly at all below it: the pedals
 * start eight points under the heading, and a thumb that lands just over a
 * pedal must never be a trip to Edit in the middle of a song.
 */
export const CHAIN_TAP_SLOP = { top: 12, bottom: 2, left: 12, right: 16 }

/** How long an ask waits for Edit. */
export const CHAIN_ASK_FOR_MS = 10000

let askedAt = 0
let asks = 0
const heard = new Set()

/** Play's tap: leave the ask, and tell an Edit that is already open. */
export const askChainEditor = (now = Date.now()) => {
  askedAt = now
  asks += 1
  for (const hear of [...heard]) {
    try {
      hear()
    } catch {
      /* A listener that throws never costs the tap its screen. */
    }
  }
}

/** How many asks there have been: what a screen watches to hear of a new one. */
export const chainAsks = () => asks

/** Hear of each ask as it is made. Gives back the way to stop hearing. */
export const onChainAsk = (hear) => {
  heard.add(hear)
  return () => {
    heard.delete(hear)
  }
}

/** Edit's side: whether an ask is waiting and fresh. Taken once, whatever the answer. */
export const takeChainAsk = (now = Date.now()) => {
  const fresh = askedAt > 0 && now - askedAt >= 0 && now - askedAt <= CHAIN_ASK_FOR_MS
  askedAt = 0
  return fresh
}

/** Whether an ask is waiting, without taking it. */
export const chainAskWaiting = (now = Date.now()) => askedAt > 0 && now - askedAt >= 0 && now - askedAt <= CHAIN_ASK_FOR_MS
