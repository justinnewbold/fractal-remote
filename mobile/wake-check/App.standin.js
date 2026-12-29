/*
 * FOR .github/workflows/wake-check.yml ONLY, never for the app: put in place
 * of App.js in the runner's copy (tweak.mjs). It uses the real module, the
 * real lib/wearAwake (index.js) and nothing else of the app, and writes to
 * the phone's log what an app kept going for its watch has to be able to do:
 *
 *   a tick every second          React Native's timers run
 *   an answer over a socket      the network is there (the runner's echo.cjs)
 *   what the watch asked         a request gets through
 */
import { useEffect } from 'react'
import { AppState, Text } from 'react-native'
import { requireOptionalNativeModule } from 'expo'

/* One string: a phone's log puts quotes and commas between several. */
const say = (...a) => console.log(['wakecheck', ...a].join(' '))

export default function App() {
  useEffect(() => {
    const watch = requireOptionalNativeModule('FractalWatch')
    say('module', watch ? 'there' : 'MISSING', 'wakes', String(watch?.wakes?.()))
    let socket = null
    let echoes = 0
    const join = () => {
      const s = new WebSocket('ws://10.0.2.2:8787')
      socket = s
      s.onopen = () => say('socket open')
      s.onmessage = () => {
        echoes++
      }
      /* As the app's own link does it: a connection that goes is joined again by a timer. */
      s.onclose = () => {
        say('socket closed')
        socket = null
        setTimeout(join, 1000)
      }
      s.onerror = () => {}
    }
    join()
    let n = 0
    const timer = setInterval(() => {
      n++
      if (socket?.readyState === 1) socket.send(String(n))
      say('tick', n, 'echoes', echoes, AppState.currentState)
    }, 1000)
    const sub = watch?.addListener('onCommand', (e) => {
      say('heard', e.json, 'late', Date.now() - e.at)
      if (e.json === 'stay-off') watch.stay(false)
      if (e.json === 'stay-on') watch.stay(true)
    })
    const said = watch?.addListener('onSaid', (e) => say('phone', e.said))
    watch?.stay(true)
    return () => {
      clearInterval(timer)
      sub?.remove()
      said?.remove()
    }
  }, [])
  return <Text style={{ margin: 80 }}>wake check</Text>
}
