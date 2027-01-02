import { Text, View } from 'react-native'

import Press from './Press'
import { useRig } from '../lib/rig'
import { color, font, space } from '../lib/theme'
import { TUNER_WHERE, tunerWhereWords } from '../lib/tunerWhere'
import { setTunerOnly, useTunerOnly } from '../lib/tunerWhereHere'

const ofUnitName = (s) => s.deviceName

/**
 * Where the tuner shows, here and on the unit or on the unit alone (lib/
 * tunerWhere): the two as one row, under their name, on the tuner itself and
 * in Settings → Appearance. `says` is the line under them; `row` draws their
 * name as Settings draws its rows', so it is found among them.
 */
export default function TunerWhere({ says = null, middle = false, row = false }) {
  const only = useTunerOnly()
  const words = tunerWhereWords(useRig(ofUnitName))
  const line = { color: color.silkDim, fontSize: font.small, textAlign: middle ? 'center' : 'left' }
  return (
    <View style={{ alignSelf: 'stretch', gap: space.sm }}>
      <Text style={row ? { color: color.silk, fontSize: font.lead, fontWeight: '600' } : line}>{TUNER_WHERE}</Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Press grow label={words.both} tone="signal" on={!only} height={44} onPress={() => setTunerOnly(false)} accessibilityLabel={`${TUNER_WHERE} ${words.both}`} />
        <Press grow label={words.only} tone="signal" on={only} height={44} onPress={() => setTunerOnly(true)} accessibilityLabel={`${TUNER_WHERE} ${words.only}`} />
      </View>
      {says ? <Text style={line}>{says}</Text> : null}
    </View>
  )
}
