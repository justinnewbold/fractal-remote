import { Platform, View } from 'react-native'

import { dismissReady } from '../lib/updates'
import { CLOSE_TO_UPDATE, CLOSE_TO_UPDATE_SHORT } from '../lib/restartRule'
import { howToClose } from '../lib/closeApp'
import { space } from '../lib/theme'
import Note from './Note'
import Toast from './Toast'
import WhatsNewLink from './WhatsNewLink'

/*
 * A NEW VERSION IS READY, WHERE THE APP DOES NOT RESTART ITSELF (an iPhone
 * or iPad: lib/restartRule says why). The card says how the version does go
 * in, closing the app and opening it again, and has no Restart now.
 *
 * The two forms are UpdateReady's own, in the same places: floating over
 * Play (`over`), the short line with What's new under it, no taller than
 * the card it stands in for; and in the column under the bar on every other
 * screen, the whole sentence with how to close an app, for whoever has
 * never had to.
 */
const ROW = { flexDirection: 'row', alignItems: 'center', gap: space.sm }

export default function UpdateByClosing({ over = false, open = false, onWhatsNew = null }) {
  if (over) {
    return (
      <Toast open={open} yields>
        <Note tone="warn" onDismiss={dismissReady}>
          {CLOSE_TO_UPDATE_SHORT}
        </Note>
        {onWhatsNew ? (
          <View style={ROW}>
            <WhatsNewLink onPress={onWhatsNew} />
          </View>
        ) : null}
      </Toast>
    )
  }
  if (!open) return null
  return (
    <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm }}>
      <Note tone="warn" onDismiss={dismissReady}>
        {CLOSE_TO_UPDATE}
      </Note>
      <Note>{howToClose(Platform.OS)}</Note>
      {onWhatsNew ? (
        <View style={ROW}>
          <WhatsNewLink onPress={onWhatsNew} />
        </View>
      ) : null}
    </View>
  )
}
