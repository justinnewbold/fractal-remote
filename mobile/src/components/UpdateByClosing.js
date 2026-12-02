import { useEffect, useSyncExternalStore } from 'react'
import { Alert, Platform, View } from 'react-native'

import { dismissAfterRestart, dismissReady, restartsHere, useUpdates } from '../lib/updates'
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
import { bluetoothPhase, subscribeBluetooth, useBluetoothOn, useBluetoothTrouble, useCableNow } from '../lib/bluetooth'
import { pageIsUp, watchPage } from '../lib/bluetoothPage'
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
 * column's card sat over the frame the two sides are measured in, so a
 * taller one closed an iPhone Duo's second half under it (the frame is
 * measured over the cards now, App.js, but the halves under a card are
 * still that much shorter while it is up). How to close an
 * app is what the button says when tapped, for whoever has never had to.
 *
 * AND FOR A COPY THAT BEGAN WITH THE APP'S OWN RESTART (`restart`, on unless
 * told not): with no version waiting, where Bluetooth is switched on and not
 * connected, the same card says the cure for what that restart can leave
 * behind. The version before this one still restarts itself, so the first
 * run of this code on a phone can be such a copy. On the Bluetooth page it
 * is said with Bluetooth still off as well (lib/bluetoothPage), which is
 * where a first setup is. Its ✕ is its own (lib/updates dismissAfterRestart).
 */
const ROW = { flexDirection: 'row', alignItems: 'center', gap: space.sm }

/** What the button says: what closing is for, then how, for the device in hand. */
export const sayHowToClose = (after = false) =>
  after ? Alert.alert(AFTER_RESTART_TITLE, afterRestartSaid(howToClose(Platform.OS))) : Alert.alert(CLOSE_TO_UPDATE_TITLE, closeToUpdateSaid(howToClose(Platform.OS)))

/** The version card's ✕ where the after-restart card is waiting behind it: both away. */
const bothAway = () => {
  dismissReady()
  dismissAfterRestart()
}

export default function UpdateByClosing({ over = false, open = false, restart = true, onWhatsNew = null }) {
  const updates = useUpdates()
  const bluetoothOn = useBluetoothOn()
  const phase = useSyncExternalStore(subscribeBluetooth, bluetoothPhase, bluetoothPhase)
  const cable = useCableNow()
  const trouble = useBluetoothTrouble()
  const pageUp = useSyncExternalStore(watchPage, pageIsUp, pageIsUp)
  /* A version waiting says its own card: closing the app for it is the same cure. Each card has its own ✕. */
  const cure = restart && saysAfterRestart({ restarts: restartsHere(), restarted: updates.restarted, bluetoothOn, phase, cable, trouble, pageUp, dismissed: updates.afterDismissed })
  const after = !open && cure
  /*
   * Each card its own ✕, one way only: the after-restart card's never hides
   * the next new version. But the version card's, where the after-restart
   * card would take its place, puts that one away too: it says the same cure
   * (close the app), and without this the ✕ only swapped one near-identical
   * card for the other in the same place, and looked as if it did nothing
   * (a third independent read).
   */
  const away = after ? dismissAfterRestart : cure ? bothAway : dismissReady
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
        <Note tone="warn" onDismiss={away}>
          {words}
        </Note>
        {row}
      </Toast>
    )
  }
  if (!shown) return null
  return (
    <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm }}>
      <Note tone="warn" onDismiss={away}>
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
