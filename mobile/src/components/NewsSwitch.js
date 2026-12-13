import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'

import { NEWS_NOT_SAVED, NEWS_ROW, newsLine } from '../lib/newsWords'
import { newsWanted, setNewsWanted } from '../lib/relay'
import { logDebug } from '../lib/debugLog'
import { color, font, space, TAP } from '../lib/theme'
import Press from './Press'

/**
 * EMAIL ME ABOUT BIG UPDATES, on and off, in Settings → Account, for an
 * account that is signed in. The answer is the server's (lib/relay
 * newsWanted), read as the page opens: nothing is drawn until it has
 * answered, so the switch never shows a guess. A tap writes it and shows
 * what the server kept; one that did not save says so and leaves it as it
 * was. Drawn the same way as Share what gear works (GearShareSwitch).
 */
export default function NewsSwitch() {
  const [on, setOn] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    newsWanted().then((want) => {
      if (alive) setOn(want)
    })
    return () => {
      alive = false
    }
  }, [])
  if (on === null) return null
  return (
    <View style={{ gap: space.sm }}>
      <Press
        label={`${NEWS_ROW}: ${on ? 'On' : 'Off'}`}
        tone="live"
        on={on}
        height={TAP}
        disabled={busy}
        onPress={async () => {
          setBusy(true)
          setFailed(false)
          const kept = await setNewsWanted(!on)
          setBusy(false)
          if (kept === null) {
            setFailed(true)
            return
          }
          logDebug('app', kept ? 'emails about big updates: on' : 'emails about big updates: off')
          setOn(kept)
        }}
      />
      <Text style={{ color: failed ? color.fault : color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>{failed ? NEWS_NOT_SAVED : newsLine(on)}</Text>
    </View>
  )
}
