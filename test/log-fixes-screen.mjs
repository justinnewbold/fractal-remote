/**
 * THREE SMALL FIXES FROM HIS LOG OF 9 DECEMBER 2026 (an AM4 over Bluetooth
 * and through two Raspberry Pis, his iPhone Duo).
 *
 * B1. The iPhone Duo opened and held upright (window 669×951) was taken at
 *     every launch for "a phone on its side, too narrow to split", because
 *     components/PhoneTurns judged a tablet, and a phone on its side, from
 *     React Native's 'screen', which on the Duo opened is not the window.
 *     Here the real component is run against stand-ins for React and React
 *     Native, with the Duo's numbers and a real small phone's.
 *
 * B2. "[update] WIDI Jack Bluetooth says nothing about its update" was
 *     written on every Bluetooth connection: the link's name there is the
 *     adapter's. And "raspberry pi 3 says nothing about its update" for the
 *     moment after a pick, before that computer's document was read. Here
 *     lib/hostUpdateHere runs as it is, beside stand-ins.
 *
 * B3. The top bar's speaker, the unit pill, Refresh names and the pull down
 *     on Play wrote no tap line, so a log could not show them. Each goes
 *     through lib/tapped `fire` now, as every Press does.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
const flat = (src) => code(src).replace(/\s+/g, ' ')

async function loadAs(src, name, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'log-fixes-'))
  try {
    for (const [f, text] of Object.entries(extra)) writeFileSync(join(dir, f), text)
    const file = join(dir, `${name}.mjs`)
    writeFileSync(file, src)
    return await import(pathToFileURL(file).href)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/* ------------------------------------------------------------------ B1 */

/**
 * components/PhoneTurns run once (a launch): `screen` is what React Native's
 * Dimensions 'screen' says, `win` the window, `frame` App's frame. Answers
 * what the phone was asked and what was said to the log.
 */
async function turnsAt({ screen, win, frame, os = 'ios', pad = false, allowed = true, insets = { top: 0, bottom: 0, left: 0, right: 0 } }) {
  const rules = await loadAs(read('mobile/src/lib/phoneTurns.js'), `phoneTurns${Math.random().toString(36).slice(2)}`)
  const src = read('mobile/src/components/PhoneTurns.js')
  const imports = src.match(/^import [^\n]+$/gm)
  assert.deepEqual(
    imports,
    [
      "import { useEffect, useRef, useState } from 'react'",
      "import { AppState, Dimensions, Platform, useWindowDimensions } from 'react-native'",
      "import { useSafeAreaInsets } from 'react-native-safe-area-context'",
      "import { RELEASE, TURNS, UPRIGHT, fitsSideways, isTablet, sidewaysAcross, tooNarrow, turnStep, turnsWanted } from '../lib/phoneTurns'",
      "import { askTurn, sayTurn } from '../lib/turnScreen'"
    ],
    'components/PhoneTurns imports something else; hand it in here'
  )
  const said = []
  const asked = []
  const effects = []
  const refs = []
  let r = 0
  globalThis.__pt = {
    ...rules,
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useRef: (v) => (refs[r] ??= { current: v }, refs[r++]),
    useEffect: (fn) => effects.push(fn),
    AppState: { addEventListener: () => ({ remove() {} }) },
    Dimensions: { get: () => screen, addEventListener: () => ({ remove() {} }) },
    Platform: { OS: os, isPad: pad },
    useWindowDimensions: () => win,
    useSafeAreaInsets: () => insets,
    askTurn: (step) => (asked.push(step), Promise.resolve(true)),
    sayTurn: (line) => said.push(line)
  }
  const stood = `const { useEffect, useRef, useState, AppState, Dimensions, Platform, useWindowDimensions, useSafeAreaInsets, RELEASE, TURNS, UPRIGHT, fitsSideways, isTablet, sidewaysAcross, tooNarrow, turnStep, turnsWanted, askTurn, sayTurn } = globalThis.__pt\n${src.replace(/^import [^\n]+$/gm, '')}`
  const { PhoneTurns } = await loadAs(stood, `PhoneTurns${Math.random().toString(36).slice(2)}`)
  PhoneTurns({ allowed, inApp: true, onPlay: false, frame })
  for (const fn of effects) fn()
  await Promise.resolve()
  return { said, asked }
}

