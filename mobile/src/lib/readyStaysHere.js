import { useEffect, useState } from 'react'

import { useScreenReader } from '../components/Toast'
import { READY_STAYS_MS, stayNext } from './readyStays'
import { useUpdates } from './updates'

/** Whether the new-version card stays over Play though the rig is connected (lib/readyStays). */
export function useReadyStays({ onPlay, connected }) {
  const updates = useUpdates()
  const reader = useScreenReader()
  const [was, setWas] = useState('no')
  const now = stayNext(was, { ready: updates.phase === 'ready' && !updates.dismissed, onPlay, connected })
  /* Set as it is drawn, so the card is never gone for a frame at the moment the rig connects. */
  if (now !== was) setWas(now)
  useEffect(() => {
    /* No clock with a screen reader on: it stays until its ✕, as every timed note does (components/Toast). */
    if (now !== 'staying' || reader) return undefined
    const t = setTimeout(() => setWas('spent'), READY_STAYS_MS)
    return () => clearTimeout(t)
  }, [now, reader])
  return now === 'staying'
}
