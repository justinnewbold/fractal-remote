/*
 * THE DUO'S OTHER THREE: TOP AND BOTTOM, EDIT ACROSS THE FOLD, STAGE VIEW
 * ACROSS THE FOLD (17 December 2026).
 *
 * "What suggestions do you have to improve the iPhone duo layout? Right now
 * we're not optimizing everything the way that we should be able to", then,
 * of three pictures (in the session's scratchpad, not the repository): "Yes,
 * build all three". Each is a Duo extra of its own (lib/duoExtras
 * DUO_EXTRAS: 'stack', 'editSpread', 'stageSpread'), his account only, on
 * until switched off in Settings → Play screen.
 *
 * Only Play knew where the fold was (lib/foldSeam). These are the rules for
 * the rest, and nothing here imports anything, so the tests run it as it is.
 * NONE OF IT HAS BEEN SEEN ON A DUO: the numbers are the plan's (docs/
 * two-sides: 951 by 669 opened, an 84-point strip down one side).
 */

/** What a screen keeps clear either side of the fold, in points: nothing you press is on the crease. */
export const FOLD_BAND = 8

/** The least width of a window held upright for it to be the Duo opened with the fold across the middle: every iPhone is far narrower upright (a Pro Max is 440). */
export const UPRIGHT_WIDE = 600

const num = (n) => Math.max(0, Number(n) || 0)

/**
 * Whether this is the Duo opened and held with its fold ACROSS the middle:
 * an iPhone (never an iPad, `pad`), a window taller than wide, and at least
 * UPRIGHT_WIDE across. lib/twoSides twoSidesOn answers no there (it wants a
 * window wider than tall), and so did everything before this: the fold ran
 * through the middle of Play.
 */
export function duoUpright({ os = '', pad = false, width = 0, height = 0 } = {}) {
  const w = num(width)
  const h = num(height)
  return os === 'ios' && pad !== true && w >= UPRIGHT_WIDE && h > w
}

/**
 * Where the top and bottom halves meet: the fold is the middle of the whole
 * screen (`screen`, its height), and the sides' frame starts `top` points
 * down it (under the top bar) and is `height` tall. Answers how tall Play's
 * half is and the tool's, each clear of the fold by FOLD_BAND, or null where
 * the fold does not fall inside the frame with room either side.
 */
export function stackSplit({ screen = 0, top = 0, height = 0, band = FOLD_BAND } = {}) {
  const s = num(screen)
  const t = num(top)
  const h = num(height)
  if (!s || !h) return null
  const at = s / 2 - t
  const play = Math.round(at - band)
  const tool = Math.round(h - at - band)
  if (play < 120 || tool < 120) return null
  return { play, tool, band }
}

/**
 * Two columns either side of a fold running down a screen: the fold at the
 * middle of the whole screen (`screen`, its width), the area starting `x`
 * points along it and `width` wide. Answers the left column's width and the
 * right's, each clear of the fold by FOLD_BAND, or null where the fold does
 * not fall inside with room either side (then the screen is drawn as it was).
 */
export function foldColumns({ screen = 0, x = 0, width = 0, band = FOLD_BAND, least = 240 } = {}) {
  const s = num(screen)
  const w = num(width)
  if (!s || !w) return null
  const at = s / 2 - num(x)
  const first = Math.round(at - band)
  const second = Math.round(w - at - band)
  if (first < least || second < least) return null
  return { first, second, band }
}
