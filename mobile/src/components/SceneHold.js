import { useEffect, useRef, useState } from 'react'
import { Platform, Text, View } from 'react-native'

import { color, font, mono, space, TAP } from '../lib/theme'
import { isDemo } from '../lib/demo'
import { isAm4 } from '../lib/am4-boost'
import { blockParams, idOf, sceneShape, setParamConfirmed, setSceneName } from '../lib/device'
import { noteEdited, noteSceneName, useRig } from '../lib/rig'
import { useOutputAndSceneLevels } from '../lib/bluetooth'
import { volumeOutput } from '../lib/sceneLevel'
import { sceneLevelHold } from '../lib/sceneLevelHold'
import { volumeLabel } from '../lib/volume'
import { logDebug } from '../lib/debugLog'
import { sheetsUp } from '../lib/sheetsUp'
import { SCENE_HOLD, holdKey, sceneTitle } from '../lib/playHolds'
import Note from './Note'
import Press from './Press'
import RenameBox from './RenameBox'
import SceneCopy from './SceneCopy'
import Sheet from './Sheet'
import { useHoldSave } from './HoldSave'

const face = Platform.select(mono)

const ofPreset = (s) => s.preset
const ofScene = (s) => s.sceneIndex
const ofSceneNames = (s) => s.sceneNames
const ofCaps = (s) => s.capabilities
const ofSlug = (s) => s.deviceSlug
const ofAllBlocks = (s) => s.allBlocks
const ofReloads = (s) => s.bufferRev

/**
 * A HELD SCENE'S MENU, ON PLAY (lib/playHolds; "like scene names and the
 * preset name", Justin, 12 December 2026).
 *
 * `index` is the scene that was held, or null with the menu away. It is the
 * menu of THAT scene, whichever scene is playing: holding a scene does not
 * switch to it (components/Tile: a press that becomes a hold never fires the
 * tap), and nothing in here switches to it either, except Copy, which asks
 * first and says so.
 *
 *   RENAME, in a box up high (components/RenameBox): Edit's own scene
 *     rename, the same two calls (lib/device, lib/rig), with the name
 *     cleaned to what a unit keeps before it is sent (lib/playHolds
 *     nameCleaned), and noted only if the preset it was sent for is still
 *     the one loaded when the unit answers.
 *   LEVEL, on an FM3, FM9 or Axe-Fx III: the Output block's own level for
 *     this scene, − and + a whole dB, one checked write a press
 *     (lib/sceneLevelHold). Drawn only once the unit has named that level.
 *     An AM4 keeps its scene levels under the speaker, for the scene that
 *     is playing, and the menu says so in a line instead.
 *   COPY another scene onto this one (components/SceneCopy with `onto`),
 *     held to the preset it was asked on (lib/sceneCopyHeld). The menu does
 *     not close under a copy that is going.
 *   SAVE beside the title, once any of those has changed the preset, with
 *     the app's own warning under it (components/HoldSave). A save that
 *     lands goes back to Play, which says Saved, unless something in the
 *     menu is still going.
 *
 * Play closes it when the unit goes to another preset (screens/Stage), so
 * a menu opened on scene 3 of one song never renames scene 3 of the next.
 * An answer already on its way when that happens is held to `where`, the
 * edit buffer that was loaded when it was asked for (lib/playHolds holdKey).
 */
