import { useEffect, useState } from 'react'
import { AccessibilityInfo, AppState, Text } from 'react-native'

import { useBluetoothAdmin } from '../lib/bluetooth'
import { AX3_NAME_COLORS_FOR_EVERYONE } from '../lib/features'
import { STEP_MS, colorAt, cyclesFor } from '../lib/logoCycle'
import { isDark } from '../lib/theme'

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

/*
 * THE TURN'S CLOCK, MOVED ON EVERY STEP_MS (a fifth of a second), only while
 * `on` and the app is in front, and the same for every name on screen (the
 * wall clock, so the pill, the card and a tab are in step). It was an
 * animation drawn every frame from JavaScript (a colour cannot go on the
 * native driver), on the thread that also times the metronome's click and
 * the taps, for as long as an Axe-Fx III was linked, since the pill is on
 * every screen: an independent read found it as the colours opened to every
 * account (3 December 2026). Three degrees of hue a step reads as smooth.
 */
function useTurnClock(on) {
  const [front, setFront] = useState(AppState.currentState !== 'background')
  useEffect(() => {
    const sub = AppState.addEventListener?.('change', (s) => setFront(s === 'active'))
    return () => sub?.remove?.()
  }, [])
  const going = on && front
  const [ms, setMs] = useState(() => Date.now())
  useEffect(() => {
    if (!going) return undefined
    setMs(Date.now())
    const id = setInterval(() => setMs(Date.now()), STEP_MS)
    return () => clearInterval(id)
  }, [going])
  return ms
}

/**
 * THE SAME COLOURS FOR A BUTTON'S WORDS (the Axe-Fx III's tab among the units
 * on the Bluetooth page, components/Tabs: "Have the rotating colors on the
 * AC3 do the same thing on the Bluetooth. Connection screen", Justin, 29
 * November 2026). A button's words take a plain colour, so this one is held
 * in state and moved on a few times a second, only while `wanted` (a tab
 * that wears it is drawn). Answers `{ ink, lit }`: for an unlit button
 * bright on the dark theme and deep on the light one; for a lit one deep on
 * the dark theme's bright amber, and null on the light theme, whose amber is
 * dark (#a8650a: a deep colour there reads at about 1.2:1 at yellow), so a
 * lit tab keeps its own ink there. Null altogether where it is not open or
 * nothing moves.
 */
export function useCycleInk(wanted) {
  const open = useNameColors()
  const still = useStill()
  const on = Boolean(wanted) && open && !still
  const ms = useTurnClock(on)
  const dark = isDark()
  return on ? { ink: colorAt(ms, { light: !dark }), lit: dark ? colorAt(ms, { lit: true }) : null } : null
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
  const on = open && !still && cyclesFor(label)
  const ms = useTurnClock(on)

  if (!on) return <Text {...rest} style={style}>{label}</Text>
  /* Deep on the light theme, where the bright ones vanish on white (lib/logoCycle DEEP). The theme is read as it draws: lib/theme repaints from the root. */
  return <Text {...rest} style={[style, { color: colorAt(ms, { light: !isDark() }) }]}>{label}</Text>
}
