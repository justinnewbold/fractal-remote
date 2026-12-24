import AsyncStorage from '@react-native-async-storage/async-storage'

import { adapterName, bluetoothFacts, bluetoothPhase, bluetoothSettings, cableNow, subscribeBluetooth, unitName } from './bluetooth'
import { logDebug } from './debugLog'
import { linkState, linkVia, subscribeLink } from './link'
import { purchaseState, subscribePurchase } from './purchases'
import { noteTrialGear, sessionAccount } from './relay'
import { getState as rigState, subscribeRig } from './rig'
import { TRIAL_GEAR_RETRY_MS, TRIAL_GEAR_SETTLE_MS, trialGearKey, trialGearOf, trialGearSaid } from './trial-gear-rule'
import { trialRunning } from './unlock-rule'

/**
 * WHICH UNIT AND ADAPTER A FREE TRIAL IS BEING TRIED WITH, SAID TO THE
 * ACCOUNT SERVER. The rule, and why, is lib/trial-gear-rule.js; this is the
 * phone's part: hearing the unit, the link, Bluetooth and the purchase, and
 * keeping what has been said so it is not said twice in a day. Nothing goes
 * unless a trial is running on the account signed in here.
 */
const SAID_KEY = 'fractal.trialGear.said'

function gearNow() {
  const saved = bluetoothSettings() || {}
  const bought = purchaseState()
  return trialGearOf({
    trial: !bought.unlocked && trialRunning(bought.trialEndsAt),
    /* A cable goes over the same wire as Bluetooth, and is its own kind (lib/gearShare). */
    via: linkVia() === 'bluetooth' && cableNow() ? 'usb' : linkVia(),
    rig: rigState() || {},
    link: linkState() || {},
    bluetooth: {
      phase: bluetoothPhase(),
      unit: saved.unit ? unitName(saved.unit) : null,
      adapter: saved.adapter ? adapterName(saved.adapter) : null,
      answeredAs: bluetoothFacts().answeredAs
    }
  })
}

const same = (a, b) => trialGearKey('x', a) === trialGearKey('x', b)
let waitingFor = null
let timer = null

/** Whatever is true now is said once it has held. Every change of the gear starts the wait again. */
function look() {
  const gear = gearNow()
  if (same(gear, waitingFor)) return
  clearTimeout(timer)
  timer = null
  waitingFor = gear
  if (gear) timer = setTimeout(() => say(gear), TRIAL_GEAR_SETTLE_MS)
}

async function say(gear) {
  timer = null
  if (!same(gear, gearNow())) return
  const account = (await sessionAccount())?.id
  const key = trialGearKey(account, gear)
  const said = trialGearSaid(await AsyncStorage.getItem(SAID_KEY).catch(() => null))
  if (key && said[key]) return
  /* False is the server's own no (no trial running there): as good as said, for today. Null is not asked. */
  const kept = key ? await noteTrialGear(gear) : null
  if (kept === null) {
    if (same(gear, waitingFor) && !timer) timer = setTimeout(() => say(gear), TRIAL_GEAR_RETRY_MS)
    return
  }
  await AsyncStorage.setItem(SAID_KEY, JSON.stringify({ ...said, [key]: Date.now() })).catch(() => {})
  if (kept) logDebug('app', `free trial: the account server knows it is being tried with ${gear.unit}, ${gear.via}${gear.adapter ? `, ${gear.adapter}` : ''}`)
}

let started = false
/** Start listening, once, for the life of the app. */
export function startTrialGear() {
  if (started) return
  started = true
  subscribeRig(look)
  subscribeBluetooth(look)
  subscribeLink(look)
  subscribePurchase(look)
  look()
}
