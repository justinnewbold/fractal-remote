import { Text, View } from 'react-native'

import { color, font, space } from '../lib/theme'
import { watchWakes } from '../lib/watchBridge'
import { onWear } from '../lib/wearHere'
import { setWearStays, useWearStays } from '../lib/wearStays'
import Press from './Press'

/*
 * WHETHER THE WATCH GOES ON WORKING WITH THE PHONE LOCKED, on Settings →
 * Wear OS watch (lib/wearStays has why, and why it is a choice).
 *
 * THE WORDS SAY WHAT IT COSTS: the phone is kept awake while the watch is
 * being used, and Android shows that the app is running (a notification up
 * to Android 12, its list of active apps from 13).
 *
 * DRAWN ONLY ON AN ANDROID PHONE THAT CAN DO IT (its module's `wakes`), so on
 * no copy from before that build, and never on an iPhone, which wakes for its
 * watch with nothing to choose.
 */
export const WEAR_STAYS_HEAD = 'With your phone locked'
export const WEAR_STAYS_ON = 'Watch works with the phone locked: on'
export const WEAR_STAYS_OFF = 'Watch works with the phone locked: off'
export const WEAR_STAYS_NOTE_ON = 'On: your phone keeps Fractal Remote going for your watch while it’s locked or another app is open. That uses more of its battery while you use the watch, and your phone may show a small notification.'
export const WEAR_STAYS_NOTE_OFF = 'Off: the watch works only while Fractal Remote is open on your phone’s screen.'

export default function WearStays() {
  const stays = useWearStays()
  if (!onWear() || !watchWakes()) return null
  return (
    <View style={{ gap: space.md }}>
      <Text accessibilityRole="header" style={{ color: color.silkFaint, fontSize: font.micro, letterSpacing: 1.5, textTransform: 'uppercase' }}>
        {WEAR_STAYS_HEAD}
      </Text>
      <Press label={stays ? WEAR_STAYS_ON : WEAR_STAYS_OFF} tone="live" on={stays} onPress={() => setWearStays(!stays)} />
      <Text style={{ color: color.silkDim, fontSize: font.small, lineHeight: 20, paddingHorizontal: space.sm }}>{stays ? WEAR_STAYS_NOTE_ON : WEAR_STAYS_NOTE_OFF}</Text>
    </View>
  )
}
