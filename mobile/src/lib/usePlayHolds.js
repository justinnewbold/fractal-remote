import { useBluetoothAdmin } from './bluetooth'
import { PLAY_HOLDS_FOR_EVERYONE } from './features'
import { playHoldsOn } from './playHolds'

/**
 * Whether a hold on a scene tile and on the preset's name opens its menu on
 * Play (lib/playHolds) for whoever is signed in on this device: his account,
 * by the sign-in kept here, until features PLAY_HOLDS_FOR_EVERYONE, and
 * everyone after. A hook, read by Play itself (screens/Stage).
 */
export const usePlayHolds = () => playHoldsOn({ admin: useBluetoothAdmin(), everyone: PLAY_HOLDS_FOR_EVERYONE })
