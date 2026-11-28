/*
 * A SCREEN WITH A FOLD DOWN ITS MIDDLE, AND PLAY'S TWO HALVES EITHER SIDE
 * OF IT.
 *
 * "I just got my iPhone duo. Here is a screenshot in landscape mode with
 * the iPhone duo open into dual screen and remember I now have the android
 * version, the pixel fold as well, so we gotta make sure that they look
 * good on both of those devices" (Justin, 28 November 2026). His picture:
 * the Duo opened and held sideways, 951 by 669 points with its 84-point
 * strip down the right (the plan's own numbers, docs/two-sides), Play alone
 * and filling the screen (lib/squarePlay) with eight scenes three across on
 * the left and twelve pedals four across on the right. Every tile was one
 * width, so the scenes' half was three sevenths of the row and the line
 * between the halves sat 53 points left of the fold: THE FOLD RAN DOWN THE
 * FIRST COLUMN OF PEDALS (Wah, Cab, Flanger).
 *
 * So where the screen has a fold, the two halves are EQUAL (squarePlay
 * tilePlan `seam`), Play is centred on the screen (lib/playShape foldInset,
 * whatever the size step), and the gap between the scenes and the chain is
 * the fold. Each half's tiles are as wide as their own half allows.
 *
 * WHICH SCREENS. Nothing says "this is a fold" to the app on Android, and
 * on an iPhone the fold sensor's readings are still only logged
 * and drawn from nowhere. So, by what Play can measure of itself:
 *
 *   an iPhone   one side of the screen kept clear and not the other, by at
 *               least STRIP_LEAST: the Duo's strip. An iPhone on its side
 *               keeps the same down both; an iPad keeps none.
 *   Android     Play wider than tall, between FOLD_NARROW and FOLD_WIDE
 *               across, and no more than FOLD_ASPECT times as wide as tall:
 *               a Pixel Fold opened is about 841 by 673, a Galaxy Fold
 *               close to it. A tablet on its side is wider for its height
 *               (1280 by 800). A small 4:3 Android tablet reads as one too,
 *               and gets equal halves, which costs it nothing.
 *
 * Only with Play alone and opened up: in a side of two the divider already
 * sits on the fold, and a phone is a phone.
 *
 * Nothing here imports anything, so the tests run it as it is.
 */

/** The least one side's clear strip is wider than the other's for an iPhone to be the Duo opened (its strip is 84). */
export const STRIP_LEAST = 40
/** An Android fold opened: Play at least this wide... */
export const FOLD_NARROW = 600
/** ...and no wider than this... */
export const FOLD_WIDE = 1000
/** ...and no more than this many times as wide as it is tall. */
export const FOLD_ASPECT = 1.5

const num = (n) => Math.max(0, Number(n) || 0)

/**
 * Whether Play's screen has a fold down its middle. `wide` is Play opened
 * up (lib/playShape), `across` and `tall` Play's own width and height,
 * `left` and `right` the screen's side insets, `inSide` Play in a side of
 * two.
 */
export function foldSeam({ os = '', wide = false, inSide = false, across = 0, tall = 0, left = 0, right = 0 } = {}) {
  if (wide !== true || inSide === true) return false
  const w = num(across)
  const h = num(tall)
  if (!w || !h || w <= h) return false
  if (os === 'ios') return Math.abs(num(left) - num(right)) >= STRIP_LEAST
  if (os === 'android') return w >= FOLD_NARROW && w <= FOLD_WIDE && w / h <= FOLD_ASPECT
  return false
}
