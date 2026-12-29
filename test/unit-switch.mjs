/**
 * SWITCH UNIT IN ONE TAP, WHILE BLUETOOTH IS ON (mobile/src/lib/unitSwitch.js,
 * lib/bluetooth switchUnitNow, and the row on screens/Bluetooth.js).
 *
 * "Users need to be able to switch almost immediately from Bluetooth device
 * to a new Bluetooth device" (Justin, 19 November 2026, reports bf90bfd6 and
 * d9a2f5fe).
 *
 * What these hold: Bluetooth stops before the unit changes, every time; it
 * comes back on by itself only through the tapped unit's OWN adapter, and
 * only where that is another adapter, a Bluetooth one, and connected now;
 * and the row is drawn on the page that is up while Bluetooth is on.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const code = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
const flat = (s) => code(s).replace(/\s+/g, ' ')

export function run(test) {
  /*
   * HOW TO CLOSE THE APP, SAID FOR THE DEVICE IN HAND. "We need to make it
   * clear how to do that on both Android and iPhone ... it might be
   * different per device" (Justin, 19 November 2026).
   */
  test('wherever the Bluetooth page says to close the app, it says how, for this kind of device and no other', async () => {
    const { howToClose } = await import('../mobile/src/lib/closeApp.js')
    const ios = howToClose('ios')
    const android = howToClose('android')
    assert.match(ios, /swipe up from the bottom edge of the screen and stop halfway/)
    assert.match(ios, /swipe Fractal Remote up off the screen/)
    assert.match(ios, /Home button/)
    assert.match(android, /swipe up from the bottom of the screen and hold, or tap the square or three-lines button/)
    assert.match(android, /swipe Fractal Remote off the screen/)
    /* Neither names the other's phones, nor the device in hand by a fixed word; and each fits under a button. */
    for (const words of [ios, android]) {
      assert.doesNotMatch(words, /Android|iPhone|iPad|this phone/)
      assert.ok(words.length <= 240, `${words.length} characters`)
    }
    assert.equal(howToClose('web'), android, 'anything that is not an iPhone gets no steps')
    const page = flat(read('mobile/src/screens/Bluetooth.js'))
    assert.equal(page.split('<Hint>{howToClose(Platform.OS)}</Hint>').length - 1, 3, 'a place that says close the app does not say how')
    /* Under the page's own close-and-reopen hint, on the reset card's step, and under the note for an adapter the app cannot see. */
    assert.ok(page.includes("<Hint>{cable ? CABLE_CLOSE_AND_REOPEN : CLOSE_AND_REOPEN}</Hint> : null} {!fixing && (b.phase === 'connecting' || (quiet && !footswitch)) ? <Hint>{howToClose(Platform.OS)}</Hint> : null}"))
    assert.ok(page.includes("{step.key === 'reopen' ? <Hint>{howToClose(Platform.OS)}</Hint> : null}"))
    assert.ok(page.includes('<Note tone="warn">{SEEN_NOT_HERE}</Note> : null} {!b.on && missed && !b.adapter && !b.trouble && !b.said && ios && misses >= SEEN_NOT_HERE_AFTER ? <Hint>{howToClose(Platform.OS)}</Hint> : null}'))
  })

  /*
   * AN ADAPTER CONNECTED THAT THE APP CANNOT SEE. His third report of 19
   * November 2026: the FM3's WIDI Uhost connected to the iPhone, six trips
   * through Apple's screen with the app listing only the WIDI Master,
   * offline, and the app closed and opened again listed the Uhost at once,
   * already connected. After a second miss in a row on an iPhone the page
   * says that step; once is the ordinary "No adapter was connected".
   */
  test('an iPhone whose Apple’s screen closes twice with nothing the app can see is told to close the app and open it again', async () => {
    const w = await import('../mobile/src/lib/offerWords.js')
    assert.equal(w.SEEN_NOT_HERE_AFTER, 1)
    assert.match(w.SEEN_NOT_HERE, /close the app completely \(swipe it away\) and open it again/)
    assert.match(w.SEEN_NOT_HERE, /usually/, 'the page promises it always works, which nobody knows')
    assert.doesNotMatch(w.SEEN_NOT_HERE, /this phone|iPhone/)
    const page = flat(read('mobile/src/screens/Bluetooth.js'))
    assert.match(page, /const none = ios && !pick && !adapterDevices\(\)\.some\(\(d\) => !d\.offline\) if \(none\) setMissed\(true\) setMisses\(\(n\) => \(none \? n \+ 1 : 0\)\)/, 'a miss is not counted, or a find that worked does not start the count again')
    assert.ok(page.includes('{!b.on && missed && !b.adapter && !b.trouble && !b.said && ios && misses >= SEEN_NOT_HERE_AFTER ? <Note tone="warn">{SEEN_NOT_HERE}</Note> : null}'), 'the second miss says nothing more than the first')
  })

  test('unit switch: straight back on only through the tapped unit’s own adapter, another one, connected now', async () => {
    const { switchPlan, SWITCH_UNIT, SWITCH_UNIT_HINT } = await import('../mobile/src/lib/unitSwitch.js')
    const master = { id: 'm1', name: 'WIDI Master Bluetooth' }
    const uhost = { id: 'u1', name: 'WIDI Uhost Bluetooth' }
    const both = [{ id: 'm1', offline: false }, { id: 'u1', offline: false }]

    /* His own rig as it should go: the AX3 on the Master, the FM3's Uhost connected too. */
    assert.equal(switchPlan({ using: master, kept: uhost, devices: both }), 'on')
    /* And as it was on 19 November: the Uhost not connected to the iPhone at all, or listed and offline. */
    assert.equal(switchPlan({ using: master, kept: uhost, devices: [{ id: 'm1', offline: false }] }), 'off')
    assert.equal(switchPlan({ using: master, kept: uhost, devices: [{ id: 'm1', offline: false }, { id: 'u1', offline: true }] }), 'off')
    /* No adapter kept for the unit tapped: Connect finds one. */
    assert.equal(switchPlan({ using: master, kept: null, devices: both }), 'off')
    /* THE SAME ADAPTER IS NEVER GONE STRAIGHT BACK TO: the new unit's messages would go to whatever the last one was on (an AM4 froze on that once). */
    assert.equal(switchPlan({ using: master, kept: { id: 'm1' }, devices: both }), 'off')
    /* Nor a unit on a USB cable, which Connect has its own rules for. */
    assert.equal(switchPlan({ using: master, kept: uhost, devices: both, cable: true }), 'off')
    /* Not connected, on a device that connects an adapter it knows by itself: on, and the rules above still first. */
    const alone = [{ id: 'm1', offline: false }]
    assert.equal(switchPlan({ using: master, kept: uhost, devices: alone, finds: true }), 'on')
    assert.equal(switchPlan({ using: master, kept: { id: 'm1' }, devices: alone, finds: true }), 'off')
    assert.equal(switchPlan({ using: master, kept: uhost, devices: alone, cable: true, finds: true }), 'off')
    assert.equal(switchPlan({ using: master, kept: null, devices: alone, finds: true }), 'off')
    /* With nothing in use (the adapter had gone), the tapped unit's own, connected, is still used. */
    assert.equal(switchPlan({ using: null, kept: uhost, devices: both }), 'on')
    for (const bad of [undefined, {}, { kept: {} }, { kept: uhost, devices: null }, { kept: uhost, devices: [null, 5] }]) assert.equal(switchPlan(bad), 'off')

    assert.equal(SWITCH_UNIT, 'Switch unit')
    assert.doesNotMatch(SWITCH_UNIT_HINT, /this phone|instantly|always/i)
    assert.match(SWITCH_UNIT_HINT, /Bluetooth stops first/)
  })

  /*
   * EACH UNIT WITH ITS OWN ADAPTER IS A CARD UNDER WHICH UNIT. "Is there a
   * way to set this up so it shows Bluetooth connections from multiple
   * devices as well?" (Justin, 28 December 2026.)
   */
  test('which unit: a unit reached over Bluetooth has a card, whose tag says only what the device knows', async () => {
    const { bluetoothCards } = await import('../mobile/src/lib/unitSwitch.js')
    const kept = [{ unit: 'am4', name: 'AM4', adapter: 'WIDI Jack', connected: true }, { unit: 'fm3', name: 'FM3', adapter: 'WIDI Uhost', connected: false }]
    const here = { number: 3, name: 'Lead', empty: false, scene: 1, sceneName: 'Solo' }
    /* Through a computer: neither is in use, and nothing is said of what they are on. */
    const away = bluetoothCards({ kept })
    assert.deepEqual(away.map((c) => [c.label, c.where, c.note, c.tag, c.on, c.plugged, c.lines.length]), [['AM4', 'over Bluetooth', 'WIDI Jack', 'READY', false, true, 0], ['FM3', 'over Bluetooth', 'WIDI Uhost', null, false, false, 0]])
    /* In use: CONNECTED, with its preset and scene, once it is; and with the link down no tag at all. */
    const on = bluetoothCards({ kept, using: 'am4', up: true, here })
    assert.deepEqual([on[0].tag, on[0].on, on[0].lines.map((l) => l.value)], ['CONNECTED', true, ['003 · Lead', '2 · Solo']])
    assert.deepEqual([on[1].tag, on[1].lines], [null, []], 'another unit is given what the one in use is on')
    assert.equal(on[0].said, 'AM4, over Bluetooth, WIDI Jack, connected, Preset 003 · Lead, Scene 2 · Solo')
    const down = bluetoothCards({ kept, using: 'am4', up: false, here })
    assert.deepEqual([down[0].tag, down[0].on, down[0].lines], [null, true, []])
    assert.equal(new Set(away.map((c) => c.key)).size, 2)
    assert.deepEqual(bluetoothCards(), [])
    /* Blue, as the top bar is over Bluetooth, and the computers' cards green: "Make it so the Bluetooth things that say ready and online are blue instead of green" (Justin, 29 December 2026). */
    const { readFileSync } = await import('node:fs')
    const src = (f) => readFileSync(new URL(`../mobile/src/components/${f}`, import.meta.url), 'utf8')
    assert.match(src('BluetoothUnits.js'), /<UnitCard\s+key=\{card\.key\}\s+card=\{card\}\s+hue=\{color\.ble\}/)
    assert.doesNotMatch(src('HostUpdate.js'), /hue=/, 'a computer’s card is another color than green')
    const card = src('UnitCard.js').replace(/\/\*[\s\S]*?\*\//g, ' ')
    assert.deepEqual(card.match(/[^\n]*color\.ok[^\n]*/g).map((l) => l.trim()), ['export default function UnitCard({ card, busy = false, disabled = false, onPress, version = null, hue = color.ok }) {'], 'part of a card is green whichever way its unit is reached')
    assert.match(card, /<Tag word=\{card\.tag\} lit=\{lit\} hue=\{hue\} \/>/)
  })

  test('which unit: a tap on one of those cards goes by Switch unit’s own rules, and the sheet and Settings draw the same cards', () => {
    const lib = flat(read('mobile/src/lib/bluetooth.js'))
    const go = lib.slice(lib.indexOf('export function goToUnitOverBluetooth(key) {'), lib.indexOf('export function adapterKeptFor'))
    assert.match(go, /^export function goToUnitOverBluetooth\(key\) \{ if \(saved\.on\) return key === saved\.unit \? 'on' : switchUnitNow\(key\) if \(!UNIT_KEYS\.includes\(key\) \|\| !offered\(key\) \|\| setBluetoothUnit\(key\) !== key\) return null/)
    assert.match(go, /if \(plan !== 'on'\) return 'off' return setBluetooth\(true\) \? 'on' : 'off'/)
    /* Never a cable, nor a unit this account is not offered. */
    assert.match(lib, /const keptOverBluetooth = \(\) => UNIT_KEYS\.filter\(\(key\) => offered\(key\) && ownAdapter\(key\)\?\.id && !isCable\(ownAdapter\(key\)\)\)/)
    const card = flat(read('mobile/src/components/BluetoothUnits.js'))
    assert.match(card, /const went = goToUnitOverBluetooth\(card\.unit\) if \(went === 'on'\) onGone\?\.\(\) else if \(went === 'off'\) onPage\?\.\(\)/)
    const sheet = flat(read('mobile/src/components/LiveUnit.js'))
    /* Only for whoever is offered the Bluetooth page, only while the sheet is open; and over Bluetooth the computers, which nobody is asking, give way to the way back to them. */
    assert.match(sheet, /\{open && onBluetooth \? <BluetoothUnits up=\{bluetooth && up\} here=\{here\} disabled=\{busy !== null\} onGone=\{onClose\} onPage=\{onBluetooth\} \/> : null\}/)
    assert.match(sheet, /\{\(bluetooth \? \[\] : unitCards\(/)
    assert.match(sheet, /\{bluetooth \? \( <Press label="Use the computer instead" onPress=\{\(\) => \{ setBluetooth\(false\) onClose\(\) \}\} \/> \) : null\}/)
    const app = flat(read('mobile/App.js'))
    assert.match(app, /const unitsToPick = \(link\.hosts\?\.length \|\| 0\) \+ \(bluetoothOffered \? unitsOverBluetooth : 0\)/)
    assert.match(app, /onSwitchUnit=\{bluetoothOffered && unitsOverBluetooth > 1 \? \(\) => setPickLive\(true\) : null\}/)
  })

  test('unit switch: Bluetooth is stopped before the unit changes, and the row is on the page that is up while it is on', async () => {
    const lib = flat(read('mobile/src/lib/bluetooth.js'))
    const at = lib.indexOf('export function switchUnitNow(key) {')
    assert.ok(at > 0, 'switchUnitNow is gone')
    const fn = lib.slice(at, lib.indexOf('const ownAdapter = (key)', at))
    /* Refused for a unit not offered or already picked, before anything is touched. */
    assert.match(fn, /^export function switchUnitNow\(key\) \{ if \(!UNIT_KEYS\.includes\(key\) \|\| !offered\(key\) \|\| key === saved\.unit\) return null/)
    /* Off, then the unit, then the plan, in that order; on only by the plan. */
    const off = fn.indexOf('setBluetooth(false)')
    const unit = fn.indexOf('setBluetoothUnit(key)')
    const plan = fn.indexOf('switchPlan({ using, kept, devices: adapterDevices(), cable: !!kept && isCable(kept), finds: findsAdapters() })')
    const on = fn.indexOf('setBluetooth(true)')
    assert.ok(off > 0 && off < unit && unit < plan && plan < on, 'Bluetooth is not stopped before the unit changes, or comes on before the plan')
    assert.match(fn, /const using = saved\.adapter setBluetooth\(false\)/, 'the adapter in use is not read before it is let go of')
    assert.match(fn, /if \(plan !== 'on'\) return 'off' return setBluetooth\(true\) \? 'on' : 'off'/)
    assert.equal(fn.split('setBluetooth(true)').length - 1, 1)
    /* Never carried: the last unit's adapter stays the last unit's. */
    assert.ok(!fn.includes('carry'), 'the adapter in use is carried to the unit tapped')

    const page = flat(read('mobile/src/screens/Bluetooth.js'))
    assert.match(page, /const switchTo = \(key\) => \{ if \(!canStart \|\| key === b\.unit\) return if \(switchUnitNow\(key\) === 'on'\) arm\(\) \}/)
    const row = '<SwitchUnits units={units} picked={b.unit} onPick={switchTo} />'
    assert.match(page, /function SwitchUnits\(\{ units, picked, onPick \}\) \{ return <Tabs name=\{SWITCH_UNIT\} items=\{Array\.from\(units, \(u\) => \(\{ key: u\.key, label: u\.name \}\)\)\} picked=\{picked\} onPick=\{onPick\} \/> \}/)
    assert.equal(page.split(row).length - 1, 1, 'the switch row is not drawn once')
    /* In the half drawn while it is on: after the line that names the unit, before Stop. */
    const named = page.indexOf('Tap Stop to change it.')
    const stop = page.indexOf('<Press label={stop.label} sub={stop.sub} height={52} onPress={() => setBluetooth(false)} />')
    assert.ok(named > 0 && page.indexOf(row) > named && page.indexOf(row) < stop, 'the switch row is not with the unit’s line, over Stop')
    assert.ok(page.includes('<Hint>{SWITCH_UNIT_HINT}</Hint>'))
    /* And step 1's own chips are still shut while it is on: this row is the only way to another unit there. */
    /* How to connect's carries `look` since 7 December 2026 (its look-only page; null on the real one). */
    assert.equal((page.match(/<UnitChips units=\{units\} picked=\{b\.unit\} disabled=\{b\.on\}(?: look=\{lookOnly \? setLooked : null\})? \/>/g) || []).length, 3)
  })
}
