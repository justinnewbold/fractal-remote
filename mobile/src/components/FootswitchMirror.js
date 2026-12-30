/**
 * THE FOOTSWITCH MIRROR, drawn (rules: lib/footswitchMirror). Round switches
 * in the unit's own rows, a light over each that is lit when its scene is
 * the one playing or its block is on, the page's name over them, and under
 * them Layout ‹ and ›, and the choice of the unit's switches or an FC.
 * Screens/Stage hands in what each switch is and does; nothing here reaches
 * the unit.
 */
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import Press from './Press'
import { color, font, space, TAP } from '../lib/theme'
import { NO_SWITCHES, layoutLabel, pageStep } from '../lib/footswitchMirror'

export default function FootswitchMirror({ rows, pages, items, page, onPage, layouts = [], layout, onLayout, slug = null, width = 360 }) {
  if (!rows.length) return <Text style={{ color: color.silkDim, fontSize: font.body, textAlign: 'center' }}>{NO_SWITCHES}</Text>
  const most = Math.max(...rows)
  const size = Math.max(56, Math.min(132, Math.floor((width - (most - 1) * space.md) / most)))
  let n = 0
  return (
    <View style={{ gap: space.lg, alignItems: 'center' }}>
      <Text style={{ color: color.silkDim, fontSize: font.small, letterSpacing: 1.5 }}>{(pages[page]?.name || '').toUpperCase()}</Text>
      {rows.map((across, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: space.md, justifyContent: 'center' }}>
          {Array.from({ length: across }, () => {
            const it = items[n++] || null
            return <Switch key={n} it={it} size={size} />
          })}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: space.sm, alignSelf: 'stretch' }}>
        <Press grow height={TAP} label="Layout ‹" disabled={pages.length < 2} onPress={() => onPage(pageStep(page, -1, pages))} />
        <Press grow height={TAP} label="Layout ›" disabled={pages.length < 2} onPress={() => onPage(pageStep(page, 1, pages))} />
      </View>
      {layouts.length > 1 ? (
        <View style={{ flexDirection: 'row', gap: space.sm, alignSelf: 'stretch' }}>
          {layouts.map((l) => (
            <Press key={l} grow height={44} label={layoutLabel(slug, l)} on={l === layout} onPress={() => onLayout(l)} />
          ))}
        </View>
      ) : null}
    </View>
  )
}

function Switch({ it, size }) {
  const [down, setDown] = useState(false)
  const lit = !!it?.on
  return (
    <View style={{ alignItems: 'center', gap: 6, width: size }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: lit ? it.fill || color.signal : color.rule }} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={it ? `${it.label}${lit ? ', on' : ''}` : 'Empty switch'}
        disabled={!it}
        onPress={it?.onPress}
        onLongPress={it?.onLongPress}
        onPressIn={() => setDown(true)}
        onPressOut={() => setDown(false)}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 3,
          borderColor: it ? it.fill || color.rule : color.rule,
          backgroundColor: lit ? it.fill || color.signal : color.panel,
          opacity: it ? (down ? 0.7 : 1) : 0.35,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 6
        }}
      >
        {it?.caption ? <Text style={{ color: lit ? it.ink || color.onSignal : color.silkDim, fontSize: font.micro }}>{it.caption}</Text> : null}
        <Text numberOfLines={2} adjustsFontSizeToFit style={{ color: lit ? it.ink || color.onSignal : color.silk, fontWeight: '800', fontSize: size > 90 ? font.body : font.small, textAlign: 'center' }}>
          {it ? it.label : '—'}
        </Text>
      </Pressable>
    </View>
  )
}
