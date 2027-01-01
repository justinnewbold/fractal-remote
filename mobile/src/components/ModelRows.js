import { useEffect, useMemo, useState } from 'react'
import { Text, View } from 'react-native'

import { color, font, space } from '../lib/theme'
import { modelRow, modelsFound, modelsNear, pictured, unbroken, WHOSE_PICTURES } from '../lib/gearNow'
import CardPress from './CardPress'
import GearPicture from './GearPicture'
import Note from './Note'
import Press from './Press'

/* How many are drawn at once, and how many more a tap brings: three hundred rows with a picture each is a screen that stutters. */
const AT_ONCE = 40

/**
 * The models a block can be changed to, a row each: the real thing's picture
 * and name with the unit's own under it (lib/gearNow modelRow), and the one
 * it is on first. Under the find box of whoever draws it (Edit, and the
 * hold pop-up's components/PopModel), which keeps what is typed.
 */
export default function ModelRows({ slug, models, current, hunt, onPick }) {
  const typed = hunt.trim()
  const found = useMemo(() => (typed ? modelsFound(slug, models, typed) : modelsNear(slug, models, current?.name)), [slug, models, typed, current?.name])
  const [most, setMost] = useState(AT_ONCE)
  useEffect(() => setMost(AT_ONCE), [typed])
  const left = found.length - most
  return (
    <View style={{ gap: space.sm }}>
      {found.slice(0, most).map((m) => (
        <Row key={m.value} slug={slug} m={m} on={m.value === current?.value} onPress={() => onPick(m)} />
      ))}
      {left > 0 ? <Press label={`Show ${Math.min(left, AT_ONCE)} more`} sub={`${left} left. Or type to narrow it down.`} onPress={() => setMost(most + AT_ONCE)} /> : null}
      {!found.length ? <Note>Nothing named like that.</Note> : null}
      {found.length && pictured(slug) ? <Text style={{ color: color.silkFaint, fontSize: font.micro, lineHeight: 16 }}>{WHOSE_PICTURES}</Text> : null}
    </View>
  )
}

function Row({ slug, m, on, onPress }) {
  const row = modelRow(slug, m)
  return (
    <CardPress
      says={m.name}
      use="model"
      onPress={onPress}
      flat
      lit={on}
      accessibilityState={{ selected: on }}
      accessibilityLabel={[row.big, row.small, on ? 'On now' : ''].filter(Boolean).join(', ')}
    >
      {pictured(slug) ? <GearPicture picture={row.picture} slug={slug} size={60} /> : null}
      <View style={{ flex: 1, gap: 2, minHeight: 36, justifyContent: 'center', paddingHorizontal: pictured(slug) ? 0 : space.xs }}>
        <Text numberOfLines={2} style={{ color: color.silk, fontSize: font.body, fontWeight: '700' }}>
          {unbroken(row.big)}
        </Text>
        {row.small ? (
          <Text numberOfLines={2} style={{ color: color.silkDim, fontSize: font.small }}>
            {row.small}
          </Text>
        ) : null}
      </View>
      {on ? <Text style={{ color: color.signal, fontSize: font.small, fontWeight: '700' }}>On now</Text> : null}
    </CardPress>
  )
}
