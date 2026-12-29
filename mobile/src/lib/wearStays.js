import { useEffect, useRef, useSyncExternalStore } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { logDebug } from './debugLog'

/*
 * WHETHER THE WATCH GOES ON WORKING WITH THE ANDROID PHONE LOCKED.
 *
 * "Why does the phone app have to stay open?" (Justin, 28 December 2026.) On,
 * unless it is switched off, since that is what an iPhone's watch does with
 * no asking; a switch, since it costs battery and the phone is the player's
 * (components/WearStays, on Settings → Help → Wear OS watch). Kept on the
 * device, and only ever asked where the phone's half can do it (its `wakes`).
 */
export const WEAR_STAYS_KEY = 'fractal.wear.stays'

let on = true
const watchers = new Set()
const tell = () => {
  for (const fn of watchers) fn()
}

AsyncStorage.getItem(WEAR_STAYS_KEY)
  .then((kept) => {
    if (kept !== 'off') return
    on = false
    tell()
  })
  .catch(() => {})

export const wearStays = () => on

export function setWearStays(next) {
  on = next === true
  logDebug('watch', `works with the phone locked: ${on ? 'on' : 'off'}`)
  AsyncStorage.setItem(WEAR_STAYS_KEY, on ? 'on' : 'off').catch(() => {})
  tell()
}

const subscribe = (fn) => {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

export const useWearStays = () => useSyncExternalStore(subscribe, wearStays, wearStays)

/**
 * Kept by Play (lib/watchBridge): the phone's half is asked to keep the app
 * going for the watch when it leaves the screen, for as long as Play is there
 * (`here`), the switch is on, and a unit has been reached once since Play came
 * up (`reached`): a phone put down with no rig is left to sleep. Once, not
 * now, because the connection drops and comes back while the phone is locked,
 * and letting go of the app there would be the end of it. `watch` hands over
 * the native half, whose `stay` only an Android build that can do this has.
 */
export function useWearStay(watch, { here = false, reached = false } = {}) {
  const wanted = useWearStays()
  const once = useRef(false)
  if (reached) once.current = true
  const ask = here && wanted && once.current
  useEffect(() => {
    if (!ask) return undefined
    const native = watch()
    if (!native?.stay) return undefined
    native.stay(true)
    return () => native.stay(false)
  }, [ask])
}
