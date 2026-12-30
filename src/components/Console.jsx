import { useEffect, useRef, useState } from 'react'
import { useDevice, writeBypass, refreshSceneState, getSnapshot, bufferReloaded } from '../lib/deviceState'
import { copyChannel } from '../../shared/copy-tools.mjs'
import { NEW_BLOCK_NAME, NEW_BLOCK_NOTE, NEW_BLOCK_SHORT, isNewBlock } from '../../shared/new-block.mjs'
import ChainWait, { ChainUpdating, useChain } from './ChainWait'
import { blockColor } from '../lib/blockColors'
import { LIGHT_INK } from '../lib/ink'
import { isFractalRemoteLook, offMode } from '../lib/looks'
import { useLooks } from '../lib/useLooks'
import { TAG_HOLD, familyTarget, paintable, presetFamilies, presetSpelling, presetTag, presetTarget } from '../lib/colourPage'
import { useLongPress } from '../lib/longPress'
import ColourSheet from './ColourSheet'
import { useDismiss } from '../lib/dismiss'
import { marksFor, toggleFavourite } from '../lib/presetMarks'
import { jumpsFor } from '../lib/presetJumps'
import { logDebug } from '../lib/debugLog'
import { photoFor } from '../lib/gearPhotos'
import { descriptionFor } from '../lib/lineage'
import { searchGear } from '../lib/gearCatalog'

const SHORT = {
  wah: 'WAH',
  drive: 'DRV',
  amp: 'AMP',
  cab: 'CAB',
  comp: 'CMP',
  compressor: 'CMP',
  geq: 'GEQ',
  peq: 'PEQ',
  delay: 'DLY',
  reverb: 'REV',
  chorus: 'CHO',
  flanger: 'FLG',
  phaser: 'PHA',
  tremolo: 'TRM',
  pitch: 'PIT',
  gate: 'GTE',
  ingate: 'IGT',
  filter: 'FLT',
  volume: 'VOL',
  volpan: 'VOL',
  looper: 'LPR',
  enhancer: 'ENH',
  rotary: 'ROT',
  input: 'IN',
  output: 'OUT'
}

/* No slug is a block newer than the app: "New", never "??" (shared/new-block.mjs). */
const shortName = (slug) => SHORT[slug] || (slug ? slug.slice(0, 3).toUpperCase() : NEW_BLOCK_SHORT)

/*
 * One palette for the whole app. This file used to carry its own, which meant
 * the chain tiles and the gig buttons could disagree about what colour a delay
 * is — and with the photo-corrected hues, they briefly did.
 */
const colorFor = (slug) => blockColor(slug).fill
/* And its letters, which the stylesheet used to write as white for every tile. */
const inkFor = (slug) => blockColor(slug).ink
/*
 * Which way the tile's face is shaded: away from its letters, so they are
 * never on a lighter colour than the one they were picked for (styles.css,
 * button.fx-tile[data-shade]). None in Fractal Remote, which keeps the face
 * it always had — for its own colours. One a player picked on top of it is
 * shaded like any other (lib/blockColors `picked`): on the old face, white
 * letters on his mustard came to 3.7:1 at the lighter top, and black ones on
 * his silver 3.4 at the darker bottom of the Light page.
 */
const shadeFor = (slug) => (isFractalRemoteLook() && !blockColor(slug).picked ? undefined : inkFor(slug) === LIGHT_INK ? 'down' : 'up')
import Knob from './Knob'
import {
  blockHelp,
  blockParams,
  blockTypes,
  cabState,
  listIrBanks,
  setEnum,
  setParam,
  setParamConfirmed,
  setType,
  setChannel
} from '../lib/forgefx'
import {
  CAB_REFUSED,
  CAB_UNDO_LOST,
  MODEL_REFUSED,
  cabAfter,
  cabBackTo,
  cabElsewhere,
  cabHidden,
  cabLost,
  cabShowing,
  cabShows,
  cabWas,
  irBanks,
  irNow,
  pickCab,
  readCab,
  restoreCab,
  taken
} from '../../shared/cab-pick.mjs'
import IrPicker from './IrPicker'
import {
  MODEL_HINT,
  modelSnapshot,
  restoreModel,
  undoOffer,
  undoProgress,
  undoResult
} from '../../shared/model-undo.mjs'
import { isSilencingParam } from '../lib/guardrails'
import { editPages, pageFor, pageHolding } from '../lib/editPages'
import { bringIntoView } from '../lib/feedback'
import { useOverflow } from '../lib/overflow'
import { slotLabel, startsBank } from '../lib/slots'
import { vp4Bench, vp4Capabilities, vp4Here } from '../lib/forgefx'
import { VP4_NO_NAMES, VP4_RELOAD, VP4_UPDATE_COMPUTER, vp4ComputerCan, vp4PresetCode } from '../../shared/vp4-safety.mjs'
import { oneWriteAtATime } from '../../shared/knob-keys.mjs'

/**
 * Block colours, matched to how Fractal's own editors code them.
 *
 * The colour is doing real work: on a chain of four abbreviated tiles it's the
 * fastest way to read what kind of block sits where, faster than the three
 * letters printed on it.
 */

/**
 * The signal chain, as coloured tiles with the active channel on each.
 *
 * A tile opens its block for editing; the On/Off pill under it flips the block
 * without opening anything, so kicking the drive in doesn't require a trip
 * through the editor. A quick second tap on the tile itself does the same —
 * the first tap already opened the editor, so the double costs nothing extra.
 */
/*
 * WHAT THE MODEL IS LIKE, IN TWO LINES — the rest on a tap. On the play test
 * the Bassman's paragraph pushed every knob below the bottom of a phone; the
 * first two lines carry the gist, and Read more is there for the story.
 */
function GearAbout({ text }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="pad gear-about-box">
      <p className={`hint gear-about${open ? '' : ' clamped'}`}>{text}</p>
      <button type="button" className="gear-about-more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? 'Show less' : 'Read more'}
      </button>
    </div>
  )
}

/*
 * COPY THIS CHANNEL ONTO ANOTHER — "copy one channel to another (A → B), to
 * make B a small variation of A". The model and every knob and switch go
 * across (shared/copy-tools.mjs, the phone's own copy too); the block is left
 * on the channel copied to, so the scene plays the copy and it can be tweaked
 * straight away. Asked first, because the other channel's settings go.
 */
