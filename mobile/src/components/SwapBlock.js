/*
 * THE BUTTON ON A HELD PEDAL THAT SWAPS IT FOR ANOTHER (lib/swapBlock,
 * lib/swapBlockHere). A tap brings up the list of blocks the unit can add
 * (the chain editor's own menu, components/BlockMenu); a pick asks first,
 * since the held block and its settings leave the preset, says what the
 * unit did, and hands the new block's id back so the pop-up becomes that
 * block's.
 *
 * WITH NAM PINNED OVER THE LIST as the amp's own blue button, where the
 * preset holds no NAM block (lib/swapBlock namOnTop says why), and a NAM
 * block swapped in hands back `{ captures: true }`, so the pop-up opens on
 * its captures, as the amp's swap does.
 */
import { useCallback, useEffect, useState } from 'react'
import { Alert } from 'react-native'

import { color, font, radius, space, TAP } from '../lib/theme'
import { idOf } from '../lib/device'
import { NOTHING_FOUND } from '../lib/blockMenu'
import { isNam, namOnTop, pinShows, SWAP_BLOCK_LABEL, SWAP_BLOCK_NO_LIST, SWAP_BLOCK_NOTE, SWAP_BLOCK_READING, SWAP_BLOCK_SHORT, SWAP_NAM_LABEL, SWAPPING_BLOCK, swapBlockAsk, swapBlockTitle, swapKinds, swapList, swapNamSub, withoutPinned } from '../lib/swapBlock'
import { titled } from '../lib/blockTitle'
import { swapBlockNow, swapPalette, useSwapBlock } from '../lib/swapBlockHere'
import { sheetUp } from '../lib/sheetsUp'
import BlockMenu from './BlockMenu'
import Note from './Note'

/**
 * The swap for the block held: whether it is `offered`, its button under the
 * pedal's card (`label`, `busy`, `onPress`), and the rest of it for
 * SwapBlockDoor to draw. Kept by whoever draws the pop-up or the panel and
 * not by the button, as the amp's is (components/AmpToNam).
 *
 * @param {object} block        the held block
 * @param {object[]} blocks     the preset's blocks as Play has them: what the list leaves out
 * @param {boolean} elsewhere   the chain up is another preset's
 * @param {(id: number, note: string, how?: { captures: boolean }) => void} onSwapped
 */
export function useSwapDoor({ block, blocks, elsewhere, onSwapped }) {
  const offered = useSwapBlock(block, elsewhere) && typeof onSwapped === 'function'
  const [palette, setPalette] = useState(null)
  const [up, setUp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState('')
  const name = titled(block?.name || block?.slug || '')
  /* Another block held: the last one's words and list are not this one's. */
  const id = block ? idOf(block) : null
  useEffect(() => {
    setSaid('')
    setUp(false)
  }, [id])
  /* What the unit can add is asked for as the list comes up, not at every hold. One function for good: BlockMenu takes a new one for its keeper going. */
  const show = useCallback((on) => {
    setUp(on)
    if (!on) return
    setPalette((was) => (was?.length ? was : null))
    swapPalette()
      .then((list) => setPalette(list || []))
      .catch(() => setPalette([]))
  }, [])
  const go = async (pick) => {
    setBusy(true)
    setSaid('')
    /* Counted over the pop-up while it works (lib/sheetsUp): a save that lands meanwhile leaves the pop-up up, where the swap says how it went. The swap marks the preset changed again as it ends, so Save is offered for what it wrote after that save. */
    const over = sheetUp()
    let r
    try {
      r = await swapBlockNow(block, pick)
    } finally {
      over()
    }
    setBusy(false)
    if (!r.ok) return setSaid(r.words)
    onSwapped(r.id, r.note || '', { captures: isNam(pick) })
  }
  const ask = (pick) => {
    const w = swapBlockAsk(name, pick?.name)
    Alert.alert(w.title, w.body, [
      { text: w.no, style: 'cancel' },
      { text: w.yes, style: 'destructive', onPress: () => go(pick) }
    ])
  }
  return { offered, label: busy ? SWAPPING_BLOCK : SWAP_BLOCK_SHORT, busy, said, onPress: () => show(true), name, blocks, palette, up, show, ask }
}

/** The list, what the swap had to say, and its own button; without the button (`button` false) where the one under the card brings the list up. */
export function SwapBlockDoor({ swap, button = true }) {
  const { name, blocks, palette, busy } = swap
  const used = new Set((blocks || []).map((b) => idOf(b)).filter(Number.isInteger))
  const all = swapList(palette, used)
  const nam = namOnTop(all, blocks, palette, used)
  const list = withoutPinned(all, nam)
  const pinned = nam ? { block: nam, label: SWAP_NAM_LABEL, sub: swapNamSub(name), ink: color.live, shows: (find) => pinShows(nam, find) } : null
  return (
    <>
      <BlockMenu
        /* The search sees every block but the pinned one ("nam 2" finds NAM 2); with nothing typed the rows leave NAM out, the pin being its one place (an independent read, 2 December 2026). */
        palette={nam ? all.filter((b) => b !== nam) : all}
        kinds={swapKinds(list, used)}
        title={swapBlockTitle(name)}
        note={SWAP_BLOCK_NOTE}
        label={busy ? SWAPPING_BLOCK : SWAP_BLOCK_LABEL}
        fieldLook={{ minHeight: TAP, paddingHorizontal: space.md, borderWidth: 1, borderColor: color.live, borderRadius: radius.md, backgroundColor: color.chassis, color: color.silk, fontSize: font.body }}
        disabled={busy}
        up={swap.up}
        onUp={swap.show}
        onPick={swap.ask}
        pinned={pinned}
        button={button}
        nothing={palette === null ? SWAP_BLOCK_READING : all.length ? NOTHING_FOUND : SWAP_BLOCK_NO_LIST}
      />
      {swap.said ? <Note tone="warn">{swap.said}</Note> : null}
    </>
  )
}
