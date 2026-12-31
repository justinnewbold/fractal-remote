/**
 * A PRESET LIST THAT SAYS WHAT THE UNIT SAYS (lib/presetNames, lib/nameCheck,
 * lib/rig takePreset, lib/bleWire nameWaits).
 *
 * "The preset list on the left side doesn't completely correspond to the
 * actual preset" (a customer's FM9 over Bluetooth, 31 December 2026): his
 * screen had "Texas/XTC" at the top and "Fried BE-100" for the same slot in
 * the list beside it. A name once kept was never asked for again.
 *
 * Run: the app's real store, device layer, names and check over the real
 * wire, against the pretend units of test/bluetooth.mjs; and through a
 * pretend computer.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { onTheLine } from './bluetooth.mjs'
import { rigOnTheBench } from './mobile.mjs'
import * as check from '../mobile/src/lib/nameCheck.js'

const flat = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ')

const KEEPS = 'fractal.presetNames'
const EMPTY = '<EMPTY>'
/* What he had kept, and what his FM9 holds since he moved his presets. */
const OLD = { 395: 'XTC 101b', 396: 'Fried BE-100', 397: 'XTC/Texas', 398: 'USA MK IV' }
const NOW = new Map([[394, 'GB Cameron CCV'], [395, 'Fried BE-100'], [396, 'Texas/XTC'], [397, 'XTC/Texas'], [398, 'USA IIC+'], [399, EMPTY]])

const disk = (slug, names, more = {}) => ({ [KEEPS]: JSON.stringify({ [slug]: { at: 1, names, ...more } }) })

/** A phone on a unit's own wire, its names off the disk. `drops(frame)` loses the unit's answer to one. */
async function phone({ kind = 'fm9', short = 'FM9', names = OLD, unitNames = NOW, on = 396, drops = () => false, over = {}, line = {} } = {}) {
  const slug = kind
  const b = await rigOnTheBench({ short, namesInChain: false, realNames: true, stored: disk(slug, names), ...over })
  const t = await onTheLine(kind, { clock: b.clock, delay: 40, hello: false, numbered: 'yes', edit: () => true, ...line })
  t.unit.state.preset = on
  t.unit.state.names = new Map(unitNames)
  const hear = t.unit.hear
  t.unit.hear = (f) => (drops(f) ? undefined : hear(f))
  b.ble.__wire(t.wire)
  t.wire.subscribe((e) => b.rig.handleEvent(e))
  t.wire.startPolls()
  /* Which stored presets the unit was asked the name of, in order. */
  const named = (from = 0) => t.sent.slice(from).filter((s) => s.bytes[5] === 0x0d && !(s.bytes[6] === 0x7f && s.bytes[7] === 0x7f)).map((s) => s.bytes[6] | (s.bytes[7] << 7))
  b.rig.refreshAll().catch(() => {})
  await b.clock.advance(4000)
  return { ...b, t, named, nameAt: (n) => b.names.nameOf(n), said: () => b.log.filter((l) => l.source === 'names').map((l) => l.message) }
}
const kept = (p, slug = 'fm9') => {
  p.names.flushPersist()
  return JSON.parse(p.disk.getItem(KEEPS))[slug]
}

