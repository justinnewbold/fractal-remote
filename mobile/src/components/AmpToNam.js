/*
 * THE BUTTON ON A HELD AMP THAT SWAPS IT FOR A NAM BLOCK (lib/ampToNam,
 * lib/ampToNamHere). It asks first, since the amp and its settings leave
 * the preset, says what the unit did, and hands the NAM block's id back so
 * the pop-up can become that block's, with its captures open.
 */
import { useEffect, useState } from 'react'
import { Alert } from 'react-native'

import { color } from '../lib/theme'
import { useFm9Nam } from '../lib/bluetooth'
import { idOf } from '../lib/device'
import { ampToNamFor, SWAP_LABEL, SWAP_SHORT, SWAP_SUB, swapAsk, SWAPPING } from '../lib/ampToNam'
import { swapAmpForNam, useAmpToNam } from '../lib/ampToNamHere'
import { useRig } from '../lib/rig'
import { sheetUp } from '../lib/sheetsUp'
import Note from './Note'
import Press from './Press'

/**
 * The swap for the block held: whether it is `offered`, its button under the
 * amp's card (`label`, `busy`, `onPress`), and what it had to say. Kept by
 * whoever draws the pop-up or the panel and not by the button, which is among
 * knobs drawn afresh at every channel and scene.
 */
export function useAmpSwap(block, onSwapped) {
  const allowed = useAmpToNam()
  const slug = useRig((s) => s.deviceSlug)
  const fm9Nam = useFm9Nam()
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState('')
  /* Another block held: the last one's words are not this one's. */
  const id = block ? idOf(block) : null
  useEffect(() => setSaid(''), [id])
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
  return { offered: typeof onSwapped === 'function' && ampToNamFor(allowed, block, slug, fm9Nam), label: busy ? SWAPPING : SWAP_SHORT, busy, said, onPress: ask }
}

/** The swap's own button, over a held amp's channels; or (`button` false) only what it has to say, over the card whose button it is. */
export function AmpSwapDoor({ swap, button = true }) {
  return (
    <>
      {button ? <Press label={swap.busy ? SWAPPING : SWAP_LABEL} sub={SWAP_SUB} tone="live" inkColor={color.live} subInk={color.live} height={56} disabled={swap.busy} onPress={swap.onPress} /> : null}
      {swap.said ? <Note tone="warn">{swap.said}</Note> : null}
    </>
  )
}