export default function SceneHold({ index, onClose }) {
  const preset = useRig(ofPreset)
  const playing = useRig(ofScene)
  const names = useRig(ofSceneNames) || []
  const caps = useRig(ofCaps)
  const slug = useRig(ofSlug)
  const allBlocks = useRig(ofAllBlocks)
  const reloads = useRig(ofReloads)
  const open = Number.isInteger(index)
  /* The scene last held, kept while the menu slides away so its words do not empty out on the way. */
  const last = useRef(0)
  if (open) last.current = index
  const i = last.current
  const name = String(names[i] || '').trim()
  const count = sceneShape(caps).count

  /* ---------------------------------------------------------------- level */
  const levelsOpen = useOutputAndSceneLevels()
  const eid = idOf(volumeOutput(allBlocks, levelsOpen))
  const hasOutput = levelsOpen === true && Number.isInteger(eid)
  /* Which edit buffer is loaded: the unit, the preset and the count of loads, read where it is asked and never from the draw a press was made in. */
  const where = useRef('')
  where.current = holdKey({ slug, number: preset?.number, reloads })
  const [level, setLevel] = useState(null)
  const steps = useRef(null)
  if (!steps.current) {
    steps.current = sceneLevelHold({
      read: (id) => blockParams(id),
      write: (id, paramId, value, param, opts) => setParamConfirmed(id, paramId, value, param, opts),
      where: () => where.current,
      edited: noteEdited,
      tell: setLevel,
      log: (what, how) => logDebug('play', what, how)
    })
  }
  /* Read as the menu opens, and again when another scene is held, the Output block is another one, or the preset is loaded again under the menu. */
  useEffect(() => {
    if (!open || !hasOutput) {
      steps.current.close()
      return undefined
    }
    steps.current.open(index, eid)
    return undefined
  }, [open, index, eid, hasOutput, reloads])
  useEffect(() => () => steps.current.close(), [])
  const levelRow = hasOutput && level?.status === 'ready' && level.index === i
  const levelSaid = (() => {
    const said = level?.said
    if (!said) return null
    if (said.kind === 'moved') return SCENE_HOLD.moved
    if (said.kind === 'unsent') return SCENE_HOLD.unsent(i)
    if (said.kind === 'unverified') return SCENE_HOLD.unverified(i)
    if (said.kind === 'missed') return SCENE_HOLD.missed(i, volumeLabel(said.asked, level.param), said.holds === null ? null : volumeLabel(said.holds, level.param))
    return said.text || null
  })()

  /* --------------------------------------------------------------- rename */
  const [typing, setTyping] = useState(false)
  const [renamed, setRenamed] = useState(null)
  const [copying, setCopying] = useState(false)
  /* Whatever one opening left behind is not the next one's: at every opening and every closing, and when another scene is held. */
  useEffect(() => {
    setTyping(false)
    setRenamed(null)
    setCopying(false)
  }, [open, index])
  const rename = async (wanted) => {
    const at = where.current
    const res = await setSceneName(i, wanted)
    /* Through a computer a name the unit would not take can come back as an answer, not a failure: it is not believed. */
    if (res && res.ok === false) throw new Error(res.error || SCENE_HOLD.renameFailed)
    /* The unit went to another preset (or loaded this one again) while the name was on its way: it is not this preset's name, and nothing here says it is. */
    if (where.current !== at) {
      logDebug('play', `scene ${i + 1}’s new name`, 'not noted: the preset changed while it was sent')
      return
    }
    noteSceneName(i, wanted)
    setRenamed(SCENE_HOLD.renamed(i, wanted))
  }

  /* ----------------------------------------------------------------- save */
  const keep = useHoldSave({
    open,
    busy: () => typing || copying || level?.busy === true || sheetsUp() > 1,
    onClose,
    what: 'a held scene’s menu'
  })
  /* Not closed by hand under a copy that is going: its answer is said here, and the scene it leaves the unit on. Play still closes it when the preset changes, and the copy stops itself there. */
  const close = () => {
    if (copying) return
    onClose()
  }

  return (
    <Sheet open={open} onClose={close} title={sceneTitle(i, name)} note={i === playing ? SCENE_HOLD.playing : undefined} beside={keep.button} head={keep.notes}>
      <View style={{ gap: space.md }}>
        <Press label={SCENE_HOLD.rename} sub={name || SCENE_HOLD.noName} onPress={() => setTyping(true)} />
        {renamed ? <Note>{renamed}</Note> : null}
        <RenameBox open={open && typing} heading={SCENE_HOLD.box(i)} value={name} onSave={rename} onClose={() => setTyping(false)} />

        {levelRow ? (
          <View style={{ gap: space.xs }}>
            <Text style={{ color: color.silkDim, fontSize: font.micro, letterSpacing: 1.5, fontWeight: '700' }}>{SCENE_HOLD.level.toUpperCase()}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Press
                label="−"
                height={TAP}
                style={{ width: TAP, borderRadius: TAP / 2 }}
                disabled={level.busy}
                accessibilityLabel={SCENE_HOLD.down(i)}
                onPress={() => steps.current.press(-1)}
              />
              <Text accessibilityLabel={SCENE_HOLD.said(i)} style={{ flex: 1, textAlign: 'center', color: color.silk, fontSize: font.title, fontFamily: face }}>
                {volumeLabel(level.value, level.param)}
              </Text>
              <Press
                label="+"
                height={TAP}
                style={{ width: TAP, borderRadius: TAP / 2 }}
                disabled={level.busy}
                accessibilityLabel={SCENE_HOLD.up(i)}
                onPress={() => steps.current.press(1)}
              />
            </View>
            {i === playing ? null : <Note>{SCENE_HOLD.notPlaying}</Note>}
          </View>
        ) : hasOutput && level?.status === 'reading' ? (
          <Note>{SCENE_HOLD.reading}</Note>
        ) : hasOutput && level?.status === 'failed' ? (
          <>
            <Note tone="warn">{SCENE_HOLD.unread}</Note>
            <Press label={SCENE_HOLD.again} height={44} onPress={() => steps.current.open(i, eid)} />
          </>
        ) : !hasOutput && isAm4(slug) && !isDemo() ? (
          <Note>{SCENE_HOLD.am4}</Note>
        ) : null}
        {levelSaid ? <Note tone="warn">{levelSaid}</Note> : null}

        {count > 1 ? <SceneCopy count={count} onto={i} onBusy={setCopying} where={() => where.current} /> : null}
      </View>
    </Sheet>
  )
}
