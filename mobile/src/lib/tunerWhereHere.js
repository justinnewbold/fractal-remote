import { useEffect, useRef, useSyncExternalStore } from 'react'
import { AppState } from 'react-native'

import { logDebug } from './debugLog'
import { useDemo } from './demo'
import { getState, useRig, writeTuner } from './rig'
import { sync, watch } from './store'
import { loadTunerOnly, saveTunerOnly, tunerHoldShows, tunerWhere, unitLetGo } from './tunerWhere'

/* The device's half of lib/tunerWhere: the choice as kept, and where the tuner is now for the rig on screen. */
const readOnly = () => loadTunerOnly(sync)
export const useTunerOnly = () => useSyncExternalStore(watch, readOnly, readOnly)
export function setTunerOnly(only) {
  saveTunerOnly(only, sync)
  logDebug('tuner', only ? 'the tuner is to show on the unit alone' : 'the tuner is to show here and on the unit')
}

const ofOn = (s) => s.tunerOn
const ofSlug = (s) => s.deviceSlug
const ofUnitTuner = (s) => s.unitTuner
const ofAnswered = (s) => s.tunerAnswered
/** lib/tunerWhere tunerWhere, for the rig on screen. */
export function useTunerWhere() {
  return tunerWhere({ on: useRig(ofOn), only: useTunerOnly(), slug: useRig(ofSlug), unitTuner: useRig(ofUnitTuner), answered: useRig(ofAnswered), demo: useDemo() })
}

/**
 * The tuner on this screen, now and from now on: the choice put back to both
 * if it was the unit alone, and the tuner opened if it was off. What a hold on
 * Play's Tuner button does, and Tuner picked for the other half in Split
 * View's list, which is somebody asking for it on the screen.
 */
export function showTunerHere() {
  if (readOnly()) setTunerOnly(false)
  return getState().tunerOn ? undefined : writeTuner(true)
}

/** What holding the Tuner button does for the rig on screen, or undefined where there is nothing to hold for (lib/tunerWhere tunerHoldShows). */
export function useTunerHold() {
  const offered = tunerHoldShows({ at: useTunerWhere(), only: useTunerOnly(), slug: useRig(ofSlug), demo: useDemo() })
  return offered ? showTunerHere : undefined
}

/**
 * THE APP BACK ON THE SCREEN AFTER THE UNIT HAS LET GO (unitLetGo): the tuner
 * goes off here too, by the close it would get from the button, so Play never
 * says Stop tuner over an AM4 back on its preset. Drawn nowhere; asked once,
 * by App.
 */
export function useTunerLetsGo(where) {
  const slug = useRig(ofSlug)
  const on = useRig(ofOn)
  const now = useRef({ where, slug, openedAt: null, leftAt: null })
  now.current = { ...now.current, where, slug }
  useEffect(() => {
    now.current.openedAt = on ? Date.now() : null
  }, [on])
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'background') now.current.leftAt = Date.now()
      if (status !== 'active') return
      const gone = unitLetGo(now.current)
      now.current.leftAt = null
      if (!gone) return
      logDebug('tuner', 'back on the screen: the unit has let go of its own tuner by now, so it is off here too')
      writeTuner(false)
    })
    return () => sub.remove()
  }, [])
}
