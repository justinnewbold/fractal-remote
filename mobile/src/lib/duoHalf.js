/*
 * THE iPHONE DUO'S TWO HALVES, FOR A POP-UP (lib/duoExtras sheetHalf). The
 * app says where the halves are while the Duo is opened and the extra is
 * on (null otherwise), and where the last touch landed; components/Sheet
 * asks as it opens. Kept here, outside any component, because a sheet is
 * drawn in its own window and is not handed the app's frame.
 */
import { sheetHalf } from './duoExtras'

let halves = null
let lastX = null

/** The halves now ({ first, second, left }), or null for "no halves": every other device, the Duo closed, the extra off. */
export const setDuoHalves = (h) => {
  halves = h && h.first > 0 && h.second > 0 ? { first: h.first, second: h.second, left: h.left || 0 } : null
}

/** Where a touch landed across the window. */
export const noteTouchAt = (x) => {
  if (Number.isFinite(x)) lastX = x
}

/** Where a sheet opening now goes: { at, width }, or null for the whole window as always. */
export const halfForSheet = () => (halves ? sheetHalf({ ...halves, x: lastX }) : null)
