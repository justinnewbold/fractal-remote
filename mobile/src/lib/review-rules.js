/**
 * ASKING FOR A REVIEW: when, and the row in Settings.
 *
 * "Seems like we're hardly getting any reviews" (Justin, 23 December 2026:
 * five ratings in the US App Store, none showing on Google Play). Nothing had
 * ever asked. Two things do now:
 *
 *   the row     Settings → About → Rate Fractal Remote opens the app's own
 *               review page in this device's store.
 *   the stars   the store's own pop-up (Apple's AppStore.requestReview,
 *               Google's in-app review), on a copy built with
 *               expo-store-review in it: from the next store build.
 *
 * ONLY THE STORE'S OWN POP-UP EVER ASKS. Apple's guideline 5.6.1 disallows a
 * home-made one, so there is no card, no "are you enjoying it?" first, and
 * nothing is given for a review (both stores forbid it). Each store decides
 * whether it is shown at all (Apple: three times a year at most) and never
 * says, so nothing here claims it was.
 *
 * WHEN: the player has had a unit connected on DAYS_BEFORE different days,
 * and has just saved a preset, and has touched nothing for a few seconds
 * since. A save is the end of a piece of work, not the middle of a song. And
 * not again for ASK_AGAIN_DAYS.
 *
 * Imports nothing, so test/reviews.mjs runs all of it; lib/reviews.js is the
 * phone's side.
 */

export const REVIEW_KEY = 'fractal.review.v1'
export const DAYS_BEFORE = 4
export const ASK_AGAIN_DAYS = 120
/** After a save lands: past the Saved card, and only if nothing was tapped meanwhile. */
export const AFTER_SAVE_MS = 4000

export const RATE_ROW = 'Rate Fractal Remote'
/** The row's line, naming this device's own store and no other (Apple's 2.3.10). */
export const rateLine = (os) => (os === 'ios' ? 'Leave a review in the App Store' : 'Leave a review on Google Play')
/** Apple's documented link to an app's review form; Google Play's own page has the stars on it. */
export const REVIEW_PAGE = {
  ios: 'https://apps.apple.com/app/id6812916461?action=write-review',
  android: 'https://play.google.com/store/apps/details?id=cloud.newbold.fractalremote'
}

const DAY_MS = 24 * 60 * 60 * 1000
const two = (n) => String(n).padStart(2, '0')
/** The day it is where the player is. */
export const dayOf = (ms) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** What was kept on the device, or a fresh start for anything unreadable. */
export function readKept(text) {
  try {
    const k = JSON.parse(text)
    const days = Array.isArray(k?.days) ? [...new Set(k.days.filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)))].slice(0, DAYS_BEFORE) : []
    return { days, askedAt: Number(k?.askedAt) > 0 ? Number(k.askedAt) : 0 }
  } catch {
    return { days: [], askedAt: 0 }
  }
}

/** The same record with today in it, or the very same one when there is nothing to add (no write to make). */
export function withDay(kept, now) {
  const day = dayOf(now)
  return kept.days.length >= DAYS_BEFORE || kept.days.includes(day) ? kept : { ...kept, days: [...kept.days, day] }
}

/** Whether the store may be asked to show its stars now. A clock set back past the last ask is not a no for ever. */
export function reviewDue(kept, now) {
  if (kept.days.length < DAYS_BEFORE) return false
  return !kept.askedAt || now < kept.askedAt || now - kept.askedAt >= ASK_AGAIN_DAYS * DAY_MS
}
