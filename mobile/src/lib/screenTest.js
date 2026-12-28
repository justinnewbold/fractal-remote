/*
 * CAN THE APP MOVE THE AM4'S OWN SCREEN? Developer → Testing, his account
 * only. A customer asked for it: "it would be great if, when you start to
 * change parameters, it switches to the detailed view on the AM4" (28
 * December 2026), and Justin said yes to a page that finds out.
 *
 * WHAT IS KNOWN. Fractal's units take a message that names a page by a
 * number (function 0x12). An FM3 opens its tuner page for 30 and goes back
 * to its layout for 8 (forgefx-midi telemetry.ts, off FM3-Edit). His own
 * recording of VP4-Edit has five, each answered: 72 just before he switched
 * pedals, 73 just before he changed scenes, 74 twice, and 24. That order
 * reads like the footswitches' modes, not a pedal's page, and turning a knob
 * there sent nothing of the kind. So which number shows what, and whether any
 * shows a pedal's settings, is what this asks.
 *
 * ONE NUMBER, ONE TAP. Never a run through them all: the unit's own buttons
 * may be among them, Save and Enter too. Pure; bleWire am4Page sends the one
 * frame, and components/ScreenTest draws the page.
 */
import { FN, MODELS, frame } from './fractal-sysex.mjs'

/** The page message for an AM4 (a VP4's wire swaps the model byte). */
export function buildAm4Page(n) {
  if (!Number.isInteger(n) || n < 0 || n > 127) throw Object.assign(new Error('A page number is 0 to 127.'), { status: 400 })
  return frame(MODELS.am4, FN.PAGE, [n])
}
/** The unit's word on it, `64 12 <code>`: 0 taken, 4 a message it does not know; null for any other frame. */
export const parseAm4Page = (f) => (Array.isArray(f) && f.length === 10 && f[4] === MODELS.am4 && f[5] === FN.REPLY && f[6] === FN.PAGE ? { code: f[7] } : null)

/** The numbers seen on a wire, with where. */
export const SEEN_PAGES = Object.freeze([
  { n: 72, from: 'VP4-Edit, before pedals' },
  { n: 73, from: 'VP4-Edit, before scenes' },
  { n: 74, from: 'VP4-Edit, twice' },
  { n: 24, from: 'VP4-Edit, last' },
  { n: 30, from: 'an FM3’s tuner' },
  { n: 8, from: 'an FM3, back home' }
])

/** What the unit's screen did, as he taps it. */
export const SCREEN_DID = Object.freeze(['Nothing', 'Its home screen', 'A pedal’s settings', 'Another footswitch mode', 'Its tuner', 'Something else'])

/** What the unit said, in words. */
export const pageAnswer = (code) => (code === null || code === undefined ? 'no answer' : code === 0 ? 'the unit took it' : `the unit refused it (code ${code})`)

/** One line of what was found, for the page, the copy and the log. */
export const pageLine = ({ n, code, did = null }) => `${n} (0x${n.toString(16).padStart(2, '0')}): ${pageAnswer(code)}${did ? ` · screen: ${did}` : ''}`
