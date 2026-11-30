import { useBluetoothAdmin } from './bluetooth'
import { POP_NOW_PLAYING_FOR_EVERYONE } from './features'

/**
 * Whether whoever is signed in on this device has the hold pop-up's line
 * that says what the channel is playing (lib/popNow): his account, by the
 * sign-in kept here, until features POP_NOW_PLAYING_FOR_EVERYONE.
 */
export const usePopNow = () => {
  const his = useBluetoothAdmin()
  return POP_NOW_PLAYING_FOR_EVERYONE || his
}