const NARROW = /too narrow to split/

export function run(test) {
  test('log fixes (B1): the iPhone Duo opened and upright is never taken for a small phone on its side', async () => {
    /* His log: "window 669×951", and the screen React Native reports is not the window (the reader's best fit is the cover screen, 466×678). */
    for (const screen of [{ width: 466, height: 678 }, { width: 678, height: 466 }, { width: 669, height: 700 }]) {
      const duo = await turnsAt({ screen, win: { width: 669, height: 951 }, frame: { width: 669, height: 860 } })
      assert.deepEqual(duo.said.filter((l) => NARROW.test(l)), [], `the Duo opened upright (screen ${screen.width}×${screen.height}) is said to be a phone on its side, too narrow`)
      /* A window a tablet's size is a tablet's: nothing is asked of it (as a fold opened). */
      assert.deepEqual(duo.asked, [], `the Duo opened (screen ${screen.width}×${screen.height}) is asked to be held upright`)
    }
    /* And by itself, under the tablet line: a window taller than it is wide is never a phone on its side, whatever 'screen' says and however wide App's frame. */
    const tall = await turnsAt({ screen: { width: 466, height: 640 }, win: { width: 560, height: 900 }, frame: { width: 560, height: 800 } })
    assert.deepEqual(tall.said.filter((l) => NARROW.test(l)), [], 'a window taller than wide is judged a phone on its side')
    /* Opened and turned on its side: the window is 951×669, a tablet's window, and nothing is judged too narrow either. */
    const side = await turnsAt({ screen: { width: 678, height: 466 }, win: { width: 951, height: 669 }, frame: { width: 669, height: 600 } })
    assert.deepEqual(side.said.filter((l) => NARROW.test(l)), [])
    assert.deepEqual(side.asked, [])
  })

  test('log fixes (B1): a real small phone on its side is still judged too narrow, and the rest is as it was', async () => {
    /* The smallest iPhone held on its side: 568×320. Narrow, said once, held upright. (A mini and an SE turn since 22 December 2026.) */
    const mini = await turnsAt({ screen: { width: 568, height: 320 }, win: { width: 568, height: 320 }, frame: { width: 568, height: 250 } })
    assert.equal(mini.said.filter((l) => NARROW.test(l)).length, 1, 'a small phone on its side is no longer judged too narrow')
    assert.deepEqual(mini.asked, ['upright'])
    /* An Android phone on its side, the same. */
    const droid = await turnsAt({ os: 'android', screen: { width: 640, height: 360 }, win: { width: 640, height: 360 }, frame: { width: 568, height: 252 } })
    assert.equal(droid.said.filter((l) => NARROW.test(l)).length, 1)
    /* The Duo closed (466×678, window the same) upright: a phone, asked upright, nothing judged. */
    const closed = await turnsAt({ screen: { width: 466, height: 678 }, win: { width: 466, height: 678 }, frame: { width: 466, height: 600 } })
    assert.deepEqual(closed.said.filter((l) => NARROW.test(l)), [])
    assert.deepEqual(closed.asked, ['upright'])
    /* An iPad and an Android tablet: nothing asked, as ever. */
    assert.deepEqual((await turnsAt({ pad: true, screen: { width: 744, height: 1133 }, win: { width: 744, height: 1133 }, frame: { width: 744, height: 1000 } })).asked, [])
    assert.deepEqual((await turnsAt({ os: 'android', screen: { width: 800, height: 1280 }, win: { width: 800, height: 1280 }, frame: { width: 800, height: 1200 } })).asked, [])
    /* A big phone on its side that fits: asked to turn, nothing judged narrow. */
    const max = await turnsAt({ screen: { width: 440, height: 956 }, win: { width: 440, height: 956 }, frame: { width: 440, height: 860 }, insets: { top: 62, bottom: 34, left: 0, right: 0 } })
    assert.deepEqual(max.said.filter((l) => NARROW.test(l)), [])
  })

  /* ---------------------------------------------------------------- B2 */

  test('log fixes (B2): over Bluetooth nothing is logged about a computer’s update, and a computer just picked waits for its version', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'log-fixes-update-'))
    try {
      const files = {
        'bench.mjs': "export const bench = { via: 'computer', state: { link: 'off', macName: null, hostVersion: null, hostOs: null, hostUpdate: null }, logged: [] }\n",
        'react.mjs': 'export const useEffect = () => {}\nexport const useState = (v) => [v, () => {}]\nexport const useSyncExternalStore = (sub, get) => get()\n',
        'bluetooth.mjs': 'export const bluetoothAdmin = () => true\nexport const useBluetoothAdmin = () => true\nexport const subscribeBluetooth = () => () => {}\n',
        'debugLog.mjs': "import { bench } from './bench.mjs'\nexport const logDebug = (tag, line) => bench.logged.push(`${tag} ${line}`)\n",
        'features.mjs': 'export const COMPUTER_UPDATE_FOR_EVERYONE = true\n',
        'link.mjs': `import { bench } from './bench.mjs'
          const seers = new Set()
          export const linkState = () => bench.state
          export const subscribeLink = (fn) => (seers.add(fn), () => seers.delete(fn))
          export const linkVia = () => bench.via
          export const readHostAgain = async () => undefined
          export function setLink(patch) { bench.state = { ...bench.state, ...patch }; for (const fn of [...seers]) fn(bench.state) }
        `,
        'relay.mjs': 'export const keptAccount = async () => null\nexport const remoteHosts = () => []\nexport const remoteRollCall = () => ({ answers: [], read: async (a) => a })\nexport const remoteUserId = () => null\nexport const sendingHere = () => ({ out: 0, at: 0 })\nexport const remoteRequest = async () => { throw new Error("no") }\n'
      }
      let rules = read('mobile/src/lib/hostUpdate.js').replace("from './versions.js'", `from '${new URL('../mobile/src/lib/versions.js', import.meta.url).href}'`)
      files['hostUpdate.mjs'] = rules
      let src = read('mobile/src/lib/hostUpdateHere.js')
      for (const m of ['react', './bluetooth', './debugLog', './features', './hostUpdate', './link', './relay']) {
        const from = `from '${m}'`
        assert.ok(src.includes(from), `hostUpdateHere.js no longer imports ${m}; the bench needs telling`)
        src = src.replace(from, `from './${m.replace('./', '')}.mjs'`)
      }
      files['hostUpdateHere.mjs'] = src
      for (const [f, text] of Object.entries(files)) writeFileSync(join(dir, f), text)
      const at = (f) => pathToFileURL(join(dir, f)).href
      await import(at('hostUpdateHere.mjs'))
      const link = await import(at('link.mjs'))
      const { bench } = await import(at('bench.mjs'))
      const updates = () => bench.logged.filter((l) => l.startsWith('update '))

      /* Over Bluetooth the link's name is the adapter's: nothing about an update. */
      bench.via = 'bluetooth'
      link.setLink({ link: 'connected', macName: 'WIDI Jack Bluetooth', hostVersion: null, hostUpdate: null })
      link.setLink({ link: 'connected', macName: 'WIDI Jack Bluetooth', hostVersion: '2.7.8', hostUpdate: null })
      assert.deepEqual(updates(), [], 'an adapter is said to say nothing about its update')

      /* Through a computer just picked: its note is cleared with its version, so nothing is said until the version is read. */
      bench.via = 'computer'
      link.setLink({ link: 'connected', macName: 'raspberry pi 3', hostVersion: null, hostUpdate: null })
      assert.deepEqual(updates(), [], 'a computer just picked is said to say nothing, before its own document is read')
      link.setLink({ hostVersion: '2.7.2', hostUpdate: { kind: 'ready', version: '2.7.3', goesIn: 'idle', canNow: true } })
      assert.equal(updates().length, 1, 'a computer’s update is no longer logged at all')
      assert.match(updates()[0], /^update raspberry pi 3 says its update: ready 2\.7\.3/)

      /* A computer read whole that says nothing is still said so (an older computer app). */
      link.setLink({ macName: 'MacBook', hostVersion: '1.90.0', hostUpdate: null })
      assert.equal(updates().at(-1), 'update MacBook says nothing about its update')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  test('log fixes (B2): noteNameToLog, the rule by itself', async () => {
    const h = await import('../mobile/src/lib/hostUpdate.js')
    assert.equal(h.noteNameToLog({ link: 'connected', via: 'computer', name: 'pi', version: '2.7.2' }), 'pi')
    assert.equal(h.noteNameToLog({ link: 'connected', via: 'bluetooth', name: 'WIDI Jack Bluetooth', version: '2.7.2' }), null)
    assert.equal(h.noteNameToLog({ link: 'connected', via: 'demo', name: 'pi', version: '2.7.2' }), null)
    assert.equal(h.noteNameToLog({ link: 'connected', via: 'computer', name: 'pi', version: null }), null)
    assert.equal(h.noteNameToLog({ link: 'joining', via: 'computer', name: 'pi', version: '2.7.2' }), null)
    assert.equal(h.noteNameToLog({ link: 'connected', via: 'computer', name: null, version: '2.7.2' }), null)
    assert.equal(h.noteNameToLog(), null)
  })

  /* ---------------------------------------------------------------- B3 */

  test('log fixes (B3): the speaker, the unit pill, Refresh names and the pull down on Play write a tap line', async () => {
    const bar = flat(read('mobile/src/components/TopBar.js'))
    assert.match(read('mobile/src/components/TopBar.js'), /^import \{ fire \} from '\.\.\/lib\/tapped'$/m)
    assert.match(bar, /accessibilityLabel="Volume" hitSlop=\{10\} onPress=\{\(\) => fire\('press Volume', \(\) => setVolume\(true\)\)\}/, 'the speaker writes no tap line')
    assert.match(bar, /onPress=\{\(\) => fire\(`press the unit \(\$\{\[pill\.status, pill\.unit, pill\.where\]\.filter\(Boolean\)\.join\(', '\)\}\)`, \(\) => \{ tick\(\) if \(bluetooth\) \{ setSaying\(\(open\) => !open\) return \}/, 'the unit pill writes no tap line')
    const stage = read('mobile/src/screens/Stage.js')
    assert.match(stage, /^import \{ fire \} from '\.\.\/lib\/tapped'$/m)
    const st = flat(stage)
    assert.match(st, /<RefreshControl refreshing=\{refreshing\} onRefresh=\{\(\) => fire\('pull down on Play', \(\) => reload\(\)\)\}/, 'the pull down on Play writes no tap line')
    const names = st.slice(st.indexOf('function RefreshNames()'), st.indexOf('function Label('))
    assert.match(names, /<Pressable onPress=\{\(\) => fire\(`press \$\{REFRESH_NAMES\.idle\}`, press\)\}/, 'Refresh names writes no tap line')
    assert.ok(!/onPress=\{press\}/.test(names))

    /* And `fire` itself writes "press …" through the log's tap line, with the work run: the same line every Press writes. */
    const lines = []
    globalThis.__tap = { logTap: (what) => (lines.push(what), () => {}) }
    const t = await loadAs("const { logTap } = globalThis.__tap\nconst countUse = () => {}\n" + read('mobile/src/lib/tapped.js').replace(/^import [^\n]+$/gm, ''), 'tapped')
    let ran = 0
    await t.fire('press Volume', () => ran++)
    assert.deepEqual(lines, ['press Volume'])
    assert.equal(ran, 1)
  })
}
