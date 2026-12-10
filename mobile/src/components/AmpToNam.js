/*
 * THE BUTTON ON A HELD AMP THAT SWAPS IT FOR A NAM BLOCK (lib/ampToNam,
 * lib/ampToNamHere). It asks first, since the amp and its settings leave
 * the preset, says what the unit did, and hands the NAM block's id back so
 * the pop-up can become that block's, with its captures open.
 */
import { useState } from 'react'
import { Alert, View } from 'react-native'

import { color } from '../lib/theme'
import { useFm9Nam } from '../lib/bluetooth'
import { ampToNamFor, SWAP_LABEL, SWAP_SUB, swapAsk, SWAPPING } from '../lib/ampToNam'
import { swapAmpForNam, useAmpToNam } from '../lib/ampToNamHere'
import { useRig } from '../lib/rig'
import { sheetUp } from '../lib/sheetsUp'
import Note from './Note'
import Press from './Press'

/** Whether the block held is offered the swap. */
export function useAmpSwap(block) {
  const allowed = useAmpToNam()
  const slug = useRig((s) => s.deviceSlug)
  const fm9Nam = useFm9Nam()
  return ampToNamFor(allowed, block, slug, fm9Nam)
}

export function AmpSwapDoor({ block, onSwapped }) {
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState('')
  const go = async () => {
    setBusy(true)
    setSaid('')
    /* Counted over the pop-up while it works (lib/sheetsUp): a save that lands meanwhile leaves the pop-up up, where the swap says how it went. The swap marks the preset changed again as it ends, so Save is offered for what it wrote after that save. */
    const over = sheetUp()
    let r
    try {
      r = await swapAmpForNam(block)
    } finally {
      over()
    }
    setBusy(false)
    if (!r.ok) return setSaid(r.words)
    onSwapped(r.id, r.note || '')
  }
  const ask = () => {
    const w = swapAsk(block?.name)
    Alert.alert(w.title, w.body, [
      { text: w.no, style: 'cancel' },
      { text: w.yes, style: 'destructive', onPress: go }
    ])
  }
  return (
    <View style={{ gap: 8 }}>
      <Press label={busy ? SWAPPING : SWAP_LABEL} sub={SWAP_SUB} tone="live" inkColor={color.live} subInk={color.live} height={56} disabled={busy} onPress={ask} />
      {said ? <Note tone="warn">{said}</Note> : null}
    </View>
  )
}
