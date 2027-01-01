import { Pressable } from 'react-native'

import { color, space } from '../lib/theme'
import { glassCard } from '../lib/glass'
import { tick } from '../lib/feedback'
import { fire } from '../lib/tapped'

/**
 * A card that is a button, for a picture with words beside it: what a held
 * pedal is on (components/GearNow), and a row of the models it can be changed
 * to (components/ModelRows). In the log and counted as every button is
 * (lib/tapped): `says` is what it is called there, `use` its kind. `lit` is
 * the one chosen, by its rim; `grow` shares a row with a button. The glass
 * is lib/glass's own card, which in Classic is the panel it was.
 */
export default function CardPress({ says, use, onPress, lit = false, flat = false, grow = false, pad = 8, children, ...more }) {
  return (
    <Pressable
      accessibilityRole="button"
      {...more}
      onPress={() => {
        tick()
        fire(`press ${says}`, onPress, use)
      }}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', gap: grow ? space.sm : space.md, padding: lit ? pad - 1 : pad, borderWidth: lit ? 2 : 1 },
        grow ? { flex: 1 } : null,
        glassCard({ pressed, bordered: true, flat }),
        lit ? { borderColor: color.signal } : null
      ]}
    >
      {children}
    </Pressable>
  )
}
