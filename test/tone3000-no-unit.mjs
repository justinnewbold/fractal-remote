/**
 * PREVIEW AND GET WITH NO UNIT HERE THAT CAN TAKE A CAPTURE
 * (mobile/src/lib/tone3000Words.js noUnitForCaptures, drawn by
 * mobile/src/components/Tone3000Test.js through lib/captureLine).
 *
 * Since 2.7.7 Settings → TONE3000 is open to every account, the demo
 * included, and the 3.0.0 review (11 December 2026, REVIEW.md 2.1, "A7")
 * found what a reviewer meets there with no unit: a tap on Preview or Get
 * fetched the capture's file from TONE3000 and only then asked the unit,
 * and the answer came under a "Not on your Axe-Fx III" card: "Sending a
 * capture needs an Axe-Fx III, through a computer, an adapter or its USB
 * cable." in the demo and on a VP4, and "Captures go to an Axe-Fx III, an
 * FM9 or an AM4. If yours is one of those, update the computer app." on an
 * FM3. Now nothing is fetched or sent, and the capture's line says why.
 *
 * The card is run on the bench of test/capture-computer.mjs, driven as a
 * player drives it, and each fix is taken out once to see the test fail.
 */
import assert from 'node:assert/strict'
import { bench, without } from './capture-computer.mjs'

const words = () => import('../mobile/src/lib/tone3000Words.js')

/* A card on the bench: over Bluetooth (no computer to be too old), the unit and the demo as given. */
const onBench = async ({ demo = false, deviceName = 'Axe-Fx III', source } = {}) => {
  const b = await bench(source)
  b.H.through = false
  b.H.demo = demo
  b.H.rig = { ...b.H.rig, deviceName }
  await b.openTone()
  return b
}
const times = (all, s) => all.split(s).length - 1

