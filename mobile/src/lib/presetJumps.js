/* Generated from src/lib/presetJumps.js by scripts/sync-relay-rules.mjs.
 * Do not edit. Change the source and run `npm run sync:rules`; the test suite
 * fails on any difference between the two. */

/**
 * Where the quick-jump buttons land, for the unit that is actually plugged in.
 *
 * A gen-3 unit holds 512 presets and wants hundreds; an AM4 holds 104 and
 * wants twenties. That is one rule, not two: about five stops, each on a round
 * number a player can read at a glance in the dark.
 *
 * So the step is the largest round number that still fits five of them —
 * 512/5 is 102.4, and the largest round step at or under that is 100; 104/5 is
 * 20.8, and the answer is 20. Nothing here is device-specific, which is the
 * point: an Axe-Fx II's 384 slots get fifties and a unit nobody has plugged in
 * yet gets whatever its own count deserves.
 *
 * The ladder bottoms out at 10, so a list shorter than fifty gets no buttons
 * at all. That is deliberate rather than a floor bolted on: a VP4's handful of
 * slots is already one thumb-flick from top to bottom, and a row of jumps over
 * it would be furniture.
 */
const STEPS = [10, 20, 25, 50, 100, 200, 250, 500]

/*
 * EXCEPT THE FOUR WHOSE EDITORS HAVE STEPS OF THEIR OWN (12 December 2026).
 *
 * "Let's also change the quick preset numbers to match what the editing
 * official axe edit programs use": an AM4 in sixteens, an FM3 and an FM9 in
 * sixty-fours, an Axe-Fx III in hundred-and-twenty-eights. A player who
 * knows "my leads are in the 384s" from Axe-Edit finds them under the same
 * number here. On an AM4 a sixteen is four banks, so the stops open the
 * banks A, E, I, M, Q, U and Y.
 *
 * By the unit's slug (shared/device-slug.mjs), not its size: an FM3 and an
 * original Axe-Fx III both hold 512 and step differently. Every other unit
 * (an Axe-Fx II, an AX8, a VP4, one nobody has plugged in yet) keeps the
 * round-number rule above.
 *
 * His lists ended on the top of the last range (112, 512, 1024). Those are
 * one past the last preset (103, 511, 1023), so no button is drawn for them:
 * the last button is the unit's own last preset (jumpsFor). An
 * Axe-Fx III that holds 1,024 gets 512 to 896 as well, from its count, with
 * nothing more here.
 */
const UNIT_STEPS = { am4: 16, fm3: 64, fm9: 64, axefxiii: 128 }

/** The step for a unit of this many slots, or 0 when it is too short to bother. */
export const jumpStep = (total, unit) => {
  if (!Number.isFinite(total) || total <= 0) return 0
  /* Asked as a number, so a slug such as "constructor" is never taken for a step. */
  if (typeof unit === 'string' && Number.isInteger(UNIT_STEPS[unit])) return UNIT_STEPS[unit]
  const ideal = total / 5
  for (let i = STEPS.length - 1; i >= 0; i -= 1) if (STEPS[i] <= ideal) return STEPS[i]
  return 0
}

/**
 * The stops themselves, in order.
 *
 * AND 0 FIRST: "Add zero slot to the quick jump presets" (Justin, 27 October
 * 2026), so the top of the list is one tap away too.
 *
 * AND THE LAST PRESET LAST: "On the quick preset choosing, put the last
 * possible preset as well. AX3 - 1024, AM4/VP4 - 112, FM3/FM9 - 512"
 * (Justin, 14 December 2026). His numbers are the counts; the last preset
 * is one less (1023, 511, 103 on an AM4), so that is the button, and it
 * lands on the unit's own last preset. It used to be left off as a button
 * to the bottom of a list, which is exactly what he asked for.
 */
export const jumpsFor = (total, unit) => {
  const step = jumpStep(total, unit)
  if (!step) return []
  const out = [0]
  for (let n = step; n < total; n += step) out.push(n)
  const last = Math.floor(total) - 1
  if (last > out[out.length - 1]) out.push(last)
  return out
}
