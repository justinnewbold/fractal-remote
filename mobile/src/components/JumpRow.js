import { space } from '../lib/theme'
import Press from './Press'
import SideScroll from './SideScroll'

/**
 * The row of quick preset numbers over a preset list: 0, 128, 256, … on an
 * Axe-Fx III (lib/presetJumps says which for each unit). A tap scrolls the
 * list to that preset; nothing is loaded.
 *
 * IT SLIDES SIDEWAYS WHEN THEY DO NOT ALL FIT. "Make them scrollable
 * horizontally if needed to fit on the screen" (Justin, 12 December 2026,
 * when an FM3 and an Axe-Fx III went to eight stops each). Each button is as
 * wide as its own number at the device's text size, never narrower than
 * JUMP_LEAST, so a number is never cut to "1…" (it was, at six stops, on 29
 * October 2026, which is why the row used to shrink its type instead). Where
 * the row has room they share it; where it has not, the row scrolls, and the
 * button cut off at the edge shows there is more.
 *
 * A SideScroll, as every sideways row is, so a drag back to its start is
 * never taken for the back gesture.
 *
 * `lit` is laid over each button: the preset list hands it the light along
 * the top only (a drop shadow there would sit over the first row of the list
 * under it), and the song picker nothing, as each drew them before.
 *
 * `edge` is the side padding of the page it sits in. With `pull` the row
 * reaches past that padding to the screen's edges, so a button slides out of
 * sight at the edge of the glass, not part-way across the page, and the first
 * and last still line up with the page when the row is at either end.
 */
export const JUMP_LEAST = 48

export default function JumpRow({ jumps, onJump, edge = 0, pull = false, lit, style }) {
  return (
    <SideScroll
      accessibilityRole="toolbar"
      accessibilityLabel="Jump to a range"
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      /* A sideways ScrollView grows down the page by default (React Native gives it flexGrow 1): held to its buttons' height. */
      style={[{ flexGrow: 0, flexShrink: 0, marginHorizontal: pull ? -edge : 0 }, style]}
      contentContainerStyle={{ flexGrow: 1, gap: space.xs, paddingHorizontal: edge }}
    >
      {jumps.map((n) => (
        <Press
          key={n}
          label={String(n)}
          accessibilityLabel={`Jump to preset ${n}`}
          height={44}
          onPress={() => onJump(n)}
          style={[{ flexGrow: 1, minWidth: JUMP_LEAST, paddingHorizontal: space.sm }, lit]}
        />
      ))}
    </SideScroll>
  )
}
