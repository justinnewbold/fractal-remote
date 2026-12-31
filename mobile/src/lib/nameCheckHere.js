import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { logDebug } from './debugLog'
import { checkPresetName, namesCheckable } from './device'
import { createNameCheck, nearestFirst } from './nameCheck'
import { heardName, nameOf, namesOwner, readingNames, rowsOnShow, saidWhen } from './presetNames'
import { getState } from './rig'

/*
 * THE PRESET NAMES ON SHOW, ASKED OF THE UNIT AGAIN: this device's side of
 * lib/nameCheck, which has the rules and the reasons.
 *
 * `useNameCheck('list')` in the preset list goes by the rows that list says
 * are in front of somebody. `useNameCheck('play', rows)` in Play goes by what
 * `rows()` says at that moment, and asks only where the wire can tell a line
 * at rest. The app off the screen, no unit, the demo and a plain VP4 ask
 * nothing.
 */
export function useNameCheck(kind, rows = null) {
  const shown = useRef(rows)
  shown.current = rows
  useEffect(() => {
    const play = kind === 'play'
    const check = createNameCheck({
      what: () => {
        const { deviceSlug, preset, unit } = getState()
        if (AppState.currentState === 'background' || unit === 'silent' || unit === 'missing' || !namesCheckable(deviceSlug)[kind]) return null
        const owner = namesOwner()
        if (owner !== deviceSlug) return null
        const playing = Number.isInteger(preset?.number) ? preset.number : null
        return { rows: play ? nearestFirst(shown.current?.(), playing) : rowsOnShow(), playing, unread: play, owner }
      },
      nameOf,
      saidWhen,
      waiting: readingNames,
      ask: (n) => checkPresetName(n, { play }),
      take: (owner, n, said) => heardName(owner, n, said.name, { empty: said.empty }) === 'changed',
      changed: (n) => logDebug('names', `the name kept for preset ${n} was not the unit's: the unit's is up now`),
      now: () => Date.now(),
      setTimeout: (fn, ms) => setTimeout(fn, ms),
      clearTimeout: (id) => clearTimeout(id)
    })
    check.start()
    return () => check.stop()
  }, [kind])
}
