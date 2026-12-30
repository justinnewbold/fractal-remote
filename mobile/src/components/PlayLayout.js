import { useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'

import { color, font, radius, space, TAP } from '../lib/theme'
import { tick } from '../lib/feedback'
import { deviceNoun } from '../lib/device-word'
import { presetTag } from '../lib/colourPage'
import { slotCount } from '../lib/device'
import { layoutsFor } from '../lib/footswitchMirror'
import { layoutRoom } from '../lib/layoutRoom'
import { listsFor, marksFor, orderFor, sourceFor } from '../lib/lists'
import { useRig } from '../lib/rig'
import { sync, useStored } from '../lib/store'
import {
  COUNTS,
  HELD_WORDS,
  HOW_MANY,
  LAYOUT_NOTE,
  PLACES,
  PLACE_WORDS,
  PRESETS_GO,
  SOURCES,
  SOURCE_EMPTY,
  SOURCE_WORDS,
  bigDrawn,
  countMatters,
  loadCount,
  loadPlace,
  loadSource,
  loadView,
  pictureOf,
  placeMatters,
  saveCount,
  savePlace,
  saveSource,
  saveView,
  showsPresets,
  showsWord,
  tilesFor,
  viewDrawn,
  viewWord,
  viewsFor
} from '../lib/playView'
import { usePlayPosture, usePlayViews } from '../lib/usePlayViews'
import { at as tint } from '../lib/vivid'

/*
 * PLAY'S LAYOUT, PICKED IN SETTINGS → APPEARANCE → LAYOUT (lib/playView).
 *
 * "Let's move the layout button to the settings, menu under appearance and
 * take it off of the Play screen header" (Justin, 29 December 2026). It was a
 * round button on Play's top bar, between the speaker and the gear, over a
 * sheet of the same pictures.
 *
 * A picture to pick from for each layout this way of holding the device is
 * offered (lib/layoutRoom, since Play is not on the screen to ask), and under
 * them which presets the tiles show and how many. Every choice is written to
 * the device's storage, which Play draws from.
 */
const ofSlug = (s) => s.deviceSlug
const ofCaps = (s) => s.capabilities

/** What the Layout page and its row ask: how the device is held, and the layout kept for that. `frame` is App's room under the top bar. */
function usePicked(frame) {
  useStored()
  const said = usePlayPosture()
  const { posture, room } = layoutRoom({ said, frame, os: Platform.OS })
  return { said, posture, room, view: loadView(sync, posture, room), place: loadPlace(sync) }
}

/** The row in Settings: whether this account has it, and the layout it is on now. */
export function useLayoutRow(frame) {
  const open = usePlayViews()
  const { view, place } = usePicked(frame)
  return { open, line: viewWord(view, place) }
}

/*
 * EACH VIEW'S PICTURE IS A SMALL PHONE WITH PLAY DRAWN IN IT, part by part, so the picture looks like
 * the screen it gives: "improve the visualization of what the presets will look like ... it's very
 * confusing and doesn't give you much info" (Justin, 20 December 2026). The preset tiles are small
 * amber squares, the scenes a two by two grid of numbered squares, the pedals squares in their blue,
 * the footswitch mirror round switches, Setlist the song's name big over its scenes, and the row of
 * buttons Play keeps along the bottom. Drawn, never a screenshot: it is the same on every unit and
 * every screen, and changes with the rules (lib/playView pictureOf says what each view holds and in
 * what order).
 */
const PART = { presets: () => color.signal, scenes: () => color.live, pedals: () => color.ble, switches: () => color.ok }
/* How a part is laid out in the small phone: rows of how many squares. */
const GRID = { presets: [4], scenes: [2, 2], pedals: [2, 2] }
function Squares({ part, flex, numbered = false }) {
  const rows = part === 'presets' && flex >= 3 ? [3, 3, 3] : GRID[part] || [2, 2]
  let n = 0
  return (
    <View style={{ flex, gap: 2 }}>
      {rows.map((across, r) => (
        <View key={r} style={{ flex: 1, flexDirection: 'row', gap: 2 }}>
          {Array.from({ length: across }, (_, c) => {
            n += 1
            return (
              <View key={c} style={{ flex: 1, borderRadius: 2, backgroundColor: PART[part](), alignItems: 'center', justifyContent: 'center' }}>
                {numbered ? <Text style={{ color: color.onSignal, fontSize: 7, fontWeight: '800' }}>{n}</Text> : null}
              </View>
            )
          })}
        </View>
      ))}
    </View>
  )
}
function Switches({ flex }) {
  return (
    <View style={{ flex, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
      {[0, 1, 2, 3].map((k) => (
        <View key={k} style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: PART.switches(), backgroundColor: k === 0 ? PART.switches() : 'transparent' }} />
      ))}
    </View>
  )
}
function Parts({ parts }) {
  return parts.map(([part, flex], i) =>
    Array.isArray(part) ? (
      <View key={i} style={{ flex, gap: 3 }}>
        <Parts parts={part} />
      </View>
    ) : part === 'switches' ? (
      <Switches key={part} flex={flex} />
    ) : (
      <Squares key={part} part={part} flex={flex} numbered={part === 'scenes'} />
    )
  )
}
const TALL = 84
/* A layout of columns is drawn as a screen on its side, and is never wider than the tile it is in (`most`): at its full 134 across, the pictures of an iPad's three lay over each other. */
const picture = (across, most) => {
  if (!across) return { height: TALL, width: Math.round(TALL * 0.56) }
  const wide = Math.round(Math.min(TALL * 1.6, most > 0 ? most : TALL))
  return { height: Math.round(wide / 1.6), width: wide }
}
function Picture({ view, place, most = 0 }) {
  const { across, parts } = pictureOf(view, place)
  const ink = tint(color.silk, 0.35)
  const size = picture(across, most)
  return (
    <View accessible={false} style={{ height: TALL, alignSelf: 'center', justifyContent: 'center' }}>
    <View style={{ ...size, borderRadius: 6, borderWidth: 1, borderColor: tint(color.silk, 0.25), backgroundColor: color.chassis, padding: 3, gap: 3 }}>
      {/* The top bar. */}
      <View style={{ height: 3, borderRadius: 1.5, backgroundColor: ink }} />
      {/* Setlist: the song's name big, and what is next. */}
      {view === 'setlist' ? (
        <View style={{ gap: 2 }}>
          <View style={{ height: 7, borderRadius: 2, backgroundColor: tint(color.silk, 0.6) }} />
          <View style={{ height: 3, width: '60%', borderRadius: 1.5, backgroundColor: ink }} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 3, flexDirection: across ? 'row' : 'column' }}>
        <Parts parts={parts} />
      </View>
      {/* Previous, Tuner, Edit, Tap, Next. */}
      <View style={{ height: 4, flexDirection: 'row', gap: 2 }}>
        {[0, 1, 2].map((k) => (
          <View key={k} style={{ flex: 1, borderRadius: 2, backgroundColor: ink }} />
        ))}
      </View>
    </View>
    </View>
  )
}

function Pick({ on, label, onPress, children, least = 0, width = 0 }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={() => {
        tick()
        onPress()
      }}
      style={({ pressed }) => ({
        /*
         * In a row that wraps, each picture starts at its least width (flexBasis), never at
         * nought: from a basis of nought its name was measured a letter wide, a letter a line,
         * and every picture in the row took that height, so on an iPhone Duo opened only a row
         * and a half of the views fitted and the rest were off the sheet (19 December 2026).
         */
        ...(width ? { width } : least ? { flexGrow: 1, flexShrink: 1, flexBasis: least } : { flex: 1 }),
        minWidth: width ? undefined : least || undefined,
        minHeight: TAP,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.xs,
        paddingHorizontal: space.xs,
        paddingVertical: space.sm,
        borderRadius: radius.md,
        borderWidth: on ? 1.5 : 1,
        borderColor: on ? color.signal : color.rule,
        backgroundColor: pressed ? color.panelHi : color.panel
      })}
    >
      {children}
      <Text numberOfLines={2} style={{ color: on ? color.signal : color.silk, fontSize: font.micro, fontWeight: '700', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

const HEADING = { fontSize: font.micro, letterSpacing: 1.5, textTransform: 'uppercase' }
const ROW = { flexDirection: 'row', gap: space.sm }
/*
 * EACH PICTURE IS A FIXED WIDTH, worked out from the row's own measured width,
 * and the row does not stretch a picture to the tallest one in it. Left to
 * flex, the pictures came out several times their height and only the first
 * row could be seen ("I can't see the bottom ones", 19 December 2026, an
 * iPhone and an iPhone Duo). Three across in half a Duo opened, so every one
 * is in sight ("Can we optimize for the duo?").
 */
const LEAST = 100
/** From this row (an iPad, not half a Duo) a picture gets more room, so a screen on its side is drawn at its full size. */
const ROOMY = 700
const ROOMY_LEAST = 150
/** What a tile keeps round its picture, both sides together: its padding and its border. */
const TILE_EDGE = 2 * space.xs + 4

/** Whether a source has nothing to show on the unit linked, so the tiles fall back to the presets around the one playing. Never asked with no unit. */
function comesEmpty(source, device, slots) {
  if (!slots || source === 'around') return false
  const favourites = marksFor(device).favourites
  const tagged = []
  if (source === 'colour') for (let n = 0; n < slots; n++) if (presetTag(n)) tagged.push(n)
  return tilesFor({ source, slots, order: orderFor(sourceFor(device), { favourites, lists: listsFor(device) }), starred: favourites, sameColour: tagged }).fell
}

export default function PlayLayout({ frame = null }) {
  const { said, posture, room, view, place } = usePicked(frame)
  const slug = useRig(ofSlug)
  const slots = slotCount(useRig(ofCaps))
  /* A unit with no footswitches to mirror (lib/footswitchMirror) is not offered the mirror, unless it is what is picked. */
  const mirrors = !slug || layoutsFor(slug).length > 0
  const views = viewsFor(posture, room).filter((v) => v !== 'switches' || mirrors || view === 'switches')
  const [gridWide, setGridWide] = useState(0)
  const least = gridWide >= ROOMY ? ROOMY_LEAST : LEAST
  const across = gridWide ? Math.max(2, Math.floor((gridWide + space.sm) / (least + space.sm))) : 0
  const tileWide = across ? Math.floor((gridWide - space.sm * (across - 1)) / across) : 0
  const source = loadSource(sync)
  const count = loadCount(sync)
  /* Where Play draws another layout than the one picked: too little room for it here, or something open beside Play (lib/playView bigDrawn, viewDrawn). */
  const big = posture !== 'phone'
  const cramped = said.side !== true && said.kept === view && said.why === 'room'
  const alone = big ? bigDrawn(view, { posture, room, cramped }) : { view, why: null }
  const beside = big && said.side === true ? (said.posture === 'phone' ? viewDrawn(loadView(sync, 'phone'), { plain: false, short: said.low }) : bigDrawn(view, { posture, room, inSide: true }).view) : view
  const held = alone.why === 'room' ? HELD_WORDS.room(viewWord(alone.view, place)) : beside !== view ? HELD_WORDS.side(viewWord(beside, place)) : null
  return (
    <View style={{ gap: space.md }}>
      <Text style={{ color: color.silkDim, fontSize: font.small }}>{LAYOUT_NOTE(deviceNoun())}</Text>
      <View onLayout={(e) => setGridWide(Math.floor(e.nativeEvent.layout.width))} style={[ROW, { flexWrap: 'wrap', alignItems: 'flex-start' }]}>
        {views.map((v) => (
          <Pick key={v} on={v === view} label={viewWord(v, place)} least={LEAST} width={tileWide} onPress={() => saveView(v, posture, sync, room)}>
            <Picture view={v} place={place} most={tileWide - TILE_EDGE} />
          </Pick>
        ))}
      </View>
      {held ? <Text style={{ color: color.silkDim, fontSize: font.small }}>{held}</Text> : null}
      {showsPresets(view) ? (
        <>
          {placeMatters(view) ? (
            <>
              <Text style={[HEADING, { color: color.silkFaint }]}>{PRESETS_GO}</Text>
              <View style={ROW}>
                {PLACES.map((p) => (
                  <Pick key={p} on={p === place} label={PLACE_WORDS[p]} onPress={() => savePlace(p, sync)} />
                ))}
              </View>
            </>
          ) : null}
          <Text style={[HEADING, { color: color.silkFaint }]}>{showsWord(view)}</Text>
          <View style={ROW}>
            {SOURCES.map((s) => (
              <Pick key={s} on={s === source} label={SOURCE_WORDS[s]} onPress={() => saveSource(s, sync)} />
            ))}
          </View>
          {SOURCE_EMPTY[source] && comesEmpty(source, slug, slots) ? <Text style={{ color: color.silkDim, fontSize: font.small }}>{SOURCE_EMPTY[source]}</Text> : null}
          {/* The list shows the whole of its source, so How many is for the tiles alone (lib/playView countMatters). */}
          {countMatters(view) ? (
            <>
              <Text style={[HEADING, { color: color.silkFaint }]}>{HOW_MANY}</Text>
              <View style={ROW}>
                {COUNTS.map((c) => (
                  <Pick key={c} on={c === count} label={String(c)} onPress={() => saveCount(c, sync)} />
                ))}
              </View>
            </>
          ) : null}
        </>
      ) : null}
    </View>
  )
}
