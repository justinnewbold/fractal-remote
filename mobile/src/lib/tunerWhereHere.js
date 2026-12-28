import { useEffect, useRef, useSyncExternalStore } from 'react'
import { AppState } from 'react-native'

import { logDebug } from './debugLog'
import { useDemo } from './demo'
import { useRig, writeTuner } from './rig'
import { sync, watch } from './store'
import { loadTunerOnly, saveTunerOnly, tunerWhere, unitLetGo } from './tunerWhere'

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
