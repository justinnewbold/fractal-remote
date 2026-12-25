/**
 * THE AM4'S RECEIPT FOR A CHANGE.
 *
 * "50% of the time you still get non-response ("didn't answer in time";
 * "refused") ... It's not gig-reliable yet - which would be my goal." (A
 * customer, 24 December 2026: an AM4 through a CME WIDI Jack.) Over Bluetooth
 * the app sent each change once and never looked at whether it had arrived,
 * so one lost message was a pedal that did nothing.
 *
 * AN AM4 ANSWERS EVERY CHANGE IT HEARS. In a recording of VP4-Edit driving a
 * real VP4 (Justin's, 16 December 2026: the AM4's own messages with the VP4's
 * model byte) all 99 changes were answered, each before anything asked after
 * it: scenes, presets, pedals, channels, knobs, saves and names. The codec
 * has the same off a real AM4, block placements among them (forgefx-midi
 * src/am4/setParam.ts isWriteEcho and isCommandAck). Two shapes, and both
 * begin with the change's own first twelve bytes (the unit, the block, the
 * setting, and what was done to it):
 *
 *   - a value set, or a place along a knob's travel: 64 bytes, with forty of
 *     data. The upper half of the value is in the data's third and fourth
 *     bytes, so the receipt for "on" is not the receipt for "off"; a scene's
 *     number is in the first.
 *   - a save, or a name: 18 bytes, with nothing after.
 *
 * IT SAYS THE CHANGE ARRIVED, NOT THAT IT WAS DONE. The codec: the same
 * receipt comes for a block that is not in the preset. Whoever needs to know
 * that (a block put in a slot) reads it back.
 *
 * Imports the codec's helpers and nothing else, so a test runs it whole.
 */
import { decode14, isFractal, unpackChunked } from './fractal-sysex.mjs'

/* What the frames say they do (forgefx-midi's action): a value, a place along a travel, a name, a save. */
const SET = 0x0001
const PLACE = 0x0002
const NAME = 0x000c
const SAVE = 0x001b
/* Where a scene is chosen: the one value that goes as a whole number, so it is told by its first byte. */
const PRESET_REG = 0x00ce
const SCENE = 0x000d

const HEAD = 12
const DATA = 40

/**
 * Whether `f` is the AM4's receipt for `out`, a change this device sent:
 *
 *   'same'   it is, and it says the very value that was sent
 *   'other'  it is for that setting, and says another value, or one that
 *            cannot be read
 *   null     it is not one (an answer to a question, another setting's, or
 *            the phone's own message come back)
 */
export function receiptOf(f, out) {
  if (!isFractal(f) || !isFractal(out) || out.length < 18) return null
  for (let i = 0; i < HEAD; i++) if (f[i] !== out[i]) return null
  const action = decode14(out[10], out[11])
  if (action === NAME || action === SAVE) return f.length === 18 && f.slice(HEAD, 16).every((b) => b === 0) ? 'same' : null
  if (action !== SET && action !== PLACE) return null
  if (f.length !== 64 || decode14(f[14], f[15]) !== DATA) return null
  const sent = unpackChunked(out.slice(16, 21), 4)
  const said = unpackChunked(f.slice(16, 21), 4)
  const scene = decode14(out[6], out[7]) === PRESET_REG && decode14(out[8], out[9]) === SCENE
  return (scene ? said[0] === sent[0] : said[2] === sent[2] && said[3] === sent[3]) ? 'same' : 'other'
}
