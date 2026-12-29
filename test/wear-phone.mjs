import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/*
 * A WEAR OS WATCH, FROM THE ANDROID PHONE'S SIDE (lib/wearHere, lib/
 * watchBridge, Settings, Play's tip), and the fingerprint's `wear` line.
 *
 * The Android half of the link is native and waits for the 3.0 Android
 * build, so everything here has to be ASLEEP on every copy out today (no
 * FractalWatch module on Android: requireOptionalNativeModule answers null),
 * and asleep for every account but his even where the module is there, until
 * features WEAR_WATCH_FOR_EVERYONE. And the Apple Watch's own gates and words
 * are untouched: their own tests (both-ends, watch-pages, watch-quick, run)
 * pin them byte for byte, and are not loosened for this.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, '')

/*
 * lib/watchBridge itself, run on a bench as an Android or an iPhone, with
 * lib/wearHere as it is (only its own imports stood in for). `module` is
 * what requireOptionalNativeModule('FractalWatch') answers: null on every
 * Android copy out today. The first effect of useWatchBridge is run once,
 * as on Play; `listening` says whether it asked the module for its requests.
 * `state` is what the phone says of the app ('background' with the phone
 * locked or another app over it), and `wakes` a phone its watch can wake.
 */
async function bridgeOn({ os, module = null, his = false, everyone = false, tempo = false, kind = 'phone', state = 'active', wakes = false, stays = true, checksIn = false }) {
  const dir = mkdtempSync(join(tmpdir(), 'wear-phone-'))
  const bench = { listening: false, sent: 0, log: [], heard: [] }
  const native =
    module === null
      ? 'null'
      : `{ addListener: (name) => { bench.heard.push(name); if (name === 'onCommand') bench.listening = true; return { remove() {} } }, sendState() { bench.sent++ }, isPaired: () => ${module.paired === true}, wakes: () => ${wakes === true} }`
  const files = {
    'package.json': '{ "type": "module" }',
    'bench.mjs': 'export const bench = globalThis.__wearBench\n',
    'react.mjs': 'let n = 0\nexport const useEffect = (fn) => { if (n++ === 0) fn() }\nexport const useRef = (v) => ({ current: v })\nexport const useSyncExternalStore = (subscribe, now) => now()\n',
    'react-native.mjs': `export const AppState = { currentState: '${state}', addEventListener: () => ({ remove() {} }) }\nexport const Platform = { OS: '${os}' }\n`,
    'expo.mjs': `import { bench } from './bench.mjs'\nexport const requireOptionalNativeModule = (name) => (name === 'FractalWatch' ? ${native} : null)\n`,
    'bluetooth.mjs': `export const bluetoothAdmin = () => ${his === true}\n`,
    'features.mjs': `export const WEAR_WATCH_FOR_EVERYONE = ${everyone === true}\n`,
    'device-word.mjs': `export const deviceKind = () => '${kind}'\n`
  }
  /* Everything else the bridge imports: a stand-in that does nothing, with the few answers watchHow reads said outright. */
  let src = read('mobile/src/lib/watchBridge.js')
  const names = new Set()
  src = src.replace(/^import \{([^}]*)\} from '\.\/([\w-]+)'$/gm, (all, list, from) => {
    if (from === 'wearHere' || from === 'wearScreen') return all.replace(`'./${from}'`, `'./${from}.mjs'`)
    for (const n of list.split(',').map((x) => x.trim()).filter(Boolean)) names.add(n)
    return `import {${list}} from './stub.mjs'`
  })
  src = src.replace("from 'react'", "from './react.mjs'").replace("from 'react-native'", "from './react-native.mjs'").replace("from 'expo'", "from './expo.mjs'")
  const said = { watchHasTempo: `() => ${tempo === true}`, tunerStaysToSend: '() => null', watchChecksIn: `() => ${checksIn === true}`, wearStays: `() => ${stays === true}`, logDebug: '(...a) => { globalThis.__wearBench.log.push(a.join(" ")) }' }
  files['stub.mjs'] = [...names].map((n) => `export const ${n} = ${said[n] || '() => () => {}'}`).join('\n') + '\n'
  files['watchBridge.mjs'] = src
  files['wearHere.mjs'] = read('mobile/src/lib/wearHere.js')
    .replace("from 'react-native'", "from './react-native.mjs'")
    .replace("from './bluetooth'", "from './bluetooth.mjs'")
    .replace("from './features'", "from './features.mjs'")
    .replace("from './device-word'", "from './device-word.mjs'")
  files['wearScreen.mjs'] = read('mobile/src/lib/wearScreen.js')
    .replace("from 'react'", "from './react.mjs'")
    .replace("from 'react-native'", "from './react-native.mjs'")
    .replace("from './wearHere'", "from './wearHere.mjs'")
  const left = [...files['watchBridge.mjs'].matchAll(/^import[\s\S]*?from\s+'([^']+)'/gm), ...files['wearHere.mjs'].matchAll(/^import[\s\S]*?from\s+'([^']+)'/gm), ...files['wearScreen.mjs'].matchAll(/^import[\s\S]*?from\s+'([^']+)'/gm)]
    .map((m) => m[1])
    .filter((m) => !m.endsWith('.mjs'))
  assert.deepEqual(left, [], 'lib/watchBridge or lib/wearHere imports something the bench has no stand-in for')
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text)
  globalThis.__wearBench = bench
  try {
    const bridge = await import(pathToFileURL(join(dir, 'watchBridge.mjs')).href)
    const here = await import(pathToFileURL(join(dir, 'wearHere.mjs')).href)
    bridge.useWatchBridge({ chain: [] }, () => {})
    const screen = await import(pathToFileURL(join(dir, 'wearScreen.mjs')).href)
    return { bridge, here, bench, screen }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/* The switch's own words (components/WearStays), as they are written there. */
const STAYS_WORDS = () => [...read('mobile/src/components/WearStays.js').matchAll(/^export const WEAR_STAYS_(HEAD|ON|OFF|NOTE_ON|NOTE_OFF) = '([^']+)'$/gm)].map((m) => m[2])

/*
 * lib/wearStays, run as it is with a hook or two of React's in place of the
 * library: `draw` runs a component's hooks once more, its effects after, with
 * the last one's clean-up first where what it depends on has moved.
 */
async function staysOn(was = null) {
  const dir = mkdtempSync(join(tmpdir(), 'wear-stays-'))
  const kept = new Map(was === null ? [] : [['fractal.wear.stays', was]])
  const asked = []
  const hooks = []
  let at = 0
  let due = []
  globalThis.__wearHooks = {
    useRef: (v) => (hooks[at++] ??= { current: v }),
    useSyncExternalStore: (subscribe, now) => now(),
    useEffect: (fn, deps) => {
      const mine = (hooks[at++] ??= {})
      if (mine.deps && deps.every((d, i) => d === mine.deps[i])) return
      mine.deps = deps
      due.push(() => {
        mine.end?.()
        mine.end = fn()
      })
    }
  }
  globalThis.__wearKept = { getItem: async (k) => kept.get(k) ?? null, setItem: async (k, v) => void kept.set(k, v) }
  try {
    writeFileSync(join(dir, 'package.json'), '{ "type": "module" }')
    writeFileSync(join(dir, 'react.mjs'), 'export const useRef = (...a) => globalThis.__wearHooks.useRef(...a)\nexport const useEffect = (...a) => globalThis.__wearHooks.useEffect(...a)\nexport const useSyncExternalStore = (...a) => globalThis.__wearHooks.useSyncExternalStore(...a)\n')
    writeFileSync(join(dir, 'storage.mjs'), 'export default globalThis.__wearKept\n')
    writeFileSync(join(dir, 'debugLog.mjs'), 'export const logDebug = () => {}\n')
    writeFileSync(
      join(dir, 'wearStays.mjs'),
      read('mobile/src/lib/wearStays.js').replace("from 'react'", "from './react.mjs'").replace("from '@react-native-async-storage/async-storage'", "from './storage.mjs'").replace("from './debugLog'", "from './debugLog.mjs'")
    )
    const mod = await import(pathToFileURL(join(dir, 'wearStays.mjs')).href)
    await new Promise((r) => setTimeout(r, 5))
    const draw = (component) => {
      at = 0
      due = []
      component()
      for (const run of due) run()
    }
    return { mod, kept, asked, draw, native: { stay: (on) => asked.push(on) } }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/* The wear line's own function, out of scripts/fingerprint.mjs, run as it is against a repository of its own. */
function wearHashIn(root) {
  const script = read('scripts/fingerprint.mjs')
  const start = script.indexOf('const wearHash = () => {')
  assert.ok(start > 0, 'scripts/fingerprint.mjs has no wearHash; this check reads it')
  const end = script.indexOf('\n}\n', start) + 2
  const fn = new Function('execFileSync', 'createHash', 'readFileSync', 'join', 'root', `${script.slice(start, end)}\nreturn wearHash()`)
  return fn(execFileSync, createHash, readFileSync, join, root)
}

export function run(test) {
  test('wear phone: the switch is on since 2.7.23, on his word, before the Android 3.0 build was started', () => {
    /* "Yes switch the watch on for all users" (Justin, 12 December 2026). It has to be true in the build's own copy: Google's reviewer is not on his account. Back to false is the emergency off, and his to be told of first. */
    assert.match(read('mobile/src/lib/features.js'), /^export const WEAR_WATCH_FOR_EVERYONE = true$/m, 'the Wear OS watch was shut again: tell him first, and say so in the notes')
    /* Opened with its line in What's new, shown on Android alone and never telling a player to update from a store that has no 3.0.0 yet. */
    const news = JSON.parse(read('shared/whats-new.json'))
    const lines = news.days.flatMap((d) => d.lines).filter((l) => typeof l === 'object' && /Wear OS/.test(l.text))
    assert.ok(lines.length >= 1, 'the Wear OS watch opened with no line in What’s new')
    for (const l of lines) assert.equal(l.only, 'android', `an iPhone would show a line that names Wear OS: ${l.text}`)
    assert.ok(lines.some((l) => /^From version 3\.0\.0 of the app/.test(l.text)), 'the Wear OS line does not say which version it is from')
    for (const l of lines) assert.ok(!/update (the app )?from|Google Play store|Play Store now/i.test(l.text), `the Wear OS line sends a player to a store that has no 3.0.0 yet: ${l.text}`)
  })

  test('wear phone: the rule is an Android phone, and his account or the switch; never an iPhone', async () => {
    const { here } = await bridgeOn({ os: 'android' })
    const f = here.wearAllowedFor
    assert.equal(f({ os: 'android', his: true }), true)
    assert.equal(f({ os: 'android', everyone: true }), true)
    assert.equal(f({ os: 'android' }), false, 'another account was let in with the switch off')
    assert.equal(f({ os: 'ios', his: true, everyone: true }), false, 'an iPhone was offered a Wear OS watch')
    assert.equal(f({ os: 'android', his: 'yes' }), false, 'an answer that is not exactly yes was taken for his account')
    assert.equal(f(), false)
    /* A Wear OS watch pairs with a phone: an Android tablet is offered none, whoever is signed in. */
    assert.equal(f({ os: 'android', his: true, everyone: true, tablet: true }), false, 'an Android tablet was offered a Wear OS watch')
    /* A foldable opened at launch reads as a tablet, and is a phone (17 December 2026). */
    assert.equal(f({ os: 'android', his: true, tablet: true, foldable: true }), true, 'a Pixel Fold opened at launch was offered no Wear OS watch')
    assert.equal(f({ os: 'android', tablet: true, foldable: true }), false, 'a foldable let another account in with the switch off')
    assert.equal(f({ os: 'ios', his: true, everyone: true, tablet: true, foldable: true }), false)
    for (const m of ['Pixel Fold', 'Pixel 9 Pro Fold', 'Pixel 10 Pro Fold', 'SM-F956U', 'SM-F741B', 'Galaxy Z Flip6']) assert.equal(here.foldableModel(m), true, `${m} is not taken for a foldable`)
    for (const m of ['Pixel 9 Pro', 'SM-X910', 'SM-S928U', 'Pixel Tablet', 'Lenovo TB-X606F', '', null, undefined]) assert.equal(here.foldableModel(m), false, `${m} is taken for a foldable`)
  })

  test('wear phone: an Android tablet is offered no Wear OS watch and sends one nothing, with the switch on too', async () => {
    for (const who of [{ his: true }, { everyone: true }]) {
      const tablet = await bridgeOn({ os: 'android', module: { paired: true }, kind: 'tablet', ...who })
      assert.equal(tablet.bridge.wearOpen(), false, 'Settings would draw the Wear OS row and Tap on the watch on a tablet')
      assert.equal(tablet.here.wearShut(), true)
      assert.equal(tablet.bench.listening, false, 'a tablet listens for a watch it cannot have')
      assert.equal(tablet.bridge.watchPaired(), false, 'Play’s tip would come up on a tablet')
      const phone = await bridgeOn({ os: 'android', module: { paired: true }, kind: 'phone', ...who })
      assert.equal(phone.bridge.wearOpen(), true, 'the phone lost its watch with the tablet')
      assert.equal(phone.bench.listening, true)
    }
    /* An iPad's Apple Watch rows are the Apple Watch's own business: nothing here answers for iOS. */
    const ipad = await bridgeOn({ os: 'ios', module: { paired: true }, kind: 'ipad', his: true })
    assert.equal(ipad.here.wearShut(), false, 'the Wear OS gate shut something on iOS')
  })

  test('wear phone: asleep on every Android copy out today, which has no watch module', async () => {
    for (const his of [false, true]) {
      const { bridge, here, bench } = await bridgeOn({ os: 'android', module: null, his, everyone: his })
      assert.equal(bridge.watchSupported(), false)
      assert.equal(bridge.wearOpen(), false, 'a Wear OS row is offered on a copy that cannot talk to a watch')
      assert.equal(bridge.watchPaired(), false)
      assert.equal(bench.listening, false)
      assert.equal(here.onWear(), true)
    }
  })

  test('wear phone: with the module, every other account’s phone sends its watch nothing, and his does', async () => {
    const other = await bridgeOn({ os: 'android', module: { paired: true } })
    assert.equal(other.bridge.watchSupported(), true)
    assert.equal(other.bridge.wearOpen(), false, 'another account is offered the Wear OS watch with the switch off')
    assert.equal(other.bridge.watchPaired(), false, 'Play’s tip would come up for another account')
    assert.equal(other.here.wearShut(), true)
    assert.equal(other.bench.listening, false, 'another account’s phone listens for its watch')
    const his = await bridgeOn({ os: 'android', module: { paired: true }, his: true })
    assert.equal(his.bridge.wearOpen(), true)
    assert.equal(his.bridge.watchPaired(), true)
    assert.equal(his.bench.listening, true, 'his phone does not listen for its watch')
    const all = await bridgeOn({ os: 'android', module: { paired: false }, everyone: true })
    assert.equal(all.bridge.wearOpen(), true, 'the switch does not open it to everybody')
    assert.equal(all.bridge.watchPaired(), false, 'a watch is said to be there that the module says is not')
    assert.equal(all.bench.listening, true)
  })

  /*
   * "It just shows like it's connected, but then isn't responsive at all"
   * (28 December 2026). A locked Android phone, or one with another app in
   * front, has stopped the app, and Play went on listening: the phone
   * answered every tap "taken", and none could be.
   */
  test('wear phone: Play listens for the watch only while the app is on the Android phone’s screen', async () => {
    const on = await bridgeOn({ os: 'android', module: { paired: true }, everyone: true })
    assert.equal(on.bench.listening, true)
    const off = await bridgeOn({ os: 'android', module: { paired: true }, everyone: true, state: 'background' })
    assert.equal(off.bench.listening, false, 'a locked phone tells the watch Play is there, and every tap is lost')
    assert.equal(off.bench.sent, 0, 'a locked phone sends a picture the watch would draw as live')
    assert.ok(off.bench.log.some((l) => /off the phone’s screen/.test(l)), 'the log does not say why the watch went quiet')
    /* With no watch there is nothing to say. */
    const none = await bridgeOn({ os: 'android', module: { paired: false }, everyone: true, state: 'background' })
    assert.deepEqual(none.bench.log, [])
    /* A phone its watch can wake goes on listening while it is locked: every iPhone, and an Android build that ever says so. */
    for (const phone of [{ os: 'ios' }, { os: 'ios', wakes: true }, { os: 'android', wakes: true }]) {
      const b = await bridgeOn({ ...phone, module: { paired: true }, everyone: true, state: 'background' })
      assert.equal(b.bench.listening, true, `${phone.os} stopped hearing its watch in the background`)
    }
    const { offScreenFor } = on.screen
    assert.equal(offScreenFor({ wear: true, wakes: false, state: 'background' }), true)
    for (const state of ['active', 'inactive', 'unknown', null, undefined]) assert.equal(offScreenFor({ wear: true, wakes: false, state }), false)
    assert.equal(offScreenFor({ wear: false, state: 'background' }), false)
    assert.equal(offScreenFor({ wear: true, wakes: true, state: 'background' }), false)
    assert.equal(offScreenFor(), false)
  })

  test('wear phone: Play listens again as the app comes back, and a request it will not take is in the log', () => {
    const bridge = code(read('mobile/src/lib/watchBridge.js')).replace(/\s+/g, ' ')
    assert.match(bridge, /const offScreen = useOffScreen\(watchWakes\)/)
    assert.match(bridge, /if \(!awake\) return undefined if \(offScreen\) \{ if \(watchPaired\(\)\) logDebug\('watch', '[^']+'\) return undefined \} sender\.current = createWatchSender/)
    assert.match(bridge, /\}, \[awake, offScreen\]\)/, 'the listener does not come back with the app')
    assert.match(bridge, /if \(!cmd\) return logDebug\('watch', 'not taken, the picture does not offer it:', event\?\.json \|\| 'nothing'\)/)
    const screen = code(read('mobile/src/lib/wearScreen.js')).replace(/\s+/g, ' ')
    assert.match(screen, /AppState\.addEventListener\?\.\('change', cb\)/)
    assert.match(screen, /useSyncExternalStore\(onChange, now, now\)/)
    /* The help says what really happens, on the phone and on the wrist. */
    assert.match(read('mobile/src/lib/watchBridge.js'), /it stops while the phone is locked or another app is open over it\.'/)
  })

  test('wear phone: an iPhone is exactly as it was, whatever the switch and the account', async () => {
    for (const [his, everyone] of [[false, false], [true, true]]) {
      const { bridge, here, bench } = await bridgeOn({ os: 'ios', module: { paired: true }, his, everyone })
      assert.equal(here.wearShut(), false, 'an iPhone’s Apple Watch was shut by the Wear OS switch')
      assert.equal(bridge.wearOpen(), false)
      assert.equal(bridge.watchPaired(), true)
      assert.equal(bench.listening, true)
      for (const tempo of [false, true]) {
        const b = await bridgeOn({ os: 'ios', module: { paired: true }, tempo })
        const want = tempo
          ? [b.bridge.WATCH_HOW_OPEN, b.bridge.WATCH_HOW_PAGES_TEMPO, b.bridge.WATCH_HOW[2], b.bridge.WATCH_HOW_TEMPO, b.bridge.WATCH_HOW[3]]
          : b.bridge.WATCH_HOW
        assert.deepEqual(b.bridge.watchHow(), want, 'the Apple Watch’s lines changed')
      }
    }
  })

  test('wear phone: on an Android phone the how-to lines are a Wear OS watch’s, line for line, and never an Apple Watch’s', async () => {
    for (const tempo of [false, true]) {
      const { bridge } = await bridgeOn({ os: 'android', module: { paired: true }, his: true, tempo })
      const lines = bridge.watchHow()
      assert.equal(lines.length, tempo ? 5 : 4)
      assert.equal(lines[0], bridge.WEAR_HOW_OPEN)
      assert.equal(lines[1], tempo ? bridge.WEAR_HOW_PAGES_TEMPO : bridge.WEAR_HOW_PAGES)
      for (const line of lines) assert.ok(!/iPhone|Apple|Digital Crown|watchOS/.test(line), `“${line}” is an Apple Watch’s line on an Android phone`)
    }
  })

  /*
   * "Why does the phone app have to stay open?" (Justin, 28 December 2026.)
   * The phone's half that keeps the app going for its watch is native, and
   * waits for a build (docs/pending/wear-wakes.patch): `wakes` answers false
   * on every Android copy before it, and everything here is asleep there.
   */
  test('wear phone: a phone that keeps going for its watch says so in the help, unless it is switched off', async () => {
    for (const checksIn of [false, true]) {
      const on = await bridgeOn({ os: 'android', module: { paired: true }, his: true, wakes: true, checksIn })
      assert.equal(on.bridge.watchHow()[0], on.bridge.WEAR_HOW_LOCKED)
      const off = await bridgeOn({ os: 'android', module: { paired: true }, his: true, wakes: true, stays: false, checksIn })
      assert.equal(off.bridge.watchHow()[0], off.bridge.WEAR_HOW_OPEN, 'switched off, the help still says the phone may be locked')
      const old = await bridgeOn({ os: 'android', module: { paired: true }, his: true, checksIn })
      assert.equal(old.bridge.watchHow()[0], old.bridge.WEAR_HOW_OPEN, 'a copy that cannot do it says the phone may be locked')
    }
    /* What the phone did about it is heard for the log only where it can say anything, and on no iPhone. */
    assert.ok((await bridgeOn({ os: 'android', module: { paired: true }, his: true, wakes: true })).bench.heard.includes('onSaid'))
    assert.ok(!(await bridgeOn({ os: 'android', module: { paired: true }, his: true })).bench.heard.includes('onSaid'))
    assert.ok(!(await bridgeOn({ os: 'ios', module: { paired: true }, wakes: true })).bench.heard.includes('onSaid'))
  })

  test('wear phone: Play asks to be kept going once a unit has been reached, for as long as it is there and the switch is on', async () => {
    const b = await staysOn()
    const { useWearStay, setWearStays, wearStays, WEAR_STAYS_KEY } = b.mod
    const draw = (o) => b.draw(() => useWearStay(() => b.native, o))
    assert.equal(wearStays(), true, 'it is off until somebody finds the switch')
    draw({ here: true, reached: false })
    assert.deepEqual(b.asked, [], 'a phone put down with no rig is kept from sleeping')
    draw({ here: true, reached: true })
    assert.deepEqual(b.asked, [true])
    /* The connection dropping while the phone is locked is not the end of it. */
    draw({ here: true, reached: false })
    assert.deepEqual(b.asked, [true], 'the phone let go of the app the moment its connection blinked')
    draw({ here: false, reached: false })
    assert.deepEqual(b.asked, [true, false], 'Play gone, and the phone is still kept going')
    draw({ here: true, reached: false })
    setWearStays(false)
    draw({ here: true, reached: false })
    assert.deepEqual(b.asked, [true, false, true, false], 'the switch does not reach the phone')
    assert.equal(b.kept.get(WEAR_STAYS_KEY), 'off')
    /* Kept off is off at the next launch; anything else is on. */
    for (const [was, want] of [['off', false], ['on', true], [null, true], ['nonsense', true]]) assert.equal((await staysOn(was)).mod.wearStays(), want, `kept as ${was}`)
    /* A phone without it, an iPhone included, is asked nothing and nothing throws. */
    const none = await staysOn()
    none.draw(() => none.mod.useWearStay(() => null, { here: true, reached: true }))
    none.draw(() => none.mod.useWearStay(() => ({}), { here: true, reached: true }))
    const bridge = code(read('mobile/src/lib/watchBridge.js')).replace(/\s+/g, ' ')
    assert.match(bridge, /useWearStay\(link, \{ here: awake && onWear\(\) && !wearShut\(\), reached: picture\.linked === true \}\)/)
    assert.match(bridge, /told\?\.remove\?\.\(\)/)
  })

  test('wear phone: the task that keeps the clocks running is there before the app is, on Android alone, and lasts until it is ended', async () => {
    const made = async (os) => {
      const dir = mkdtempSync(join(tmpdir(), 'wear-awake-'))
      globalThis.__wearTasks = []
      try {
        writeFileSync(join(dir, 'package.json'), '{ "type": "module" }')
        writeFileSync(join(dir, 'react-native.mjs'), `export const Platform = { OS: '${os}' }\nexport const AppRegistry = { registerHeadlessTask: (...a) => globalThis.__wearTasks.push(a) }\n`)
        writeFileSync(join(dir, 'wearAwake.mjs'), read('mobile/src/lib/wearAwake.js').replace("from 'react-native'", "from './react-native.mjs'"))
        const mod = await import(pathToFileURL(join(dir, 'wearAwake.mjs')).href)
        return { mod, tasks: globalThis.__wearTasks }
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }
    const android = await made('android')
    assert.equal(android.tasks.length, 1)
    assert.equal(android.tasks[0][0], 'FractalWatchAwake')
    /* React Native ends a task the moment its promise is kept, and the timers with it. */
    const lasting = android.tasks[0][1]()({})
    assert.equal(await Promise.race([lasting.then(() => 'ended', () => 'ended'), new Promise((r) => setTimeout(() => r('lasting'), 20))]), 'lasting')
    assert.deepEqual((await made('ios')).tasks, [])
    const index = code(read('mobile/index.js'))
    assert.ok(index.indexOf("import './src/lib/wearAwake'") > 0 && index.indexOf("import './src/lib/wearAwake'") < index.indexOf("import App from './App'"), 'the task is not there before the app is')
  })

  test('wear phone: the switch is on the watch’s page, only where the phone can do it, and says what it costs', () => {
    const row = code(read('mobile/src/components/WearStays.js')).replace(/\s+/g, ' ')
    assert.match(row, /if \(!onWear\(\) \|\| !watchWakes\(\)\) return null/)
    assert.match(row, /onPress=\{\(\) => setWearStays\(!stays\)\}/)
    const settings = read('mobile/src/screens/Settings.js')
    assert.equal((settings.match(/<WearStays \/>/g) || []).length, 1)
    assert.ok(settings.indexOf('<WearStays />') > settings.indexOf('<WatchTunerStays />') && settings.indexOf('<WearStays />') < settings.indexOf('<WatchCheck />'))
    assert.match(code(settings), /useWatchPages\(\)\s+useWearStays\(\)/, 'the help above does not change with the switch')
    const [, , , on, off] = STAYS_WORDS()
    assert.match(on, /battery/)
    assert.match(on, /notification/)
    assert.match(off, /only while Fractal Remote is open/)
  })

  test('wear phone: every word a person reads is a guitarist’s, names a Wear OS watch, and never says this phone', async () => {
    const { bridge, here } = await bridgeOn({ os: 'android' })
    const words = [
      bridge.WEAR_HOW_OPEN,
      bridge.WEAR_HOW_LOCKED,
      ...STAYS_WORDS(),
      bridge.WEAR_HOW_PAGES,
      bridge.WEAR_HOW_PAGES_TEMPO,
      ...Object.entries(here)
        .filter(([k]) => /^WEAR_/.test(k))
        .flatMap(([, v]) => (Array.isArray(v) ? v : [v]))
    ]
    assert.ok(words.length >= 15)
    for (const line of words) {
      assert.equal(typeof line, 'string')
      assert.ok(!/this (phone|device|iPhone)/i.test(line), `“${line}” says this phone`)
      assert.ok(!/Apple Watch|iPhone|Digital Crown|watchOS|Android Wear/.test(line), `“${line}” names the wrong watch`)
      assert.ok(!/\bbeta\b|—/i.test(line), `“${line}” says beta or has a dash a guitarist does not write`)
      assert.ok(!/\b(node|capability|Data Layer|module|API|sync)\b/i.test(line), `“${line}” is a developer’s word`)
    }
    assert.equal(here.WEAR_TITLE, 'Wear OS watch')
    assert.equal(here.WEAR_TIP_TITLE, 'Your Wear OS watch')
    /* The bridge's tips between the Apple Watch's first line and watchWakes promise no hold (test/run.mjs): the Wear words are kept out of that stretch. */
    const src = read('mobile/src/lib/watchBridge.js')
    assert.ok(src.indexOf('export const WEAR_HOW_OPEN') > src.indexOf('export function watchWakes'))
  })

  test('wear phone: the watch’s own Settings rows say "your watch" and "your phone" on Android, and an iPhone’s are word for word as they were', async () => {
    const order = read('mobile/src/components/WatchPageOrder.js')
    const stays = read('mobile/src/components/WatchTunerStays.js')
    const lead = /^export const WATCH_ORDER_LEAD = '([^']+)'$/m.exec(order)?.[1]
    const when = /^export const WATCH_ORDER_WHEN = '([^']+)'$/m.exec(order)?.[1]
    const noteOn = /^export const WATCH_TUNER_NOTE_ON = `([^`]+)`$/m.exec(stays)?.[1]
    assert.ok(lead && when && noteOn, 'the three sentences this test reads have moved')
    assert.match(lead, /your Apple Watch/, 'the Apple Watch’s own sentence no longer names it')
    assert.match(when, /your iPhone/)
    assert.match(noteOn, /your iPhone/)
    for (const os of ['android', 'ios']) {
      const b = await bridgeOn({ os, module: { paired: true }, his: true })
      for (const said of [lead, when, noteOn]) {
        const out = b.here.wearWords(said)
        if (os === 'ios') {
          assert.equal(out, said, 'an iPhone’s sentence about its Apple Watch changed')
        } else {
          assert.ok(!/Apple Watch|iPhone/.test(out), `“${out}” names an Apple Watch or an iPhone on an Android phone`)
          assert.match(out, /your (watch|phone)/)
          assert.equal(out.length < said.length, true, 'nothing was said plainer')
        }
      }
    }
    /* Drawn through it, and nowhere drawn without it. */
    assert.match(code(order), />\{wearWords\(WATCH_ORDER_LEAD\)\}<\/Text>/)
    assert.match(code(order), />\{wearWords\(WATCH_ORDER_WHEN\)\}<\/Text>/)
    assert.match(code(stays), />\{wearWords\(stays \? WATCH_TUNER_NOTE_ON : WATCH_TUNER_NOTE_OFF\)\}<\/Text>/)
    assert.doesNotMatch(code(order), />\{WATCH_ORDER_(LEAD|WHEN)\}</)
    /* No other sentence these two rows draw names an Apple Watch or an iPhone. */
    for (const [file, text] of [['WatchPageOrder', order], ['WatchTunerStays', stays]]) {
      const named = [...code(text).matchAll(/^export const (\w+) = [`'](.*)[`']$/gm)].filter((m) => /Apple Watch|iPhone/.test(m[2])).map((m) => m[1])
      assert.deepEqual(named.sort(), file === 'WatchPageOrder' ? ['WATCH_ORDER_LEAD', 'WATCH_ORDER_WHEN'] : ['WATCH_TUNER_NOTE_ON'], `${file} has another sentence that names an Apple Watch or an iPhone, drawn on Android as it is`)
    }
  })

  test('wear phone: Settings has two Android gates beside the Apple Watch’s two, and one page for both watches', () => {
    const settings = read('mobile/src/screens/Settings.js')
    const flat = code(settings).replace(/\s+/g, ' ')
    assert.equal((settings.match(/Platform\.OS === 'android' && wearOpen\(\)/g) || []).length, 2, 'the Wear OS watch is offered somewhere besides its row and the metronome’s switch, or not at both')
    assert.equal((settings.match(/Platform\.OS === 'ios' && deviceKind\(\) !== 'ipad' && watchSupported\(\)/g) || []).length, 2, 'the Apple Watch’s two gates moved')
    assert.match(flat, /\{Platform\.OS === 'android' && wearOpen\(\) \? \( <SetupRow title=\{WEAR_TITLE\} status=\{watchPaired\(\) \? WEAR_ROW_ON : WEAR_ROW_OFF\} onPress=\{\(\) => setPage\('watch'\)\} \/> \) : null\}/)
    assert.match(flat, /\{Platform\.OS === 'android' && wearOpen\(\) \? \( <> <Section>\{WEAR_TITLE\}<\/Section> <Press label=\{clickSetting\.watch \? 'Tap on the watch: on' : 'Tap on the watch: off'\} tone="live" on=\{clickSetting\.watch\} onPress=\{\(\) => changeClick\(\{ watch: !clickSetting\.watch \}\)\} \/>/, 'the Wear OS watch’s metronome switch is not the same setting as the Apple Watch’s')
    /* One page, so its rows are drawn once (test/watch-pages.mjs counts them), in a Wear OS watch's words on Android. */
    assert.equal((settings.match(/<WatchPageOrder \/>/g) || []).length, 1)
    assert.equal((settings.match(/setPage\('wear'\)|page === 'wear'/g) || []).length, 0, 'a second watch page was made')
    const page = settings.slice(settings.indexOf("{page === 'watch' ? ("), settings.indexOf("{page === 'siri' && siriOpen ? ("))
    for (const bit of ["head(onWear() ? WEAR_TITLE : 'Apple Watch', 'back')", 'WEAR_PAIRED', 'WEAR_NOT_PAIRED', '(onWear() ? WEAR_SETUP : WATCH_SETUP)', '(onWear() ? WEAR_KEEP : WATCH_KEEP)']) assert.ok(page.includes(bit), `the watch page does not have ${bit}`)
  })

  test('wear phone: Play’s one tip is a Wear OS watch’s on Android, by the same turn, and the Apple Watch’s sheet is as it was', () => {
    const stage = read('mobile/src/screens/Stage.js')
    assert.match(stage, /<Sheet open=\{watchTip && !coach && !notesUp\} onClose=\{\(\) => setWatchTip\(false\)\} title="Your Apple Watch" \{\.\.\.\(onWear\(\) \? \{ title: WEAR_TIP_TITLE \} : null\)\} note="Fractal Remote is on your watch">/)
    assert.equal((stage.match(/title="Your Apple Watch"/g) || []).length, 1, 'a second watch tip was drawn')
    assert.match(stage, /import \{ WEAR_TIP_TITLE, onWear \} from '\.\.\/lib\/wearHere'/)
  })

  test('wear phone: the bridge’s one guard comes before anything else on Play, and the Apple Watch’s order after it is as it was', () => {
    const bridge = code(read('mobile/src/lib/watchBridge.js')).replace(/\s+/g, ' ')
    assert.match(bridge, /useEffect\(\(\) => \{ if \(wearShut\(\)\) return undefined const watch = link\(\) if \(!watch\) return undefined if \(!awake\) return undefined/)
    assert.equal((bridge.match(/wearShut\(\)/g) || []).length, 4, 'the Wear OS switch is asked somewhere besides the bridge’s guard, watchPaired, the watch’s check and the asking to be kept going')
    assert.match(bridge, /export function startWatchCheck\(onHeard\) \{ const watch = link\(\) if \(!watch \|\| wearShut\(\) \|\| checking\) return null/)
    assert.match(bridge, /export function watchPaired\(\) \{ if \(wearShut\(\)\) return false try/)
    assert.match(bridge, /export const wearOpen = \(\) => wearAllowed\(\) && watchSupported\(\)/)
  })

  test('wear phone: the fingerprint’s wear line is a hash of wear/, "none" without it, and never moves the check', () => {
    const dir = mkdtempSync(join(tmpdir(), 'wear-hash-'))
    try {
      const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' })
      git('init', '-q')
      writeFileSync(join(dir, 'README.md'), 'x')
      assert.equal(wearHashIn(dir), 'none', 'a checkout with no wear/ is said to have a watch app')
      mkdirSync(join(dir, 'wear/app'), { recursive: true })
      writeFileSync(join(dir, 'wear/app/Model.kt'), 'class A')
      const one = wearHashIn(dir)
      assert.match(one, /^[0-9a-f]{40}$/)
      assert.equal(wearHashIn(dir), one, 'the same wear/ hashed twice is not the same')
      writeFileSync(join(dir, 'wear/app/Model.kt'), 'class B')
      assert.notEqual(wearHashIn(dir), one, 'a change under wear/ does not move its line')
      writeFileSync(join(dir, 'wear/app/Model.kt'), 'class A')
      writeFileSync(join(dir, 'outside.kt'), 'class C')
      assert.equal(wearHashIn(dir), one, 'a file outside wear/ moved its line')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
    const script = code(read('scripts/fingerprint.mjs'))
    assert.match(script, /const moved = \['android', 'ios', 'watch'\]\.filter/, 'the Wear OS app was counted as a phone build')
    assert.ok(!/now = \{[^}]*wear/.test(script), 'the wear hash is written into mobile/fingerprint.json')
    /* Said before anything can stop the run, and never itself a reason to stop. */
    const said = script.indexOf("console.log(`${'wear'.padEnd(8)}")
    assert.ok(said > 0 && said < script.indexOf('if (write)'), 'the wear line is not said on every run')
    assert.ok(!/wear[^\n]*process\.exit\(1\)|process\.exit\(1\)[^\n]*wear/.test(script))
  })
}
