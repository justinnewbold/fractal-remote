import { Pressable, Text, View } from 'react-native'
import { color } from '../lib/theme'
import { tick } from '../lib/feedback'

/*
 * STAGE VIEW AND SPLIT VIEW AS ROUND ICONS, for the iPhone Duo's side strip, where their words were
 * cut off ("Split View cut off. Maybe do an icon instead of words", Justin, 22 December 2026). The
 * speaker's own round of glass, with a small drawing: Stage view one big screen with a bar along its
 * foot, Split View two halves side by side, Full one box, the list of tools three lines, Swap its arrows. Drawn, so no picture file and no build.
 *
 * AND ON THE TOP BAR with the Duo held upright and a tool on the other half (`bar`, App `sideLead`): the
 * words ran under the unit's pill there ("Here's what it looks like folded", 23 December 2026, Swap cut
 * by Live). There the halves are one over the other, so Split View and Swap are drawn turned.
 */
const BOX = 24
const DISC = 30
function Drawing({ kind, ink, turned = false }) {
  const box = { borderWidth: 2, borderColor: ink, borderRadius: 3 }
  return (
    <View accessible={false} style={{ width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center', transform: turned && (kind === 'swap' || kind === 'split') ? [{ rotate: '90deg' }] : undefined }}>
      {kind === 'pick' ? (
        <View style={{ width: 16, gap: 3 }}>
          <View style={{ height: 2, backgroundColor: ink, borderRadius: 1 }} />
          <View style={{ height: 2, backgroundColor: ink, borderRadius: 1 }} />
          <View style={{ height: 2, backgroundColor: ink, borderRadius: 1 }} />
        </View>
      ) : kind === 'full' ? (
        <View style={[box, { width: 16, height: 12 }]} />
      ) : kind === 'swap' ? (
        <Text style={{ color: ink, fontSize: 15, fontWeight: '700' }}>⇄</Text>
      ) : kind === 'split' ? (
        <View style={{ width: 16, height: 12, flexDirection: 'row', gap: 2 }}>
          <View style={[box, { flex: 1 }]} />
          <View style={[box, { flex: 1 }]} />
        </View>
      ) : (
        <View style={[box, { width: 16, height: 12, justifyContent: 'flex-end', padding: 1 }]}>
          <View style={{ height: 3, backgroundColor: ink, borderRadius: 1 }} />
        </View>
      )}
    </View>
  )
}

/* How much bigger a bar button is in the strip than on the bar: a round of 45, about the size of iOS's own there ("make the iPhone duo icons ... a little bit bigger", Justin, 22 December 2026). */
const BIGGER = 1.5
export const RAIL_ROUND = DISC * BIGGER

/** A top bar button drawn bigger in the strip, taking the room it is drawn in; on the bar (`rail` null), just the button. */
export function InRail({ rail = null, by = BIGGER, children }) {
  if (!rail) return children
  return (
    <View style={{ width: DISC * by, height: DISC * by, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ transform: [{ scale: by }] }}>{children}</View>
    </View>
  )
}

/* On the bar, as tall as its other buttons there (36). */
const ON_BAR = 1.2

export default function RailIcon({ kind, label, onPress, bar = false }) {
  return (
    <InRail rail by={bar ? ON_BAR : BIGGER}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={() => {
        tick()
        onPress?.()
      }}
    >
      {/* A plain round, not the glass's: one more thing for the Classic record otherwise, and the strip is the system's own ground. */}
      <View style={{ position: 'absolute', left: (BOX - DISC) / 2, top: (BOX - DISC) / 2, width: DISC, height: DISC, borderRadius: DISC / 2, borderWidth: 1, borderColor: color.rule, backgroundColor: color.panel }} />
      <Drawing kind={kind} ink={color.silkDim} turned={bar} />
    </Pressable>
    </InRail>
  )
}
