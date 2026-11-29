/**
 * THE AXE-FX III'S NAME, SLOWLY CHANGING COLOUR (Justin, 28 November 2026:
 * "the real unit, it's words light up in like a rainbow slow pattern that
 * changes colors ... let's make the words on this one do the same thing").
 *
 * What the unit does, as its owners describe it on Fractal's forum: the lit
 * name on an Axe-Fx III Mark II's front is ONE colour at a time, and by
 * default ("cycle") it moves slowly through all the colours and round again,
 * at a pace that cannot be set. So the words here are one colour at a time
 * too, never a rainbow across the letters, and go round the colour wheel.
 * How long the unit takes for one turn is NOT KNOWN (nobody has timed it
 * here); 24 seconds is slow enough to read as the unit's and is his to
 * change by saying so.
 *
 * This is the app's own type in changing colour: no logo, lettering or
 * artwork of Fractal's (CLAUDE.md, Fractal's letter). Pure: no imports.
 */

/** One whole turn of the colours, in milliseconds. */
export const CYCLE_MS = 24000

/** Which unit names wear it: the Axe-Fx III only, by the name the card shows. */
export const cyclesFor = (label) => /^axe-?fx\s*(iii|3)\b/i.test(String(label || '').trim())

/** A hue (degrees) as 'rgb(r, g, b)', bright and a little soft so it reads on the dark card as on the light one. */
export function hueColor(deg, { s = 0.85, l = 0.62 } = {}) {
  const h = ((deg % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  const to = (v) => Math.round((v + m) * 255)
  return `rgb(${to(r)}, ${to(g)}, ${to(b)})`
}

/**
 * The stops an animation runs through: places from 0 to 1 and the colour at
 * each, round the wheel from red and back to red, so the loop has no jump.
 */
export function cycleStops(steps = 12) {
  const n = Math.max(3, Math.floor(steps))
  const inputRange = []
  const outputRange = []
  for (let i = 0; i <= n; i++) {
    inputRange.push(i / n)
    outputRange.push(hueColor((360 * i) / n))
  }
  return { inputRange, outputRange }
}

/** How often a colour held in plain state (a button's words, which take no animated colour) is moved on. */
export const STEP_MS = 200
/** The colour `ms` into a turn: bright for words on the dark page, deep for words on a lit (amber) button. */
export const colorAt = (ms, { lit = false } = {}) => hueColor((360 * (((ms % CYCLE_MS) + CYCLE_MS) % CYCLE_MS)) / CYCLE_MS, lit ? { s: 0.9, l: 0.22 } : undefined)