function ChannelCopy({ block, channels, disabled, onDone, onError }) {
  const [open, setOpen] = useState(false)
  const [onto, setOnto] = useState(null)
  const [working, setWorking] = useState(false)
  const from = block.channel
  const others = channels.filter((c) => c !== from)
  const run = async () => {
    setWorking(true)
    try {
      const res = await copyChannel({
        eid: block.effectId,
        from,
        to: onto,
        wire: { setChannel, readBlock: blockParams, setType, setParam, setEnum }
      })
      await refreshSceneState()
      bufferReloaded()
      if (res.ok) onDone(`${block.name}: channel ${from} copied onto ${onto} (${res.changed} change${res.changed === 1 ? '' : 's'})`)
      else onError(`Copying channel ${from} onto ${onto} stopped: ${res.error}`)
    } catch (err) {
      onError(err?.message || String(err))
    } finally {
      setWorking(false)
      setOnto(null)
      setOpen(false)
    }
  }
  if (!open) {
    return (
      <button type="button" className="chip chan-copy-open" disabled={disabled} onClick={() => setOpen(true)}>
        Copy channel {from} to…
      </button>
    )
  }
  return (
    <div className="chan-copy" role="group" aria-label={`Copy channel ${from}`}>
      {onto ? (
        <>
          <p className="hint">
            Copy channel {from} onto {onto}? {onto}&rsquo;s model and settings are replaced, and this scene switches to {onto}.
          </p>
          <div className="history-actions">
            <button type="button" className="primary" disabled={working} onClick={run}>
              {working ? 'Copying…' : `Copy onto ${onto}`}
            </button>
            <button type="button" className="chip" disabled={working} onClick={() => setOnto(null)}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <div className="history-actions">
          <span className="hint">Copy {from} onto</span>
          {others.map((c) => (
            <button key={c} type="button" className="chip" disabled={disabled} onClick={() => setOnto(c)}>
              {c}
            </button>
          ))}
          <button type="button" className="chip" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}

/* Knob help per kind of block, kept for the life of the page. */
const KNOB_HELP = new Map()

/* How low a block's Level can be typed: low enough to balance, not to silence. */
const LEVEL_FLOOR_DB = -20

/* How many page tabs a block shows before More. */
const TABS_SHOWN = 4

export function Chain({ blocks, selected, onSelect, onToggle }) {
  /* Repaint when the colours change (lib/useLooks). */
  useLooks()
  const chain = blocks.filter((b) => !['input', 'output'].includes(b.slug))
  /*
   * The two ends of the signal path, which this used to draw as arrows.
   *
   * "Does it just ignore the input and output so they're actually there but
   * just not showing on the chain? We obviously don't need those on the
   * pedalboard at all, but when we're actually viewing the chain, it might be
   * helpful to see that those are there and which input and output they're
   * coming from."
   *
   * Exactly right, and the distinction is the useful part: the stage screen
   * draws its own tiles and filters these out by EXCLUDED_BLOCKS, because
   * nobody kicks an input block between two bars. This strip is the other
   * thing — it is the chain being LOOKED at, and a chain that silently drops
   * two of its blocks is a diagram that disagrees with the unit.
   *
   * They are drawn quieter than the blocks between them and carry no on/off,
   * because neither is a thing to switch: a preset with its output bypassed is
   * a preset nobody can hear. Tapping one opens it, which is how you find out
   * what the input gate is doing or where the output level sits.
   *
   * Where there is no block the arrow stays, and now means something — an
   * empty preset really has no way in or out until one is placed.
   */
  const ends = (slug) => blocks.find((b) => b.slug === slug) || null
  const input = ends('input')
  const output = ends('output')
  const lastTap = useRef({ id: null, at: 0, of: null })
  const strip = useRef(null)

  /*
   * Whether there is more chain off the right edge. On a phone the strip
   * scrolls sideways with its scrollbar hidden, so a full chain simply ran off
   * the edge with a hard cut and nothing to say so. The fade that says so is
   * CSS; this is the one fact it needs, kept current on resize and scroll —
   * and shared with the grid, which has the same problem at every width.
   */
  /* The two ends count: a preset that gains an output block is a strip one
     tile wider, and the fade that says there is more to the right has to know. */
  /*
   * The last preset's tiles are not drawn under this one's name. They were:
   * the name changed on the tap and the blocks a moment later, and in that
   * moment a double-tap on an old tile switched a block on the NEW preset.
   * See shared/chain-view.mjs. The strip coming back is a new strip to watch.
   */
  const shown = useChain()
  useOverflow(strip, [chain.length, !!input, !!output, shown.elsewhere])
  if (shown.elsewhere) {
    return (
      <div className="fx-panel">
        <ChainWait chain={shown} />
      </div>
    )
  }

  /**
   * One end of the signal path: the block if the preset has one, the arrow it
   * has always drawn if it does not.
   *
   * The name goes under the tile, in the row the on/off pill occupies for
   * everything else — that is the half of the question that was actually being
   * asked. "Input 1" and "Output 1" are what the unit calls them, so a preset
   * running out of Output 2 says so rather than looking like every other one.
   */
  const io = (block, side) => {
    if (!block) {
      return (
        <span className={`io-arrow io-${side}`} aria-hidden="true">
          ▶
        </span>
      )
    }
    return (
      <div className="fx-cell io-cell" key={block.effectId}>
        <button
          className={`fx-tile io-tile ${selected === block.effectId ? 'selected' : ''}`}
          onClick={() => onSelect(block.effectId)}
          title={block.name}
          aria-label={`${block.name || block.slug} — open it`}
        >
          <span className="fx-abbr">{shortName(block.slug)}</span>
        </button>
        <span className="io-name mono">{block.name || block.slug}</span>
      </div>
    )
  }

  /* A double-tap is two taps on one block of one preset's chain: a first
     tap on the song just left does not pair with a second on this one. */
  const tap = (block) => {
    const now = Date.now()
    const same = lastTap.current.id === block.effectId && lastTap.current.of === shown.number
    if (onToggle && same && now - lastTap.current.at < 350) {
      lastTap.current = { id: null, at: 0, of: null }
      onToggle(block)
      return
    }
    lastTap.current = { id: block.effectId, at: now, of: shown.number }
    onSelect(block.effectId)
  }

  return (
    <div className={`fx-panel ${shown.late ? 'chain-updating' : shown.outline ? 'chain-outline' : ''}`}>
      <ChainUpdating chain={shown} />
      {/* No heading. A row of coloured, three-letter tiles running from IN to
          OUT is not something anyone needs told is the effects chain, and on a
          phone that word cost more vertical space than a tile. */}
      {/*
        An empty preset says so.

        "I tapped chain and it doesn't show me the chain." It was showing it:
        the preset had nothing in it, so the strip was two signal arrows with a
        gap between them — which reads as a panel that failed to load rather
        than as a preset with nothing in it yet. The strip is a row of tiles
        and cannot say anything on its own; this is the sentence that can.
      */}
      {chain.length === 0 ? (
        <p className="hint chain-empty">
          {/* A VP4 has no "Add, remove and move blocks" to open: see VP4_NO_EDITS. */}
          {vp4Here() ? (
            'Nothing in this preset yet — no blocks to show.'
          ) : (
            <>
              Nothing in this preset yet — no blocks to show. Open <strong>Add, remove and move
              blocks</strong> below to put some in, or ask for a tone and they will be placed for you.
            </>
          )}
        </p>
      ) : null}

      <div className="chain-strip" ref={strip}>
        {io(input, 'in')}
        {chain.map((block) => (
          <div className="fx-cell" key={block.effectId}>
            <button
              className={`fx-tile ${selected === block.effectId ? 'selected' : ''} ${
                block.bypassed ? 'bypassed' : ''
              }`}
              style={{ '--tile': colorFor(block.slug), '--tile-ink': inkFor(block.slug) }}
              data-shade={shadeFor(block.slug)}
              /* Grey when off (Settings → Colours): a bypassed block as the unit draws one. */
              data-off={offMode() === 'grey' ? 'grey' : undefined}
              onClick={() => tap(block)}
              title={isNewBlock(block) ? `${NEW_BLOCK_NAME}. ${NEW_BLOCK_NOTE}` : block.name}
            >
              <span className="fx-abbr">{isNewBlock(block) ? NEW_BLOCK_SHORT : shortName(block.slug)}</span>
              {/* A VP4's channel is not read, and "A" would be a guess (shared/vp4-safety.mjs). */}
              <span className="fx-chan">{block.channel || (vp4Here() ? '' : 'A')}</span>
            </button>
            {onToggle ? (
              /*
               * On a VP4 the on/off is not read either (VP4_ON_OFF_UNKNOWN):
               * a dash until the player's own tap says what it sent. The tap
               * turns it off first, the same as an unread pedal on Play.
               */
              typeof block.bypassed !== 'boolean' && vp4Here() ? (
                <button
                  className="fx-power off"
                  onClick={() => onToggle(block)}
                  aria-label={`${block.name || block.slug}: on or off not known — turn off`}
                >
                  —
                </button>
              ) : (
                <button
                  className={`fx-power ${block.bypassed ? 'off' : 'on'}`}
                  onClick={() => onToggle(block)}
                  aria-pressed={!block.bypassed}
                  aria-label={`${block.name || block.slug} ${block.bypassed ? 'off — turn on' : 'on — turn off'}`}
                >
                  {block.bypassed ? 'Off' : 'On'}
                </button>
              )
            ) : null}
          </div>
        ))}
        {io(output, 'out')}
      </div>
    </div>
  )
}

/**
 * The preset list.
 *
 * Names are read one slot at a time down a serial port — and on a gen-3 unit
 * each one is a whole preset dump, because the firmware has no query for a
 * stored name. That makes a full read minutes of work rather than seconds, so
 * the scan says how long it has left, can be stopped at any point, and keeps
 * what it has already learned.
 *
 * A filter box matters more here than in most lists: 512 presets is a lot to
 * scroll, and half of them are called some variation of "Lead".
 */
/**
 * The ancestor that actually scrolls, or null.
 *
 * Which element that is depends on where this list was opened. In the desktop
 * panel `.preset-scroll` has a max-height and scrolls itself; inside a sheet
 * that max-height is removed on purpose — a 300px window over 512 rows fought
 * the same thumb the sheet did — so the SHEET body is the thing that moves.
 * Asking the DOM beats hard-coding either one.
 */
/*
 * How many frames to keep trying for. About two thirds of a second at 60Hz,
 * which covers the sheet's 320ms arrival twice over and the odd dropped frame
 * on a phone that is also servicing a serial connection.
 */
const LOOKS = 40

function scrollerOf(el) {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n
  }
  return null
}

export function PresetList({
  slots,
  current,
  onSelect,
  onScan,
  onStop,
  onReread,
  scanning,
  progress,
  deviceSlots,
  addressing,
  slowNames,
  device,
  unit
}) {
  const [filter, setFilter] = useState('')
  /*
   * A REAL VP4 HAS NO NAMES TO READ: no computer app can read a VP4's stored
   * names (shared/vp4-safety.mjs VP4_NO_NAMES). So it opens on every slot, A1
   * to Z4, and nothing offers to read names that will never come — no ⟳, no
   * "No names read yet", no "Show all" chip, no "read them all again".
   */
  const noNames = vp4Here()
  /*
   * AND ONE BEHIND A COMPUTER APP TOO OLD TO CHANGE ITS PRESETS (1.87.4 and
   * every one before the VP4's presets and scenes). That app reports no
   * preset count for a VP4, so there were no rows at all under the names
   * note and the reload warning, and then "Nothing matches “”." The one true
   * thing is said instead, and nothing else: the phone's Presets the same.
   */
  const vp4Old = noNames && !vp4ComputerCan(vp4Capabilities())
  const [showAll, setShowAll] = useState(noNames)
  const rows = useRef(null)
  /*
   * Starred, and where you have just been.
   *
   * Read once when the list mounts — the sheet unmounts its children on close,
   * so every opening gets the current answer without this having to watch
   * storage. `view` is which of the three lists is on screen; it goes back to
   * everything each time, because a filter you cannot see is a list that is
   * lying about how much the unit holds.
   */
  const [marks, setMarks] = useState(() => marksFor(device))
  const [view, setView] = useState('all')
  const star = (n) => setMarks((m) => ({ ...m, favourites: toggleFavourite(device, n, undefined) }))
  /*
   * AND ITS COLOUR, by holding the row or right-clicking it: a tag, the
   * editors' Assign Color, drawn as a bar down the row's left edge here, in a
   * setlist and on Play, and kept per unit and preset number like the star
   * (lib/colourPage TAG_HOLD). Not a button beside the star: that came out of
   * every name's width, in the list a player reads most. `painting` is the
   * preset the colour sheet is open on; the list repaints when a tag changes,
   * here or anywhere (lib/useLooks).
   */
  useLooks()
  const [painting, setPainting] = useState(null)
  /* What the colour sheet calls a preset: "012 Lead Rig", or the slot alone before its name is read. */
  const wordsFor = (slot) => [slotLabel(slot.number, addressing), (slot.name || '').trim()].filter(Boolean).join(' ')
  /* Which preset we have already centred on, so typing in the filter does not
     get yanked back and a re-render does not re-scroll a list being read. */
  const centredOn = useRef(null)

  const needle = filter.trim().toLowerCase()
  /*
   * The list shows what it knows. A slot never read used to be a row reading
   * "—", five hundred and twelve times over, with the empty-state sentence
   * underneath unreachable because the list was never empty. Now the unread
   * slots are one sentence and one chip: "Show all 512" is for going to 46
   * by eye, and a typed number always searches the whole unit.
   */
  const known = slots.filter((s) => s.name !== undefined)
  // The list is the presets, not the slots: a slot read and found empty is
  // hidden with the unread ones, behind the same "Show all" chip. On a
  // factory unit every slot is named, so this hides nothing there.
  // The loaded slot is always a row, named or not: it is the one the list
  // opens on, and a list that hides the thing you are standing on cannot.
  const named = known.filter((s) => (s.name || '').trim() || s.number === current)
  /*
   * Recent keeps the order it was played in, which is the whole point of it —
   * sorting it by slot number would throw away the only thing it knows. The
   * other two read as a list of presets and stay in slot order.
   */
  const byNumber = new Map(slots.map((s) => [s.number, s]))
  const picked =
    view === 'recent'
      ? marks.recent.map((n) => byNumber.get(n)).filter(Boolean)
      : view === 'starred'
        ? marks.favourites.map((n) => byNumber.get(n)).filter(Boolean)
        : null

  const base = picked || (needle || showAll ? slots : named)
  const shown = needle
    ? base.filter(
        /* A number finds its slot however it is typed: 59, 059. And on a VP4 its
           own A1 to Z4, which the list says it shows: "B1" finds 004 B1, "B" the
           B bank. The phone's search the same. */
        (s) =>
          (s.name || '').toLowerCase().includes(needle) ||
          (/^\d+$/.test(needle) && Number(needle) === s.number) ||
          (noNames && (vp4PresetCode(s.number) || '').toLowerCase().startsWith(needle))
      )
    : base
  const unread = slots.length - known.length
  const hidden = slots.length - named.length

  /*
   * Getting to the 300s without a thumb marathon.
   *
   * 512 rows is about forty screens. The centring below solves opening at the
   * one you are on; it does nothing for going somewhere else, which on a unit
   * this size is most of what the list is for.
   *
   * These SCROLL, they do not load. Tapping 300 while a set is running must
   * not change what is coming out of the amp — the row underneath is still
   * chosen deliberately, this only carries you to it.
   *
   * The step comes from the unit's own size rather than a list of hundreds
   * written down here — an AM4 holds 104 presets, so hundreds would give it a
   * single button and twenties give it five. See presetJumps.js. Except where
   * the unit's own editor has steps of its own (since 12 December 2026: an
   * AM4 in sixteens, an FM3 and FM9 in sixty-fours, an Axe-Fx III in
   * hundred-and-twenty-eights), which is why it is asked with `unit`, the
   * unit's slug, and not the stage key `device`, which is 'fm3:demo' in the
   * demo. They slide sideways where they do not all fit (.preset-jumps).
   */
  const total = deviceSlots || slots.length
  const jumps = jumpsFor(total, unit)

  const jumpTo = (n) => {
    const box = rows.current
    if (!box) return
    /*
     * The first row AT or PAST the number. An unnamed slot is not in the list
     * unless "show all" is on, so 300 itself is often not a row — landing on
     * 304 is the answer somebody asking for 300 wanted anyway.
     */
    const row = [...box.querySelectorAll('.preset-row')].find(
      (r) => Number(r.dataset.slot) >= n
    )
    const scroller = row && scrollerOf(row)
    if (!scroller) return
    // Top of the box rather than the middle: the point is the run of presets
    // starting there, and half of them would be above the fold if centred.
    scroller.scrollTop += row.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 8
    /* Nothing is loaded, so the list must say where it went. */
    centredOn.current = current
  }

  /*
   * Open where you already are.
   *
   * Opening at 000 with the loaded preset 165 rows below it is a list you have
   * to search to find the thing you are standing on. The model picker two
   * hundred lines down has done this since it stopped being a native menu; a
   * list of 512 needs it more, not less.
   *
   * Not scrollIntoView: it moves every scrollable ancestor including the page,
   * which is the bug the conversation log already had — see Assistant.jsx. The
   * scrollbox is found and only that one is moved.
   *
   * Held off while there is a filter, because then the matches are the point
   * and the top of the list is where they are. Recorded per preset so this
   * happens once per opening rather than on every keystroke and every name
   * that arrives mid-scan.
   */
  useEffect(() => {
    if (needle || current === undefined || current === null) return undefined
    if (centredOn.current === current) return undefined

    let stop = false
    let frames = 0
    let watching = null

    const done = (how, detail) => {
      stop = true
      centredOn.current = current
      watching?.removeEventListener('pointerdown', theirs)
      watching?.removeEventListener('wheel', theirs)
      /*
       * One line, in the log the player already knows how to send.
       *
       * This has been reported as still broken twice, on a phone, against code
       * that does the right thing in every browser it can be driven in here —
       * and there was nothing to read afterwards but the screenshot. A single
       * line naming what was found and where it ended up turns the next report
       * into an answer instead of another guess.
       */
      logDebug('presets', `Opened the list at ${current} — ${how}`, detail)
    }

    /*
     * A real gesture, not a guess at one.
     *
     * Comparing scrollTop against the value just written cannot tell a thumb
     * from the engine on iOS, where the value read back after a write is
     * routinely not the one written. A touch or a wheel is unambiguous, and it
     * is the only thing that should stop this early: being dragged back to the
     * middle while you are already reading is worse than opening at the top.
     */
    const theirs = () => done('a thumb took it over')

    /*
     * pointerdown rather than touchstart, deliberately.
     *
     * One listener covers a thumb, a mouse on the scrollbar and a trackpad,
     * and none of the reasons this app is careful about touchstart apply: that
     * rule is about binding a NON-passive one to opt out of the click, and
     * this listener is passive and only ever reads. See test/touch.mjs.
     */

    const place = () => {
      if (stop) return
      const row = rows.current?.querySelector('.preset-row.current')
      const box = row && scrollerOf(row)

      if (!row || !box || !box.clientHeight) {
        /*
         * NOT YET IS NOT NO.
         *
         * This used to look once, on the render that mounted the list, and
         * give up for good if it found nothing to move. The sheet takes about
         * a third of a second to arrive and names arrive off the unit for as
         * long as the scan runs, so that one instant is easily the wrong one.
         */
        if (++frames < LOOKS) {
          requestAnimationFrame(place)
          return
        }
        /*
         * Out of looks, and still nothing this code recognises as a scrollbox.
         * Hand it to the engine, which does not need to be told which element
         * scrolls — the reason that was avoided is that it moves the page too,
         * so the page is put back. Better a scroll the app did not choose the
         * mechanics of than a list that opens at 000 for ever.
         */
        if (row) {
          const px = window.scrollX
          const py = window.scrollY
          row.scrollIntoView({ block: 'center', inline: 'nearest' })
          if (window.scrollX !== px || window.scrollY !== py) window.scrollTo(px, py)
          done('no scrollbox found, asked the browser instead')
          return
        }
        done('the loaded preset is not a row in this list')
        /*
         * Not settled, though. Rows arrive as names come off the unit and as
         * the slot list is rebuilt after a save; marking this preset centred
         * on a miss meant the first opening after a save was the only try
         * the list ever made. Left unmarked, the next change to the rows
         * looks again.
         */
        centredOn.current = null
        return
      }

      if (watching !== box) {
        watching?.removeEventListener('pointerdown', theirs)
        watching?.removeEventListener('wheel', theirs)
        watching = box
        box.addEventListener('pointerdown', theirs, { passive: true })
        box.addEventListener('wheel', theirs, { passive: true })
      }

      /*
       * Where the row has to end up, as an absolute position rather than a
       * nudge. Clamped to what the box can actually do, so a preset near
       * either end of the list is judged against the scroll that exists rather
       * than one that does not — without that, a list that had already gone as
       * far as it could looked like a list that had refused to move.
       */
      const gap = row.getBoundingClientRect().top - box.getBoundingClientRect().top
      const want = box.scrollTop + gap - (box.clientHeight - row.offsetHeight) / 2
      const target = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, want))

      if (Math.abs(box.scrollTop - target) > 2) {
        box.scrollTop = target
        /*
         * And if that did nothing, ask the engine to do it.
         *
         * A scrollTop written to a box that owns its own compositor layer is
         * dropped on iOS often enough that this cannot be assumed to have
         * worked — the assignment succeeds and the list does not move, which
         * from inside is indistinguishable from success. scrollIntoView is the
         * same intent expressed as something the engine performs itself.
         */
        if (Math.abs(box.scrollTop - target) > 2) {
          const px = window.scrollX
          const py = window.scrollY
          row.scrollIntoView({ block: 'center', inline: 'nearest' })
          if (window.scrollX !== px || window.scrollY !== py) window.scrollTo(px, py)
        }
      }

      if (Math.abs(box.scrollTop - target) <= 2) {
        done('landed', { row: current, at: Math.round(box.scrollTop), of: box.scrollHeight - box.clientHeight })
        return
      }
      if (++frames < LOOKS) {
        requestAnimationFrame(place)
        return
      }
      done('gave up after trying', {
        wanted: Math.round(target),
        at: Math.round(box.scrollTop),
        box: box.className || box.tagName,
        rows: box.querySelectorAll('.preset-row').length
      })
    }

    requestAnimationFrame(place)
    return () => {
      stop = true
      watching?.removeEventListener('pointerdown', theirs)
      watching?.removeEventListener('wheel', theirs)
    }
  }, [needle, current, shown.length])

  return (
    <div className="preset-panel">
      {/*
        The jumps ride in the heading, beside the word they belong to.

        They were under the filter box, which is a row further from the thumb
        and a row further from the title that says what they act on. Up here
        they are the first thing in the panel after its name, which is the
        order somebody opening a list of 512 wants them in.
      */}
      {/*
        THE JUMPS AND THE SEARCH BOX STAY PUT WHILE THE LIST MOVES.
        *
        "Can we lock the top portion... so those are always visible, and then
        below that will scroll. That way, if you're down on like 400, you
        don't have to scroll all the way back to the top to find a new preset
        quickly."
        *
        One wrapper rather than two sticky elements, because the head wraps to
        two rows on a narrow phone and the box below it would then need a top
        offset equal to a height nothing can know in CSS. Pinning the pair as
        one block needs no such number.
      */}
      <div className="preset-pinned">
      <div className="panel-head">
        <p className="panel-title">Presets</p>
        {jumps.length && !needle && view === 'all' ? (
          <div className="preset-jumps" role="group" aria-label="Jump to a range">
            {jumps.map((n) => (
              <button
                key={n}
                className="preset-jump mono"
                onClick={() => jumpTo(n)}
                aria-label={`Jump to preset ${n}`}
              >
                {n}
              </button>
            ))}
          </div>
        ) : null}
        {noNames ? null : (
          <button
            className="icon-btn"
            onClick={scanning ? onStop : onScan}
            title={scanning ? 'Stop' : 'Read all names'}
          >
            {scanning ? '■' : '⟳'}
          </button>
        )}
      </div>

      {vp4Old ? null : (
        <input
          type="text"
          className="preset-filter"
          value={filter}
          placeholder="Search"
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Search presets"
        />
      )}
      </div>

      {/*
        Three ways to look at 512 presets: all of them, the ones you starred,
        and the ones you were just on. Only offered where they mean something —
        a unit with nothing starred and nothing played does not need a chooser
        between three empty lists.
      */}
      {!needle && (marks.favourites.length || marks.recent.length) ? (
        <div className="preset-views" role="group" aria-label="Which presets to show">
          {[
            ['all', 'All', true],
            ['starred', `★ ${marks.favourites.length}`, marks.favourites.length > 0],
            ['recent', `Recent ${marks.recent.length}`, marks.recent.length > 0]
          ]
            .filter(([, , show]) => show)
            .map(([id, label]) => (
              <button
                key={id}
                className={`preset-view ${view === id ? 'current' : ''}`}
                onClick={() => setView(id)}
                aria-pressed={view === id}
              >
                {label}
              </button>
            ))}
        </div>
      ) : null}

      {scanning && progress ? (
        <div className="scan-bar">
          <div className="scan-fill" style={{ width: `${progress.pct}%` }} />
          <span className="scan-text mono">
            {progress.done} / {progress.total}
            {progress.left ? ` · ${progress.left}` : ''}
          </span>
        </div>
      ) : null}

      {/* A VP4 cannot say which preset it is on, so the one it is on cannot be
          marked: tapping it loads it again. Said once, above the list — the
          phone's Presets screen says the same (shared/vp4-safety.mjs). */}
      {noNames ? <p className="hint pad">{vp4Old ? VP4_UPDATE_COMPUTER : VP4_NO_NAMES}</p> : null}
      {noNames && !vp4Old ? <p className="hint pad">{VP4_RELOAD}</p> : null}
      <div className="preset-scroll" ref={rows}>
        {vp4Old ? null : named.length === 0 && !needle && !showAll ? (
          <p className="hint pad">
            {scanning ? (
              'Reading the names off the unit — they appear here as they come in.'
            ) : unread > 0 ? (
              <>
                No names read yet. Press ⟳ to read them off the unit
                {slowNames
                  ? ' — on this unit that means reading every preset, which takes a few minutes'
                  : ''}
                .
              </>
            ) : (
              'No named presets on this unit.'
            )}
          </p>
        ) : shown.length === 0 ? (
          <p className="hint pad">Nothing matches “{filter}”.</p>
        ) : (
          shown.map((slot, i) => (
            /*
              The star is its own button beside the row, not inside it: nested
              buttons are invalid, and more to the point a thumb going for a
              star must never load a preset by missing it.
            */
            <span className="preset-line" key={slot.number}>
            <button
              className={`preset-star ${marks.favourites.includes(slot.number) ? 'on' : ''}`}
              onClick={() => star(slot.number)}
              aria-pressed={marks.favourites.includes(slot.number)}
              aria-label={`${marks.favourites.includes(slot.number) ? 'Unstar' : 'Star'} preset ${slot.number}`}
            >
              {marks.favourites.includes(slot.number) ? '★' : '☆'}
            </button>
            {/* Held or right-clicked, its colour tag: never a load, because the
                click a hold ends in is swallowed (lib/longPress). Nothing to
                file a tag under before a unit has answered. */}
            <Held onHold={presetTarget(slot.number) ? () => setPainting(presetTarget(slot.number, { words: wordsFor(slot) })) : null}>
            {(hold) => (
            <button
              {...hold}
              className={`preset-row ${slot.number === current ? 'current' : ''} ${
                !needle && startsBank(slot.number, i === 0 ? null : shown[i - 1].number, addressing)
                  ? 'bank-start'
                  : ''
              }`}
              data-slot={slot.number}
              /* Its colour tag, down the row's left edge (styles.css .preset-row[data-tag]). */
              data-tag={presetTag(slot.number) ? 'yes' : undefined}
              style={presetTag(slot.number) ? { '--tag': presetTag(slot.number) } : undefined}
              title={presetTarget(slot.number) ? TAG_HOLD.browserHint : undefined}
              onClick={() => onSelect(slot.number)}
            >
              <span className="preset-id mono">{slotLabel(slot.number, addressing)}:</span>
              {/*
                Three states, not two. A slot whose name has been read and is
                blank IS empty; one that has never been read is unknown, and
                calling it empty is the app stating something it does not know
                — on a gen-3 unit reading all 512 takes minutes, so most of the
                list is unknown most of the time.
              */}
              <span className="preset-title">
                {slot.name === undefined ? (
                  <span className="preset-unread">—</span>
                ) : (
                  slot.name.trim() || <em>empty</em>
                )}
              </span>
            </button>
            )}
            </Held>
            </span>
          ))
        )}
        {/* How a preset gets its colour, at the end of the list where it costs no row its width. */}
        {shown.length && presetTarget(shown[0].number) ? <p className="hint pad preset-hold-hint">{TAG_HOLD.browser}</p> : null}
        {!needle && hidden > 0 && !noNames ? (
          <p className="hint pad preset-unread-note">
            {named.length && unread > 0 ? (
              scanning ? (
                <>{unread} still to read. </>
              ) : (
                <>
                  {unread} slot{unread === 1 ? '' : 's'} not read yet — ⟳ reads them off the unit
                  {slowNames ? ' (a few minutes on this unit)' : ''}.{' '}
                </>
              )
            ) : null}
            <button className="chip" onClick={() => setShowAll((v) => !v)}>
              {showAll ? `Only the ${named.length} with names` : `Show all ${slots.length} slots`}
            </button>
          </p>
        ) : null}
      </div>
      {/* The colour sheet every colour is chosen on, here for a preset's tag. */}
      <ColourSheet target={painting} onClose={() => setPainting(null)} />

      {deviceSlots && named.length && !noNames ? (
        <p className="hint pad">
          {named.length} of {deviceSlots} named
          {/*
            The list is only as right as the last time it looked. ⟳ reads
            what has never been read; this forgets the lot and reads it all
            again, for a slot stored from AM4-Edit or renamed at the front
            panel that the list has been wrong about for days.
          */}
          {onReread && !scanning ? (
            <>
              {' '}
              <button
                className="chip"
                onClick={onReread}
                title="Forget these names and read every slot off the unit again"
              >
                Read them again
              </button>
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  )
}

/**
 * A row that can be held, or right-clicked: `children` is handed the props
 * that make it so (lib/longPress), for a list that draws its rows in a map
 * where a hook cannot be called. Nothing at all when there is nothing to do.
 */
function Held({ onHold, children }) {
  return children(useLongPress(onHold, { enabled: !!onHold }))
}

/**
 * The Colour button at the top of an open block, with a dot of the colour it
 * wears now, and the colour sheet it opens for that block's family. The
 * loaded preset's chain goes with it, so the sheet can say when a colour is
 * hard to tell from the block beside it.
 */
const ofBlocks = (s) => s.blocks
function BlockColour({ slug }) {
  useLooks()
  const blocks = useDevice(ofBlocks)
  const [painting, setPainting] = useState(null)
  return (
    <div className="block-colour">
      <button type="button" className="chip block-colour-open" onClick={() => setPainting(familyTarget(slug))}>
        <span className="block-colour-dot" aria-hidden="true" style={{ '--block-fill': blockColor(slug).fill }} />
        Color
      </button>
      <ColourSheet target={painting} chain={presetFamilies(blocks)} spelt={presetSpelling(blocks)} onClose={() => setPainting(null)} />
    </div>
  )
}

/**
 * The selected block: its channel, its model, and its controls as knobs.
 *
 * Knob edits are live — they write as you release, the way the hardware editors
 * do, because a tone control you have to confirm isn't a tone control. That's a
 * deliberate exception to this app's stage-then-send rule, which still governs
 * everything the generator produces.
 */
export function BlockPanel(props) {
  /*
   * A block newer than the app (the Axe-Fx III's NAM block): nothing to read
   * and nothing to turn, so the sentence instead of an empty panel. Its on/off
   * on the chain strip still works; the unit takes that for any block.
   */
  if (isNewBlock(props.block)) {
    return (
      <div className="block-panel">
        <p className="hint">{NEW_BLOCK_NOTE}</p>
      </div>
    )
  }
  return <KnownBlockPanel {...props} />
}

function KnownBlockPanel({ block, channels, onError, onChanged, busy, focus }) {
  const [params, setParams] = useState([])
  // The editor's own pages for this block, as the unit sent them.
  const [layout, setLayout] = useState(null)
  const [models, setModels] = useState([])
  // Which model this block is actually on. It comes back on the params read
  // and nowhere else: /preset/blocks has never carried a typeName, so the
  // `block.typeName` this used to match against was permanently undefined and
  // the picker permanently read "N models…" instead of naming the model.
  const [type, setTypeState] = useState(null)
  /*
   * What a cab block is really playing, from the host's cab state — null for
   * every other block, and for a unit that has none to give.
   *
   * A cab has no model for the picker to read or write: the list it offers is
   * the DynaCab list, and the "type" a model change reached was the Preamp
   * Type. See shared/cab-pick.mjs.
   */
  const [cab, setCab] = useState(null)
  /* The unit's IR names by bank (GET /cab/irs), for the IR picker. Asked for
     once, the first time a cab with cab state is open: the list is the unit's
     and not the preset's, and it is some three thousand names. */
  const [irs, setIrs] = useState(null)
  const irsAsked = useRef(false)
  const [tab, setTab] = useState('main')
  /* Every page tab, or only the everyday ones — see the tab row. */
  const [allTabs, setAllTabs] = useState(false)
  /* The way back from the last pick. For a model it is the whole block as it
     was read just before the pick, and it stays until another model is picked
     or the editor closes — see shared/model-undo.mjs. For a cab it is the cab
     it was on, for eight seconds, as it always was. */
  const [undo, setUndo] = useState(null)
  const undoTimer = useRef(null)
  /* An Undo under way (what it is doing, for the strip), and what the last
     one came to. Putting twenty settings back over the relay takes seconds,
     and a strip that sat still for all of them would read as stuck. */
  const [restoring, setRestoring] = useState(null)
  const [undoSaid, setUndoSaid] = useState(null)
  const saidTimer = useRef(null)
  const [loading, setLoading] = useState(false)
  const [local, setLocal] = useState({})
  /* One checked write per control at a time — see commit. A ref, and above
     the early return, because it has to outlive every render in between. */
  const writes = useRef(null)
  const writeOne = useRef(null)
  // The same number on the same key is the same write; after a scene or
  // channel change it is not, and has to go out again.
  if (!writes.current)
    writes.current = oneWriteAtATime((job) => writeOne.current?.(job), {
      same: (a, b) => a.next === b.next && a.key === b.key
    })

  /*
   * What makes these parameters a different set of parameters.
   *
   * "When I change any parameter the screen basically shakes up and down." It
   * did, once per knob. This effect depended on `block` — the OBJECT — and
   * every knob commit ends in a full re-read of the unit, which rebuilds the
   * whole chain and hands this panel an identical block under a new identity.
   * So the panel threw its knobs away and read them again for nothing: the
   * deck collapsed to one line of text, the sheet is as tall as its contents,
   * and the whole thing jumped up and came back down.
   *
   * The three things that genuinely change what a knob here means are which
   * block it is, which of its channels is live, and which scene is on — a
   * block's settings are per-scene, so a footswitch on the floor changes every
   * value on this panel without touching anything in here. Keyed on those, a
   * re-read happens when it is worth something and not otherwise. The block
   * object is deliberately read inside rather than depended on, because its
   * identity is exactly the thing that was lying.
   */
  const scene = useDevice((s) => s.sceneIndex)
  /* And a fourth, which changes every value without changing any of those
     three: the buffer loaded again. A Revert is the same block on the same
     channel and scene, with every knob put back. See editRev. */
  const rev = useDevice((s) => s.editRev)
  const readKey = `${block?.effectId ?? ''}:${block?.channel ?? ''}:${scene}:${rev}`
  /* Which block, channel and scene the panel is on NOW, for a pick still
     waiting on the unit. This panel is not rebuilt when another block is
     opened, so a cab pick that finishes after the amp has been clicked would
     otherwise hand the amp the cab's state — and the amp's next model pick
     would go to the cab's mode and DynaCab numbers on the amp. */
  const liveKey = useRef(readKey)
  liveKey.current = readKey
  /* Which block, on which load of the preset, without the channel and scene:
     an Undo stopped by a channel change still has something to say to this
     block ("go back to channel A"), and nothing to say to another one. */
  const liveLoad = useRef('')
  liveLoad.current = `${block?.effectId ?? ''}:${rev}`
  /* An Undo under way belongs to the block it was tapped on. Opened on
     another block, that one's picker and Undo are its own and stay live. */
  const restoringHere = restoring && block && restoring.eid === block.effectId ? restoring : null

  /*
   * A VP4's knobs and models have no read the app can make, and asking raised
   * the refusal as a fault: red at the top of the page and again on this
   * panel, at 1280 both at once, for a tap the Edit screen had just invited.
   * Nothing is asked and nothing raised; the knobs' words are said once on
   * the Edit screen where the search box was (App), and this panel has the
   * on/off. The phone's rule (mobile Edit.js BlockPanel). The demo's VP4 the
   * same (vp4Bench), so the demo shows what a real one gives.
   */
  const knobless = vp4Bench()
  useEffect(() => {
    if (!block || knobless) return
    let stop = false
    ;(async () => {
      setLoading(true)
      setLocal({})
      try {
        const [p, t] = await Promise.all([
          blockParams(block.effectId),
          blockTypes(block.slug).catch(() => [])
        ])
        /* After the params rather than beside them: both are a read of the
           whole block down one port, and a cab state that cannot be had is
           the panel as it always was, not an error. */
        const c = block.slug === 'cab' ? await readCab(() => cabState(block.effectId), p) : null
        if (stop) return
        setParams(p?.named || [])
        setLayout(p?.layout || null)
        setModels(t || [])
        setTypeState(p?.type ?? null)
        setCab(c)
      } catch (err) {
        if (!stop) onError(err.message)
      } finally {
        if (!stop) setLoading(false)
      }
    })()
    return () => {
      stop = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readKey, onError])

  useEffect(() => {
    if (!cab || irsAsked.current) return
    irsAsked.current = true
    listIrBanks()
      .then((b) => setIrs(b && typeof b === 'object' && !b.error ? b : null))
      .catch(() => {
        // Asked again next time a cab opens, rather than never.
        irsAsked.current = false
      })
  }, [cab])

  // The offer belongs to the block it was made on, and dies with the panel.
  // So does a cab state: another block's would pick its cab through this one.
  /* And with the buffer loading again: a Revert or another preset has put
     other settings on the block, and an Undo would write the old ones over
     them. */
  useEffect(() => {
    setUndo(null)
    setUndoSaid(null)
    setCab(null)
    return () => {
      clearTimeout(undoTimer.current)
      clearTimeout(saidTimer.current)
    }
  }, [block?.effectId, rev])

  /*
   * WHAT EACH KNOB DOES, from the computer's own help for this family —
   * "Decay time: how long the tail takes to fade out." Read once per kind of
   * block and kept; a unit or a demo with none simply shows no "?".
   */
  const [help, setHelp] = useState(() => KNOB_HELP.get(block?.slug) ?? null)
  const [helpOn, setHelpOn] = useState(null)
  useEffect(() => {
    const slug = block?.slug
    if (!slug) return undefined
    if (KNOB_HELP.has(slug)) {
      setHelp(KNOB_HELP.get(slug))
      return undefined
    }
    let live = true
    blockHelp(slug)
      .then((h) => {
        const kept = h && typeof h === 'object' && h.params ? h : null
        KNOB_HELP.set(slug, kept)
        if (live) setHelp(kept)
      })
      .catch(() => KNOB_HELP.set(slug, null))
    return () => {
      live = false
    }
  }, [block?.slug])

  /*
   * Derived above the effects that read them, and above the early return.
   *
   * A dependency array is evaluated during render, so an effect listing `rest`
   * while `rest` is declared further down throws on a const in its temporal
   * dead zone — and it throws before the panel draws anything, so the sheet
   * opens empty. React needs the early return after the hooks in any case.
   */
  /* And a cab's IR numbers and banks, which are choices out of a list and not
     knobs — by the ids the cab state names. Without one, nothing extra goes. */
  const offDeck = cabHidden(cab)
  const editable = params.filter((p) => !isSilencingParam(p.name)).filter((p) => !offDeck.has(p.id))
  const level = params.find((p) => /^.*\bLevel$/i.test(p.name) && !/boost|input/i.test(p.name))

  // Split into the pages Fractal's editor uses, where the unit says what they
  // are — see lib/editPages.js.
  const pages = editPages(editable, layout)
  const onPage = pageFor(pages, tab)
  const shown = onPage?.params || []

  /*
   * Search hands over here: open the right block, then put your eyes — and the
   * cursor — on the control you named.
   *
   * Ported from the staged editor this replaced. The highlight has to wait for
   * the parameter read to finish and for the tab holding the control to be the
   * one on screen: jumping before the cell exists scrolls to nothing, which is
   * indistinguishable from a search result that did nothing.
   */
  const wanted = useRef(null)
  const turned = useRef(null)
  useEffect(() => {
    if (!focus?.nonce || focus.eid !== block?.effectId) return
    if (turned.current !== focus.nonce) wanted.current = focus
    // A control on another page is unreachable until that page is showing —
    // and the page is only known once the read is in. Turned once per search,
    // so a tab pressed afterwards stays pressed.
    const holding = !loading && pageHolding(pages, focus.paramId)
    if (holding && turned.current !== focus.nonce) {
      turned.current = focus.nonce
      setTab(holding.key)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, block?.effectId, loading])

  useEffect(() => {
    const want = wanted.current
    if (!want || loading || !block || block.effectId !== want.eid) return
    if (!shown.some((p) => p.id === want.paramId)) return
    wanted.current = null
    const cell = document.getElementById(`p-${want.paramId}`)
    if (!cell) return
    bringIntoView(cell, { block: 'center' })
    cell.classList.add('found')
    const clear = setTimeout(() => cell.classList.remove('found'), 2000)
    return () => clearTimeout(clear)
  }, [loading, shown, block])

  /* The model picker's, which is described at "A list of our own" below. */
  const [picking, setPicking] = useState(false)
  /*
   * What is typed in the picker's search box.
   *
   * "Model pickers have no search." Three hundred and thirty-one amps is a
   * list you scroll for a minute to find the one Plexi you meant, and the
   * phone has had a find box above its list all along.
   */
  const [hunt, setHunt] = useState('')
  const picker = useRef(null)
  const listRef = useRef(null)
  const huntRef = useRef(null)
  // Which kind of pointer pressed the button that opened it, if any.
  const openedWith = useRef(null)
  useDismiss(picker, () => setPicking(false), { open: picking, ignore: '.type-open' })
  /* A model's picture that does not arrive is none at all, never a broken
     frame: the same rule as the gear card (components/GearCard.jsx says why).
     Up here with the other hooks, above the empty panel's early return. */
  const [photoFailed, setPhotoFailed] = useState(null)

  // Open where you already are. A native menu does this and a list that starts
  // at the top of three hundred names would be a step backwards without it.
  useEffect(() => {
    const how = openedWith.current
    openedWith.current = null
    if (!picking) return
    const here = listRef.current?.querySelector('[aria-selected="true"]')
    here?.scrollIntoView({ block: 'center' })
    /*
     * The search box takes the typing only when a mouse opened the list. A
     * focused box on a phone or tablet brings the keyboard up over the very
     * list you opened to look at, and a keyboard press lands on the current
     * row so the arrows go on working as they did.
     */
    if (how === 'mouse') huntRef.current?.focus({ preventScroll: true })
    else here?.focus?.({ preventScroll: true })
  }, [picking])

  if (!block) {
    return (
      <div className="block-panel empty">
        <p className="hint pad">Select a block from the chain.</p>
      </div>
    )
  }

  /* What the picker says the block is on. A cab with cab state says what the
     cab state says, and one playing an IR marks nothing in the list. */
  const cabNow = cabShowing(cab, models)
  const current = cabNow ? { value: cabNow.value, name: cabNow.name } : type
  /* And which IR it holds, out of the unit's banks in the unit's order — see
     irBanks on why that is not the order of /cab/irs. */
  const irList = cab && block.slug === 'cab' && irs ? irBanks(cab, irs, { named: params }) : []
  const irHere = irNow(cab, irList)

  // What the chosen model is modelled on, for the line under the picker.
  const chosenValue = cabNow
    ? (cabNow.value ?? '')
    : type && models.some((m) => m.value === type.value)
      ? type.value
      : (models.find((m) => m.name === type?.name)?.value ?? '')
  const chosen = models.find((m) => m.value === chosenValue)
  /*
   * The lineage when it is known, and the maker on its own when it is not.
   *
   * Which amp a Mark IV is voiced from is not recorded for every model, but who
   * built it is recorded for nearly all of them — and "Mesa" answers most of
   * what somebody wanted from "USA MK IV Lead" while staying true, which naming
   * a specific amp would not.
   *
   * Two verbs, because one sentence will not carry both. "Based on Mesa" is not
   * English: "based on" wants a thing, and an article does not save it — "a
   * Custom Audio Amplifiers" is worse. "Modelled on Mesa" reads correctly for
   * every one of the forty-seven makers in the catalog, single word or not.
   */
  const gear = chosen?.basedOn
    ? `Based on ${chosen.basedOn}`
    : chosen?.manufacturer
      ? `Modeled on ${chosen.manufacturer}`
      : null

  /* Looked up by the model's own name, the same key lineage joins on — the
     unit reports a name and nothing else, so it is the only thing both ends
     agree about. */
  const chosenFound = chosen ? photoFor(chosen.name) : null
  const chosenPhoto = chosenFound && chosenFound.src !== photoFailed ? chosenFound : null

  /* And what the real thing is like to play. The line above says which amp it
     is; this says what that means, for the many people who have never had one
     in a room. Null for anything nobody could describe honestly. */
  const chosenAbout = chosen && block?.slug ? descriptionFor(block.slug, chosen.name) : null

  /*
   * What a model is, in the list where the choosing happens.
   *
   * "Search for the real life names that each AMP and all other effects are
   * based off of and list them next to the name." The line under the control
   * only ever described the model already chosen, which is the one model
   * nobody is wondering about: scrolling two hundred names looking for a
   * Rectifier, every one of them is a code word and the answer is a tap away
   * on each.
   *
   * The maker alone is deliberately not used here. Under the control it earns
   * its place — it is a fact about the amp in front of you — but as a suffix
   * on every row it would put "— Mesa/Boogie" beside forty models and tell
   * nobody which one is the Rectifier. A row says the specific amp or it says
   * nothing and stays short.
   */
  const listedAs = (m) => (m.basedOn ? `${m.name} — ${m.basedOn}` : m.name)

  /*
   * A list of our own, because a native one cannot say two things at once.
   *
   * "Let's make the model name that it's based off of smaller text and a
   * different color like green." An <option> is a single run of text to every
   * browser that renders one, and on iOS it is drawn by the system entirely —
   * there is no half of it to make smaller, and no half to make green. So the
   * menu is ours now: a button that opens a listbox, one row per model, the
   * name and the amp as two elements that can be styled apart.
   *
   * What the native control was good at is kept deliberately. It opened at the
   * model you were on, so this scrolls to it. It closed on a tap outside and on
   * Escape, so useDismiss does that. It took arrow keys and Enter, so those are
   * handled below. And the row stays one tall tap target rather than two lines
   * of small print.
   */
  /* Its state and hooks are up with the panel's others, above the empty
     panel's early return. Down here they were one number of hooks on the
     render with no block and another on the render a block arrived, and
     React throws on that rather than guessing. */

  /*
   * The rows the search leaves, word by word on the model's name or the amp
   * it is based on — the same match the gear sheet in Settings uses, so
   * "marshall plexi" finds the same models in both places. Only worked out
   * while the list is open: the panel redraws on every knob turn.
   */
  const listed = picking ? searchGear(models.map((m) => ({ ...m, gear: m.basedOn })), hunt) : models

  const pickAt = (i) => {
    const row = listRef.current?.querySelectorAll('.type-row')[i]
    row?.focus()
    row?.scrollIntoView({ block: 'nearest' })
  }

  const onPickKey = (e, i) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      pickAt((i + 1) % listed.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      pickAt((i - 1 + listed.length) % listed.length)
    } else if (e.key === 'Home') {
      e.preventDefault()
      pickAt(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      pickAt(listed.length - 1)
    }
  }

  /*
   * Down from the box goes into the list. Enter does nothing: a model change
   * is a sound change, and "the first thing that happened to match" is not a
   * choice anybody made — the pick is a row you press.
   */
  const onHuntKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      // An empty box is the whole list, opened centred on the model you are on:
      // Down goes on from there, as the native menu did. Once something is
      // typed the list has jumped to its top, and the first match is where
      // you are looking.
      const here = hunt.trim() ? -1 : listed.findIndex((m) => m.value === chosenValue)
      pickAt(here >= 0 ? here : 0)
    } else if (e.key === 'Enter') {
      e.preventDefault()
    }
  }

  const valueOf = (p) => (local[p.id] !== undefined ? local[p.id] : p.value)

  /*
   * A knob's value to the unit, checked.
   *
   * The value is handed in by whatever moved it — the knob's drag, its keys,
   * the typed box — because reading it back out of `local` here read the
   * value from a render before the move: an arrow press sent the press
   * before it, and the last one was never sent at all.
   *
   * And one write per control at a time. A value that arrives while the last
   * is still being checked waits, and only the newest waiting one goes next;
   * the value on the knob is only let go once the unit has caught up with
   * THAT value, so a knob still being turned does not flick back to the read.
   */
  const commit = (p, override) => {
    /* For the length of an Undo the deck shows the new model's values, which
       the unit no longer holds, and a turn there would be pulled back or
       named as a miss. */
    if (restoringHere) return
    const next = override !== undefined ? override : local[p.id]
    if (next === undefined) return
    // Equal to what the unit last said, and nothing on its way: nothing to do.
    // With a write out, "back to where it was" is a change and has to go.
    const lane = `${block.effectId}:${p.id}`
    if (next === p.value && !writes.current.busy(lane)) return
    return writes.current.send(lane, {
      p,
      next,
      key: readKey,
      eid: block.effectId,
      name: block.name,
      slug: block.slug,
      channel: block.channel ?? null
    })
  }

  writeOne.current = async ({ p, next, key, eid, name, slug, channel }) => {
    try {
      const res = await setParamConfirmed(eid, p.id, next, p)
      /* By the name on the knob, not the catalog's. */
      const called = p.label || p.name
      if (!res.ok)
        onError(
          res.unverified ? `${called} was sent, but the app couldn't read it back to check.` : `${called} didn't take.`
        )
      /* An AM4 asked for this knob by itself has said it took: the rest of the block is not read again (lib/forgefx.js readParam). */
      const fresh = res.one ? null : await blockParams(eid)
      /* Another block, channel or scene came up while this was out: its
         values are not this read's to replace. */
      if (liveKey.current === key) {
        setParams((prev) => (res.one ? prev.map((q) => (q.id === p.id ? { ...q, ...res.one } : q)) : fresh?.named || []))
        setLocal((prev) => {
          if (prev[p.id] !== next) return prev
          const copy = { ...prev }
          delete copy[p.id]
          return copy
        })
      }
      /*
       * The numbers as well as the sentence.
       *
       * A hand change made just after a generation is the app's only labelled
       * before-and-after: the model chose p.value, the player wanted `next`.
       * lib/corrections.js turns a habit's worth of those into something the
       * next generation is told, so the same correction stops being needed.
       * The summary line stays exactly as it was, for the log a person reads.
       */
      onChanged(
        `${name} · ${called} → ${next}`,
        {
          block: name,
          slug,
          param: called,
          from: p.value,
          to: next,
          min: p.min,
          max: p.max,
          /* Which control on which channel, and where it stood on the unit's
             own scale, so a Revert can read this knob back and say whether
             it really went. See lib/revertCheck.js. */
          eid,
          paramId: p.id,
          channel,
          fromNorm: p.norm
        },
        /*
         * And nothing about the CHAIN has changed, so nothing needs re-reading.
         *
         * Every commit in here ended in a full read of the unit — the preset,
         * the block list, the scene, its names and the tempo — for a knob that
         * changed none of them, and whose new value this function has already
         * read back two lines above. On a phone that is five round trips down
         * a relay per knob, competing with the writes for the same port. The
         * switches below DO change the chain and still ask for it.
         */
        { chain: false }
      )
    } catch (err) {
      onError(err.message)
    }
  }

  /**
   * Swapping the model, and being able to take it back.
   *
   * A model swap is structural: it replaces the whole parameter set, so every
   * knob on this block means something different afterwards. That argues for a
   * confirm — but a dialog in front of a tone control is the ceremony that
   * sends people back to the hardware editor, and the one thing you want after
   * hearing a wrong amp is to be somewhere else, quickly.
   *
   * So it writes immediately and offers the way back. But the way back is not
   * the old model's number: the FM3 loads a new model's own settings the
   * moment it changes, so "Undo only restores the model" — the old amp came
   * back wearing the new amp's settings. The block is read fresh just before
   * the write, knobs and switches and channel, and Undo puts all of that back.
   * See shared/model-undo.mjs.
   */
  const applyModel = async (value, { undoable = true } = {}) => {
    if (cab && block.slug === 'cab') return applyCab(value, { undoable })
    const key = readKey
    const was = type
    clearTimeout(saidTimer.current)
    setUndoSaid(null)
    /* Fresh, not what the panel is showing: the switches are never kept on
       it, and a knob a moment ago may not be what the unit holds now. A read
       that fails falls back to what IS on show rather than to no Undo. */
    let before = null
    if (undoable && was && was.value !== Number(value)) {
      const now = await blockParams(block.effectId).catch((err) => {
        if (err?.linkDown) throw err
        return null
      })
      before =
        modelSnapshot(now, { channel: block.channel ?? null }) ||
        modelSnapshot({ named: params, type: was }, { channel: block.channel ?? null })
      /* Already on it, as far as the unit is concerned: nothing to go back to. */
      if (before?.type.value === Number(value)) before = null
      /* Named as the knobs are drawn, so a setting that didn't go back can be
         found on screen by the name the Undo gives it. */
      if (before) {
        const drawnAs = new Map()
        for (const pg of pages) for (const q of pg.params) if (!drawnAs.has(q.id)) drawnAs.set(q.id, q.label)
        before = { ...before, knobs: before.knobs.map((k) => ({ ...k, name: drawnAs.get(k.id) || k.name })) }
      }
      /* The read took a round trip. A preset, a Revert, a scene or a channel
         that came up in it is not the block that was tapped: the model would
         land there, on settings no Undo could reach. */
      if (liveKey.current !== key) return
    }
    const sent = await setType(block.effectId, Number(value))
    const fresh = await blockParams(block.effectId)
    // Another block (or channel, or scene) came up while this one was busy.
    if (liveKey.current !== key) return
    setParams(fresh?.named || [])
    // A new model can bring different pages with it.
    setLayout(fresh?.layout || null)
    setTypeState(fresh?.type ?? null)
    setLocal({})
    /* A refusal was dropped here, and the swap logged as done. Said now —
       unless the read just taken shows the model on the block anyway, in
       which case it is on the block. The block is still on the model it was
       on, so an Undo already offered still describes it and stays. */
    if (sent?.ok === false && fresh?.type?.value !== Number(value)) {
      onError(MODEL_REFUSED)
      return
    }
    const name = models.find((m) => m.value === Number(value))?.name
    onChanged(`${block.name} → ${name}`)
    clearTimeout(undoTimer.current)
    /* No timer. Eight seconds was enough to take back a model; it is not
       enough to hear one, decide, and want your settings back. A pick of the
       model it is already on takes nothing back, and leaves an offer standing. */
    if (before) setUndo(before)
  }

  /**
   * Picking a cab, which is not a model change.
   *
   * The mode goes to DynaCab if the block is playing an IR, then slot 1 gets
   * the cabinet — both as plain numbers, never through setType. Then the block
   * is read again, cab state and knobs both, because a change of mode changes
   * which controls the block has. The undo holds the mode AND the cab, so
   * taking back a switch out of an IR puts the IR back on.
   */
  const applyCab = async (value, { undoable = true, back = null } = {}) => {
    const key = readKey
    const before = cab
    const write = (paramId, ordinal) => setEnum(block.effectId, paramId, ordinal)
    let res
    try {
      res = back ? await restoreCab(before, back, write) : await pickCab(before, value, write)
    } catch (err) {
      /* A write that threw rather than said no may have landed, and the ones
         before it did. Holding the old numbers, the next pick into the old
         bank skipped the bank write and played that number in the new one. */
      const p = await blockParams(block.effectId).catch(() => null)
      const now = await readCab(() => cabState(block.effectId), p)
      if (liveKey.current === key) setCab(cabLost(before, now))
      throw err
    }
    /* A DynaCab is a number out of the model list; an IR pick carries its name. */
    const name = back ? back.name : (value?.name ?? models.find((m) => m.value === Number(value))?.name)
    const fresh = await blockParams(block.effectId)
    const now = await readCab(() => cabState(block.effectId), fresh)
    /* The panel moved on while this was out. The write went to the right
       block; what it read back belongs to that block, not the one on show. */
    if (liveKey.current !== key) {
      if (res.ok) onChanged(`${block.name} → ${name}`)
      return
    }
    /* A read that failed, or one that disagrees with the params read, is not
       an answer: what the writes left is. Anything else would drop the block
       back onto the model change for the next pick. */
    const read = now && !now.unsure ? now : null
    setParams(fresh?.named || [])
    setLayout(fresh?.layout || null)
    setTypeState(fresh?.type ?? null)
    setCab(read || cabAfter(before, taken(res)))
    setLocal({})
    clearTimeout(undoTimer.current)
    const landed = back ? cabBackTo(read, back) : cabShows(read, value)
    if (!res.ok && !landed) {
      setUndo(null)
      onError(CAB_REFUSED)
      return
    }
    onChanged(`${block.name} → ${name}${read ? '' : " (sent — couldn't read it back to check)"}`)
    /* Every write taken, and the unit reads as something else: the 1.86.18
       bug ("done", and the cab never moved). After onChanged, whose read
       clears the error line. The Undo stays: the writes may have moved it. */
    if (read && !landed) onError(cabElsewhere(read, models))
    /* Told which pick this was: an IR's undo holds the bank and the IR too. */
    const was = cabWas(before, models, value)
    if (undoable && !back && was && !cabShows(before, value)) {
      setUndo({ name: was.name, cab: was })
      undoTimer.current = setTimeout(() => setUndo(null), 8000)
    } else {
      setUndo(null)
    }
  }

  const swapModel = async (value) => {
    try {
      await applyModel(value)
    } catch (err) {
      onError(err.message)
    }
  }

  /* An IR out of the IR picker: {bank, ir, name}, through the cab pick. */
  const swapIr = async (pick) => {
    try {
      await applyCab(pick)
    } catch (err) {
      onError(err.message)
    }
  }

  const undoModel = async () => {
    const back = undo
    if (!back || restoringHere) return
    if (back.cab) {
      setUndo(null)
      try {
        if (!cab || block.slug !== 'cab') return onError(CAB_UNDO_LOST)
        await applyCab(null, { undoable: false, back: back.cab })
      } catch (err) {
        onError(err.message)
      }
      return
    }
    const key = readKey
    const eid = block.effectId
    /* A preset loaded from this window, a Revert included, reloads the buffer
       before editRev says so; chainGoing is set the moment it is tapped. */
    const here = () => liveKey.current === key && getSnapshot().chainGoing == null
    const load = liveLoad.current
    const onThis = () => liveLoad.current === load
    setPicking(false)
    clearTimeout(saidTimer.current)
    setUndoSaid(null)
    setRestoring({ eid, step: 'model' })
    try {
      const r = await restoreModel(back, {
        channel: block.channel ?? null,
        setType: (v) => setType(eid, v),
        read: () => blockParams(eid),
        write: (p, v) => setParam(eid, p.id, v, p),
        writeEnum: (id, v) => setEnum(eid, id, v),
        writeChecked: (p, v) => setParamConfirmed(eid, p.id, v, p),
        progress: (p) => setRestoring({ eid, ...p }),
        /* Every write lands on whichever channel is live. Another one, or
           another scene or preset, stops the Undo before the next. */
        stillHere: here
      })
      if (r.last && here()) {
        setParams(r.last.named || [])
        setLayout(r.last.layout || null)
        setTypeState(r.last.type ?? null)
        setLocal({})
      }
      const said = undoResult(r, back)
      /* Said to the block it happened to, not to one opened since. */
      if (onThis()) {
        if (!said.keep) setUndo(null)
        setUndoSaid(said)
        /* A good one says its piece and goes; one that missed stays until the
           next pick, so the names in it can be found and turned by hand. */
        if (!said.bad) saidTimer.current = setTimeout(() => setUndoSaid(null), 10000)
      }
      if (!r.refused || (r.refused === 'unread' && r.modelSent)) onChanged(`${block.name} → ${back.type.name} (Undo)`)
    } catch (err) {
      onError(err.message)
    } finally {
      setRestoring((now) => (now?.eid === eid ? null : now))
    }
  }

  /* A real VP4's on/off, not read: see the button below. */
  const unsure = vp4Here() && typeof block?.bypassed !== 'boolean'

  return (
    <div className="block-panel">
      {/*
        ITS COLOUR, from here as well as from Settings → Colours: the bench is
        where a player looks at a block and decides it should not be the same
        red as the drive beside it. The colour is the family's — every drive,
        in every preset — and the sheet says so. Not for the chain's two ends,
        which are outlines nobody sees a colour on. The phone's Edit puts the
        same button in the block's header.
      */}
      {paintable(block?.slug) ? <BlockColour slug={block.slug} /> : null}
      {/*
        Everything that isn't a knob, in two rows.
        It used to be a 190px column down the left of a four-column grid,
        because this panel was the bottom strip of a desktop console. It opens
        as a sheet now, so the layout is vertical and the budget is a phone's:
        282px of channel-type-bypass before the first control was most of what
        you could see. The name and the block's own colour are on the sheet
        header above, so neither is repeated here.
      */}
      <div className="block-switches">
        {channels?.length ? (
          <div className="chan-row" role="group" aria-label="Channel">
            {channels.map((ch) => (
              <button
                key={ch}
                className={`chan-btn ${block.channel === ch ? 'current' : ''}`}
                onClick={async () => {
                  try {
                    await setChannel(block.effectId, ch)
                    /* A channel is a switch: the status read says what it
                       changed, where a whole re-read dumps the preset. */
                    await refreshSceneState()
                    onChanged(`${block.name} → channel ${ch}`, undefined, { chain: false })
                  } catch (err) {
                    onError(err.message)
                  }
                }}
                /* Not while an Undo is putting this channel's settings back:
                   the rest of them would land on the channel tapped. */
                disabled={busy || !!restoringHere}
              >
                {ch}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}

        {/*
          A REAL VP4'S ON/OFF IS NOT READ: the record it is read by carries none
          (bypassed: null). The button said "Engaged", lit, over a state nobody
          read, and a tap logged "bypassed". The phone's rule (mobile Edit.js):
          it says what a press does — "Turn it off" — unlit, and sends the same.
          Play's tiles at both ends show nothing until tapped (VP4_ON_OFF_UNKNOWN).
        */}
        <button
          className={`bypass-btn ${block.bypassed || unsure ? 'off' : ''}`}
          onClick={async () => {
            const wanted = !block.bypassed
            try {
              /* Through the store, so the computer's announcement of this
                 write is known as this tap's and costs no chain read — and no
                 re-read after it either: an effect switched is not a chain
                 changed, and a dump then lands on a unit that is switching. */
              await writeBypass(block.effectId, wanted)
              onChanged(`${block.name} ${wanted ? 'bypassed' : 'engaged'}`, undefined, { chain: false })
            } catch (err) {
              onError(err.message)
              if (!err?.unitGone) refreshSceneState()
            }
          }}
          disabled={busy}
        >
          {unsure ? 'Turn it off' : block.bypassed ? 'Bypassed' : 'Engaged'}
        </button>
      </div>

      {/* Copy this channel onto another — see ChannelCopy. */}
      {channels?.length > 1 && block.channel ? (
        <ChannelCopy
          block={block}
          channels={channels}
          disabled={busy || !!restoringHere}
          onDone={(text) => onChanged(text, undefined, { chain: false })}
          onError={onError}
        />
      ) : null}

      {undo ? (
        <div className="undo-strip" role="status">
          {/* A model's offer says what Undo can reach, and wraps to say it;
              a cab's is the one line it always was. */}
          {undo.cab ? (
            <span>Was {undo.name}</span>
          ) : (
            <span className="undo-words">{restoringHere ? undoProgress(restoringHere, undo) : undoOffer(undo)}</span>
          )}
          <button className="chip" onClick={undoModel} disabled={busy || !!restoringHere}>
            Undo
          </button>
        </div>
      ) : null}
      {undoSaid ? (
        <p className={`hint pad undo-said ${undoSaid.bad ? 'warn' : ''}`} role="status">
          {undoSaid.text}
        </p>
      ) : null}

      {models.length ? (
        <div className="type-pick" ref={picker}>
          <button
            type="button"
            className="type-open"
            aria-haspopup="listbox"
            aria-expanded={picking}
            onPointerDown={(e) => {
              openedWith.current = e.pointerType
            }}
            onClick={() => {
              // Every opening starts from the whole list.
              if (!picking) setHunt('')
              setPicking(!picking)
            }}
            disabled={!!restoringHere}
          >
            {/* The closed control names the model and nothing else. What it is
                based on is the line underneath, in full, with no width to run
                out of — which is what the truncation was ever about. */}
            <span className="type-open-name">
              {current?.name || `${models.length} models…`}
            </span>
            <span className="type-open-caret" aria-hidden="true">
              ⌄
            </span>
          </button>

          {/* Where the choosing happens, instead of a question on every pick:
              auditioning models is many picks in a row. Not for a cab, whose
              pick changes the cabinet and nothing else. */}
          {picking && !(cab && block.slug === 'cab') ? <p className="hint model-hint">{MODEL_HINT}</p> : null}
          {picking ? (
            <input
              type="text"
              className="type-search"
              ref={huntRef}
              value={hunt}
              placeholder="Search models"
              aria-label="Search models"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              onChange={(e) => {
                setHunt(e.target.value)
                // A narrower list starts at its top, not wherever the long one was scrolled.
                if (listRef.current) listRef.current.scrollTop = 0
              }}
              onKeyDown={onHuntKey}
            />
          ) : null}
          {picking && !listed.length ? <p className="hint type-none">Nothing named like that.</p> : null}
          {picking && listed.length ? (
            <div className="type-list" role="listbox" aria-label="Model" ref={listRef}>
              {listed.map((m, i) => (
                <button
                  type="button"
                  key={m.value}
                  role="option"
                  aria-selected={m.value === chosenValue}
                  tabIndex={-1}
                  className={`type-row ${m.value === chosenValue ? 'current' : ''}`}
                  onKeyDown={(e) => onPickKey(e, i)}
                  onClick={() => {
                    setPicking(false)
                    swapModel(m.value)
                  }}
                >
                  {/*
                    Two elements rather than one string, which is the whole
                    reason this is not a <select> any more. The name is the
                    thing being chosen and stays the size it was; the amp
                    behind it is the note that helps you find it, and reads as
                    a note — smaller, and in the green the rest of the app
                    already uses for a fact it is sure of.
                  */}
                  <span className="type-row-name">{m.name}</span>
                  {m.basedOn ? <span className="type-row-gear">{m.basedOn}</span> : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {models.length && cabNow?.hint ? <p className="hint pad cab-mode-hint">{cabNow.hint}</p> : null}
      {models.length && gear ? <p className="hint pad based-on">{gear}</p> : null}
      {/*
        A photograph of the amp the model is named after.
        
        Under the lineage line rather than beside it, because the line is the
        fact and the picture is the illustration — somebody who already knows
        what a Super Lead looks like reads one word and moves on, and the
        picture costs them nothing by being below it.

        THE CREDIT IS RENDERED IN THE SAME BREATH AS THE IMAGE. Every one of
        these is Creative Commons and naming the photographer is a condition of
        showing it at all, so the two are one element with no way to draw the
        first without the second. photoFor hands back both together for that
        reason.

        Most models have no photograph — about a quarter of the roster does —
        and those show nothing at all rather than a grey box apologising.
      */}
      {/*
        Under the lineage line and above the photograph: name it, say what it
        is like, then show it. Reading order rather than decoration.
      */}
      {models.length && chosenAbout ? <GearAbout key={chosenAbout} text={chosenAbout} /> : null}
      {models.length && chosenPhoto ? (
        <figure className="gear-photo">
          <img src={chosenPhoto.src} alt={chosenPhoto.alt} loading="lazy" onError={() => setPhotoFailed(chosenPhoto.src)} />
          <figcaption className="hint">
            <a href={chosenPhoto.rights} target="_blank" rel="noreferrer noopener">
              {chosenPhoto.credit}
            </a>
          </figcaption>
        </figure>
      ) : null}
      {/* Under the DynaCab and what it is — its name, its words and its photo
          stay together — and then the other half of what a cab block plays. */}
      {irHere && irList.length ? (
        <IrPicker banks={irList} now={irHere} onPick={swapIr} disabled={busy || !!restoringHere} />
      ) : null}

      {/*
        THE EVERYDAY PAGES, AND MORE. An amp has eleven, and on a phone's
        browser they wrapped onto four lines above the knobs. The first four
        are the ones played with; the page you are on always shows; Show all
        lays out the rest. Not called More: a unit with no layout has a page
        of that name.
      */}
      {pages.length > 1 ? (
        <div className="block-tabs" role="tablist">
          {pages
            .filter((pg, i) => allTabs || pages.length <= TABS_SHOWN + 1 || i < TABS_SHOWN || pg.key === onPage?.key)
            .map((pg) => (
              <button
                key={pg.key}
                role="tab"
                aria-selected={pg.key === onPage?.key}
                className={pg.key === onPage?.key ? 'current' : ''}
                onClick={() => setTab(pg.key)}
              >
                {pg.name}
              </button>
            ))}
          {pages.length > TABS_SHOWN + 1 ? (
            <button type="button" className="block-tabs-more" aria-expanded={allTabs} onClick={() => setAllTabs((v) => !v)}>
              {allTabs ? 'Show fewer' : `Show all (${pages.length})`}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Hidden says why its settings are there, once, above them. */}
      {onPage?.note ? <p className="hint pad">{onPage.note}</p> : null}

      <div className={`knob-deck${restoringHere ? ' busy' : ''}`}>
        {/*
          The knobs stay up while they are being read again.
          Swapping a deck of six knobs for one line of text takes about 200px
          out of a sheet that is as tall as its contents, so the sheet lurches
          down and back up — for a read that is usually over in under a
          second, on values that are usually the same ones. The line is for
          the case it is actually for: a panel with nothing in it yet.
        */}
        {loading && !shown.length ? (
          <p className="hint pad">Reading {block.name}…</p>
        ) : (
          shown.map((p) => (
            <div className="knob-cell" key={p.id} id={`p-${p.id}`}>
              <Knob
                param={p}
                label={p.label || p.name}
                value={valueOf(p)}
                onChange={(v) => {
                  if (!restoringHere) setLocal((prev) => ({ ...prev, [p.id]: v }))
                }}
                onCommit={(v) => commit(p, v)}
              />
              <ValueBox
                param={p}
                value={valueOf(p)}
                onCommit={(v) => {
                  if (restoringHere) return
                  setLocal((prev) => ({ ...prev, [p.id]: v }))
                  commit(p, v)
                }}
              />
              {help?.params?.[p.id]?.blurb ? (
                <button
                  type="button"
                  className={`knob-help${helpOn === p.id ? ' open' : ''}`}
                  aria-expanded={helpOn === p.id}
                  aria-label={`What does ${p.label || p.name} do?`}
                  onClick={() => setHelpOn((was) => (was === p.id ? null : p.id))}
                >
                  {helpOn === p.id ? (
                    <span className="knob-help-text">
                      {help.params[p.id].blurb}
                      {help.params[p.id].tip ? ` ${help.params[p.id].tip}` : ''}
                    </span>
                  ) : (
                    '?'
                  )}
                </button>
              ) : null}
            </div>
          ))
        )}
      </div>

      {/*
        THE BLOCK'S OUTPUT LEVEL, typed in, never below LEVEL_FLOOR_DB.

        It was read-only, kept from a preset generator that could set it to
        -60 dB and make a preset that looked right and was silent. That
        generator is gone, and gain staging is something a player does by
        hand — so it can be set again, with a floor high enough that a slip
        cannot silence the block. Kept out of the knob deck, a row of its own.
      */}
      {level ? (
        <div className="block-level">
          <span className="silk-label">Level</span>
          {level.unit === 'dB' ? (
            <>
              <ValueBox
                param={{ ...level, min: Math.max(typeof level.min === 'number' ? level.min : LEVEL_FLOOR_DB, LEVEL_FLOOR_DB) }}
                value={valueOf(level)}
                onCommit={(v) => {
                  if (restoringHere) return
                  const next = Math.max(LEVEL_FLOOR_DB, v)
                  setLocal((prev) => ({ ...prev, [level.id]: next }))
                  commit(level, next)
                }}
              />
              <span className="hint">not below {LEVEL_FLOOR_DB} dB</span>
            </>
          ) : (
            <>
              <span className="mono">
                {fmt(level.value)} {level.unit}
              </span>
              <span className="hint">read-only</span>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

function fmt(n) {
  if (typeof n !== 'number') return '—'
  if (Math.abs(n) >= 1000) return Math.round(n).toLocaleString()
  return n.toFixed(2)
}

/**
 * The number under a knob, and a way to just type it.
 *
 * A knob is right for sweeping; a thumb on a phone is wrong for landing on
 * exactly 4.00. Tap the number and it becomes an input — type, and Enter or
 * tapping away commits through the same verified write as the knob. What's
 * typed clamps to the parameter's own range, the same rule the device itself
 * applies to every write.
 */
function ValueBox({ param, value, onCommit }) {
  const [text, setText] = useState(null) // null = showing, string = editing
  const abandon = useRef(false)

  const finish = () => {
    if (abandon.current) {
      abandon.current = false
      setText(null)
      return
    }
    if (text === null) return
    const n = Number(text.replace(',', '.').trim())
    setText(null)
    if (!Number.isFinite(n) || n === value) return
    const lo = typeof param.min === 'number' ? param.min : -Infinity
    const hi = typeof param.max === 'number' ? param.max : Infinity
    onCommit(Math.min(hi, Math.max(lo, n)))
  }

  return (
    <input
      className="knob-readout mono"
      type="text"
      inputMode="decimal"
      value={text !== null ? text : `${fmt(value)}${param?.unit ? ` ${param.unit}` : ''}`}
      onFocus={(e) => {
        // The unit drops out and the whole number is selected, so typing
        // replaces rather than appends to "6.70 dB".
        setText(typeof value === 'number' ? String(Math.round(value * 100) / 100) : '')
        const el = e.target
        requestAnimationFrame(() => el.select())
      }}
      onChange={(e) => setText(e.target.value)}
      onBlur={finish}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        else if (e.key === 'Escape') {
          abandon.current = true
          e.currentTarget.blur()
        }
      }}
      aria-label={`${param?.label || param?.name} value`}
    />
  )
}


/**
 * Tuner readout.
 *
 * Readings arrive over the event stream rather than on request, so this shows
 * whatever last came through. The bar is centre-out because that's the only
 * thing you look at while tuning — a number in cents is precise and useless
 * mid-string.
 */
export function Tuner({ reading, on }) {
  if (!on) return null

  const cents = reading?.cents ?? 0
  const inTune = Math.abs(cents) <= 3
  const offset = Math.max(-50, Math.min(50, cents))

  return (
    <div className="tuner-panel">
      <div className="tuner-note">
        {reading?.note ? (
          <>
            <span className={`note ${inTune ? 'in' : ''}`}>{reading.note}</span>
            {reading.octave !== undefined ? <span className="octave mono">{reading.octave}</span> : null}
          </>
        ) : (
          <span className="note waiting">—</span>
        )}
      </div>

      <div className="tuner-bar">
        <div className="tuner-centre" />
        {/* Nothing to show is the centre, not wherever the last string left it. */}
        <div
          className={`tuner-needle ${inTune ? 'in' : ''}`}
          style={{ left: reading?.note ? `calc(50% + ${offset}%)` : '50%' }}
        />
      </div>

      <div className="tuner-cents mono">
        {reading?.note ? `${cents > 0 ? '+' : ''}${cents} cents` : 'Play a string'}
      </div>
    </div>
  )
}
