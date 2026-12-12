/*
 * THE ANDROID PHONE'S HALF OF THE WEAR OS WATCH LINK, READ AS IT IS BUILT.
 *
 * mobile/modules/fractal-wear is in main since release day for 3.0.0 (12
 * December 2026). It waited as docs/pending/wear-link.patch until then, and
 * this file came with it, so before that day it ran only in web.yml's
 * second pass, with every waiting patch in. test/wear-link.mjs already holds the module to the
 * shared names (its JavaScript name, the paths, the capabilities); this holds
 * what that file does not, the rest of what the JavaScript and the watch
 * count on, as the Kotlin is written:
 *
 *   - the calls are the iPhone module's own, with the same arguments, and
 *     `onCommand` carries `json` and `at` as watchBridge.js reads them;
 *   - wakes() is false, so the help says to keep Play open (the module
 *     starts nothing from the background);
 *   - the rules' numbers are shared/wear-link.mjs's, and the "heard lately"
 *     window outlasts the watch's own check-in, so an open watch is never
 *     left without its live picture between two check-ins;
 *   - a request from the watch is answered at once, with the one byte that
 *     says Play heard it only while the JavaScript listens (nothing while
 *     the app is shut), and the listener the manifest names is the class
 *     that does it, under the filter's actions;
 *   - the capability's list is kept from the resource shrinker by name.
 *
 * The Kotlin was compiled, and its rules run with a pretend clock, against
 * Google's own play-services-wearable 20.0.1 outside the repository (the
 * W7 report); android-minified.yml compiles it inside the real app, with R8,
 * and checks the built app still has the listener and the list.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIR = 'mobile/modules/fractal-wear'
const KT = `${DIR}/android/src/main/java/cloud/newbold/fractalremote/wearlink`
const read = (p, root) => readFileSync(join(root, p), 'utf8')
/* Comments out, so a name written in a note never passes for one in the code. */
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
const flat = (src) => code(src).replace(/\s+/g, ' ')

function walk(dir, root) {
  const out = []
  if (!existsSync(join(root, dir))) return out
  for (const name of readdirSync(join(root, dir))) {
    const p = `${dir}/${name}`
    if (statSync(join(root, p)).isDirectory()) out.push(...walk(p, root))
    else out.push(p)
  }
  return out
}

/* A Kotlin `const val NAME = 15_000L` as a number, or undefined. */
function constant(src, name) {
  const m = new RegExp(`\\bconst val ${name}\\b(?:\\s*:\\s*\\w+)?\\s*=\\s*([-0-9_.]+)[Ll]?`).exec(src)
  return m ? Number(m[1].replace(/_/g, '')) : undefined
}

