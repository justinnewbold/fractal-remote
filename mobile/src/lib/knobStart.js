/*
 * WHERE A KNOB STARTED: the dot on its dial, and two taps to go back to it.
 *
 * "It would be great if the original value is marked so you can always
 * return to it (see my screenshot idea)" (a customer with an FM9 on an iPad,
 * 29 December 2026: a teal dot outside the dial, on three knobs that had been
 * turned). Justin: "build the suggestions".
 *
 * WHAT STARTED MEANS. The value a setting had when the app first read its
 * block, since the preset was loaded or last saved. It is kept while the
 * preset is up, so closing a pedal and opening it again does not move it, and
 * it is each channel's and each model's own. A preset loaded again, another
 * preset, or a save starts it afresh. Nothing is asked of the unit for it.
 *
 * Only a setting that has moved from there has a dot. Two quick taps on the
 * dial send it back, as any turn is sent, and a tap that slid a point or two
 * is a tap: it writes nothing.
 *
 * Nothing here imports anything, so the tests run it as it is;
 * lib/knobStartHere is the panel's side.
 */

/** A touch this short, that moved no further than this, is a tap and not a turn. */
export const TAP_MS = 250
export const TAP_SLOP = 4
/** Two taps this close together go back. */
export const DOUBLE_TAP_MS = 400
/** A read is this old before what it said is kept for the preset: a scene's change can have the last channel's name over the new one's values for a moment. */
export const KEEP_AFTER_MS = 2500

/** Under the knobs, while one of them has moved. */
export const START_LINE = 'Where it started. Double-tap a knob to go back.'

export const isTap = ({ ms, moved }) => ms <= TAP_MS && moved <= TAP_SLOP

const num = (v) => typeof v === 'number' && Number.isFinite(v)
/** A setting with a value and a range: a read the computer could not finish has noughts and no ranges, and is nobody's start. */
const usable = (p) => num(p?.value) && num(p?.min) && num(p?.max) && p.max > p.min

/** The starts for a read's settings, laid over the ones already known (`was`), which stand. The same map back where there is nothing to add. */
export function withStarts(was, params) {
  let out = was
  for (const p of Array.isArray(params) ? params : []) {
    if (!usable(p) || out?.has(p.id)) continue
    if (out === was) out = new Map(was || [])
    out.set(p.id, p.value)
  }
  return out || new Map()
}

/** Where along its travel a value sits, as the dial draws it. */
const place = (v, p) => (p.log && p.min > 0 && v > 0 ? Math.log(v / p.min) / Math.log(p.max / p.min) : (v - p.min) / (p.max - p.min))

/** Whether a value has left its start by enough to say: never by the unit's own rounding of the same setting. */
export function hasMoved(param, value, start) {
  if (!num(value) || !num(start) || !num(param?.min) || !num(param?.max) || param.max <= param.min) return false
  return Math.abs(place(value, param) - place(start, param)) > 0.0005
}

/** What is kept for the preset that is up: one map of starts a block, channel and model. Another preset, another load or a save (`scope`) empties it. */
export function createStarts() {
  let scope = null
  let kept = new Map()
  const at = (s) => {
    if (s !== scope) {
      scope = s
      kept = new Map()
    }
    return kept
  }
  return {
    known: (s, key) => at(s).get(key) || null,
    /* What was kept first stands. */
    keep: (s, key, starts) => {
      const all = at(s)
      const both = new Map(starts || [])
      for (const [id, v] of all.get(key) || []) both.set(id, v)
      all.set(key, both)
    }
  }
}
