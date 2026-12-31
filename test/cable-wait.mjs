/**
 * A UNIT ON A USB CABLE, WITH NO COMPUTER ANSWERING (a customer, 31 December
 * 2026: an AM4 straight into an Android tablet; it worked, and hours later
 * the app sat on "Finding your computer…"). His log had four launches and
 * never "USB cable seen": the tablet listed nothing, and no screen said so.
 * And with the AM4 listed, the card that offers it is Play's, which is not up
 * while the waiting screen is.
 *
 * lib/cablePlugIn runs here as it is, beside a stood-in lib/bluetooth, and so
 * does the waiting screen's component, over several draws.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const flat = (p) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ')

const AM4 = { id: 'usb:2466:0015', name: 'AM4', transport: 'usb' }
const KEYS = { id: 'usb:0499:1000', name: 'USB MIDI Keyboard', transport: 'usb' }

/* lib/cablePlugIn as it is, with a clock this test turns and lib/bluetooth stood in. */
async function bench() {
  const dir = mkdtempSync(join(tmpdir(), 'cable-wait-'))
  const real = (f) => new URL(`../mobile/src/lib/${f}`, import.meta.url).href
  let lib = read('mobile/src/lib/cablePlugIn.js')
  for (const [from, to] of [
    ["from 'react'", "from './react.js'"],
    ["from './bleWire'", `from '${real('bleWire.js')}'`],
    ["from './bleAdapters'", `from '${real('bleAdapters.js')}'`],
    ["from './bluetooth'", "from './bluetooth.js'"],
    ["from './debugLog'", "from './debugLog.js'"],
    ["from './cableWords'", `from '${real('cableWords.js')}'`]
  ]) {
    assert.ok(lib.includes(from), `lib/cablePlugIn no longer imports ${from}: the bench needs telling`)
    lib = lib.replace(from, to)
  }
  lib = "import { clock } from './bluetooth.js'\n" + lib.replace(/\bsetTimeout\(/g, 'clock.setTimeout(').replace(/\bclearTimeout\(/g, 'clock.clearTimeout(')
  const files = {
    'package.json': '{ "type": "module" }',
    'cablePlugIn.js': lib,
    'react.js': 'export const useSyncExternalStore = (subscribe, get) => get()\n',
    'debugLog.js': 'export const lines = []\nexport const logDebug = (...parts) => { lines.push(parts.join(" ")) }\n',
    'bluetooth.js': [
      'export const clock = { now: 0, timers: [], setTimeout(fn, ms) { const t = { fn, at: clock.now + ms }; clock.timers.push(t); return t }, clearTimeout(t) { clock.timers = clock.timers.filter((x) => x !== t) }, run(ms) { clock.now += ms; for (const t of clock.timers.filter((x) => x.at <= clock.now)) { clock.timers = clock.timers.filter((x) => x !== t); t.fn() } } }',
      "export const st = { list: [], settings: { on: false, unit: null, adapter: null }, phase: 'off', taken: [], takes: true }",
      'const heard = new Set()',
      'const subs = new Set()',
      'const ring = () => { for (const f of [...subs]) f() }',
      'export const adapterDevices = () => st.list',
      'export const adapterName = (a) => (a && a.name) || null',
      'export const bluetoothPhase = () => st.phase',
      'export const bluetoothSettings = () => st.settings',
      'export const cableLetGo = () => false',
      'export const cablesHere = () => true',
      'export const onAdapter = (event, fn) => { heard.add(fn); return () => heard.delete(fn) }',
      'export const subscribeBluetooth = (fn) => { subs.add(fn); return () => subs.delete(fn) }',
      "export const takeCable = (dev, unit) => { st.taken.push([dev.id, unit]); if (!st.takes) return false; st.settings = { ...st.settings, on: true, unit, adapter: dev }; st.phase = 'connecting'; ring(); return true }",
      "export const leaveCable = () => { st.settings = { ...st.settings, on: false }; st.phase = 'off'; ring(); return { to: 'computer', name: null } }",
      'export const unitName = (k) => String(k).toUpperCase()',
      'export const unitOfferedNow = () => true',
      'export const plug = (list) => { st.list = list; for (const f of [...heard]) f({ devices: list }) }',
      'export const move = (patch) => { Object.assign(st, patch); ring() }'
    ].join('\n')
  }
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text)
  const at = (f) => pathToFileURL(join(dir, f)).href
  const W = await import(at('cablePlugIn.js'))
  const B = await import(at('bluetooth.js'))
  const log = (await import(at('debugLog.js'))).lines
  return { W, B, log, done: () => rmSync(dir, { recursive: true, force: true }) }
}

export function run(test) {
  test('no computer answering: a unit on the cable has its button at once and is used once the computer has had its time; one not seen is said, never to an FM3', async () => {
    const { cableWait, CABLE_ALONE_MS } = await import('../mobile/src/lib/cableWait.js')
    assert.ok(CABLE_ALONE_MS >= 4000 && CABLE_ALONE_MS <= 8000, 'a computer has no time to answer, or a player with none waits too long')
    const offer = { mode: 'computer', name: 'AM4', cable: AM4, unit: 'am4' }
    const nothing = { button: false, take: false, say: null }
    assert.deepEqual(cableWait({ offer, seen: true }), { button: true, take: false, say: null })
    assert.deepEqual(cableWait({ offer, seen: true, waited: true }), { button: true, take: true, say: null })
    /* The offer made over a Bluetooth adapter is Play's card alone. */
    assert.deepEqual(cableWait({ offer: { ...offer, mode: 'adapter' }, seen: true, waited: true }), nothing)
    /* None seen: nothing in the computer's time, then said; more where the cable was the way last time. */
    assert.deepEqual(cableWait({ seen: false }), nothing)
    assert.equal(cableWait({ seen: false, waited: true }).say, 'ask')
    assert.equal(cableWait({ seen: false, waited: true, unit: 'am4' }).say, 'ask')
    assert.equal(cableWait({ seen: false, waited: true, kept: true, unit: 'am4' }).say, 'kept')
    /* Seen and not on offer (Not now, a keyboard), or not watched for at all: nothing is said. */
    assert.deepEqual(cableWait({ seen: true, waited: true, kept: true }), nothing)
    assert.deepEqual(cableWait({ seen: null, waited: true, kept: true }), nothing)
    /* An FM3's own USB port never lists. A cable that was its way last time is a USB MIDI one, and is said. */
    assert.deepEqual(cableWait({ seen: false, waited: true, unit: 'fm3' }), nothing)
    assert.equal(cableWait({ seen: false, waited: true, kept: true, unit: 'fm3' }).say, 'kept')
    assert.deepEqual(cableWait(), nothing)
  })

  test('the cable watch says whether this device lists a unit at all, once in the log, and the waiting screen takes the cable on offer by itself', async () => {
    const { W, B, log, done } = await bench()
    try {
      const seen = () => W.useCableSeen()
      const card = () => W.useCablePlugIn()
      assert.equal(seen(), null, 'something is said before anything is watched')
      W.watchCables(true)
      assert.equal(seen(), false)
      /* Not at once: an iPhone's list is empty until its MIDI is made. */
      assert.deepEqual(log, [])
      B.clock.run(W.NONE_SEEN_SAY_MS)
      assert.deepEqual(log, ['ble no unit seen on a USB cable this device lists none'])
      assert.equal(W.takeCableAlone(), false, 'something is taken with nothing on offer')

      /* A keyboard: seen, and never taken. */
      B.plug([KEYS])
      assert.equal(seen(), true)
      assert.equal(W.takeCableAlone(), false)
      assert.deepEqual(B.st.taken, [])
      B.plug([])
      assert.equal(seen(), false)
      assert.equal(log.at(-1), 'ble USB cable gone: this device lists none now')

      /* The AM4: on offer, and taken without a tap, said on Play once it is up. */
      B.plug([AM4])
      assert.equal(card().offer?.unit, 'am4')
      assert.deepEqual(B.st.taken, [], 'the watch itself took it over a computer')
      assert.equal(W.takeCableAlone(), true)
      assert.deepEqual(B.st.taken, [[AM4.id, 'am4']])
      assert.equal(card().offer, null)
      assert.ok(card().switched, 'the switch is not said')
      assert.equal(log.at(-1), 'ble no computer answered, so the USB cable is used: AM4, for the AM4')
      W.doneSwitched()

      /* Back to the computer by hand, with it still in: not on offer, so never taken again until it is plugged in again. */
      B.move({ settings: { ...B.st.settings, on: false }, phase: 'off' })
      assert.equal(card().offer, null)
      assert.equal(W.takeCableAlone(), false, 'taken off the computer they had just chosen')
      assert.equal(B.st.taken.length, 1)
      B.plug([])
      B.plug([AM4])
      W.notNowCable()
      assert.equal(W.takeCableAlone(), false, 'Not now was not a no')

      /* Over a Bluetooth adapter the waiting screen's way takes nothing: that offer is Play's to ask. */
      B.plug([])
      B.move({ settings: { on: true, unit: 'fm9', adapter: { id: 'AA:BB', name: 'WIDI Master' } }, phase: 'connected' })
      B.plug([AM4])
      assert.equal(card().offer?.mode, 'adapter')
      assert.equal(W.takeCableAlone(), false)
      assert.equal(B.st.taken.length, 1)
      assert.ok(card().offer, 'the offer over an adapter was dropped')

      /* One that would not be taken: said in the log, and Play says nothing. */
      B.plug([])
      B.move({ settings: { on: false, unit: 'am4', adapter: null }, phase: 'off', takes: false })
      B.plug([AM4])
      assert.equal(W.takeCableAlone(), false)
      assert.equal(card().switched, null)
      assert.match(log.at(-1), /^ble no computer answered, and AM4 could not be used$/)

      /* Stopped: nothing known, and no clock left running. */
      W.watchCables(false)
      assert.equal(seen(), null)
      assert.deepEqual(B.clock.timers, [])
      W.watchCables(true)
      W.watchCables(false)
      assert.deepEqual(B.clock.timers, [], 'the log’s clock is left running')
      const lines = log.length
      B.clock.run(W.NONE_SEEN_SAY_MS * 2)
      assert.equal(log.length, lines, 'a watch that has stopped still writes')
    } finally {
      done()
    }
  })

  test('the waiting screen’s cable, run: the button from the first draw, taken when its time is up, and nothing seen said with the steps one tap away', async () => {
    const { transformSync } = await import('esbuild')
    const calls = []
    const cable = { offer: null, seen: null, kept: false, unit: null, os: 'android' }
    /* React, as much as this file uses: state and effects by order, over the draws of one component. */
    let cells = []
    let i = 0
    let queued = []
    const timers = []
    const same = (a, b) => a && b && a.length === b.length && a.every((x, k) => Object.is(x, b[k]))
    const React = {
      createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
      useState: (first) => {
        const at = i++
        if (!(at in cells)) cells[at] = first
        return [cells[at], (v) => { cells[at] = typeof v === 'function' ? v(cells[at]) : v }]
      },
      useEffect: (fn, deps) => {
        const at = i++
        if (cells[at] && same(cells[at], deps)) return
        cells[at] = deps
        queued.push(fn)
      }
    }
    const words = await import('../mobile/src/lib/cableWords.js')
    const wait = await import('../mobile/src/lib/cableWait.js')
    const mods = {
      react: React,
      'react-native': { Platform: { get OS() { return cable.os } }, Text: 'Text', View: 'View' },
      '../lib/theme': { color: {}, font: {}, space: {} },
      '../lib/bluetooth': { unitName: (k) => String(k).toUpperCase(), useBluetoothUnit: () => cable.unit, useCableNow: () => cable.kept },
      '../lib/cablePlugIn': { acceptCable: () => calls.push('tap'), takeCableAlone: () => calls.push('alone'), useCablePlugIn: () => ({ offer: cable.offer, switched: null }), useCableSeen: () => cable.seen },
      '../lib/cableWait': wait,
      '../lib/cableWords': words,
      '../lib/device-word': { deviceNoun: () => 'tablet' },
      './Note': 'Note',
      './Press': 'Press'
    }
    const js = transformSync(read('mobile/src/components/CableWaiting.js'), { loader: 'jsx', format: 'cjs', jsx: 'transform' }).code
    const mod = { exports: {} }
    new Function('require', 'module', 'exports', 'React', 'setTimeout', 'clearTimeout', js)(
      (name) => {
        assert.ok(name in mods, `CableWaiting imports ${name}: the bench needs telling`)
        return mods[name]
      },
      mod,
      mod.exports,
      React,
      (fn, ms) => timers.push({ fn, ms }),
      () => {}
    )
    const { CableOffered, CableUnseen, CableHelp } = mod.exports
    const fresh = () => { cells = []; timers.length = 0; calls.length = 0 }
    const draw = (C, props = {}) => {
      i = 0
      queued = []
      const out = C(props)
      for (const fn of queued) fn()
      return out
    }
    const texts = (node) => (node == null || typeof node === 'boolean' ? [] : typeof node !== 'object' ? [String(node)] : Array.isArray(node) ? node.flatMap(texts) : [node.props?.label, node.props?.sub, ...texts(node.props?.children)].filter(Boolean))
    const find = (node, type) => (node && typeof node === 'object' ? (Array.isArray(node) ? node.flatMap((n) => find(n, type)) : [...(node.type === type ? [node] : []), ...find(node.props?.children, type)]) : [])

    /* The AM4 is there: its button on the first draw, a tap uses it, and its time up uses it with no tap. */
    fresh()
    cable.offer = { mode: 'computer', name: 'AM4' }
    cable.seen = true
    const first = draw(CableOffered)
    assert.deepEqual(texts(first), ['Use USB cable', 'AM4 is plugged into this tablet'])
    first.props.onPress()
    assert.deepEqual(calls, ['tap'])
    assert.equal(timers.length, 1)
    assert.equal(timers[0].ms, wait.CABLE_ALONE_MS)
    draw(CableOffered)
    assert.deepEqual(calls, ['tap'], 'taken before the computer had its time')
    timers[0].fn()
    draw(CableOffered)
    draw(CableOffered)
    assert.deepEqual(calls, ['tap', 'alone'], 'not taken once, and once only, when its time was up')
    /* Plugged in after the computer's time: taken there and then. */
    fresh()
    cable.offer = null
    assert.equal(draw(CableOffered), null)
    timers[0].fn()
    draw(CableOffered)
    assert.deepEqual(calls, [])
    cable.offer = { mode: 'computer', name: 'AM4' }
    draw(CableOffered)
    assert.deepEqual(calls, ['alone'])

    /* None seen, and none ever used: a small line, once the time is up, with the steps behind it. */
    fresh()
    cable.offer = null
    cable.seen = false
    assert.equal(draw(CableUnseen), null, 'said before the computer had its time')
    timers[0].fn()
    const ask = draw(CableUnseen)
    assert.equal(ask.type, CableHelp)
    assert.equal(ask.props.kept, false)
    fresh()
    let help = draw(CableHelp, ask.props)
    assert.deepEqual(texts(help), ['Using a USB cable?', 'This tablet doesn’t see a unit on one.'])
    find(help, 'Press')[0].props.onPress()
    help = draw(CableHelp, ask.props)
    const said = texts(help).join('\n')
    assert.match(said, /unplug the USB cable and plug it back in/)
    assert.match(said, /Restart this tablet with the cable unplugged/)
    assert.match(said, /“USB controlled by” has to be this tablet/)
    /* The Android step is Android's alone. */
    cable.os = 'ios'
    assert.ok(!/USB controlled by/.test(texts(draw(CableHelp, ask.props)).join('\n')))
    cable.os = 'android'

    /* The way used last time: named, and what to do said without a tap. */
    fresh()
    cable.kept = true
    cable.unit = 'am4'
    draw(CableUnseen)
    timers[0].fn()
    const kept = draw(CableUnseen)
    fresh()
    help = draw(CableHelp, kept.props)
    assert.deepEqual(texts(help), ['This tablet doesn’t see your AM4 on the USB cable. Unplug the cable, plug it back in, and it connects by itself.', 'Still nothing?'])
  })

  test('App draws the cable on the waiting screen, over Bluetooth’s button and behind the same gate, and never while a computer has answered', () => {
    const app = flat('mobile/App.js')
    const waking = app.slice(app.indexOf('function Waking('))
    assert.match(waking, /\{!bluetooth && onBluetooth && link\.link !== 'connected' \? <CableOffered \/> : null\} \{!bluetooth && onBluetooth && link\.link !== 'connected' \? \( <Press label="Connect over Bluetooth"/)
    assert.match(waking, /\{said\}<\/Text> \{!bluetooth && onBluetooth && link\.link !== 'connected' \? <CableUnseen \/> : null\}/)
  })
}
