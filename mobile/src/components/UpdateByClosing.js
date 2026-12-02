import { useEffect, useSyncExternalStore } from 'react'
import { Alert, Platform, View } from 'react-native'

import { dismissReady, restartsHere, useUpdates } from '../lib/updates'
import {
  AFTER_RESTART,
  AFTER_RESTART_SHORT,
  AFTER_RESTART_TITLE,
  CLOSE_TO_UPDATE,
  CLOSE_TO_UPDATE_SHORT,
  CLOSE_TO_UPDATE_TITLE,
  HOW_TO_CLOSE,
  afterRestartSaid,
  closeToUpdateSaid,
  saysAfterRestart
} from '../lib/restartRule'
import { bluetoothPhase, subscribeBluetooth, useBluetoothOn } from '../lib/bluetooth'
import { askWaiting } from '../lib/whatsNewWaiting'
import { howToClose } from '../lib/closeApp'
import { space } from '../lib/theme'
import Note from './Note'
import Press from './Press'
import Toast from './Toast'
import WhatsNewLink from './WhatsNewLink'

/*
 * A NEW VERSION IS READY, WHERE THE APP DOES NOT RESTART ITSELF (an iPhone
 * or iPad: lib/restartRule says why). The card says how the version does go
 * in, closing the app and opening it again, and has no Restart now.
 *
 * THE SAME SHAPE AND SIZE AS THE CARD IT STANDS IN FOR, in the same two
 * places: one note over one row, a button where Restart now was and What's
 * new beside it. Floating over Play (`over`) the button is 44 tall as that
 * one was; in the column under the bar it is a button's usual height. The
 * column's card sits over the frame the two sides are measured in, so a
 * taller one closed an iPhone Duo's second half under it. How to close an
 * app is what the button says when tapped, for whoever has never had to.
 *
 * AND FOR A COPY THAT BEGAN WITH THE APP'S OWN RESTART (`restart`, on unless
 * told not): with no version waiting, where Bluetooth is switched on and not
 * connected, the same card says the cure for what that restart can leave
 * behind. The version before this one still restarts itself, so the first
 * run of this code on a phone can be such a copy.
 */
const ROW = { flexDirection: 'row', alignItems: 'center', gap: space.sm }

/** What the button says: what closing is for, then how, for the device in hand. */
export const sayHowToClose = (after = false) =>
  after ? Alert.alert(AFTER_RESTART_TITLE, afterRestartSaid(howToClose(Platform.OS))) : Alert.alert(CLOSE_TO_UPDATE_TITLE, closeToUpdateSaid(howToClose(Platform.OS)))

export default function UpdateByClosing({ over = false, open = false, restart = true, onWhatsNew = null }) {
  const updates = useUpdates()
  const bluetoothOn = useBluetoothOn()
  const phase = useSyncExternalStore(subscribeBluetooth, bluetoothPhase, bluetoothPhase)
  /* A version waiting says its own card: closing the app for it is the same cure. */
  const after = restart && !open && saysAfterRestart({ restarts: restartsHere(), restarted: updates.restarted, bluetoothOn, phase, dismissed: updates.dismissed })
  const shown = open || after
  const words = after ? (over ? AFTER_RESTART_SHORT : AFTER_RESTART) : over ? CLOSE_TO_UPDATE_SHORT : CLOSE_TO_UPDATE
  const row = (
    <View style={ROW}>
      <Press label={HOW_TO_CLOSE} height={over ? 44 : undefined} grow onPress={() => sayHowToClose(after)} />
      {onWhatsNew && !after ? <WhatsNewLink onPress={onWhatsNew} /> : null}
    </View>
  )
  if (over) {
    return (
      <Toast open={shown} yields>
        <Note tone="warn" onDismiss={dismissReady}>
          {words}
        </Note>
        {row}
      </Toast>
    )
  }
  if (!shown) return null
  return (
    <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm }}>
      <Note tone="warn" onDismiss={dismissReady}>
        {words}
      </Note>
      {row}
    </View>
  )
}

/**
 * THE SAME CARD OVER PLAY WITH THE RIG CONNECTED, for a version that has
 * waited through a break (lib/updates switchIfDue sets `due` at the one
 * moment the app would have switched by itself: back after two hours, off
 * the rig). App draws the floating card only while the rig is not connected,
 * so that Restart now never comes up under a thumb mid-song, and trusted the
 * app to switch by itself after a break. Where it does not switch, a player
 * who lives on Play with the rig connected was never told. This one has no
 * Restart now, and it comes up as the app comes back, never mid-song.
 */
export function UpdateDue({ onWhatsNew = null }) {
  const updates = useUpdates()
  const open = !restartsHere() && updates.due === true && updates.phase === 'ready' && !updates.dismissed
  /* The waiting update's lines, asked for while the card is up, so What's new has them when it opens (as UpdateReady does). */
  useEffect(() => {
    if (open) askWaiting(updates.waitingVersion)
  }, [open, updates.waitingVersion])
  if (!open) return null
  return <UpdateByClosing over open restart={false} onWhatsNew={onWhatsNew} />
}
