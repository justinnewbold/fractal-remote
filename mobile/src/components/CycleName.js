import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Text } from 'react-native'

import { useBluetoothAdmin } from '../lib/bluetooth'
import { AX3_NAME_COLORS_FOR_EVERYONE } from '../lib/features'
import { CYCLE_MS, DEEP, STEP_MS, colorAt, cycleStops, cyclesFor } from '../lib/logoCycle'
import { isDark } from '../lib/theme'

const STOPS = cycleStops()
/* The light theme's: deep, since the bright ones vanish on white (lib/logoCycle DEEP). */
const STOPS_LIGHT = cycleStops(12, DEEP)

/** Whether whoever is signed in here has the Axe-Fx III's name in changing colours: every account while the switch is on (since 2.6.8), his account alone where it is off. */
export const useNameColors = () => {
  const his = useBluetoothAdmin()
  return AX3_NAME_COLORS_FOR_EVERYONE || his
}

/** Whether the device asks for less motion: then nothing here moves. */
function useStill() {
  const [still, setStill] = useState(false)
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
  return still
}

/**
 * THE SAME COLOURS FOR A BUTTON'S WORDS (the Axe-Fx III's tab among the units
 * on the Bluetooth page, components/Tabs: "Have the rotating colors on the
 * AC3 do the same thing on the Bluetooth. Connection screen", Justin, 29
 * November 2026). A button's words take a plain colour, so this one is held
 * in state and moved on a few times a second, only while `wanted` (a tab
 * that wears it is drawn). Answers `{ ink, lit }`: bright for an unlit
 * button, deep for a lit one; null where it is not open or nothing moves.
 */
export function useCycleInk(wanted) {
  const open = useNameColors()
  const still = useStill()
  const on = Boolean(wanted) && open && !still
  const [ms, setMs] = useState(0)
  useEffect(() => {
    if (!on) return undefined
    const began = Date.now()
    const id = setInterval(() => setMs(Date.now() - began), STEP_MS)
    return () => clearInterval(id)
  }, [on])
  return on ? { ink: colorAt(ms, { light: !isDark() }), lit: colorAt(ms, { lit: true }) } : null
}

/**
 * A unit's name on its card, and in the top bar's pill beside Live ("Make the
 * ax3 text in the top next to live rotate through the colors like the others
 * we did", Justin, 30 November 2026). An Axe-Fx III's goes slowly round the colours,
 * one colour at a time, as the lit name on the unit's own front does
 * (lib/logoCycle); every other name, and every name where it is not open or
 * the device asks for less motion, is plain Text in `style`'s colour.
 */
export default function CycleName({ label, style, ...rest }) {
  const open = useNameColors()
  const still = useStill()
  const turn = useRef(new Animated.Value(0)).current
  const on = open && !still && cyclesFor(label)

  useEffect(() => {
    if (!on) return undefined
    turn.setValue(0)
    /* A colour cannot go on the native driver. */
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: CYCLE_MS, easing: Easing.linear, useNativeDriver: false }))
    loop.start()
    return () => loop.stop()
  }, [on, turn])

  if (!on) return <Text {...rest} style={style}>{label}</Text>
  /* The theme is read as it draws: lib/theme repaints from the root, so a change of theme draws this again. */
  return <Animated.Text {...rest} style={[style, { color: turn.interpolate(isDark() ? STOPS : STOPS_LIGHT) }]}>{label}</Animated.Text>
}
