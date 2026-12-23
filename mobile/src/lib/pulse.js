/*
 * The phone's side of lib/pulse-rules: hears the log for a bad spell with
 * the computer, asks the computer how it has been doing a few seconds later,
 * and writes the answer in the log. One question every three minutes at
 * most, never over Bluetooth or in the demo, and never with the app away.
 */
import { AppState } from 'react-native'

import { logDebug, onDebugLog } from './debugLog'
import { linkState, linkVia } from './link'
import { ASK_AFTER_MS, ASK_AGAIN_MS, badSpell, pulseWords } from './pulse-rules'
import { remoteRequest } from './relay'

let started = false
let waiting = false
let askedAt = 0

async function ask() {
  waiting = false
  const { link, macName } = linkState()
  /* Not there yet: the line that says it is back asks again. */
  if (link !== 'connected' || linkVia() !== 'computer' || AppState.currentState !== 'active') return
  askedAt = Date.now()
  try {
    const { message, detail } = pulseWords(await remoteRequest('/pulse', { timeoutMs: 8000 }))
    logDebug('computer', `${macName || 'the computer'}: ${message}`, detail || undefined)
  } catch {
    /* The request's own failure is in the log already. */
  }
}

/** Start listening, once, for the life of the app. */
export function startPulse() {
  if (started) return
  started = true
  onDebugLog((entry) => {
    try {
      if (waiting || !badSpell(entry) || linkVia() !== 'computer' || Date.now() - askedAt < ASK_AGAIN_MS) return
      waiting = true
      setTimeout(ask, ASK_AFTER_MS)
    } catch {
      /* Called from inside the log: never throws. */
    }
  })
}
