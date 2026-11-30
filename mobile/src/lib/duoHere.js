import { Platform } from 'react-native'

import { duoOpened } from './duoExtras'

/** Whether this device is the iPhone Duo opened up, by the frame the app measured (lib/duoExtras duoOpened). App.js's own import line is pinned by a test, so the device's kind is read here. */
export const duoOpenedHere = ({ big, left, right } = {}) => duoOpened({ os: Platform.OS, big, left, right })
