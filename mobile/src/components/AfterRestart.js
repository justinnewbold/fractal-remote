import { useSyncExternalStore } from 'react'
import { Alert, Platform, View } from 'react-native'

import { dismissAfterRestart, useUpdates } from '../lib/updates'
import { AFTER_RESTART, AFTER_RESTART_SHORT, AFTER_RESTART_TITLE, HOW_TO_CLOSE, afterRestartSaid, restartMayStick, saysAfterRestart } from '../lib/restartRule'
import { bluetoothPhase, bluetoothSupported, subscribeBluetooth, useBluetoothOn, useBluetoothTrouble, useCableNow } from '../lib/bluetooth'
import { useAfterRestartSeen } from '../lib/afterRestart'
import { howToClose } from '../lib/closeApp'
import { space } from '../lib/theme'
import Note from './Note'
import Press from './Press'
import Toast from './Toast'

/*
 * BLUETOOTH NOT CONNECTING AFTER THE APP'S OWN RESTART: the one time the app
 * asks to be closed and opened again (lib/restartRule says why). On an
 * iPhone or iPad, in a copy that began with that restart, with Bluetooth
 * switched on and not connected once in this copy after twenty seconds of
 * trying. Never right after an ordinary refresh, which finds the adapter in
 * a second or two.
 *
 * Drawn by the new-version card (components/UpdateReady) in its two places,
 * floating over Play (`over`) and in the column under the top bar, and no
 * bigger than it: one note over one row. It comes before a waiting
 * version's Restart now, because another restart is not the cure here and
 * closing the app takes the waiting version in as well. Its ✕ is its own
 * (lib/updates dismissAfterRestart), so it never hides the next new
 * version.
 */
const ROW = { flexDirection: 'row', alignItems: 'center', gap: space.sm }

/** What the button says: what closing is for, then how, for the device in hand. */
export const sayHowToClose = () => Alert.alert(AFTER_RESTART_TITLE, afterRestartSaid(howToClose(Platform.OS)))

/** Whether the card is said now. A hook, so the card and the new-version card ask it the same way. */
export function useAfterRestart() {
  const updates = useUpdates()
  const bluetoothOn = useBluetoothOn()
  const phase = useSyncExternalStore(subscribeBluetooth, bluetoothPhase, bluetoothPhase)
  const cable = useCableNow()
  const trouble = useBluetoothTrouble()
  const seen = useAfterRestartSeen()
  return saysAfterRestart({
    may: restartMayStick({ os: Platform.OS, bluetooth: bluetoothSupported() }),
    restarted: updates.restarted,
    bluetoothOn,
    phase,
    joined: seen.joined,
    waitedMs: seen.since === null ? 0 : Date.now() - seen.since,
    cable,
    trouble,
    dismissed: updates.afterDismissed
  })
}

export default function AfterRestart({ over = false, shown = false }) {
  const row = (
    <View style={ROW}>
      <Press label={HOW_TO_CLOSE} height={over ? 44 : undefined} grow onPress={sayHowToClose} />
    </View>
  )
  if (over) {
    return (
      <Toast open={shown} yields>
        <Note tone="warn" onDismiss={dismissAfterRestart}>
          {AFTER_RESTART_SHORT}
        </Note>
        {row}
      </Toast>
    )
  }
  if (!shown) return null
  return (
    <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm }}>
      <Note tone="warn" onDismiss={dismissAfterRestart}>
        {AFTER_RESTART}
      </Note>
      {row}
    </View>
  )
}
