import { useBluetoothAdmin } from './bluetooth'
import { POP_NOW_PLAYING_FOR_EVERYONE } from './features'

/**
 * Whether whoever is signed in on this device has the hold pop-up's line
 * that says what the channel is playing (lib/popNow): every account since
 * 2.6.8 (3 December 2026), while features POP_NOW_PLAYING_FOR_EVERYONE is
 * on; his account alone (the sign-in kept here) where it is off.
 */
export const usePopNow = () => {
  const his = useBluetoothAdmin()
  return POP_NOW_PLAYING_FOR_EVERYONE || his
}
