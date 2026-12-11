import { useRef, useState } from 'react'
import { Animated, PanResponder, View } from 'react-native'

import { color, radius } from '../lib/theme'
import { holdSideways, releaseSideways } from '../lib/edge-back'
import { HANDLE_TAP, HANDLE_TWICE_MS, SPLIT_STEP } from '../lib/sidesSplit'
import { tick } from '../lib/feedback'
import { LINE_HIT, lineHitLeft, listGuideDx, listLineEnds, saveListWidth } from '../lib/playView'
import { sync } from '../lib/store'

/*
 * THE LINE BETWEEN THE PRESET LIST AND THE TILES (lib/playView, the view
 * 'list'): "The line between the list and the tiles can be dragged wider or
 * narrower, the same handle the two sides already use." Built the way
 * components/SidesHandle is: the touch is taken on the way down and never
 * given back, a guide line follows the finger and THE LIST DOES NOT (it is
 * laid out once, when the finger lifts: Play plans its tiles for the room
 * that is left, and planning them every frame would stutter), and two taps
 * put it back where it starts. One tap does nothing; there is no swap and
 * nothing lets go. Where it is left is kept on the device, one for each way
 * of holding it (lib/playView saveListWidth). Never on a fold, where the
 * crease is the line.
 *
 * It is a thumb's 44 across, centred on the 24-point gap between the list
 * and the tiles (lib/playView LINE_HIT, lineHitLeft), from the top of the
 * list to its foot: a thumb a little off the gap takes the line, and the
 * ten points either side it covers are a list row's and a tile's edges, so
 * a near miss moves nothing rather than loading a preset. The guide stops
 * where the list will land (listGuideDx).
 */
export default function ListLine({ line = 0, row = 0, fold = false, posture = 'wide', height = 0 }) {
  const now = useRef(null)
  now.current = { line, row, fold, posture }
  const dx = useRef(new Animated.Value(0)).current
  const [held, setHeld] = useState(false)
  const tapped = useRef(0)

  const keep = (width) => {
    if (width === null || width === undefined) return
    saveListWidth(width, now.current.posture, sync)
  }

  const finish = (g, lost) => {
    const n = now.current
    releaseSideways()
    setHeld(false)
    dx.setValue(0)
    if (lost) return
    if (Math.abs(g.dx) < HANDLE_TAP && Math.abs(g.dy) < HANDLE_TAP) {
      const at = Date.now()
      const twice = at - tapped.current < HANDLE_TWICE_MS
      tapped.current = twice ? 0 : at
      if (twice) {
        tick()
        saveListWidth(null, n.posture, sync)
      }
      return
    }
    keep(listLineEnds({ line: n.line, dx: g.dx, row: n.row, fold: n.fold }))
    tick()
  }

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => {
        holdSideways()
        return true
      },
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => setHeld(true),
      onPanResponderMove: (_e, g) => {
        const n = now.current
        dx.setValue(listGuideDx({ line: n.line, dx: g.dx, row: n.row, fold: n.fold }))
      },
      onPanResponderRelease: (_e, g) => finish(g, false),
      onPanResponderTerminate: (_e, g) => finish(g, true)
    })
  ).current

  /* A screen reader's adjust: the list a step wider or narrower, held as a drag is. */
  const step = (by) => {
    const n = now.current
    keep(listLineEnds({ line: n.line, dx: by, row: n.row, fold: n.fold }))
  }

  if (fold) return null
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: lineHitLeft(line), top: 0, width: LINE_HIT, height }}>
      {held ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: LINE_HIT / 2 - 1, width: 2, backgroundColor: color.signal, transform: [{ translateX: dx }] }} /> : null}
      <Animated.View
        {...pan.panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="The line between the preset list and the tiles"
        accessibilityHint="Swipe up or down to make the list wider or narrower"
        accessibilityActions={ACTIONS}
        onAccessibilityAction={(e) => {
          const name = e.nativeEvent.actionName
          if (name === 'increment') step(SPLIT_STEP)
          else if (name === 'decrement') step(-SPLIT_STEP)
        }}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', transform: [{ translateX: dx }] }}
      >
        <View style={{ width: 4, height: 40, borderRadius: radius.pill, backgroundColor: held ? color.signal : color.rule }} />
      </Animated.View>
    </View>
  )
}

const ACTIONS = [{ name: 'increment' }, { name: 'decrement' }]
