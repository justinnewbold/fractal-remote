import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Text } from 'react-native'

import { useBluetoothAdmin } from '../lib/bluetooth'
import { AX3_NAME_COLORS_FOR_EVERYONE } from '../lib/features'
import { CYCLE_MS, cycleStops, cyclesFor } from '../lib/logoCycle'

const STOPS = cycleStops()

/** Whether whoever is signed in here has the Axe-Fx III's name in changing colours: his account, until the switch. */
export const useNameColors = () => {
  const his = useBluetoothAdmin()
  return AX3_NAME_COLORS_FOR_EVERYONE || his
}

/**
 * A unit's name on its card. An Axe-Fx III's goes slowly round the colours,
 * one colour at a time, as the lit name on the unit's own front does
 * (lib/logoCycle); every other name, and every name where it is not open or
 * the device asks for less motion, is plain Text in `style`'s colour.
 */
export default function CycleName({ label, style }) {
  const open = useNameColors()
  const [still, setStill] = useState(false)
  const turn = useRef(new Animated.Value(0)).current
  const on = open && !still && cyclesFor(label)

  useEffect(() => {
    let live = true
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((v) => live && setStill(Boolean(v)))
      .catch(() => {})
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => setStill(Boolean(v)))
    return () => {
      live = false
      sub?.remove?.()
    }
  }, [])

  useEffect(() => {
    if (!on) return undefined
    turn.setValue(0)
    /* A colour cannot go on the native driver. */
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: CYCLE_MS, easing: Easing.linear, useNativeDriver: false }))
    loop.start()
    return () => loop.stop()
  }, [on, turn])

  if (!on) return <Text style={style}>{label}</Text>
  return <Animated.Text style={[style, { color: turn.interpolate(STOPS) }]}>{label}</Animated.Text>
}
