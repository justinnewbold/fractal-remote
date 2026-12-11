import { useSyncExternalStore } from 'react'

import { useBluetoothAdmin } from './bluetooth'
import { PLAY_VIEWS_FOR_EVERYONE } from './features'

/**
 * Whether whoever is signed in on this device has Play's views (lib/playView:
 * the round View button on the top bar and the preset tiles on Play): his
 * account, by the sign-in kept here, until features PLAY_VIEWS_FOR_EVERYONE.
 */
export const usePlayViews = () => {
  const his = useBluetoothAdmin()
  return PLAY_VIEWS_FOR_EVERYONE || his
}

/*
 * HOW PLAY IS HELD, said by Play itself (screens/Stage, from its own shape)
 * and read by the View sheet on the top bar, so the two never disagree about
 * which posture's view is being chosen. And what the tiles fell back to.
 */
const heard = new Set()
let now = { posture: 'phone', fell: null, row: 0, fold: false, low: false, kept: null, drawn: null, why: null }
/**
 * Said by Play: its posture, what the tiles fell back to, and on a big
 * screen (`more`) the room its views are offered by (`row`, `fold`, `low`),
 * the view kept, the one drawn and why they differ (lib/playView bigDrawn).
 */
export function notePlayPosture(posture, fell = null, more = null) {
  const m = more ?? {}
  const next = {
    posture,
    fell,
    row: Math.round(Number(m.row) || 0),
    fold: m.fold === true,
    low: m.low === true,
    kept: m.kept ?? null,
    drawn: m.drawn ?? null,
    why: m.why ?? null
  }
  if (Object.keys(next).every((k) => now[k] === next[k])) return
  now = next
  for (const fn of heard) fn()
}
const subscribe = (fn) => {
  heard.add(fn)
  return () => heard.delete(fn)
}
const get = () => now
export const usePlayPosture = () => useSyncExternalStore(subscribe, get, get)
