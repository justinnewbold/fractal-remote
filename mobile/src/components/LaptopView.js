import { cloneElement, useRef, useState } from 'react'
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'

import { color, font, radius, space } from '../lib/theme'
import { NOT_CONNECTED } from '../lib/relay-rules'
import { sceneColor } from '../lib/sceneColors'
import { bigType, stageNext, stageShares, stageTempo } from '../lib/stageView'
import { NOTES_NAME } from '../lib/songNotes'
import { stackSplit } from '../lib/duoStack'
import { LAPTOP_BAND, LAPTOP_BETWEEN, LAPTOP_GAP, laptopPlan, laptopTuner } from '../lib/duoLaptop'
import { linedName } from '../lib/linedPlay'
import Press from './Press'
import { TunerStrip } from './Tuner'
import { NotesPage } from './SongNotes'

/*
 * LAPTOP MODE, DRAWN (lib/duoLaptop says what it is for, when it comes up
 * and how the tiles are laid out). The iPhone Duo half folded like a laptop:
 * the top screen is for reading and the bottom one is for pressing, with
 * nothing on the fold.
 *
 * Laid over Play's own page by screens/Stage, as Stage view is, and handed
 * everything the same way. THE BUTTONS ARE PLAY'S OWN: `scenes` and `pedals`
 * are Play's tiles and `foot` is Play's row of Previous, Tuner, Edit, Tap
 * and Next, each given a size here and nothing else. So a press does what it
 * does on Play, with Play's guards and Play's words when the link is down,
 * and nothing in this file reads the rig or sends to it.
 */
const TOP_ROW = 44
/* The scene's own colour under its name. */
const RULE = 5
/* Two lines of small type, where the pedals would be. */
const SAYS = 40

