import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { color, font, radius, space, TAP } from '../lib/theme'
import { tick } from '../lib/feedback'
import { deviceNoun } from '../lib/device-word'
import { sync, useStored } from '../lib/store'
import {
  COUNTS,
  HELD_WORDS,
  HOW_MANY,
  SOURCES,
  SOURCE_EMPTY,
  SOURCE_WORDS,
  PLACES,
  PLACE_WORDS,
  PRESETS_GO,
  VIEW_BUTTON,
  VIEW_HINT,
  VIEW_NOTE,
  VIEW_TITLE,
  loadCount,
  loadPlace,
  placeMatters,
  loadSource,
  loadView,
  saveCount,
  savePlace,
  saveSource,
  saveView,
  countMatters,
  pictureOf,
  showsPresets,
  showsWord,
  viewWord,
  viewsFor
} from '../lib/playView'
import { usePlayPosture } from '../lib/usePlayViews'
import { GlassDisc } from './Glass'
import { at as tint } from '../lib/vivid'
import Sheet from './Sheet'

/*
 * THE VIEW BUTTON, AND ITS SHEET (lib/playView).
 *
 * "Instead of it saying view, I would like it just to be a little round icon
 * in between the volume and the settings. That's the same size." (Justin, 23
 * November 2026.) So: the speaker's own round of glass with a small picture
 * of a screen in three parts on it, drawn here from three boxes so it needs
 * no picture file and takes the bar's ink.
 *
 * A tap opens pictures to pick from, one for each view this way of holding
 * the device is offered, and under them which presets the tiles show and how
 * many. Play changes behind the sheet as each is tapped: every choice is
 * written to the device's storage, which Play redraws on.
 */
const BOX = 24

function Glyph({ ink }) {
  const bar = { backgroundColor: ink, borderRadius: 1.5 }
  return (
    <View accessible={false} style={{ width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 16, height: 16, gap: 2 }}>
        <View style={[bar, { height: 4 }]} />
        <View style={{ flex: 1, flexDirection: 'row', gap: 2 }}>
          <View style={[bar, { flex: 1 }]} />
          <View style={[bar, { flex: 1 }]} />
        </View>
      </View>
    </View>
  )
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
function Picture({ view, place, tall = 56 }) {
  const { across, parts } = pictureOf(view, place)
  const ink = tint(color.silk, 0.35)
  return (
    <View accessible={false} style={{ height: tall, alignSelf: 'center', aspectRatio: across ? 1.6 : 0.56, borderRadius: 6, borderWidth: 1, borderColor: tint(color.silk, 0.25), backgroundColor: color.chassis, padding: 3, gap: 3 }}>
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
  )
}

function Pick({ on, label, onPress, children, grow = true, least = 0, width = 0 }) {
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
        ...(width ? { width } : grow ? (least ? { flexGrow: 1, flexShrink: 1, flexBasis: least } : { flex: 1 }) : null),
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

export default function PlayViewButton() {
  const [open, setOpen] = useState(false)
  useStored()
  const { posture, fell, row, fold, low, why, drawn } = usePlayPosture()
  /* On a big screen the views it is offered go by the room Play said it has (lib/playView viewsFor); a phone's are as they always were. */
  const room = posture === 'phone' ? undefined : { row, fold, low }
  const view = loadView(sync, posture, room)
  const views = viewsFor(posture, room)
  /* Six pictures do not fit one row of a sheet, so the row wraps on a big screen; a phone's four stay in one row. */
  const wraps = views.length > 4
  /*
   * WHERE IT WRAPS, EACH PICTURE IS A FIXED WIDTH, worked out from the row's own measured width,
   * and the row does not stretch a picture to the tallest one in it. Left to flex, the pictures
   * came out several times their height and only the first row could be seen ("I can't see the
   * bottom ones", 19 December 2026, an iPhone and an iPhone Duo).
   */
  const [gridWide, setGridWide] = useState(0)
  /* Smaller where they wrap, so a half of a Duo opened takes three across and every view is in sight ("Can we optimize for the duo?", 19 December 2026). */
  const LEAST = 100
  const across = wraps && gridWide ? Math.max(2, Math.floor((gridWide + space.sm) / (LEAST + space.sm))) : 0
  const tileWide = across ? Math.floor((gridWide - space.sm * (across - 1)) / across) : 0
  const source = loadSource(sync)
  const count = loadCount(sync)
  const place = loadPlace(sync)
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={VIEW_BUTTON} accessibilityHint={VIEW_HINT} hitSlop={10} onPress={() => setOpen(true)}>
        {/* The speaker's own round of glass (components/Glass), taking no room and no touch. */}
        <GlassDisc size={30} box={BOX} />
        <Glyph ink={color.silkDim} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={VIEW_TITLE} note={VIEW_NOTE(deviceNoun())}>
        <View style={{ gap: space.md }}>
          <View onLayout={wraps ? (e) => setGridWide(Math.floor(e.nativeEvent.layout.width)) : undefined} style={wraps ? [ROW, { flexWrap: 'wrap', alignItems: 'flex-start' }] : ROW}>
            {views.map((v) => (
              <Pick key={v} on={v === view} label={viewWord(v, place)} least={wraps ? LEAST : 0} width={tileWide} onPress={() => saveView(v, posture, sync, room)}>
                <Picture view={v} place={place} tall={wraps ? 84 : 72} />
              </Pick>
            ))}
          </View>
          {/* Where Play draws another view than the one picked (lib/playView bigDrawn): why, and that the pick comes back. */}
          {why && HELD_WORDS[why] ? (
            <Text style={{ color: color.silkDim, fontSize: font.small }}>{why === 'room' ? HELD_WORDS.room(viewWord(drawn, place)) : HELD_WORDS[why]}</Text>
          ) : null}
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
              {fell && SOURCE_EMPTY[source] ? <Text style={{ color: color.silkDim, fontSize: font.small }}>{SOURCE_EMPTY[source]}</Text> : null}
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
      </Sheet>
    </>
  )
}
