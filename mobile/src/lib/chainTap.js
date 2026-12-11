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
 * `chainEditorHere`, asked with what Edit asks it with), only where Play
 * has an Edit to open, and only while the heading is the plain word (the
 * chain read and this preset's: while it says it is reading, or out of
 * date, it is a line of news and no button). Never a VP4, never over
 * another preset's chain, and over Bluetooth or a USB cable only where the
 * wire answers the editor. Everywhere else the heading is the plain word it
 * always was.
 *
 * THE HAND-OFF is Quick build's (lib/quickBuild `askQuickBuild`): Play's tap
 * leaves an ask and opens Edit, and Edit takes it once, where its chain
 * editor is offered. It also says so to whoever is listening, because on a
 * window showing two sides Edit is already open beside Play and is never
 * mounted again. Three seconds at most: long enough for Edit to be drawn,
 * and short enough that an ask Edit never took cannot open an editor on a
 * later, unrelated visit.
 *
 * PLAY IS A STAGE SCREEN, AND THE TAP SENDS NOTHING BY ITSELF. Through a
 * computer, on a USB cable and on an AM4 the editor opens at once, as from
 * More. Where opening it means reading the whole preset down a Bluetooth
 * adapter (half a minute and more, during which Play's own taps can be
 * late and dropped), the editor opens with that read WAITING for a tap of
 * its own (`chainAskDoes` 'held'): a thumb that landed on the heading in
 * the middle of a song costs one Done, never half a minute of the line.
 *
 * Pure but for lib/chainOnWire, which imports nothing: a test reads it as it
 * is. Phone-only.
 */
import { chainEditorHere } from './chainOnWire.js'

/**
 * Whether Play's CHAIN heading is a button: Play has an Edit to open
 * (`opens`), the heading is the plain word (`chain` is the rig's own word
 * for the read: 'ok'), and Edit offers its chain editor here. `elsewhere`
 * is Edit's own notion of it, which also counts a chain drawn from memory
 * before its read has landed (components/ChainWait, `editing`).
 */
export const chainTapHere = ({ opens = false, chain = null, vp4 = false, viaBle = false, caps = null, elsewhere = false } = {}) =>
  opens === true && chain === 'ok' && chainEditorHere({ vp4, viaBle, caps, elsewhere })

/**
 * What Edit does with an ask it has just taken. 'leave': nothing, where the
 * editor is already open (a second tap never starts a read that was
 * waiting), or Rename is open (whatever is typed there is written only by
 * its own button, and Edit cannot see whether anything is). 'held': open the
 * editor with its read waiting for a tap, where that read is the slow one
 * (lib/bleSwitch gridReadTakesLong). 'open': open it, as More's row does.
 */
export const chainAskDoes = ({ open = false, renaming = false, slow = false } = {}) =>
  open === true || renaming === true ? 'leave' : slow === true ? 'held' : 'open'

/** What the log says Edit did with the tap, after the tap's own line: a tap that changed nothing is never a tap with no line after it. */
export const CHAIN_ASK_SAID = Object.freeze({
  open: 'Edit chain opened',
  held: 'Edit chain opened, its read waiting for Read the chain',
  leave: 'left as it is: Edit chain or Rename is open already'
})

/**
 * Whether a held editor's read no longer has to wait: the unit is on its
 * USB cable now, or the link is through a computer, where the read is a
 * moment. By what IS so, never by the read not being known to be slow: with
 * no capabilities for a moment (an adapter reconnecting) the hold stays, or
 * the half-minute read would start by itself, which is what the hold is for.
 */
export const chainHoldOver = ({ onCable = false, caps = null } = {}) =>
  onCable === true || (caps !== null && typeof caps === 'object' && caps.via !== 'bluetooth')

/**
 * How far round the word a tap is taken. Hardly at all below it: the pedals
 * start eight points under the heading, and a thumb that lands just over a
 * pedal must never be a trip to Edit in the middle of a song. And less above
 * it than the least gap under the scenes (twelve points), so there is always
 * clear air between a scene and this.
 */
export const CHAIN_TAP_SLOP = { top: 8, bottom: 2, left: 12, right: 16 }

/** How long an ask waits for Edit. */
export const CHAIN_ASK_FOR_MS = 3000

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
