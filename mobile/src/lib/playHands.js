/*
 * PLAY'S OWN HANDS, FOR WHAT IS DRAWN BESIDE IT (the iPhone Duo's Gig and
 * Preset tiles sides: lib/duoExtras). Previous, Next and "load this preset"
 * are Play's (screens/Stage `step`, `goTo`: the load, and in a setlist the
 * song's own scene and tempo after it), and a side beside Play must do
 * exactly those and nothing of its own. So Play leaves them here after each
 * draw, with what it knows of the presets, and a side asks.
 */
let hands = null
let mark = ''
const heard = new Set()

/** Play, after a draw: its hands as they are now. `sign` says when a side has something new to draw. */
export function setPlayHands(next, sign = '') {
  hands = next
  if (sign === mark) return
  mark = sign
  for (const fn of heard) fn()
}

export const playHands = () => hands
export const handsMark = () => mark
export const watchHands = (fn) => {
  heard.add(fn)
  return () => heard.delete(fn)
}
