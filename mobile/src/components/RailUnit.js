import { cloneElement } from 'react'
import { Platform, Text, View } from 'react-native'

import { color, mono } from '../lib/theme'
import { at } from '../lib/vivid'
import CycleName from './CycleName'
import Lamp from './Lamp'

const face = Platform.select(mono)

/*
 * IN THE DUO'S STRIP THE PILL IS A ROUND, as everything else there is ("make
 * the "live" with the unit model round also if possible", Justin, 22
 * December 2026): the pill's own button, with its press, its words to a
 * screen reader and its colours, in another shape with its words set for it.
 */
const ROUND = 62
export function InStrip({ rail, face: words, children }) {
  if (!rail) return children
  return cloneElement(
    children,
    {
      style: ({ pressed }) => ({
        width: ROUND,
        height: ROUND,
        borderRadius: ROUND / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        /* The page's own rule and panel, as the strip's other drawn rounds (components/RailIcon). */
        borderColor: color.rule,
        backgroundColor: pressed ? color.panelHi : at(color.panel, 0.6)
      })
    },
    words
  )
}
/* What the round says: Live or Demo small over the unit's name; a longer word (Not answering) in its place, over the name small. At one size whatever the text size, since the round does not grow. */
export function RoundWords({ pill, hue, lamp, mark = null }) {
  const short = pill.status.length <= 4
  const status = { color: hue, fontWeight: '700', textAlign: 'center' }
  const name = { color: color.silk, fontFamily: face, fontWeight: '700', textAlign: 'center' }
  const two = pill.unit.includes(' ')
  return (
    <View style={{ width: ROUND - 10, alignItems: 'center' }}>
      {short ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <Text allowFontScaling={false} style={[status, { fontSize: 12 }]}>{pill.status}</Text>
          {mark || (lamp ? <Lamp state={lamp} size={8} /> : null)}
        </View>
      ) : (
        <Text allowFontScaling={false} numberOfLines={pill.status.includes(' ') ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.7} style={[status, { fontSize: 11 }]}>
          {pill.status}
        </Text>
      )}
      {pill.unit ? (
        <CycleName label={pill.unit} allowFontScaling={false} numberOfLines={two && short ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.6} style={[name, short ? (two ? { fontSize: 13, lineHeight: 14 } : { fontSize: 18 }) : { fontSize: 11 }]} />
      ) : null}
    </View>
  )
}
