import { Text, View } from 'react-native'

import Press from './Press'
import { useRig, writeTuner } from '../lib/rig'
import { color, font, space } from '../lib/theme'
import { tunerOnUnitSays } from '../lib/tunerWhere'

const ofUnitName = (s) => s.deviceName

/**
 * THE TUNER IS ON, ON THE UNIT, over any screen without Play's own lit Stop
 * tuner on it (lib/tunerWhere): the unit is muted then, and nothing else
 * there would say why. One line and the way out.
 */
export default function TunerOnUnit() {
  const name = useRig(ofUnitName)
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderLeftWidth: 3,
        borderLeftColor: color.live,
        backgroundColor: color.panelHi,
        paddingVertical: space.xs,
        paddingHorizontal: space.lg
      }}
    >
      <Text style={{ flex: 1, color: color.silk, fontSize: font.body }}>{tunerOnUnitSays(name)}</Text>
      <Press label="Stop tuner" height={44} tone="live" on onPress={() => writeTuner(false)} />
    </View>
  )
}
