import { useRef } from 'react'
import { ScrollView, View } from 'react-native'

import { space } from '../lib/theme'

/*
 * WHERE THE SIDES' FRAME STARTS DOWN THE SCREEN, for the Duo opened with its
 * fold across the middle (lib/duoStack, components/Sides `stacked`): the
 * fold is the middle of the whole screen, and the frame starts under the top
 * bar, so App needs that distance to put the line between the two sides on
 * the fold. It fills the frame without taking part in its layout, draws
 * nothing and takes no touch, as SidesFrame does.
 */
export function StackTop({ onTop }) {
  const box = useRef(null)
  return (
    <View
      ref={box}
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      collapsable={false}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0 }}
      onLayout={() =>
        box.current?.measureInWindow?.((x, y) => {
          if (Number.isFinite(y)) onTop?.(Math.round(y))
        })
      }
    />
  )
}

/*
 * EDIT ACROSS THE DUO'S FOLD (lib/duoStack; App's `spread`, his account,
 * the Duo extra 'editSpread'): Edit's own page on the first screen and the
 * open block's knobs on the second, each in its own scroll, nothing on the
 * crease. Edit hands both in; this only lays them out.
 */
export function EditSpread({ spread, page, panel, held = false }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
      <View style={{ width: spread.first }}>{page}</View>
      <SideScroll width={spread.second} held={held}>
        {panel}
      </SideScroll>
    </View>
  )
}

/* The knobs' own scroll, the page's padding round it. */
function SideScroll({ width, held, children }) {
  return (
    <ScrollView style={{ width, flexGrow: 0 }} contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled" scrollEnabled={!held} automaticallyAdjustKeyboardInsets>
      {children}
    </ScrollView>
  )
}
