import { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'

import { USE_SPANS, usedSections } from '../lib/feature-use-rules'
import { gearAction } from '../lib/gear-share-rules'
import { DEFAULT_PROJECT } from '../lib/project'
import { supabaseClient } from '../lib/relay'
import { space, TAP } from '../lib/theme'
import Facts from './Facts'
import Note from './Note'
import Press from './Press'

/**
 * WHAT GETS USED — Justin's page, and nobody else's: which screens and
 * buttons people use, and for how long, from everybody who said Yes to words
 * that name it (lib/feature-use-rules). His own devices are left out unless
 * he asks for them. The server (supabase/functions/gear-reports) decides who
 * may read the notes.
 */
export default function WhatGetsUsedTool() {
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState(null)
  const [days, setDays] = useState(30)
  const [mine, setMine] = useState(false)

  const load = useCallback(async () => {
    setBusy(true)
    try {
      const token = (await supabaseClient().auth.getSession())?.data?.session?.access_token
      setSaid(await gearAction({ url: DEFAULT_PROJECT.url, anonKey: DEFAULT_PROJECT.anonKey, token, action: 'use' }))
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <View style={{ gap: space.lg }}>
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {USE_SPANS.map((s) => (
            <Press key={s.days} grow label={s.label} tone="signal" on={s.days === days} height={44} onPress={() => setDays(s.days)} />
          ))}
        </View>
        <Press label={mine ? 'Counting mine too' : 'Count mine too'} tone="live" on={mine} height={44} onPress={() => setMine(!mine)} />
      </View>
      {said && !said.ok ? <Note tone="fault">{said.message}</Note> : null}
      {said?.ok ? usedSections(said.use, { days, mine }).map((s) => <Facts key={s.title} title={s.title} rows={s.rows} />) : null}
      <Press label={busy ? 'Loading…' : 'Refresh'} height={TAP} disabled={busy} onPress={load} />
    </View>
  )
}
