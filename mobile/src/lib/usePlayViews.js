import { useSyncExternalStore } from 'react'

import { useBluetoothAdmin } from './bluetooth'
import { PLAY_VIEWS_FOR_EVERYONE } from './features'

/**
 * Whether whoever is signed in on this device has Play's layouts (lib/playView:
 * Settings → Appearance → Layout, and the preset tiles on Play): everybody, by
 * features PLAY_VIEWS_FOR_EVERYONE; with that off, his account by the sign-in
 * kept here.
 */
export const usePlayViews = () => {
  const his = useBluetoothAdmin()
  return PLAY_VIEWS_FOR_EVERYONE || his
}

/*
 * HOW PLAY IS HELD, said by Play itself (screens/Stage, from its own shape)
 * and read by Settings → Appearance → Layout (components/PlayLayout, through
 * lib/layoutRoom), so the two never disagree about which posture's layout is
 * being chosen. It outlives Play's own screen: Settings takes its place.
 */
const heard = new Set()
const NOTHING_YET = { posture: 'phone', across: 0, side: false, row: 0, fold: false, low: false, kept: null, drawn: null, why: null }
let now = NOTHING_YET
/**
 * Said by Play: its posture, how wide it is (`across`), whether it is in a
 * side of two (`side`), and on a big screen the room its layouts are offered
 * by (`row`, `fold`, `low`), the one kept, the one drawn and why they differ
 * (lib/playView bigDrawn).
 */
export function notePlayPosture(posture, more = null) {
  const m = more ?? {}
  const next = {
    posture,
    across: Math.round(Number(m.across) || 0),
    side: m.side === true,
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