/** What is wrong with the phone's Wear OS module in the tree under `root`, or null when it is not there. */
export async function nativeProblems(root = ROOT) {
  if (!existsSync(join(root, DIR))) return null
  const N = await import('../shared/wear-link.mjs')
  const L = await import('../shared/watch-link.mjs')
  const problems = []
  const say = (ok, why) => {
    if (!ok) problems.push(why)
  }
  const file = (p) => (existsSync(join(root, p)) ? read(p, root) : '')

  /* The calls, and the event, as the iPhone's module has them and watchBridge.js makes them. */
  const mod = flat(file(`${KT}/FractalWearModule.kt`))
  say(/\bclass FractalWearModule : Module\(\)/.test(mod), 'there is no FractalWearModule class')
  say(mod.includes('Events("onCommand")'), 'the module does not say it sends onCommand')
  say(/Function\("sendState"\) \{ json: String, urgent: Boolean ->/.test(mod), 'sendState does not take the picture and whether it is urgent, as watchBridge.js sends them')
  say(/Function\("isPaired"\) \{ WearLink\.paired\(\) \}/.test(mod), 'isPaired is not the link’s answer')
  say(/Function\("wakes"\) \{ false \}/.test(mod), 'wakes() says the phone may be locked, and the module wakes nothing')
  say(/OnStartObserving \{ WearLink\.listen\(/.test(mod), 'the commands held while nothing listened are not handed over when the JavaScript listens')
  say(/OnStopObserving \{ WearLink\.unlisten\(/.test(mod) && /OnDestroy \{ WearLink\.unlisten\(/.test(mod), 'a module that stops listening, or goes, is still handed commands')
  say(mod.includes('sendEvent("onCommand", mapOf("json" to json, "at" to at))'), 'onCommand does not carry json and at, which watchBridge.js reads')
  const bridge = read('mobile/src/lib/watchBridge.js', root)
  say(/event\?\.json/.test(bridge) && /event\?\.at/.test(bridge), 'watchBridge.js no longer reads the event’s json and at')
  say(/watch\.sendState\(JSON\.stringify\(state\), urgent\)/.test(bridge), 'watchBridge.js calls sendState another way')

  /* The module the config names is the class that is there. */
  let config = null
  try {
    config = JSON.parse(file(`${DIR}/expo-module.config.json`))
  } catch {
    problems.push('expo-module.config.json is not JSON')
  }
  if (config) {
    say(JSON.stringify(config.android?.modules) === '["cloud.newbold.fractalremote.wearlink.FractalWearModule"]', 'expo-module.config.json names another module than FractalWearModule')
    say(!('apple' in config), 'expo-module.config.json has an iPhone part, which would put a second FractalWatch beside the Apple Watch’s')
  }

  /* The numbers. */
  const rules = code(file(`${KT}/WearRules.kt`))
  say(constant(rules, 'WEAR_HELD_MS') === N.WEAR_HELD_MS, `WEAR_HELD_MS is not ${N.WEAR_HELD_MS}`)
  say(constant(rules, 'WEAR_HELD_MAX') === N.WEAR_HELD_MAX, `WEAR_HELD_MAX is not ${N.WEAR_HELD_MAX}`)
  say(constant(rules, 'WEAR_PICTURE_EVERY_MS') === N.WEAR_PICTURE_EVERY_MS, `WEAR_PICTURE_EVERY_MS is not ${N.WEAR_PICTURE_EVERY_MS}`)
  const heard = constant(rules, 'WEAR_HEARD_MS')
  say(
    heard > L.WATCH_HERE_MS + 2 * L.WATCH_HERE_TICK_MS,
    `a watch is counted open for ${heard} ms after it last asked, and it checks in only every ${L.WATCH_HERE_MS} ms (on a ${L.WATCH_HERE_TICK_MS} ms tick, a lost one asked again at the next tick): an open watch would go without its picture`
  )
  say(heard <= 2 * L.WATCH_HERE_MS, `a watch is counted open for ${heard} ms after it last asked: a shut watch app would be sent pictures for nothing that long`)
  say(/class Held\(private val max: Int = WEAR_HELD_MAX, private val keepMs: Long = WEAR_HELD_MS\)/.test(flat(rules)), 'the held commands do not use the shared numbers')
  say(/class Heard\(private val windowMs: Long = WEAR_HEARD_MS\)/.test(flat(rules)), 'the watches heard lately do not use WEAR_HEARD_MS')
  say(/class Kept\(private val everyMs: Long = WEAR_PICTURE_EVERY_MS\)/.test(flat(rules)), 'the kept picture is not paced by WEAR_PICTURE_EVERY_MS')

  /* The link: the kept picture's keys, paired as the iPhone means it, the live picture only to a watch heard lately. */
  const link = flat(file(`${KT}/WearLink.kt`))
  say(link.includes(`const val PICTURE_KEY = "${N.WEAR_PICTURE_KEY}"`) && link.includes(`const val PICTURE_AT_KEY = "${N.WEAR_PICTURE_AT_KEY}"`), 'the kept picture’s keys are not the ones the watch reads')
  say(link.includes(`const val PATH_CMD = "${N.WEAR_PATH_CMD}"`), 'the link’s command path is not the shared one')
  say(/getCapability\(WATCH_CAPABILITY, CapabilityClient\.FILTER_ALL\)/.test(link), 'paired is asked of watches in reach only: a watch out of reach would hide the Settings row')
  say(/for \(node in open\) messages\.sendMessage\(node, PATH_STATE, bytes\)/.test(link), 'the live picture does not go to the watches heard lately')
  say(/\.asPutDataRequest\(\)\.setUrgent\(\)/.test(link) && /putDataItem\(request\)/.test(link), 'the kept picture is not written as an urgent DataItem')
  say(/if \(!urgent\) return/.test(link), 'a picture that only moved the tuner is kept too, which is not worth the Bluetooth')
  say(/isGooglePlayServicesAvailable\(ctx\) != ConnectionResult\.SUCCESS/.test(link) && /checkApiAvailability\(capabilities\)/.test(link), 'a phone without Play services or Wear OS is not told apart before the Data Layer is asked')

  /* The listener: requests answered at once; the manifest names it, under both actions, for /fractal/ only. */
  const listener = flat(file(`${KT}/WearListener.kt`))
  say(/class WearListener : WearableListenerService\(\)/.test(listener), 'there is no WearListener service')
  say(/override fun onRequest\(nodeId: String, path: String, request: ByteArray\): Task<ByteArray>\? \{[^}]*return Tasks\.forResult\(if \(WearLink\.listening\(\)\) byteArrayOf\(WEAR_REPLY_LISTENING\) else ByteArray\(0\)\) \}/.test(listener), 'a request from the watch is not answered at once with whether Play heard it: the watch would send it again, or draw live tiles over a shut app')
  say(constant(rules, 'WEAR_REPLY_LISTENING') === N.WEAR_REPLY_LISTENING, `WEAR_REPLY_LISTENING is not ${N.WEAR_REPLY_LISTENING}, the byte the watch reads as Play open`)
  say(/fun listening\(\): Boolean = synchronized\(lock\) \{ listener != null \}/.test(link), 'the link does not say whether the JavaScript is listening')
  say(/if \(path == WearLink\.PATH_CMD\) WearLink\.received\(nodeId,/.test(listener), 'a request to the command path is not handed on')
  const manifest = flat(file(`${DIR}/android/src/main/AndroidManifest.xml`))
  say(/<service android:name="cloud\.newbold\.fractalremote\.wearlink\.WearListener" android:exported="true">/.test(manifest), 'the manifest does not name the listener, exported for Play services')
  for (const action of ['MESSAGE_RECEIVED', 'REQUEST_RECEIVED']) say(manifest.includes(`<action android:name="com.google.android.gms.wearable.${action}" />`), `the listener is not started for ${action}`)
  say(manifest.includes(`<data android:scheme="wear" android:host="*" android:pathPrefix="${N.WEAR_PATH_PREFIX}" />`), 'the listener is not kept to the wear scheme and the shared prefix')
  say(!/uses-permission/.test(manifest), 'the module asks for a permission, which the Data Layer does not need')

  /* The capability's list survives the resource shrinker. */
  const keep = walk(`${DIR}/android/src/main/res/raw`, root).map((p) => read(p, root)).join('\n')
  say(/tools:keep="@array\/android_wear_capabilities"/.test(keep), 'nothing keeps android_wear_capabilities from the resource shrinker, and no watch would find the phone')

  /* Its one library, the watch's own version. */
  const gradle = file(`${DIR}/android/build.gradle`)
  say(/implementation 'com\.google\.android\.gms:play-services-wearable:20\.0\.1'/.test(gradle), 'the module is not built against play-services-wearable 20.0.1')
  const watchLibs = existsSync(join(root, 'wear/gradle/libs.versions.toml')) ? read('wear/gradle/libs.versions.toml', root) : ''
  const watchHas = /playServicesWearable\s*=\s*"([^"]+)"/.exec(watchLibs)?.[1]
  if (watchHas) say(watchHas === '20.0.1', `the watch is built against play-services-wearable ${watchHas} and the phone against 20.0.1`)

  /* And the free build of the real app checks both survive R8 and the resource shrinker. */
  const minified = read('.github/workflows/android-minified.yml', root)
  const step = minified.slice(minified.indexOf('- name: A Wear OS watch can still find the phone and be heard'))
  say(minified.includes('- name: A Wear OS watch can still find the phone and be heard'), 'android-minified.yml no longer checks the built app for the watch’s listener and capability')
  say(/wearlink\.WearListener/.test(step) && /array\/android_wear_capabilities/.test(step) && /fractal_remote_phone/.test(step), 'android-minified.yml’s Wear OS check no longer looks for the listener and the capability')
  return problems
}

export function run(test) {
  test('wear native: the phone’s Wear OS module is the iPhone module’s shape, on the shared numbers, and answers the watch at once', async () => {
    const problems = await nativeProblems()
    if (problems === null) return
    assert.deepEqual(problems, [])
  })
}
