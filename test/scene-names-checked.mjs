/**
 * THE SCENE NAMES KEPT ON THE DEVICE ARE CHECKED AGAINST THE UNIT, over
 * Bluetooth (lib/rig checkKeptNames, lib/bleWire gen3SceneNames).
 *
 * "The App doesn't show the own scenes names" (a customer's FM9 through a
 * WIDI Master, 28 December 2026): names once kept were never asked for again.
 *
 * Run: the app's real store and device layer over the real wire, against the
 * pretend FM9 of test/bluetooth.mjs, about 45 ms there and back as in that log.
 */
import assert from 'node:assert/strict'
import { onTheLine } from './bluetooth.mjs'
import { rigOnTheBench } from './mobile.mjs'

const ON_UNIT = ['CLEAN', 'CRUNCH', 'LEAD', '', '', '', '', 'AMBIENT']
const OLD = ['Rhythm', 'Solo', '', '', '', '', '', '']
const NONE = Array(8).fill('')

async function phone({ keptNames = {}, sceneNames = ON_UNIT, drops = () => false } = {}) {
  const b = await rigOnTheBench({ short: 'FM9', namesInChain: false, scenes: NONE, keptNames })
  const t = await onTheLine('fm9', { clock: b.clock, delay: 40, hello: false, edit: () => true })
  t.unit.state.preset = 398
  t.unit.state.sceneNames = [...sceneNames]
  const hear = t.unit.hear
  t.unit.hear = (f) => (drops(f) ? undefined : hear(f))
  b.ble.__wire(t.wire)
  t.wire.subscribe((e) => b.rig.handleEvent(e))
  t.wire.startPolls()
  const asked = (from = 0) => t.frames().slice(from).filter((f) => f[5] === 0x0e).length
  const load = async (n, ms = 3000) => {
    b.rig.loadPreset(n).catch(() => {})
    await b.clock.advance(ms)
  }
  b.rig.refreshAll().catch(() => {})
  await b.clock.advance(4000)
  return { ...b, t, asked, load, names: () => b.rig.getState().sceneNames }
}

export function run(test) {
  test('scene names kept on the device go up at once, and the unit’s own replace them once the preset is loaded', async () => {
    const p = await phone({ keptNames: { 397: OLD } })
    p.rig.loadPreset(397).catch(() => {})
    await p.clock.advance(300)
    assert.deepEqual(p.names(), OLD, 'the kept names were not shown while the preset loads')
    await p.clock.advance(2000)
    assert.deepEqual(p.names(), ON_UNIT, 'names changed on the unit since never showed')
    assert.deepEqual(p.written.at(-1), { owner: 'fm9', number: 397, names: ON_UNIT })
    assert.ok(p.log.some((l) => /the scene names kept for 397 were out of date/.test(l.message)))
  })

  test('a preset written down as having no scene names shows them once the unit has some, and one the unit has cleared shows none', async () => {
    const p = await phone({ keptNames: { 397: NONE } })
    await p.load(397)
    assert.deepEqual(p.names(), ON_UNIT)
    const q = await phone({ keptNames: { 397: OLD }, sceneNames: NONE })
    await q.load(397)
    assert.deepEqual(q.names(), [], 'names the unit no longer has were left up')
    assert.deepEqual(q.forgotten.at(-1), { owner: 'fm9', number: 397 }, 'and are still kept for the next time')
  })

  test('the check is eight questions a visit, does not hold the preset change up, and is not made again within a minute', async () => {
    const p = await phone({ keptNames: { 397: ON_UNIT } })
    const from = p.t.sent.length
    const at = p.clock.now()
    let took = null
    p.rig.loadPreset(397).then(() => (took = p.clock.now() - at))
    await p.clock.advance(3000)
    assert.equal(p.asked(from), 8)
    const first = p.t.sent.slice(from).find((s) => s.bytes[5] === 0x0e)
    assert.ok(took !== null && at + took <= first.at + 1, `the preset change waited for the names: ${took} ms`)
    assert.ok(p.log.some((l) => /the scene names kept for 397 are the unit's \(4 named\)/.test(l.message)))
    await p.load(398)
    const again = p.t.sent.length
    await p.load(397)
    assert.equal(p.asked(again), 0, 'asked again within the minute')
    await p.load(398)
    await p.clock.advance(p.rig.NAMES_CHECK_MS)
    const later = p.t.sent.length
    await p.load(397)
    assert.equal(p.asked(later), 8, 'never checked again')
  })

  test('the app opened again on the same preset asks the unit, not what this connection read before', async () => {
    const p = await phone({ keptNames: { 398: OLD } })
    assert.deepEqual(p.names(), ON_UNIT)
    p.t.unit.state.sceneNames = ['Renamed', ...ON_UNIT.slice(1)]
    await p.clock.advance(p.rig.NAMES_CHECK_MS)
    p.rig.refreshAll().catch(() => {})
    await p.clock.advance(4000)
    assert.equal(p.names()[0], 'Renamed')
  })

  test('a name written while they are being checked is not put back to the old one', async () => {
    const p = await phone({ keptNames: { 397: OLD } })
    p.rig.loadPreset(397).catch(() => {})
    const from = p.t.sent.length
    for (let i = 0; i < 400 && p.asked(from) < 3; i++) await p.clock.advance(5)
    assert.equal(p.asked(from), 3)
    p.rig.noteSceneName(1, 'Mine')
    await p.clock.advance(2000)
    assert.equal(p.names()[1], 'Mine')
  })

  test('one lost answer is asked for once more, and a name that never comes changes nothing that is kept', async () => {
    let lost = 0
    const once = await phone({ keptNames: { 397: OLD }, drops: (f) => f[5] === 0x0e && f[6] === 2 && lost++ === 1 })
    await once.load(397, 6000)
    assert.deepEqual(once.names(), ON_UNIT, 'a lost answer was taken for a scene with no name')
    const never = await phone({ keptNames: { 397: OLD }, drops: (f) => f[5] === 0x0e && f[6] === 2 })
    await never.load(397, 8000)
    assert.deepEqual(never.names(), OLD)
    assert.ok(never.log.some((l) => /could not be checked on the unit/.test(l.message)))
  })

  test('a preset left while its names are being checked never puts them on the next one', async () => {
    const p = await phone({ keptNames: { 397: OLD, 396: ['Next', ...NONE.slice(1)] } })
    p.rig.loadPreset(397).catch(() => {})
    const from = p.t.sent.length
    for (let i = 0; i < 400 && p.asked(from) < 3; i++) await p.clock.advance(5)
    p.t.unit.state.sceneNames = ['Next', ...NONE.slice(1)]
    await p.load(396)
    assert.deepEqual(p.names().map((n) => n || ''), ['Next', ...NONE.slice(1)])
    assert.ok(!p.written.some((w) => w.number === 397 && w.names[0] !== 'Rhythm'), 'half a read was kept')
  })
}