export default function LaptopView({
  presetName = '',
  presetSlot = '',
  presetNumber = null,
  scene = null,
  sceneNames = [],
  sceneCount = 0,
  canNext = false,
  ahead = null,
  setlist = false,
  bpm = null,
  tunerOn = false,
  tuning = null,
  down = false,
  dim = 0.35,
  /* Whether this account has song notes and a setlist is on (lib/songNotes notesOffered). */
  notes = false,
  /* Play's own tiles, and Play's own row of buttons. */
  scenes = [],
  pedals = [],
  foot = null,
  /* What to say where the pedals would be when there are none to draw (Play's own words), or nothing. */
  says = '',
  /* The preset's name pressed: All presets, where Play's own name opens it. */
  onOpenPresets = null,
  onDone
}) {
  const [room, setRoom] = useState({ width: 0, height: 0 })
  /* Where this view starts down the screen: the fold is the middle of the whole screen, and the top bar is above this. */
  const [top, setTop] = useState(null)
  const [notesUp, setNotesUp] = useState(false)
  const box = useRef(null)
  const { height: screenTall } = useWindowDimensions()
  const split = top === null ? null : stackSplit({ screen: screenTall, top, height: room.height, band: LAPTOP_BAND })
  const upper = split ? split.play : 0
  const lower = split ? split.tool : 0
  const inner = Math.max(0, room.width - 2 * space.lg)

  const showNotes = notes && notesUp
  const tempo = stageTempo(bpm)
  const next = stageNext({ setlist, canStep: canNext, ahead })
  const sceneSays = Number.isInteger(scene) && sceneCount > 0 ? [String(scene + 1), String(sceneNames[scene] || '').trim() || null].filter(Boolean).join(' · ') : ''
  const hue = Number.isInteger(scene) ? sceneColor(scene, presetNumber) : null
  const nextSays = next ? `${next.label}: ${next.name}` : ''
  const tunerTall = tunerOn ? laptopTuner(upper) : 0
  /* What the words have: the top screen less its padding, the short row and the tuner; with the notes up, a third of it, and the notes the rest. */
  const free = Math.max(0, upper - space.sm - TOP_ROW - space.sm - (tunerTall ? tunerTall + space.sm : 0))
  const wordsTall = showNotes ? Math.round(free * 0.34) : free
  /* One line for the name with the tuner or the notes sharing the screen; and the colour under the scene's name is room the words do not have. */
  const oneLine = tunerOn || showNotes
  const share = stageShares({ height: Math.max(0, wordsTall - (sceneSays && hue ? RULE + space.xs : 0)), scene: !!sceneSays, next: !!next && !showNotes, slot: false, gap: space.xs })
  /* The three are sized to the room they have, so the phone's own text size is not laid on top (`allowFontScaling`): a notch over standard, and "Next: TEST 3" was cut in half by the fold (Justin's Duo, 23 December 2026). */
  /* A name all in capitals runs wider than one that is not. */
  const nameSize = bigType({ text: presetName, width: inner, height: share.name, lines: oneLine ? 1 : 2, min: 20, max: 132, letter: /[a-z]/.test(presetName) ? 0.6 : 0.72 })
  const sceneSize = bigType({ text: sceneSays, width: inner, height: share.scene, lines: 1, min: 16, max: Math.max(16, Math.min(72, Math.round(nameSize * 0.7))) })
  const nextSize = bigType({ text: nextSays, width: inner, height: share.next, lines: 1, min: 14, max: 32 })

  const plan = split ? laptopPlan({ width: inner, height: lower - space.sm - (!pedals.length && says ? SAYS + LAPTOP_BETWEEN : 0), scenes: scenes.length, pedals: pedals.length }) : null
  const faded = down ? { opacity: dim } : null
  const grid = (tiles, at, more) => (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: LAPTOP_GAP }, faded]}>{tiles.map((tile) => cloneElement(tile, { height: plan.tall, style: { width: at.wide }, onFit: undefined, ...more }))}</View>
  )
  const tiles = plan ? (
    <>
      {scenes.length ? grid(scenes, plan.scenes, { fitCap: plan.tall > 110 ? 36 : 28 }) : null}
      {pedals.length ? grid(pedals, plan.pedals, { nameSize: linedName({ height: plan.tall, width: plan.pedals.wide }) }) : says ? <Text numberOfLines={2} style={{ height: SAYS, color: color.silkDim, fontSize: font.body }}>{says}</Text> : null}
    </>
  ) : null

  return (
    <View
      accessibilityViewIsModal
      ref={box}
      onLayout={(e) => {
        setRoom({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })
        box.current?.measureInWindow?.((x, y) => {
          if (Number.isFinite(y)) setTop(Math.round(y))
        })
      }}
      /* Over Play's page and under Play's own notices, as Stage view is. */
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1, backgroundColor: color.chassis, justifyContent: 'space-between' }}
    >
      {split ? (
        <>
          {/* ------------------------------------------- the screen that faces you */}
          <View style={{ height: upper, paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm, overflow: 'hidden' }}>
            <View style={{ height: TOP_ROW, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Press label="Done" height={TOP_ROW} onPress={onDone} accessibilityLabel="Done, back to Play from Laptop mode" />
              <Text numberOfLines={1} style={{ color: color.silkDim, fontSize: font.lead, fontWeight: '600', letterSpacing: 1 }}>
                {presetSlot}
              </Text>
              <View style={{ flex: 1, alignItems: notes ? 'center' : 'flex-end' }}>
                {down ? (
                  <Text accessibilityLiveRegion="polite" numberOfLines={1} style={{ color: color.fault, fontSize: font.lead, fontWeight: '700', letterSpacing: 2 }}>
                    {NOT_CONNECTED}
                  </Text>
                ) : tempo ? (
                  <Text numberOfLines={1} style={{ color: color.silkDim, fontSize: font.lead, fontWeight: '600' }}>
                    {tempo}
                  </Text>
                ) : null}
              </View>
              {notes ? <Press label={NOTES_NAME} height={TOP_ROW} tone="signal" on={notesUp} onPress={() => setNotesUp((up) => !up)} /> : null}
            </View>
            {tunerOn ? <TunerStrip reading={tuning} down={down} tall={tunerTall} /> : null}
            <Pressable
              onPress={onOpenPresets || undefined}
              disabled={!onOpenPresets}
              accessibilityRole={onOpenPresets ? 'button' : 'header'}
              accessibilityHint={onOpenPresets ? 'Opens all presets' : undefined}
              style={{ height: wordsTall, alignItems: 'center', justifyContent: 'center', gap: space.xs }}
            >
              <Text allowFontScaling={false} numberOfLines={oneLine ? 1 : 2} adjustsFontSizeToFit minimumFontScale={0.5} ellipsizeMode="tail" style={{ color: color.silk, fontSize: nameSize, lineHeight: Math.round(nameSize * 1.12), fontWeight: '800', textAlign: 'center' }}>
                {presetName || '…'}
              </Text>
              {sceneSays ? (
                <View style={{ alignItems: 'center', gap: space.xs }}>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                    ellipsizeMode="tail"
                    accessibilityLabel={`Scene ${sceneSays.replace(' · ', ', ')}`}
                    style={{ color: color.silk, fontSize: sceneSize, lineHeight: Math.round(sceneSize * 1.12), fontWeight: '700', textAlign: 'center' }}
                  >
                    {sceneSays}
                  </Text>
                  {hue ? <View style={{ width: Math.max(48, Math.round(sceneSize * 2)), height: RULE, borderRadius: 3, backgroundColor: hue.fill }} /> : null}
                </View>
              ) : null}
              {next && !showNotes ? (
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} ellipsizeMode="tail" style={{ color: color.silkDim, fontSize: nextSize, fontWeight: '600', textAlign: 'center' }}>
                  {nextSays}
                </Text>
              ) : null}
            </Pressable>
            {showNotes ? (
              <View style={{ flex: 1, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: color.rule, backgroundColor: color.panel }}>
                <NotesPage />
              </View>
            ) : null}
          </View>

          {/* --------------------------------------------- the screen that lies flat */}
          <View style={{ height: lower, paddingHorizontal: space.lg, paddingBottom: space.sm, gap: LAPTOP_BETWEEN, justifyContent: 'flex-end' }}>
            {plan?.scrolls ? (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: LAPTOP_BETWEEN }}>
                {tiles}
              </ScrollView>
            ) : (
              tiles
            )}
            {foot}
          </View>
        </>
      ) : null}
    </View>
  )
}