export function run(test) {
  test('TONE3000 with no unit: which units can take a capture, and the words for the rest', async () => {
    const w = await words()
    assert.deepEqual(w.NAM_UNITS, ['Axe-Fx III', 'FM9', 'AM4'])
    /* The three with a NAM block, by the codec's own short names: nothing in the way. */
    for (const deviceName of ['Axe-Fx III', 'FM9', 'AM4', ' AM4 ']) assert.equal(w.noUnitForCaptures({ deviceName }), null, deviceName)
    /* The demo, whatever unit it is pretending to be. */
    for (const deviceName of ['Axe-Fx III', 'AM4', 'FM3', '']) assert.equal(w.noUnitForCaptures({ demo: true, deviceName }), w.CAPTURES_DEMO)
    /* No unit, or one the computer could not name. */
    for (const deviceName of ['', '   ', '—', '0x13', null, undefined]) assert.equal(w.noUnitForCaptures({ deviceName }), w.CAPTURES_NO_UNIT, String(deviceName))
    assert.equal(w.noUnitForCaptures(), w.CAPTURES_NO_UNIT)
    /* A unit with no NAM block, by its name. */
    assert.equal(w.noUnitForCaptures({ deviceName: 'FM3' }), 'The FM3 has no NAM block, so Preview and Get have nowhere to put a capture. They need an Axe-Fx III, FM9 or AM4 connected.')
    assert.equal(w.noUnitForCaptures({ deviceName: 'VP4' }), w.capturesNoNam('VP4'))
    assert.equal(w.noUnitForCaptures({ deviceName: 'Axe-Fx II' }), w.capturesNoNam('Axe-Fx II'))
    assert.equal(w.CAPTURES_DEMO, 'The demo has no unit to put a capture on. Preview and Get need an Axe-Fx III, FM9 or AM4 connected.')
    assert.equal(w.CAPTURES_NO_UNIT, 'Preview and Get put the capture on your unit, so they need an Axe-Fx III, FM9 or AM4 connected.')
    /* The house rules: plain, short, no dash, no computer said to be needed, nothing an iPhone may not show. The demo's names no VP4 (a reviewer reads it). */
    for (const s of [w.CAPTURES_DEMO, w.CAPTURES_NO_UNIT, w.capturesNoNam('FM3')]) {
      assert.doesNotMatch(s, /—|–|computer|Android|Google|Wear OS|\btested\b|\btried\b|official/i, s)
      assert.ok(s.split(/\s+/).length <= 30, s)
    }
    assert.doesNotMatch(w.CAPTURES_DEMO + w.CAPTURES_NO_UNIT, /VP4/)
  })

  test('TONE3000 with no unit: the line under a capture is a plain note, never the “Not on your Axe-Fx III” card, and is never put through the unit-name swap', async () => {
    const { captureLine } = await import('../mobile/src/lib/captureLine.js')
    const { CAPTURES_DEMO } = await words()
    const base = { working: false, fetching: false, mine: true, at: null, slotSaid: '', name: 'x', halted: null }
    assert.deepEqual(captureLine({ ...base, send: { id: 1, line: '', none: CAPTURES_DEMO } }), [{ note: CAPTURES_DEMO, raw: true }])
    /* Another capture's: nothing under this one. */
    assert.deepEqual(captureLine({ ...base, mine: false, send: { id: 1, line: '', none: CAPTURES_DEMO } }), [])
  })

  for (const [what, setup, sentence] of [
    ['in the demo', { demo: true }, 'CAPTURES_DEMO'],
    ['in the demo of an AM4', { demo: true, deviceName: 'AM4' }, 'CAPTURES_DEMO'],
    ['with no unit linked', { deviceName: '' }, 'CAPTURES_NO_UNIT'],
    ['with an FM3 linked', { deviceName: 'FM3' }, 'FM3'],
    ['with a VP4 linked', { deviceName: 'VP4' }, 'VP4']
  ]) {
    test(`TONE3000 with no unit: ${what}, Preview and Get fetch nothing, send nothing, and say why once`, async () => {
      const w = await words()
      const says = sentence.startsWith('CAPTURES_') ? w[sentence] : w.capturesNoNam(sentence)
      for (const which of ['Preview', 'Get']) {
        const b = await onBench(setup)
        /* What the page's unit-name swap would do in an AM4 demo: the sentence names the three units, and must come through whole. */
        b.H.swap = (t) => (typeof t === 'string' ? t.replaceAll('Axe-Fx III', 'AM4') : t)
        await b.draw()
        /* As the view opens, once, up top. */
        assert.equal(times(b.said(), says), 1, `${which}: not said once as the view opens: ${b.said()}`)
        const btn = b.button(which)
        assert.ok(btn, `no ${which} button`)
        btn.props.onPress()
        await b.draw()
        assert.deepEqual(b.sent(), [], `${which} fetched or sent something: ${JSON.stringify(b.sent())}`)
        assert.deepEqual(b.cards(), [], `${which}: a card was drawn: ${JSON.stringify(b.cards())}`)
        assert.equal(times(b.said(), says), 1, `${which}: not said once, under the capture: ${b.said()}`)
        assert.doesNotMatch(b.said(), /an AM4, FM9 or AM4|Not on your|update the computer app|Sending a capture needs/)
        assert.ok(b.logs().some((l) => l.includes('was not fetched or sent')), 'the log has no line for the tap')
      }
    })
  }

  test('TONE3000 with no unit: an Axe-Fx III, FM9 or AM4 linked sends as it always did, with nothing said up top', async () => {
    const w = await words()
    for (const deviceName of ['Axe-Fx III', 'FM9', 'AM4']) {
      const b = await onBench({ deviceName })
      for (const s of [w.CAPTURES_DEMO, w.CAPTURES_NO_UNIT]) assert.ok(!b.said().includes(s), deviceName)
      b.button('Get').props.onPress()
      await b.wait(8)
      await b.draw()
      const kinds = b.sent().map((l) => l[0])
      assert.ok(kinds.includes('fetch') && kinds.includes('empty') && kinds.includes('install'), `${deviceName}: ${JSON.stringify(b.sent())}`)
    }
  })

  test('TONE3000 with no unit: the fix is what holds it (taken out, the demo fetches the capture and asks the unit)', async () => {
    const out = without(
      "    if (noUnit) {\n      logDebug('tone3000', `capture ${m.id} (${captureLabel(m)}) was not fetched or sent: ${noUnit}`)\n      setSend({ id: m.id, line: '', none: noUnit })\n      return\n    }\n",
      ''
    )
    const b = await onBench({ demo: true, source: out })
    b.button('Preview').props.onPress()
    await b.wait(8)
    await b.draw()
    assert.ok(b.sent().some((l) => l[0] === 'fetch'), 'without the fix the demo still fetches nothing: this test proves nothing')
    /* And the page's own drawing of the note: without the raw branch an AM4 demo's sentence is swapped into nonsense. */
    const { captureLine } = await import('../mobile/src/lib/captureLine.js')
    const src = (await import('node:fs')).readFileSync(new URL('../mobile/src/components/Tone3000Test.js', import.meta.url), 'utf8')
    assert.match(src, /<Note key=\{i\}>\{x\.raw \? x\.note : u\(x\.note\)\}<\/Note>/)
    assert.equal(typeof captureLine, 'function')
  })
}