export function run(test) {
  test('names: the preset the unit is on puts its own name in the list, with nothing more asked, and it is kept', async () => {
    const p = await phone()
    assert.equal(p.rig.getState().preset.name, 'Texas/XTC')
    assert.equal(p.nameAt(396), 'Texas/XTC', 'the list says one thing and the top of the screen another')
    assert.equal(p.nameAt(395), 'XTC 101b', 'the control: a row nobody asked about')
    assert.deepEqual(p.named(), [], 'the unit was asked for a stored name')
    assert.equal(kept(p).names[396], 'Texas/XTC')
    assert.deepEqual(p.said(), ["the name kept for preset 396 was not the unit's: the unit's is up now"], 'said once, and no preset’s name is in the log')
    /* And stepped to at the unit, the next one the same. */
    p.t.unit.state.preset = 398
    await p.clock.advance(5000)
    assert.equal(p.nameAt(398), 'USA IIC+')
  })

  test('names: a name changed here and not saved yet is not put back in the list by the unit’s answer', async () => {
    const p = await phone()
    p.rig.notePresetName('My Texas')
    assert.equal(p.nameAt(396), 'My Texas')
    p.rig.refreshPreset?.()
    await p.clock.advance(40000)
    assert.equal(p.nameAt(396), 'My Texas')
    assert.equal(p.rig.getState().preset.name, 'My Texas')
  })

  test('names: Play has the rows it shows asked about again while nothing is going on, nearest first, one at a time, each once, and the ones with no name filled in', async () => {
    const p = await phone()
    const from = p.t.sent.length
    p.names.useNameCheck('play', () => [394, 395, 396, 397, 398, 399, null, 396])
    await p.clock.advance(8000)
    assert.deepEqual(p.named(from), [395, 397, 394, 398, 399], 'not nearest first, or the one playing was asked for')
    assert.deepEqual([394, 395, 396, 397, 398, 399].map(p.nameAt), ['GB Cameron CCV', 'Fried BE-100', 'Texas/XTC', 'XTC/Texas', 'USA IIC+', ''])
    await p.clock.advance(60000)
    assert.equal(p.named(from).length, 5, 'asked again within ten minutes')
    p.t.unit.state.names.set(397, 'Moved again')
    await p.clock.advance(check.NAME_OLD_MS)
    assert.equal(p.nameAt(397), 'Moved again', 'never asked again')
    /* Taken down with the screen. */
    p.names.stops.at(-1)()
    const then = p.t.sent.length
    await p.clock.advance(check.NAME_OLD_MS * 2)
    assert.deepEqual(p.named(then), [])
  })

  test('names: none is asked in the three seconds after a tap, however long the tapping goes on, nor with the app off the screen', async () => {
    const p = await phone()
    p.names.useNameCheck('play', () => [394, 395, 397, 398])
    const from = p.t.sent.length
    for (let i = 0; i < 8; i++) {
      p.device.setScene(i % 2).catch(() => {})
      await p.clock.advance(2500)
    }
    assert.deepEqual(p.named(from), [], 'a name was asked for between taps')
    const last = p.t.sent.filter((s) => s.bytes[5] === 0x0c && s.bytes[6] !== 0x7f).at(-1).at
    await p.clock.advance(5000)
    const first = p.t.sent.slice(from).find((s) => s.bytes[5] === 0x0d && s.bytes[7] !== 0x7f)
    assert.ok(first && first.at - last >= 3000, `asked ${first?.at - last} ms after the last tap`)
    const q = await phone()
    q.names.app.currentState = 'background'
    q.names.useNameCheck('play', () => [394, 395, 397, 398])
    const at = q.t.sent.length
    await q.clock.advance(20000)
    assert.deepEqual(q.named(at), [])
  })

  test('names: a scene tapped while a name is out goes when it is answered, and no later than its 600 ms where the answer is lost', async () => {
    for (const lost of [false, true]) {
      const p = await phone({ drops: (f) => lost && f[5] === 0x0d && f[7] !== 0x7f })
      p.names.useNameCheck('play', () => [395])
      const from = p.t.sent.length
      for (let i = 0; i < 4000 && !p.named(from).length; i++) await p.clock.advance(5)
      assert.equal(p.named(from).length, 1)
      const tapped = p.clock.now()
      p.device.setScene(3).catch(() => {})
      await p.clock.advance(1200)
      /* The first scene of a connection asks which one the unit is on first, as ever: that is what leaves as the line frees. */
      const [next, went] = [p.t.sent.find((s) => s.at >= tapped && s.bytes[5] === 0x0c), p.t.sent.find((s) => s.at >= tapped && s.bytes[5] === 0x0c && s.bytes[6] === 3)]
      assert.ok(went, 'the scene was never sent')
      assert.ok(next.at - tapped <= (lost ? 600 : 60), `it waited ${next.at - tapped} ms`)
    }
  })

  test('names: a slot that gives no answer keeps its name, the unit is left alone for half a minute after, and that slot is not asked again', async () => {
    const p = await phone({ drops: (f) => f[5] === 0x0d && (f[6] | (f[7] << 7)) === 395 })
    const from = p.t.sent.length
    p.names.useNameCheck('play', () => [395, 397, 398])
    await p.clock.advance(20000)
    assert.deepEqual(p.named(from), [395])
    assert.equal(p.nameAt(395), 'XTC 101b')
    await p.clock.advance(25000)
    assert.deepEqual(p.named(from), [395, 397, 398])
    await p.clock.advance(60000)
    assert.equal(p.named(from).length, 3)
  })

  test('names: the preset list, open, has the rows in front of somebody asked about again, after the ones with no name', async () => {
    const p = await phone()
    p.names.useNames()
    p.names.useNameCheck('list')
    const from = p.t.sent.length
    p.names.wantOnly([395, 396, 398, 399])
    await p.clock.advance(5000)
    assert.deepEqual(p.named(from), [399, 395, 398], 'the row with no name was not read first, or the one playing was asked for')
    assert.deepEqual([395, 398, 399].map(p.nameAt), ['Fried BE-100', 'USA IIC+', ''])
    /* Another part of the list: its own rows, and the first ones not again. */
    p.names.wantOnly([397, 398])
    await p.clock.advance(5000)
    assert.deepEqual(p.named(from).slice(3), [397])
  })

  test('names: an AM4’s list is asked about again only while it is open, never from Play', async () => {
    const p = await phone({ kind: 'am4', short: 'AM4', names: { 3: 'Old three' }, unitNames: [], on: undefined })
    assert.deepEqual(p.device.namesCheckable('am4'), { list: true, play: false })
    assert.deepEqual(p.device.namesCheckable('fm9'), { list: true, play: true })
    assert.deepEqual(p.device.namesCheckable(null), { list: false, play: false })
    p.names.useNameCheck('play', () => [3])
    await p.clock.advance(20000)
    assert.equal(p.nameAt(3), 'Old three')
    p.names.useNames()
    p.names.useNameCheck('list')
    p.names.wantOnly([3])
    await p.clock.advance(6000)
    assert.notEqual(p.nameAt(3), 'Old three', 'an AM4’s row was not asked about')
  })

  test('names: through a computer an FM9’s list is asked about, a blank answer changes nothing, and an AM4’s and Play ask nothing', async () => {
    const at = { 395: 'Fried BE-100', 397: '', 398: 'USA IIC+' }
    const bench = async (short, slug) => {
      const p = await rigOnTheBench({ short, realNames: true, stored: disk(slug, OLD), storedName: (n) => ({ number: n === 398 ? 7 : n, name: at[n] ?? '' }) })
      await p.clock.advance(4000)
      p.names.useNames()
      p.names.useNameCheck('list')
      p.names.useNameCheck('play', () => [394, 395])
      p.names.wantOnly([395, 397, 398])
      p.wire.length = 0
      await p.clock.advance(120000)
      return { p, reads: p.wire.filter((l) => /^GET \/presets\/\d+$/.test(l)) }
    }
    const { p, reads } = await bench('FM9', 'fm9')
    assert.deepEqual(reads, ['GET /presets/395', 'GET /presets/397', 'GET /presets/398'])
    assert.deepEqual([395, 397, 398].map(p.names.nameOf), ['Fried BE-100', 'XTC/Texas', 'USA MK IV'], 'a unit that said nothing, or answered for another slot, was believed')
    assert.deepEqual((await bench('AM4', 'am4')).reads, [])
  })

  test('names: the computer’s old copy does not undo what the unit said, here or after the app is opened again, and its news still lands', async () => {
    const list = { 396: 'Fried BE-100', 397: 'XTC/Texas' }
    const unit = { short: 'FM9', realNames: true, number: 396, presetName: 'Texas/XTC', store: { 'preset-names-fm9': list } }
    const p = await rigOnTheBench({ ...unit, stored: disk('fm9', OLD) })
    assert.equal(p.names.nameOf(396), 'Texas/XTC')
    for (let i = 0; i < 3; i++) {
      await p.rig.refreshAll()
      assert.equal(p.names.nameOf(396), 'Texas/XTC', 'the computer’s list put the old name back')
    }
    p.unit.number = 397
    p.unit.presetName = 'XTC/Texas'
    await p.rig.refreshAll()
    assert.equal(p.names.nameOf(396), 'Texas/XTC', 'the old name came back once the unit was on another preset')
    const left = kept(p)
    assert.deepEqual(left.over, { 396: 'Fried BE-100' })
    /* The app opened again, on another preset: the same list from the computer. */
    const q = await rigOnTheBench({ ...unit, number: 12, presetName: 'SONG 12', stored: { [KEEPS]: JSON.stringify({ fm9: left }) } })
    assert.equal(q.names.nameOf(396), 'Texas/XTC', 'opened again, the computer’s old name is back')
    /* A preset saved at the computer since: its word has changed, and wins. */
    q.unit.store['preset-names-fm9'] = { ...list, 396: 'Saved at the computer' }
    await q.rig.refreshAll()
    assert.equal(q.names.nameOf(396), 'Saved at the computer')
    assert.equal(kept(q).over, undefined)
  })

  test('names: with no list kept, the unit’s own word stands over the first list the computer sends', async () => {
    const p = await rigOnTheBench({ short: 'FM9', realNames: true, number: 396, presetName: 'Texas/XTC' })
    p.unit.store = { 'preset-names-fm9': { 396: 'Fried BE-100', 397: 'XTC/Texas' } }
    await p.rig.refreshAll()
    assert.deepEqual([396, 397].map(p.names.nameOf), ['Texas/XTC', 'XTC/Texas'])
  })

  test('names: only a unit whose number and name come in one answer writes the list, never the demo, and a blank name nowhere', async () => {
    for (const [short, more, want] of [
      ['FM3', {}, 'Texas/XTC'],
      ['AM4', {}, 'Texas/XTC'],
      ['Axe-Fx II', {}, 'Fried BE-100'],
      ['FM9', { pretendDemo: true }, 'Fried BE-100'],
      ['FM9', { presetName: '' }, 'Fried BE-100'],
      ['FM9', { presetName: EMPTY }, '']
    ]) {
      const probe = await rigOnTheBench({ short, realNames: true })
      const slug = probe.rig.getState().deviceSlug
      const p = await rigOnTheBench({ short, realNames: true, number: 396, presetName: 'Texas/XTC', stored: disk(slug, OLD), ...more })
      assert.equal(p.names.nameOf(396), want, `${short} ${JSON.stringify(more)}`)
    }
  })

  test('names: the rules, by themselves', () => {
    const base = { rows: [5, 6, 7], playing: 6, nameOf: (n) => (n === 7 ? undefined : 'x'), saidWhen: () => -Infinity, triedAt: new Map(), unread: false, now: 1e9 }
    assert.equal(check.nextToCheck(base), 5)
    assert.equal(check.nextToCheck({ ...base, rows: [6, 7] }), null, 'the one playing, or one the list reads itself')
    assert.equal(check.nextToCheck({ ...base, rows: [6, 7], unread: true }), 7)
    assert.equal(check.nextToCheck({ ...base, rows: [5], saidWhen: () => 1e9 - check.NAME_OLD_MS + 1 }), null)
    assert.equal(check.nextToCheck({ ...base, rows: [5], saidWhen: () => 1e9 - check.NAME_OLD_MS }), 5)
    assert.equal(check.nextToCheck({ ...base, rows: [5], triedAt: new Map([[5, 1e9 - 1]]) }), null)
    assert.equal(check.nextToCheck({ ...base, rows: [null, -1, 2.5] }), null)
    assert.deepEqual(check.nearestFirst([1, 9, 5, 5, null, 4], 5), [5, 4, 1, 9])
    assert.deepEqual(check.nearestFirst([3, 1], -1), [3, 1])
    assert.deepEqual(check.nearestFirst(null, 3), [])
  })

  test('names: nothing is asked again while a name is being read for the first time, and one taken down while a name is out asks no more', async () => {
    const timers = []
    const asked = []
    let first = true
    let answer = null
    const c = check.createNameCheck({
      what: () => ({ rows: [1, 2], playing: 9, unread: false, owner: 'fm9' }),
      nameOf: () => 'x',
      saidWhen: () => -Infinity,
      waiting: () => first,
      ask: (n) => (asked.push(n), new Promise((r) => (answer = r))),
      take: () => false,
      changed: () => {},
      now: () => 1e9,
      setTimeout: (fn) => timers.push(fn),
      clearTimeout: () => {}
    })
    const turn = async () => {
      timers.pop()?.()
      await new Promise((r) => setImmediate(r))
    }
    c.start()
    for (let i = 0; i < 5; i++) await turn()
    assert.deepEqual(asked, [])
    first = false
    await turn()
    assert.deepEqual(asked, [1])
    c.stop()
    answer({ name: 'x', empty: false })
    await new Promise((r) => setImmediate(r))
    assert.equal(timers.length, 0, 'it went on after it was taken down')
  })

  test('names: Play hands over what it shows and nothing while it is out of sight, and the list says its rows by what they are, never at every draw', () => {
    const stage = flat('mobile/src/screens/Stage.js')
    assert.ok(stage.includes("useNameCheck('play', () => (awake ? [lastAt, nextAt, ...presetTiles.numbers, ...columnTiled.numbers, ...(column === 'list' ? listRows.current : NO_TILES.numbers)] : NO_TILES.numbers))"))
    assert.ok(stage.includes('onRows={(rows) => { listRows.current = rows }}'), 'the rows are kept in the state, which draws Play again for each')
    const list = flat('mobile/src/components/PresetList.js')
    assert.ok(list.includes('useEffect(() => { onRows?.(drawn) }, [drawn.join()])'))
    const presets = flat('mobile/src/screens/Presets.js')
    assert.ok(presets.includes("useNames() useNameCheck('list')"))
  })
}
