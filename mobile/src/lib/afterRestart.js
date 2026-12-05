import { useSyncExternalStore } from 'react'

import { bluetoothPhase, subscribeBluetooth } from './bluetooth'
import { AFTER_RESTART_WAIT_MS, stepTrying } from './restartRule'

/*
 * HOW LONG BLUETOOTH HAS BEEN TRYING IN THIS COPY, and whether it has
 * connected at all: what the card for a copy that began with the app's own
 * restart needs (lib/restartRule saysAfterRestart, components/AfterRestart).
 * Watched from launch (App.js), so a connection made before any card is
 * drawn still counts. The one clock here wakes the card once, at the end of
 * the wait; it never reaches a restart (nothing here imports lib/updates).
 */

let seen = { since: null, joined: false }
let timer = null
const watchers = new Set()

const announce = () => {
  for (const fn of watchers) fn()
}

const clear = () => {
  if (timer) clearTimeout(timer)
  timer = null
}

const look = () => {
  const next = stepTrying(seen, bluetoothPhase(), Date.now())
  if (next.since === seen.since && next.joined === seen.joined) return
  seen = next
  clear()
  /* Drawn again once the wait is over: a new snapshot, so the card reads the time again. */
  if (next.since !== null && !next.joined) {
    timer = setTimeout(
      () => {
        timer = null
        seen = { ...seen }
        announce()
      },
      Math.max(0, next.since + AFTER_RESTART_WAIT_MS - Date.now()) + 50
    )
  }
  announce()
}

/** Start watching. Returns the stop, for the effect that calls it. */
export function watchAfterRestart() {
  look()
  const off = subscribeBluetooth(look)
  return () => {
    off?.()
    clear()
  }
}

export const afterRestartSeen = () => seen

const subscribe = (fn) => {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

/** { since, joined }: when Bluetooth last went into trying (null when it is not), and whether it has connected in this copy. */
export const useAfterRestartSeen = () => useSyncExternalStore(subscribe, afterRestartSeen, afterRestartSeen)
