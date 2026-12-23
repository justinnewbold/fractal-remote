/*
 * The phone's side of lib/review-rules: counts the days a real unit was
 * connected, and after a save asks the store to show its own stars where
 * this copy has the part for it. A copy built without expo-store-review
 * (every one before the next store build) counts the days and asks nothing.
 *
 * The part is reached as lib/turnScreen reaches its own
 * (requireOptionalNativeModule), so nothing has to be installed for this
 * file to load.
 */
import AsyncStorage from '@react-native-async-storage/async-storage'
import { requireOptionalNativeModule } from 'expo'
import { AppState, Linking, Platform } from 'react-native'

import { logDebug, onDebugLog } from './debugLog'
import { AFTER_SAVE_MS, REVIEW_KEY, REVIEW_PAGE, readKept, reviewDue, withDay } from './review-rules'
import { rigState } from './rig'
import { onSaved } from './savedToast'
import { PLAY_APP_LINK } from './store-rule'

const DAY_LOOK_MS = 60 * 1000

/** Settings → About → Rate Fractal Remote: the app's review page in this device's store. */
export async function openReviewPage() {
  if (Platform.OS === 'android') {
    try {
      await Linking.openURL(PLAY_APP_LINK)
      return
    } catch {
      /* No Play Store on this device: the web page, below. */
    }
  }
  Linking.openURL(REVIEW_PAGE[Platform.OS] || REVIEW_PAGE.android).catch(() => {})
}

function stars() {
  try {
    const got = requireOptionalNativeModule('ExpoStoreReview')
    return typeof got?.requestReview === 'function' ? got : null
  } catch {
    return null
  }
}

/* A real unit answering, with the app in front: never the demo. */
const playing = () => {
  const rig = rigState()
  return AppState.currentState === 'active' && rig.unit === 'present' && rig.simulated !== true
}

let kept = null
const write = (next) => {
  kept = next
  AsyncStorage.setItem(REVIEW_KEY, JSON.stringify(next)).catch(() => {})
}

let started = false
/** Start counting, once, for the life of the app. */
export async function startReviews() {
  if (started) return
  started = true
  const store = stars()
  kept = readKept(await AsyncStorage.getItem(REVIEW_KEY).catch(() => null))
  const look = () => {
    if (!playing()) return
    const next = withDay(kept, Date.now())
    if (next !== kept) write(next)
  }
  look()
  setInterval(look, DAY_LOOK_MS)
  if (!store) return
  let taps = 0
  onDebugLog((entry) => {
    if (entry?.source === 'tap') taps += 1
  })
  onSaved((said) => {
    if (!said || !reviewDue(kept, Date.now())) return
    const before = taps
    setTimeout(async () => {
      if (taps !== before || !playing() || !reviewDue(kept, Date.now())) return
      try {
        /* False on TestFlight, and on an Android with no Play Store: asked again another day. */
        if ((await store.isAvailableAsync?.()) === false) return
        await store.requestReview()
        write({ ...kept, askedAt: Date.now() })
        logDebug('app', 'the store was asked to show its review stars; it decides whether to')
      } catch (e) {
        logDebug('app', 'the store would not show its review stars', String(e?.message || e))
      }
    }, AFTER_SAVE_MS)
  })
}
