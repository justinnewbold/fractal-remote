import { Dimensions, Platform } from 'react-native'

import { duoOpened } from './duoExtras'
import { duoUpright, stackSplit } from './duoStack'

/** Whether this device is the iPhone Duo opened up, by the frame the app measured (lib/duoExtras duoOpened). App.js's own import line is pinned by a test, so the device's kind is read here. */
export const duoOpenedHere = ({ big, left, right } = {}) => duoOpened({ os: Platform.OS, big, left, right })

/** Whether this is the Duo opened with its fold across the middle, by the frame the app measured (lib/duoStack duoUpright). */
export const duoUprightHere = ({ width, height } = {}) => duoUpright({ os: Platform.OS, pad: Platform.isPad === true, width, height })

/** The two stacked sides' heights on this screen (lib/duoStack stackSplit): the fold at the middle of the window, the frame `top` points down it and `height` tall. */
export function stackHere({ top, height } = {}) {
  let screen = 0
  try {
    screen = Dimensions.get('window')?.height || 0
  } catch {
    // No window to measure is no fold to put the line on.
  }
  return stackSplit({ screen, top, height })
}
