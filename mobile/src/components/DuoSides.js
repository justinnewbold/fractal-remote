import { useState, useSyncExternalStore } from 'react'
import { ScrollView, Text, View } from 'react-native'

import { color, font, space, TAP } from '../lib/theme'
import { slotLabel } from '../lib/device'
import { nameOf, useNamesHeard } from '../lib/presetNames'
import { presetTag } from '../lib/colourPage'
import { SOURCE_SAID, loadCount, loadSource, tilesFor } from '../lib/playView'
import { handsMark, playHands, watchHands } from '../lib/playHands'
import { sync, useStored } from '../lib/store'
import Press from './Press'
import PresetTiles from './PresetTiles'
import { GigNotes } from './SongNotes'

/*
 * WHAT GOES BESIDE PLAY ON THE iPHONE DUO OPENED, AND NOWHERE ELSE
 * (lib/duoExtras; his account, each behind its own switch): Preset tiles,
 * and Gig. Both do what Play does and nothing of their own: a tile is
 * Play's own "load this preset", Previous and Next are Play's own buttons
 * (lib/playHands, which Play fills after each draw).
 */
const useHands = () => {
  useSyncExternalStore(watchHands, handsMark, handsMark)
  return playHands()
}

const HEAD = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }
const TITLE = { color: color.silk, fontSize: font.title, fontWeight: '700' }
const ACROSS = 2
const TILE_LEAST = 56
const TILE_MOST = 120

/** Preset tiles in a half: two across, as tall as the half lets them be. */
export function TilesSide({ onBack }) {
  useStored()
  useNamesHeard()
  const hands = useHands()
  const [high, setHigh] = useState(0)
  const [wide, setWide] = useState(0)
  const source = loadSource(sync)
  const tiles = hands
    ? tilesFor({ source, count: Math.max(8, loadCount(sync)), current: hands.current, slots: hands.slots, order: hands.order, starred: hands.starred, sameColour: hands.colour })
    : { numbers: [], source: 'around' }
  const rows = Math.max(1, Math.ceil(tiles.numbers.length / ACROSS))
  /* The grid's own room: the half, less the heading over the tiles and the gaps between rows. */
  const tall = high > 0 ? Math.max(TILE_LEAST, Math.min(TILE_MOST, Math.floor((high - 28 - (rows - 1) * space.sm) / rows))) : TILE_LEAST
  return (
    <View style={{ flex: 1, padding: space.lg, gap: space.md, backgroundColor: color.chassis }}>
      <View style={HEAD}>
        <Text accessibilityRole="header" style={[TITLE, { color: color.silk }]}>
          Preset tiles
        </Text>
        <Press label="Done" height={40} onPress={onBack} />
      </View>
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          setHigh(e.nativeEvent.layout.height)
          setWide(e.nativeEvent.layout.width)
        }}
      >
        {hands && tiles.numbers.length ? (
          <ScrollView contentContainerStyle={{ paddingBottom: space.md }}>
            <PresetTiles
              numbers={tiles.numbers}
              current={hands.current}
              cols={ACROSS}
              tall={tall}
              row={wide}
              said={SOURCE_SAID[tiles.source]}
              labelOf={(n) => slotLabel(n, hands.addressing)}
              nameOf={nameOf}
              tagOf={presetTag}
              onPick={(n) => playHands()?.goTo?.(n)}
            />
          </ScrollView>
        ) : (
          <Text style={{ color: color.silkDim, fontSize: font.body }}>The presets show here once the unit has answered.</Text>
        )}
      </View>
    </View>
  )
}

/** Gig: the song's notes, what is next, and Previous and Next as big as a foot would want. */
export function GigSide({ onBack }) {
  const hands = useHands()
  const next = hands?.ahead?.shown || ''
  const can = (at) => Number.isInteger(at)
  return (
    <View style={{ flex: 1, padding: space.lg, gap: space.md, backgroundColor: color.chassis }}>
      <View style={HEAD}>
        <Text accessibilityRole="header" style={[TITLE, { color: color.silk }]}>
          Gig
        </Text>
        <Press label="Done" height={40} onPress={onBack} />
      </View>
      <GigNotes />
      <View style={{ borderWidth: 1, borderColor: color.rule, borderRadius: 12, padding: space.md, gap: 2 }}>
        <Text style={{ color: color.silkFaint, fontSize: font.micro, letterSpacing: 1.5 }}>NEXT</Text>
        <Text numberOfLines={1} style={{ color: color.silk, fontSize: font.lead, fontWeight: '700' }}>
          {next || (can(hands?.nextAt) ? `Preset ${slotLabel(hands.nextAt, hands.addressing)}` : 'Nothing after this one')}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {/* `grow`, the button's own word for sharing a row: a `flex: 1` handed in as style gives it no width at all (the button says its own grow and basis, which win, and the flex leaves it a basis of nought), and both were drawn as blank slivers (his Duo, 1 December 2026). */}
        <Press label="‹ Previous" height={TAP + 16} grow disabled={!can(hands?.lastAt)} onPress={() => playHands()?.step?.(-1)} />
        <Press label="Next ›" height={TAP + 16} tone="signal" on grow disabled={!can(hands?.nextAt)} onPress={() => playHands()?.step?.(1)} />
      </View>
    </View>
  )
}
