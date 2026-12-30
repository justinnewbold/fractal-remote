#!/usr/bin/env node
/*
 * FOR .github/workflows/wake-check.yml ONLY, never for the app. Run from the
 * repository root of a throwaway checkout, AFTER the waiting patches:
 *
 *   node mobile/wake-check/tweak.mjs before   before the Android project is made
 *   node mobile/wake-check/tweak.mjs after    once it has been
 *
 * An emulator has no watch and no Play services link to one, so what stands
 * in for them is written into the runner's copy of the phone's half:
 *
 *   - a watch with the app is always paired;
 *   - `adb shell am broadcast -a wakecheck.CMD --es json <words>` is a
 *     request from it, taken by the same WearLink.received, and what it is
 *     answered is written in the phone's log;
 *   - the hour is two minutes, its end may come five seconds late, and the
 *     ten minutes awake is forty seconds, so both ends are seen.
 *
 * Everything else, the service, the wake lock, the task and the manifest, is
 * the app's own. Each change must find what it changes, or the check would
 * pass over a file that has moved on. Nothing here is ever committed.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

const KT = 'mobile/modules/fractal-wear/android/src/main/java/cloud/newbold/fractalremote/wearlink'
const change = (file, from, to) => {
  const text = readFileSync(file, 'utf8')
  if (text.split(from).length !== 2) {
    console.error(`::error::${file} no longer has, once, what the wake check changes: ${from.slice(0, 80)}`)
    process.exit(1)
  }
  writeFileSync(file, text.replace(from, to))
  console.log('changed', file)
}

if (process.argv[2] === 'before') {
  if (!existsSync(`${KT}/WearGoing.kt`)) {
    console.error('::error::WearGoing.kt is not there: docs/shelf/wear-wakes.patch has not been put in, and it is not in main')
    process.exit(1)
  }
  copyFileSync('mobile/wake-check/App.standin.js', 'mobile/App.js')
  /* Off, or a second launch would run the real published update in place of the stand-in. */
  const config = JSON.parse(readFileSync('mobile/app.json', 'utf8'))
  config.expo.updates = { ...config.expo.updates, enabled: false }
  writeFileSync('mobile/app.json', JSON.stringify(config, null, 2))
  change(`${KT}/WearRules.kt`, 'const val WEAR_STAY_MS = 3_600_000L', 'const val WEAR_STAY_MS = 120_000L')
  change(`${KT}/WearRules.kt`, 'const val WEAR_AWAKE_MS = 600_000L', 'const val WEAR_AWAKE_MS = 40_000L')
  change(`${KT}/WearRules.kt`, 'const val WEAR_END_WINDOW_MS = 600_000L', 'const val WEAR_END_WINDOW_MS = 5_000L')
  change(`${KT}/WearLink.kt`, 'fun paired(): Boolean = usable && watches.isNotEmpty()', 'fun paired(): Boolean = true')
  change(
    `${KT}/WearLink.kt`,
    '      context.applicationContext.also { app = it }\n    }\n',
    `      context.applicationContext.also { app = it }
    }
    val pretend = object : android.content.BroadcastReceiver() {
      override fun onReceive(c: Context?, intent: android.content.Intent?) {
        val json = intent?.getStringExtra("json") ?: return
        received("pretend", json) { heard -> Log.i("wakecheck", "answered $json $heard") }
      }
    }
    val filter = android.content.IntentFilter("wakecheck.CMD")
    if (android.os.Build.VERSION.SDK_INT >= 33) ctx.registerReceiver(pretend, filter, Context.RECEIVER_EXPORTED) else ctx.registerReceiver(pretend, filter)
`
  )
} else if (process.argv[2] === 'after') {
  /* The echo is on the runner, over plain ws: a store build allows neither. */
  change('mobile/android/app/src/main/AndroidManifest.xml', '<application ', '<application android:usesCleartextTraffic="true" ')
} else {
  console.error('::error::before or after?')
  process.exit(2)
}
