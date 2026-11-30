/*
 * SETTINGS ON THE iPHONE DUO OPENED (lib/duoExtras, his account, its own
 * switch): the list on one half and the page picked on the other. Two of
 * the same screen, so nothing about a page is written twice: the first is
 * held on the list and hands each pick to the second, which is made afresh
 * at it. `first` is how wide the first half is. NOT SEEN ON A DEVICE.
 */
import { useState } from 'react'
import { Text, View } from 'react-native'
import Settings from '../screens/Settings'
import { color, font, space } from '../lib/theme'

export const DUO_PICK = 'Pick something on the left.'

export default function DuoSettings({ first, startPage = null, onPage, ...props }) {
  const [pick, setPick] = useState({ page: startPage, n: 0 })
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: first, borderRightWidth: 1, borderRightColor: color.rule }}>
        <Settings {...props} pane="list" startPage={null} onPick={(page) => setPick((was) => ({ page, n: was.n + 1 }))} />
      </View>
      <View style={{ flex: 1 }}>
        {pick.page === null ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg }}>
            <Text style={{ color: color.silkDim, fontSize: font.body }}>{DUO_PICK}</Text>
          </View>
        ) : (
          <Settings {...props} key={pick.n} pane="detail" startPage={pick.page} onPage={(page) => { onPage?.(page); if (page === null) setPick((was) => ({ page: null, n: was.n })) }} />
        )}
      </View>
    </View>
  )
}
