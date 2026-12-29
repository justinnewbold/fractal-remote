/* The panel's side of lib/knobStart: which preset, block, channel and model a start belongs to. */
import { useEffect, useRef, useSyncExternalStore } from 'react'

import { KEEP_AFTER_MS, createStarts, withStarts } from './knobStart'
import { useRig } from './rig'
import { onSaved } from './savedToast'

const starts = createStarts()

/* A save that landed starts every knob afresh, where it is now. */
let saves = 0
const hear = new Set()
onSaved((said) => {
  if (!said) return
  saves += 1
  for (const f of hear) f()
})
const onSaves = (f) => {
  hear.add(f)
  return () => hear.delete(f)
}
const savesNow = () => saves

const ofScope = (s) => `${s.deviceSlug}|${s.preset?.number ?? ''}|${s.bufferRev}`

/**
 * The starts of a block view's settings: `of(id)` is one's, and `settle()`
 * keeps them for the preset at once, which the view calls before it writes.
 * A view is one block, one channel and one load of the preset (Edit, the
 * knobs panel and the hold pop-up each draw a new one for another), so only
 * its model can change under it, and a save.
 */
export function useKnobStarts({ eid, channel, type, params, loading }) {
  const scope = `${useRig(ofScope)}|${useSyncExternalStore(onSaves, savesNow, savesNow)}`
  const key = `${eid}|${channel || ''}|${type?.value ?? ''}`
  const ready = !loading && params.length > 0
  const here = useRef({ id: null, map: null })
  const id = `${scope} ${key}`
  if (ready) {
    if (here.current.id !== id) here.current = { id, map: withStarts(starts.known(scope, key), params) }
    else here.current.map = withStarts(here.current.map, params)
  }
  const now = here.current.id === id ? here.current.map : null
  const settle = () => {
    if (now) starts.keep(scope, key, now)
  }
  const last = useRef(settle)
  last.current = settle
  useEffect(() => {
    if (!ready) return undefined
    const t = setTimeout(() => last.current(), KEEP_AFTER_MS)
    return () => clearTimeout(t)
  }, [id, ready])
  return { of: (pid) => now?.get(pid), settle }
}
