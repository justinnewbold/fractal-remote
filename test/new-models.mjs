/**
 * THE MODELS NEWER FIRMWARE BROUGHT, BY THEIR NUMBERS, and how far an AM4's
 * amp boost level goes. "Will you look up the newest firmware for all of the
 * devices that we currently support and see if there's anything we need to
 * update for the new firmwares?" (Justin, 26 December 2026.)
 *
 * A model travels as a number, so a list with one name out of place names
 * every one after it wrong, and picks it wrong. So: what was there stands
 * where it stood, and what is new comes after it.
 */
import assert from 'node:assert/strict'
import { advance, drive } from './bluetooth.mjs'
import { jack } from './am4-quick.mjs'

const lib = (f) => import(`../mobile/src/lib/${f}`)

export function run(test) {
  test('an AM4’s, an FM3’s and an Axe-Fx III’s newer models have their names, after the ones that were there', async () => {
    const { AM4_KNOBS } = await lib('am4-knobs.js')
    const list = (slug, label, at = 0) => AM4_KNOBS[slug].params.filter((r) => r[1] === label && r[4] === 'enum')[at][8]
    const from = (o, a, b) => Array.from({ length: b - a + 1 }, (_, i) => o[a + i])
    const chorus = list('chorus', 'Type')
    assert.deepEqual(from(chorus, 17, 26), ['Tape Flanger', 'Vibrato', 'Japan CE-1 Vibrato', 'Japan CE-1 Chorus', 'Japan CH-1', 'MX234', 'Small Copy', 'Japan CE-2 Bass', 'Rockguy', 'MX134 Stereo'], 'not as a real AM4 lists them (forgefx-midi am4-66p1.walk.json)')
    assert.deepEqual(from(list('amp', 'Type'), 249, 253), ['PVH 6160 Block Clean', 'Brit JVM Crunch Green', 'Brit JVM Crunch Orange', 'Brit JVM Crunch Red', undefined])
    assert.deepEqual(from(list('filter', 'Type'), 17, 20), ['Touch-Wah', 'Ladder Filter', 'Touch-Ladder', undefined])
    /* The order of Fractal's own DynaCab 1.11 file, whose first 45 are the ones the app had. */
    for (const at of [0, 1]) {
      const cabs = list('amp', 'Cab', at)
      assert.equal(Object.keys(cabs).length, 66)
      assert.deepEqual([cabs[0], cabs[44], cabs[45], cabs[57], cabs[58], cabs[65]], ['1x8 5F1 TWEED', '8x10 SV BASS', '1x12 BLANKENSHIP', '4x12 CITRUS 1970S', '1x12 JM G12H PRE-ROLA', '4x12 UBER V30'])
    }
    const [fm3, fm9, iii] = [(await lib('fm3-knobs.js')).FM3_ROSTERS, (await lib('fm9-knobs.js')).FM9_ROSTERS, (await lib('axefx3-knobs.js')).AXE3_ROSTERS]
    /* An FM3 on 13.0 has the amps, drives and choruses an FM9 on 12.0 has, by the same numbers. */
    for (const slug of ['amp', 'drive', 'chorus']) assert.deepEqual(fm3[slug].map((r) => [r[0], r[1]]), fm9[slug].map((r) => [r[0], r[1]]), slug)
    assert.deepEqual(iii.filter.slice(-3).map((r) => [r[0], r[1]]), [[17, 'Touch-Wah'], [18, 'Ladder Filter'], [19, 'Touch-Ladder']])
    /* An FM9 on 13.00 and an Axe-Fx III on 34.00, both in beta when this was written: the same names by the same numbers as an AM4 on 3.00, which has the same DynaCab file. */
    assert.deepEqual(fm9.filter.slice(-3).map((r) => [r[0], r[1]]), iii.filter.slice(-3).map((r) => [r[0], r[1]]))
    const am4Cabs = Object.values(list('amp', 'Cab', 0))
    const { GEN3_TOOLS } = await lib('gen3-tools.js')
    for (const kind of ['fm9', 'axefx3']) assert.deepEqual(GEN3_TOOLS[kind].cabTypes.map((m) => m.name.replace('MAGIK', 'MAGICK')), am4Cabs, kind)
  })

  test('how far an AM4’s boost level goes is told by its own words, and never guessed', async () => {
    const { boostTopOf, withBoostTop } = await lib('am4-edit.js')
    const at = (place, text) => ({ wire: Math.round(place * 65534), text })
    assert.deepEqual([at(0.5, '5.0 dB'), at(0.5, '2.0 dB'), at(1, '+10.0 dB'), at(0.05, '0.2 dB')].map(boostTopOf), [10, 4, 10, 4])
    for (const v of [null, undefined, at(0, '0.0 dB'), at(0.5, 'OFF'), at(0.5, ''), at(0.5, '7.0 dB')]) assert.equal(boostTopOf(v), null)
    const out = { slug: 'amp', named: [{ id: 8, value: 5, norm: 0.5, max: 10 }, { id: 9, value: 5, norm: 0.5, max: 10 }] }
    assert.deepEqual(withBoostTop(out, 4).named, [{ id: 8, value: 2, norm: 0.5, max: 4 }, { id: 9, value: 5, norm: 0.5, max: 10 }])
    assert.equal(withBoostTop(out, 10), out)
    assert.equal(withBoostTop(out, null), out)
  })

  test('over Bluetooth: an amp opened on an AM4 before firmware 3.00 and after it shows the decibels the unit gives, asked once', async () => {
    for (const top of [4, 10]) {
      const chunk = (n) => ({ count: n * 4, values: new Array(n * 4).fill(32767) })
      const t = await jack({ edit: () => true, settings: new Map([[0x3a, chunk(160)], [0x3e, chunk(90)]]), worded: (block, setting, wire) => (block === 0x3a && setting === 8 ? `${((wire / 65534) * top).toFixed(1)} dB` : null) })
      await t.get('/preset')
      await t.get('/preset/blocks')
      const open = () => drive(t.clock, t.wire.request('/preset/blocks/58/params', { editing: true }))
      for (let k = 0; k < 2; k++) {
        const knob = (await open()).named.find((p) => p.id === 8)
        assert.deepEqual([knob.max, knob.value], [top, top / 2], `opened ${k + 1} times on a unit that goes to +${top}`)
        await advance(t.clock, 6000)
      }
      assert.equal(t.unit.state.onesAsked, 1, 'the unit was asked again what it had said')
      assert.ok(t.logs.some((l) => l.includes(`goes to +${top} dB on this AM4`)), t.logs.join('\n'))
    }
  })
}
