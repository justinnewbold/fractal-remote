/*
 * THE HELD BLOCK'S DOORS, ON THE KNOBS PANEL OF A BIG SCREEN.
 *
 * "I'm not seeing the Tone 3000 on the AM4 on the Raspberry Pi." (Justin, 26
 * November 2026, with Play on a fold opened up: he had held the amp, and
 * its knobs came up in the panel beside the chain with nothing over them.)
 *
 * On a phone a hold opens the pop-up (screens/Stage ChannelSheet), which
 * has, over and under the knobs: Swap for a NAM block on an amp
 * (components/AmpToNam), TONE3000 on a NAM block (components/Tone3000Quick)
 * and Swap for another pedal (components/SwapBlock), and the amp's own on and
 * off where its pedal is its boost (components/AmpOnOff, 2 December 2026).
 * On a big screen a hold opens the panel instead (components/BlockSide,
 * lib/twoSides holdGoes),
 * which is Edit's block view and had none of the three, so on an iPad, a
 * fold opened or any wide window there was no way to them from Play.
 *
 * This is those same three, by the same hooks and so the same switches and
 * the same rules for where each is offered, for the panel to draw: `beside`,
 * the one whose button goes next to Change amp under the block's card
 * (`besideChange`, which the pop-up asks too), `over` the card, `under` the
 * knobs, and `page`, TONE3000's page, which takes the knobs' place while it
 * is up, as it does in the pop-up. Nothing here reaches a unit by itself:
 * each door does what it does in the pop-up.
 *
 * A swap puts another block where the held one was, and the panel follows
 * its block (BlockSide KnobsFollow closes it when the block has gone), so
 * the new block is handed to `onMove`, which is the app's own hold: the
 * panel opens on it. After an amp is swapped for a NAM block it opens on
 * that block's captures, as the pop-up does (`straight`, kept outside the
 * component because the panel is closed and opened again in between).
 */
import { useEffect, useState } from 'react'

import { idOf } from '../lib/device'
import { hasCard } from '../lib/gearNow'
import { noteEdited } from '../lib/rig'
import { T3K_QUICK } from '../lib/tone3000Words'
import { useSlimCard } from '../lib/useSlimCard'
import AmpOnOff, { useAmpOnOff } from './AmpOnOff'
import { AmpSwapDoor, useAmpSwap } from './AmpToNam'
import { NowPlayingCard } from './SentCard'
import { SwapBlockDoor, useSwapDoor } from './SwapBlock'
import { Tone3000InPop, useTone3000Door } from './Tone3000Quick'

/* The NAM block an amp was just swapped for: its panel opens on TONE3000's page. */
let straight = null

/**
 * The button next to the one that changes the model, under a held block's
 * card: the swap for NAM on an amp, TONE3000 on a NAM block, and on every
 * other the swap for another pedal, which the first two have under their
 * knobs. Null for a block with no card, whose swap is under its knobs too;
 * and with a slim card (lib/gearNow slimCard) every swap is, which leaves
 * the knobs their room. TONE3000 stays: a NAM block has no row of pages.
 */
export const besideChange = ({ slug, amp, library, browse, swap, slim = false }) =>
  !hasCard(slug) ? null : library.offered ? { label: T3K_QUICK, onPress: browse } : slim ? null : amp.offered ? amp : swap.offered ? swap : null

export function usePanelDoors(block, { blocks = null, elsewhere = false, onMove = null } = {}) {
  const slim = useSlimCard(false)
  const library = useTone3000Door(block, null)
  const [browsing, setBrowsing] = useState(false)
  const [came, setCame] = useState('')
  const amp = useAmpSwap(
    block,
    onMove &&
      ((id) => {
        straight = id
        onMove(id)
      })
  )
  const swap = useSwapDoor({
    block,
    blocks,
    elsewhere,
    onSwapped:
      onMove &&
      ((id, note, how) => {
        /* A NAM block swapped in: its panel opens on its captures, as after the amp's swap. */
        if (how?.captures) straight = id
        onMove(id)
      })
  })
  /* The amp's own on and off, where its pedal on Play is its boost (components/AmpOnOff): the panel, like the pop-up, has no other. */
  const ampOnOff = useAmpOnOff(block)
  useEffect(() => {
    const open = straight !== null && straight === library.id
    if (library.id !== null) straight = null
    setBrowsing(open)
    setCame('')
  }, [library.id])
  /* And let go of when it can no longer apply: another block on the panel, or the block swapped in not offered its captures (see screens/Stage ChannelSheet). */
  useEffect(() => {
    if (straight !== null && block && (idOf(block) !== straight || library.id === null)) straight = null
  }, [block, library.id])
  /* A Get changed what the block plays: the preset is marked changed, so the panel's own Save comes up. */
  useEffect(() => {
    if (came) noteEdited()
  }, [came])
  if (browsing && library.offered) {
    return {
      page: (
        <Tone3000InPop
          id={library.id}
          n={library.n}
          from={library.from}
          onBack={(line) => {
            setCame(line)
            setBrowsing(false)
          }}
        />
      )
    }
  }
  const beside = besideChange({ slug: block?.slug, amp, library, browse: () => setBrowsing(true), swap, slim })
  const swapDoor = swap.offered ? <SwapBlockDoor key={idOf(block)} swap={swap} button={beside !== swap} /> : null
  return {
    slim,
    beside,
    over: (
      <>
        {ampOnOff ? <AmpOnOff block={block} height={44} /> : null}
        {beside === amp ? <AmpSwapDoor swap={amp} button={false} /> : null}
        {beside === swap ? swapDoor : null}
        {library.offered && came ? <NowPlayingCard line={came} unit={library.unit} /> : null}
      </>
    ),
    under: (
      <>
        {amp.offered && beside !== amp ? <AmpSwapDoor swap={amp} /> : null}
        {beside === swap ? null : swapDoor}
      </>
    )
  }
}
