import { useEffect, useSyncExternalStore } from 'react'

import { clearSaved, readSaved, savedLeft, watchSaved } from './popSaved'

/**
 * What Play is to say of a save made in the hold pop-up (lib/popSaved), for
 * the top bar: { text, tone }, or null. Put away by itself after its time,
 * as the top bar's own "Saved" is.
 */
export function usePopSaved() {
  const entry = useSyncExternalStore(watchSaved, readSaved, readSaved)
  useEffect(() => {
    if (!entry) return undefined
    const t = setTimeout(() => clearSaved(entry), savedLeft(entry, Date.now()))
    return () => clearTimeout(t)
  }, [entry])
  return entry
}
