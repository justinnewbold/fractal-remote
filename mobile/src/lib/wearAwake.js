import { AppRegistry, Platform } from 'react-native'

/*
 * THE TASK THAT KEEPS THE APP'S CLOCKS RUNNING FOR THE WATCH, on an Android
 * phone that is locked or has another app in front.
 *
 * React Native holds every timer while the app is off an Android phone's
 * screen, unless a "headless task" is running (JavaTimerManager), and the
 * connection to the computer, its rejoining and most of a tap's way to the
 * unit are timers. So the phone's half of the watch link starts this one
 * while the watch is being used (mobile/modules/fractal-wear WearGoing.kt)
 * and ends it itself. It does nothing but last: a promise that is never kept.
 *
 * No copy without that half ever starts it, and an iPhone, whose timers run
 * whenever it is awake, does not have it. Imported by index.js for its one
 * line, so the task is there before anything can ask for it.
 */
export const WEAR_AWAKE_TASK = 'FractalWatchAwake'

export const lastsUntilEnded = () => () => new Promise(() => {})

if (Platform.OS === 'android') AppRegistry.registerHeadlessTask(WEAR_AWAKE_TASK, lastsUntilEnded)
