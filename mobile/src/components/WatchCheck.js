import { useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'

import { color, font, radius, space } from '../lib/theme'
import { deviceNoun } from '../lib/device-word'
import { startWatchCheck, watchPaired } from '../lib/watchBridge'
import { CHECK_REPORT, CHECK_SAFE, CHECK_SHOWS, checkSteps } from '../lib/watchCheck'
import { WEAR_CHECK_MISSING, onWear } from '../lib/wearHere'
import Press from './Press'

/*
 * CHECK THE WATCH, on Settings → the watch's page (lib/watchCheck says why).
 * One button; then three steps that tick themselves as the watch gets
 * through, and what the watch should be showing meanwhile. It ends with its
 * button or by leaving the page, and the watch goes back to waiting for Play.
 */
export const CHECK_HEAD = 'Check the watch'
export const CHECK_START = 'Start the check'
export const CHECK_STOP = 'Stop the check'

export default function WatchCheck() {
  const [on, setOn] = useState(false)
  const [heard, setHeard] = useState({ at: null, tapped: null })
  const [now, setNow] = useState(() => Date.now())
  const stop = useRef(null)
  const end = () => {
    stop.current?.()
    stop.current = null
  }
  useEffect(() => end, [])
  /* The "seconds ago", and the phone's own list of watches, asked again each second while it runs. */
  useEffect(() => {
    if (!on) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [on])
  const press = () => {
    if (on) {
      end()
      setOn(false)
      return
    }
    setHeard({ at: null, tapped: null })
    setNow(Date.now())
    stop.current = startWatchCheck(({ at, tapped }) => {
      setNow(at)
      setHeard((was) => ({ at, tapped: tapped || was.tapped }))
    })
    setOn(stop.current !== null)
  }
  const steps = on ? checkSteps({ paired: watchPaired(), heardAt: heard.at, tapped: heard.tapped, now, missing: onWear() ? WEAR_CHECK_MISSING : null, phone: onWear() ? 'phone' : deviceNoun() }) : []
  const quiet = { color: color.silkDim, fontSize: font.small, lineHeight: 20 }
  return (
    <View style={{ gap: space.md }}>
      <Text accessibilityRole="header" style={{ color: color.silkFaint, fontSize: font.micro, letterSpacing: 1.5, textTransform: 'uppercase' }}>
        {CHECK_HEAD}
      </Text>
      {on ? null : <Text style={quiet}>If the watch won’t connect or doesn’t answer taps, this shows which part isn’t getting through. {CHECK_SAFE}</Text>}
      <Press label={on ? CHECK_STOP : CHECK_START} tone={on ? 'live' : 'signal'} on={on} onPress={press} />
      {steps.map((step) => (
        <View key={step.key} accessible accessibilityLabel={`${step.label}: ${step.done ? 'yes' : 'not yet'}. ${step.body}`} style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
          <View style={{ width: 24, height: 24, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: step.done ? color.ok : color.rule }}>
            <Text style={{ color: step.done ? color.chassis : color.silkFaint, fontSize: font.small, fontWeight: '800' }}>{step.done ? '✓' : '·'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: color.silk, fontSize: font.body, fontWeight: '700' }}>{step.label}</Text>
            <Text style={quiet}>{step.body}</Text>
          </View>
        </View>
      ))}
      {on ? <Text style={quiet}>{CHECK_SHOWS}</Text> : null}
      {on ? <Text style={quiet}>{CHECK_REPORT}</Text> : null}
    </View>
  )
}
