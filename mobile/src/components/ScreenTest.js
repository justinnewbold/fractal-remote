/*
 * THE SCREEN TEST: Developer → Testing, his account only (lib/screenTest says
 * what it is for and what is known). One number a tap, over the phone's own
 * wire to an AM4 or a VP4, then what the unit's screen did.
 */
import { useState } from 'react'
import { Platform, Text, View } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { color, font, space } from '../lib/theme'
import { APP_VERSION } from '../lib/version'
import { sendUnitPage } from '../lib/device'
import { logDebug } from '../lib/debugLog'
import { useBluetooth } from '../lib/bluetooth'
import { SCREEN_DID, SEEN_PAGES, pageAnswer, pageLine } from '../lib/screenTest'
import Note from './Note'
import Press from './Press'

const NAMES = { am4: 'AM4', vp4: 'VP4' }
const row = { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }

export default function ScreenTest() {
  const link = useBluetooth()
  const connected = link.on && link.phase === 'connected'
  const [other, setOther] = useState(75)
  const [busy, setBusy] = useState(false)
  const [fault, setFault] = useState('')
  /* Each number sent, newest last: { n, code, did }. */
  const [found, setFound] = useState([])
  const [copied, setCopied] = useState(false)
  const name = NAMES[link.unit]
  if (!name) return null

  const send = async (n) => {
    if (busy) return
    setBusy(true)
    setFault('')
    setCopied(false)
    try {
      const got = await sendUnitPage(n)
      setFound((was) => [...was, { n, code: got?.code ?? null, did: null }])
    } catch (err) {
      setFault(err?.message || 'It wasn’t sent.')
    } finally {
      setBusy(false)
    }
  }
  const last = found[found.length - 1] || null
  const say = (did) => {
    logDebug('ble', `the screen test, ${name}: ${pageLine({ ...last, did })}`)
    setFound((was) => [...was.slice(0, -1), { ...last, did }])
  }
  const copyAll = async () => {
    try {
      await Clipboard.setStringAsync([`Fractal Remote ${APP_VERSION} · screen test · ${name} · ${Platform.OS}`, ...found.map(pageLine)].join('\n'))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const small = { color: color.silkDim, fontSize: font.small, lineHeight: 19 }
  return (
    <View style={{ gap: space.md }}>
      <Text accessibilityRole="header" style={{ color: color.silkFaint, fontSize: font.micro, letterSpacing: 1.5, textTransform: 'uppercase' }}>
        Screen test
      </Text>
      <Text style={small}>
        Finds out whether the app can move the {name}’s own screen. Load a preset you don’t mind losing. Watch the {name}, tap a number, then tap what its screen did.
      </Text>
      {SEEN_PAGES.map((p) => (
        <Press key={p.n} label={String(p.n)} sub={p.from} disabled={!connected || busy} onPress={() => send(p.n)} />
      ))}
      <Text style={small}>Any other number, one at a time. What these do isn’t known, and one could be the {name}’s own Save.</Text>
      <View style={row}>
        <Press label="−" accessibilityLabel="One lower" height={44} disabled={other <= 0} onPress={() => setOther(other - 1)} />
        <Press grow label={`Send ${other}`} height={44} disabled={!connected || busy} onPress={() => send(other)} />
        <Press label="+" accessibilityLabel="One higher" height={44} disabled={other >= 127} onPress={() => setOther(other + 1)} />
      </View>
      {fault ? <Note tone="warn">{fault}</Note> : null}
      {last ? (
        <>
          <Text style={{ color: color.silk, fontSize: font.body }}>{`${last.n}: ${pageAnswer(last.code)}. What did the ${name}’s screen do?`}</Text>
          <View style={row}>
            {SCREEN_DID.map((did) => (
              <Press key={did} label={did} tone="signal" on={last.did === did} height={44} onPress={() => say(did)} />
            ))}
          </View>
          <Press label={copied ? 'Copied' : 'Copy what was found'} height={44} onPress={copyAll} />
          <Text selectable style={small}>{found.map(pageLine).join('\n')}</Text>
        </>
      ) : null}
    </View>
  )
}
