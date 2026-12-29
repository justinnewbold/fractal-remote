import { useSyncExternalStore } from 'react'
import { AppState } from 'react-native'

import { onWear } from './wearHere'

/*
 * WHETHER FRACTAL REMOTE HAS LEFT THE ANDROID PHONE'S SCREEN, for the watch.
 *
 * "It just shows like it's connected, but then isn't responsive at all and
 * will let you actually switch screens, but still will not respond to any
 * touches" (Justin, 28 December 2026, of his Wear OS watch).
 *
 * With the phone locked, or another app in front, Android stops this app
 * without closing it. Its connection to the computer is cut within seconds,
 * and React Native holds every timer until the app is back on the screen
 * (JavaTimerManager onHostPause), so the link cannot rejoin, and Play cannot
 * even say NOT CONNECTED: the two seconds it waits before saying so are a
 * timer. But the phone's half of the watch link still answered every request
 * "Play is listening", because Play had never stopped listening. So the watch
 * drew live tiles, and every tap was taken and lost.
 *
 * So Play stops listening while the app is off the screen (lib/watchBridge),
 * the phone's own half then answers "nobody is listening", and the watch says
 * to open Fractal Remote on the phone. It listens again, and sends the whole
 * picture, the moment the app is back.
 *
 * NOT WHERE THE PHONE WAKES FOR THE WATCH. An iPhone does (`wakes`), and is
 * never asked any of this: it keeps listening with the phone locked, as it
 * always has. Nor is an Android build that keeps the app going for its watch
 * (lib/wearStays; `wakes` true there): Play goes on listening, and the
 * phone's own half answers the watch by whether the app really is being kept
 * going (WearGoing.kt).
 */

/** The rule, with nothing read, so test/wear-phone.mjs runs it as it is. Only 'background': Android says nothing else for a phone locked or an app covered. */
export const offScreenFor = ({ wear = false, wakes = false, state = null } = {}) => wear === true && wakes !== true && state === 'background'

const onChange = (cb) => {
  const sub = AppState.addEventListener?.('change', cb)
  return () => sub?.remove?.()
}

/** Whether the app is off an Android phone's screen now, drawn again as that changes. `wakes` is asked only there. */
export function useOffScreen(wakes) {
  const now = () => onWear() && offScreenFor({ wear: true, wakes: wakes?.() === true, state: AppState.currentState })
  return useSyncExternalStore(onChange, now, now)
}
