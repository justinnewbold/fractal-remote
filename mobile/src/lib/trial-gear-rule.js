import { ownerless } from './gear-share-rules.js'

/**
 * WHICH UNIT AND ADAPTER A FREE TRIAL IS BEING TRIED WITH: the rule, with
 * nothing of the phone's in it, so test/trial-gear.mjs runs all of it.
 *
 * "Yes build the trial to show the unit and Bluetooth adapter" (Justin, 24
 * December 2026). A trial's reply said Bluetooth was slow, and nothing could
 * say which unit or adapter it was about. So while a trial runs, the phone
 * tells the account server what it is connected to, and Developer → Trials
 * shows it beside the account (supabase/migrations/20261224_trial_gear.sql).
 *
 * UNLIKE THE GEAR AND PROBLEM NOTES, THIS IS LINKED TO THE ACCOUNT, and the
 * privacy page says so under "The free trial". Three things and no more: the
 * unit, how it is connected, and the adapter's or cable's name with an
 * owner's name taken off it. Only while a trial is running and the full
 * version is not there: anybody else's phone sends nothing at all.
 */

export const TRIAL_GEAR_VIAS = ['computer', 'bluetooth', 'usb']
/** How long gear has to hold before it is said: a unit just picked, or an adapter on its way out, is not what somebody uses. */
export const TRIAL_GEAR_SETTLE_MS = 5 * 1000
/** Said again no sooner than this while nothing changes, so the page's latest is the one in use. */
export const TRIAL_GEAR_AGAIN_MS = 24 * 60 * 60 * 1000
/** A server that could not be asked is asked again after this. */
export const TRIAL_GEAR_RETRY_MS = 10 * 60 * 1000

/**
 * What to say, `{ unit, via, adapter }`, or null for nothing. A real unit
 * answering, never the demo, and never a different unit than the one picked
 * (a mix-up the Bluetooth page tells them how to fix).
 */
export function trialGearOf({ trial = false, via, rig = {}, link = {}, bluetooth = {} } = {}) {
  if (trial !== true || !TRIAL_GEAR_VIAS.includes(via)) return null
  if (rig.simulated || rig.unit !== 'present') return null
  if (via === 'computer') {
    if (link.link !== 'connected') return null
    const unit = named(rig.deviceName)
    return unit ? { unit, via, adapter: '' } : null
  }
  if (bluetooth.phase !== 'connected' || bluetooth.answeredAs) return null
  const unit = named(bluetooth.unit || rig.deviceName)
  return unit ? { unit, via, adapter: ownerless(bluetooth.adapter) || '' } : null
}
const named = (name) => String(name ?? '').replace(/\s+/g, ' ').trim()

/** One account's one combination, for what has been said already. */
export const trialGearKey = (account, gear) => (account && gear ? [account, gear.unit, gear.via, gear.adapter].join('\u0001') : null)

/** What the phone keeps of what it has said, `{ key: when }`, with anything old or unreadable gone. */
export function trialGearSaid(raw, now = Date.now()) {
  let kept = null
  try {
    kept = typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch {
    /* Unreadable is nothing said. */
  }
  const out = {}
  for (const [key, at] of Object.entries(kept && typeof kept === 'object' && !Array.isArray(kept) ? kept : {})) {
    if (typeof at === 'number' && at <= now && now - at < TRIAL_GEAR_AGAIN_MS) out[key] = at
  }
  return out
}
