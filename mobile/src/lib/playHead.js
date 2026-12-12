import { useSyncExternalStore } from 'react'

/*
 * PLAY'S PRESET AND SETLISTS, WHEN THEY ARE UP IN THE APP'S TOP BAR.
 *
 * On a phone held on its side, Play's preset row goes up into the top bar
 * where that buys bigger squares (lib/sidewaysPlay `headUp`: an AM4's four
 * scenes and four pedals). Play knows what the two buttons say; the top bar
 * is App's. So Play says it here, in plain words and numbers, and
 * components/PlayHead draws it in the bar. Null whenever the row is in
 * Play's own page, which is everywhere else.
 *
 * Only words: what a TAP on the buttons does stays with App, which already
 * owns both ways out of Play (All presets, Setlists), so nothing here can
 * open either by itself.
 *
 * And one thing more since 12 December 2026: what a HOLD on the preset does
 * (lib/playHolds: the preset's own menu). That menu is Play's, drawn by Play
 * and opened by Play, so while the preset is up in the bar Play leaves its
 * opener here (`setPlayHeadHold`) and the bar's button calls it. Null
 * wherever the hold is not offered, which is every account but his until
 * its switch, and then the button has no hold at all, as before.
 */
let head = null
let said = 'null'
const heard = new Set()

/** What the two buttons say now, or null to take them out of the bar. Says nothing when nothing changed. */
export function sayPlayHead(next) {
  const now = JSON.stringify(next ?? null)
  if (now === said) return
  said = now
  head = next ?? null
  for (const hear of heard) hear()
}

const listen = (hear) => {
  heard.add(hear)
  return () => heard.delete(hear)
}
const now = () => head

/** What Play last said, for the bar: `{ preset, sub, edge, setlists, where, on }`, or null. */
export const usePlayHead = () => useSyncExternalStore(listen, now, now)

let hold = null
const held = new Set()

/** What a hold on the bar's preset does now: Play's own opener of the preset's menu, or null for no hold. */
export function setPlayHeadHold(next) {
  const fn = typeof next === 'function' ? next : null
  if (fn === hold) return
  hold = fn
  for (const hear of held) hear()
}

const listenHold = (hear) => {
  held.add(hear)
  return () => held.delete(hear)
}
const holdNow = () => hold

/** The opener Play left for a hold on the bar's preset, or null. */
export const usePlayHeadHold = () => useSyncExternalStore(listenHold, holdNow, holdNow)
