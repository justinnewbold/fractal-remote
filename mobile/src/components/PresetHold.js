import { useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'

import { color, font, space } from '../lib/theme'
import { presetLabel, setPresetName, slotLabel } from '../lib/device'
import { notePresetName, useRig } from '../lib/rig'
import { addTo, createList, listsFor, marksFor, sourceFor, toggleFavourite, updateList } from '../lib/lists'
import { ADD_WORDS, COLOUR_AFTER_MS, addChoices, addedSays, landedIn } from '../lib/addToSetlist'
import { presetTarget } from '../lib/colourPage'
import { useStored } from '../lib/store'
import { logDebug } from '../lib/debugLog'
import { sheetsUp } from '../lib/sheetsUp'
import { PRESET_HOLD, holdKey, presetTitle } from '../lib/playHolds'
import ColourSheet from './ColourSheet'
import Note from './Note'
import Press from './Press'
import RenameBox from './RenameBox'
import RestorePreset from './RestorePreset'
import Sheet from './Sheet'
import { useHoldSave } from './HoldSave'

const ofPreset = (s) => s.preset
const ofCaps = (s) => s.capabilities
const ofSlug = (s) => s.deviceSlug
const ofReloads = (s) => s.bufferRev

/**
 * THE HELD PRESET NAME'S MENU, ON PLAY (lib/playHolds; "like scene names
 * and the preset name", Justin, 12 December 2026).
 *
 * The menu of the preset the unit is on. A tap on the name still opens All
 * presets; a hold opens this, and loads nothing.
 *
 *   RENAME, where Edit would offer it (`rename`), in a box up high
 *     (components/RenameBox): Edit's own two calls, with the name cleaned
 *     to what a unit keeps before it is sent (lib/playHolds nameCleaned),
 *     and noted only if the preset it was sent for is still the one loaded
 *     when the unit answers: a footswitch while the name is on its way
 *     never names the next preset.
 *   STAR, on and off, by the star's own call (lib/lists).
 *   ADD TO SETLIST: every setlist of this unit and New setlist, by the two
 *     calls All presets' held sheet makes (lib/addToSetlist), and "Added to
 *     …" said only of a save that reads back with the preset in it. New
 *     setlist is offered once an opening: the list it made is in the rows
 *     above it from then on, and a second tap would only make another.
 *   GIVE IT A COLOR, which opens the colour sheet once this one is away,
 *     as it does from All presets: one sheet is never opened over another
 *     closing.
 *   RESTORE PRESET, Edit's own button (components/RestorePreset), drawn
 *     only where the computer keeps an earlier version of this preset.
 *   SAVE beside the title, once the preset has been changed, with the
 *     app's own warning under it; a save that lands goes back to Play,
 *     which says Saved, unless something in the menu is still going
 *     (components/HoldSave).
 *
 * The star, the setlists and the color are kept on this device and sent
 * nowhere. Play closes the menu when the unit goes to another preset
 * (screens/Stage), so it is never the last preset's menu over the next one.
 */
export default function PresetHold({ open, rename = false, onClose }) {
  const preset = useRig(ofPreset)
  const caps = useRig(ofCaps)
  const device = useRig(ofSlug)
  const reloads = useRig(ofReloads)
  /* Which edit buffer is loaded, read where an answer comes in and never from the draw it was asked in (lib/playHolds holdKey). */
  const where = useRef('')
  where.current = holdKey({ slug: device, number: preset?.number, reloads })
  /* Drawn again when a star or a setlist is written, here or anywhere else. */
  useStored()
  const n = Number.isInteger(preset?.number) ? preset.number : null
  const slot = n === null ? '' : slotLabel(n, caps?.presets?.addressing)
  const words = presetTitle(slot, presetLabel(preset))
  const favourites = device ? marksFor(device).favourites : []
  const starred = n !== null && favourites.includes(n)
  const choices = open && device && n !== null ? addChoices({ lists: listsFor(device), source: sourceFor(device), favourites, slot: n }).filter((c) => c.kind === 'list') : []
  const target = n === null ? null : presetTarget(n, { words })

  /* What the last tap on a star or a setlist did, said in the menu itself (it stays up): `{ text, bad }`. And what a rename did, under its own row. */
  const [said, setSaid] = useState(null)
  const [renamed, setRenamed] = useState(null)
  const [typing, setTyping] = useState(false)
  /* Whether New setlist has made one in this opening. */
  const [made, setMade] = useState(false)
  /* Whatever one opening left behind is not the next one's: at every opening and every closing. */
  useEffect(() => {
    setSaid(null)
    setRenamed(null)
    setTyping(false)
    setMade(false)
  }, [open])

  const star = () => {
    if (!device || n === null) return
    const after = toggleFavourite(device, n)
    const now = Array.isArray(after) && after.includes(n)
    /* Said only when it did not save: the button itself shows the star. */
    setSaid(now === !starred ? null : { text: PRESET_HOLD.starFailed, bad: true })
  }
  /* The Setlists page's own two calls: the preset on the end of the list's, and the list saved. */
  const addHere = (choice) => {
    if (!device || n === null || choice.has) return
    const list = listsFor(device).find((l) => l.id === choice.id)
    const after = list ? updateList(device, list.id, { presets: addTo(list.presets, n) }) : null
    const ok = Boolean(list) && landedIn(after, list.id, n)
    setSaid(ok ? { text: addedSays(list?.name), bad: false } : { text: ADD_WORDS.failed, bad: true })
  }
  /* A new setlist with the preset in it, made the way the Setlists page makes one. */
  const addToNew = () => {
    if (!device || n === null || made) return
    const list = createList(device)
    const after = list ? updateList(device, list.id, { presets: addTo(list.presets, n) }) : null
    const ok = Boolean(list) && landedIn(after, list.id, n)
    /* Made, whether or not the preset went in: the list is among the rows now, where a tap adds to it. */
    if (list) setMade(true)
    setSaid(ok ? { text: addedSays(list?.name), bad: false } : { text: ADD_WORDS.failed, bad: true })
  }

  /* The colour tag: after this sheet is away, so one sheet is never opened over another closing (screens/Presets). */
  const [painting, setPainting] = useState(null)
  const colourTimer = useRef(null)
  useEffect(() => () => clearTimeout(colourTimer.current), [])
  const toColour = () => {
    onClose()
    if (!target) return
    clearTimeout(colourTimer.current)
    colourTimer.current = setTimeout(() => setPainting(target), COLOUR_AFTER_MS)
  }

  const renameIt = async (wanted) => {
    const at = where.current
    const res = await setPresetName(wanted)
    /* Through a computer a name the unit would not take can come back as an answer, not a failure: it is not believed. */
    if (res && res.ok === false) throw new Error(res.error || PRESET_HOLD.renameFailed)
    /* The unit went to another preset (or loaded this one again) while the name was on its way: the rig would note it on the preset it is on NOW, which is not the one that was named. */
    if (where.current !== at) {
      logDebug('play', 'the preset’s new name', 'not noted: the preset changed while it was sent')
      return
    }
    notePresetName(wanted)
    setRenamed(PRESET_HOLD.renamed(wanted))
  }

  const keep = useHoldSave({ open, busy: () => typing || sheetsUp() > 1, onClose, what: 'the held preset’s menu' })

  return (
    <>
      <Sheet open={open} onClose={onClose} title={words} beside={keep.button} head={keep.notes}>
        <View style={{ gap: space.sm }}>
          {rename ? <Press label={PRESET_HOLD.rename} sub={presetLabel(preset)} onPress={() => setTyping(true)} /> : null}
          {rename && renamed ? <Note>{renamed}</Note> : null}
          <RenameBox open={open && rename && typing} heading={PRESET_HOLD.box} value={preset?.name || ''} onSave={renameIt} onClose={() => setTyping(false)} />

          <Press
            label={starred ? PRESET_HOLD.starred : PRESET_HOLD.star}
            sub={starred ? PRESET_HOLD.starredSub : PRESET_HOLD.starSub}
            tone="signal"
            on={starred}
            onPress={star}
            accessibilityLabel={starred ? `Starred. ${PRESET_HOLD.starredSub}` : `Star it. ${PRESET_HOLD.starSub}`}
          />

          <Text accessibilityRole="header" style={{ color: color.silkDim, fontSize: font.small, fontWeight: '700', marginTop: space.sm }}>
            {ADD_WORDS.section}
          </Text>
          {choices.map((c) => (
            <Press
              key={c.id}
              label={c.name}
              sub={c.sub}
              disabled={c.has}
              onPress={() => addHere(c)}
              accessibilityLabel={c.has ? `${c.name}. ${c.sub}` : `Add to ${c.name}. ${c.sub}`}
            />
          ))}
          {made ? null : <Press label={ADD_WORDS.fresh} sub={ADD_WORDS.freshSub} onPress={addToNew} />}
          {said ? <Note tone={said.bad ? 'fault' : undefined}>{said.text}</Note> : null}

          {target ? <Press label={ADD_WORDS.colour} onPress={toColour} /> : null}

          {/* Edit's own Restore preset: nothing where the computer keeps no earlier version of this preset. */}
          {open ? <RestorePreset /> : null}
        </View>
      </Sheet>
      {/* The colour sheet every colour is chosen on, here for this preset's tag. Beside the menu, never inside it. */}
      <ColourSheet target={painting} onClose={() => setPainting(null)} />
    </>
  )
}
