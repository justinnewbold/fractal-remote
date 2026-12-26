/**
 * A VP4 DRIVEN AS AN AM4 (lib/features VP4_LIKE_AM4_FOR_EVERYONE, lib/bleWire
 * vp4AsAm4Wire). His MIDI Monitor recording of VP4-Edit (16 December 2026,
 * both sides) showed the AM4's own messages with the model byte 0x14 in place
 * of 0x15. The frame below is the VP4's own answer to the structure read, as
 * it came, and the AM4's own reader has to read it once the byte is swapped.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const H = (s) => s.trim().split(/\s+/).map((x) => parseInt(x, 16))
/* His VP4, preset "Vintage EHFX >": Flanger, Phaser, NAM and Delay in its four slots. */
const VP4_STRUCTURE = H(`f0 00 01 74 14 01 4e 01 00 00 1f 00 00 00 40 01 01 00 00 00 00 04 00 00 00 00 00 00 00 03 56 40 16 50 4a 66 4b 39 68 61 33 59 24 04 2a 21 0c 58 10 0f 44 02 01 00 40 20 10 08 04 02 01 00 40 20 10 08 04 02 01 00 00 4d 34 5c 6e 47 13 15 66 73 10 08 04 02 01 00 40 20 10 08 04 02 01 00 40 20 10 08 04 02 01 00 40 20 10 08 00 05 1b 51 5e 6e 32 48 08 26 0b 10 40 20 10 08 04 02 01 00 40 20 10 08 04 02 01 00 40 20 10 08 04 02 01 00 40 00 21 58 2e 07 23 05 52 6e 10 12 6e 57 13 50 40 20 10 08 04 02 01 00 40 20 10 08 04 02 01 00 40 20 10 08 04 00 02 35 52 6e 32 08 08 77 2b 64 40 20 10 08 04 02 01 00 40 20 10 08 04 02 01 00 40 20 10 08 04 02 01 00 40 20 00 14 40 00 00 01 34 00 00 00 1a 10 00 00 00 46 00 00 00 00 47 f7`)
/* VP4-Edit switching the Flanger (0x52) off, as recorded: the AM4's block on/off write with 0x14. */
const VP4_FLANGER_OFF = H('f0 00 01 74 14 01 52 00 03 00 01 00 00 00 04 00 00 00 10 03 78 2f f7')

export function run(test) {
  /*
   * EVERY BLOCK'S KNOBS, since 3.0.65. For a week only the NAM block had them:
   * his Compressor's Attack, Look-Ahead and Q were taken for knobs that landed
   * somewhere else. They had landed where they were sent (0.525 read as 1,
   * 0.385 as 0, 2.129 as 2: the codec's rounding), and the second write that
   * followed is what moved them. These are the VP4's own answers to VP4-Edit's
   * question for one setting (his recording, 16 December 2026), each with the
   * VP4's words for its value in it.
   */
  test('a VP4’s settings are the AM4’s own, by the VP4’s own words for them, and every block has its knobs', async () => {
    const { editBlock, settingsOf, readAm4One, shown } = await import('../mobile/src/lib/am4-edit.js')
    const said = [
      H('f0 00 01 74 14 01 2e 00 00 00 0d 00 00 00 28 00 7f 67 6e 26 4a 00 00 20 1f 4d 25 63 01 01 48 42 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 3f f7'),
      H('f0 00 01 74 14 01 42 00 01 00 0d 00 00 00 28 00 4c 56 2d 47 2b 18 67 33 1f 0c 66 52 71 40 40 25 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 12 f7'),
      H('f0 00 01 74 14 01 46 00 01 00 0d 00 00 00 28 00 66 13 0d 47 29 4e 33 19 1f 0c 66 02 71 40 40 25 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 23 f7'),
      H('f0 00 01 74 14 01 4e 00 01 00 0d 00 00 00 28 00 7f 5f 6d 47 28 00 00 00 1f 4d 26 02 71 40 40 25 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 7a f7'),
      H('f0 00 01 74 14 01 52 00 0b 00 0d 00 00 00 28 00 61 53 2d 47 29 5e 0f 1b 1f 0c 05 63 11 54 60 20 24 1e 40 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 5d f7'),
      H('f0 00 01 74 14 01 5a 00 0c 00 0d 00 00 00 28 00 79 5e 2d 47 2f 23 4f 73 1f 0c 05 63 41 64 6e 20 24 1e 40 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 7a f7'),
      H('f0 00 01 74 14 01 76 00 0b 00 0d 00 00 00 28 00 3d 45 05 55 22 23 33 23 1e 4c 05 63 41 40 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 44 f7')
    ]
    const words = []
    for (const frame of said) {
      const f = [...frame]
      f[4] = 0x15
      f[f.length - 2] ^= 0x01
      const [code, setting] = [f[6] | (f[7] << 7), f[8] | (f[9] << 7)]
      const one = readAm4One(f, code, setting)
      const row = settingsOf(editBlock(code).slug).find((p) => p.pidHigh === setting)
      assert.ok(one && row, `block ${code}, setting ${setting}`)
      words.push(`${editBlock(code).slug} ${row.label} ${one.text}`)
      assert.ok(Math.abs(shown(row, one.wire) - parseFloat(one.text)) <= 0.051, `${editBlock(code).slug} ${row.label}: the VP4 says ${one.text}, the app ${shown(row, one.wire)}`)
    }
    assert.deepEqual(words, ['compressor Level 5.0 dB', 'reverb Mix 35.0 %', 'delay Mix 30.0 %', 'chorus Mix 50.0 %', 'flanger Rate 0.250 Hz', 'phaser Rate 0.897 Hz', 'drive Gain 0.80'])
    /* His three knobs of 20 December: what was asked is what a check reads, within the check's own tolerance. */
    const comp = settingsOf('compressor')
    for (const [label, asked] of [['Attack Time', 0.525], ['Look-Ahead Time', 0.385], ['Q', 2.129]]) {
      const p = comp.find((x) => x.label === label)
      const place = p.log ? Math.log(asked / p.min) / Math.log(p.max / p.min) : (asked - p.min) / (p.max - p.min)
      assert.ok(Math.abs(shown(p, Math.round(place * 65534)) - asked) <= 0.05, `${label}: asked ${asked}, read ${shown(p, Math.round(place * 65534))}`)
    }
    /* And nothing holds a VP4's knobs back. */
    const src = readFileSync(new URL('../mobile/src/lib/device.js', import.meta.url), 'utf8')
    assert.doesNotMatch(src, /vp4KnobsHeld/)
  })
  test('the computer\'s window calls a VP4 driven as an AM4 a VP4, and its rules still read it as an AM4', async () => {
    const { readFileSync } = await import('node:fs')
    const { describePill } = await import('../src/lib/link.js')
    const { shownName } = await import('../src/lib/shownName.js')
    const { isVp4 } = await import('../shared/vp4-safety.mjs')
    assert.match(readFileSync(new URL('../src/lib/link.js', import.meta.url), 'utf8'), /device\?\.capabilities\?\.shownAs \|\| device\?\.short/)
    const device = { short: 'AM4', name: 'AM4', capabilities: { likeAm4: true, shownAs: 'VP4' } }
    /* "Why would the window at the top of the VP4 say AM4??" (19 December 2026) */
    assert.equal(describePill({ role: 'mac', link: 'connected', status: 'live', device }).unit, 'VP4')
    assert.equal(shownName(device), 'VP4')
    assert.equal(shownName({ short: 'AM4' }), 'AM4', 'a real AM4 is still an AM4')
    assert.equal(isVp4(device), false, 'the VP4\'s plain limits must not come back')
    for (const f of ['../src/App.jsx', '../src/components/Gig.jsx', '../src/components/Onboarding.jsx']) {
      assert.match(readFileSync(new URL(f, import.meta.url), 'utf8'), /shownName\(device\)/, `${f} does not show the unit's own name`)
    }
  })
  test('a VP4 as an AM4: its own structure answer, model byte swapped, is read by the AM4’s own reader with its check byte right', async () => {
    const { swapModel } = await import('../mobile/src/lib/bleWire.js')
    const sx = await import('../mobile/src/lib/fractal-sysex.mjs')
    assert.equal(sx.checksumOk(VP4_STRUCTURE), true)
    const am4 = swapModel(VP4_STRUCTURE, 0x14, 0x15)
    assert.equal(am4[4], 0x15)
    const s = sx.parseAm4Structure(am4)
    assert.deepEqual([s.location, s.scene, s.name, s.slots, s.checksumOk], [2, 0, 'Vintage EHFX >', [0x52, 0x5a, 0xd1, 0x46], true])
    /* And back again is the frame as it came. */
    assert.deepEqual(swapModel(am4, 0x15, 0x14), VP4_STRUCTURE)
    /* The AM4's own on/off write, swapped, is VP4-Edit's recorded frame byte for byte. */
    assert.deepEqual(swapModel(sx.buildAm4Bypass(0x52, true), 0x15, 0x14), VP4_FLANGER_OFF)
  })

  test('a VP4 as an AM4: only the model byte of a Fractal frame of that model is touched', async () => {
    const { swapModel } = await import('../mobile/src/lib/bleWire.js')
    const pc = [0xc0, 0x05]
    assert.deepEqual(swapModel(pc, 0x15, 0x14), pc)
    const fm3 = H('f0 00 01 74 11 0c 7f 13 f7')
    assert.deepEqual(swapModel(fm3, 0x15, 0x14), fm3)
    const half = H('f0 00 01 74 15 01 52')
    assert.deepEqual(swapModel(half, 0x15, 0x14), half, 'a frame with no end is left as it is')
    /* Two frames in one send: both swapped. */
    const two = [...VP4_FLANGER_OFF, ...VP4_FLANGER_OFF]
    const back = swapModel(two, 0x14, 0x15)
    assert.equal(back[4], 0x15)
    assert.equal(back[VP4_FLANGER_OFF.length + 4], 0x15)
  })

  test('a VP4 as an AM4 on the line: every frame leaves as a VP4’s, the unit answers as one, and the screens are told it is a VP4 driven as an AM4', async () => {
    const { onTheLine, drive } = await import('./bluetooth.mjs')
    const t = await onTheLine('am4', { vp4: true, edit: () => true })
    const d = await t.get('/device/detect')
    assert.equal(d.capabilities.shownAs, 'VP4')
    assert.equal(d.capabilities.likeAm4, true)
    assert.equal(t.wire.vp4, true)
    const blocks = await t.get('/preset/blocks')
    assert.ok(Array.isArray(blocks?.blocks ?? blocks), 'the blocks were read')
    await t.post('/preset/blocks/58/bypass', { bypassed: true })
    assert.ok(t.frames().length > 0)
    for (const f of t.frames()) if (f[0] === 0xf0) assert.equal(f[4], 0x14, `a frame left as another unit’s: ${f.map((x) => x.toString(16)).join(' ')}`)
    assert.equal(t.unit.state.frozen, false)
    t.wire.close()
    void drive
  })

  test('a VP4 not driven as an AM4 is the plain-MIDI wire it always was, and the switch is open to every account since 3.0.23', async () => {
    const { createBleWire } = await import('../mobile/src/lib/bleWire.js')
    const sent = []
    const w = createBleWire({ unit: 'vp4', send: (b) => sent.push(b) })
    assert.notEqual(w.vp4, true)
    const f = await import('../mobile/src/lib/features.js')
    assert.equal(f.VP4_LIKE_AM4_FOR_EVERYONE, true, 'the VP4 way is not open to every account')
    const bt = readFileSync(new URL('../mobile/src/lib/bluetooth.js', import.meta.url), 'utf8')
    assert.match(bt, /export const vp4LikeAm4 = \(\) => allUnits === true \|\| VP4_LIKE_AM4_FOR_EVERYONE/)
    assert.match(bt, /vp4AsAm4: asAm4,/)
  })

  test('a VP4 driven as an AM4 is filed apart from the AM4 and named a VP4, and keeps what the AM4’s messages give it', async () => {
    const { deviceSlug, isAm4Like, VP4_LIKE_AM4 } = await import('../shared/device-slug.mjs')
    const asAm4 = { name: 'AM4', short: 'AM4', modelId: 0x15, capabilities: { shownAs: 'VP4', likeAm4: true } }
    assert.equal(deviceSlug(asAm4), 'vp4am4', 'its own drawer, never the AM4’s')
    assert.equal(deviceSlug({ name: 'AM4', short: 'AM4', capabilities: {} }), 'am4', 'a real AM4 is as it was')
    assert.equal(VP4_LIKE_AM4, 'vp4am4')
    assert.equal(isAm4Like('vp4am4'), true)
    assert.equal(isAm4Like('am4'), true)
    assert.equal(isAm4Like('vp4'), false, 'a plain VP4 is not driven by the AM4’s messages')
    const { isVp4 } = await import('../shared/vp4-safety.mjs')
    assert.match(readFileSync(new URL('../src/lib/link.js', import.meta.url), 'utf8'), /device\?\.capabilities\?\.shownAs \|\| device\?\.short/)
    assert.equal(isVp4('vp4am4'), false, 'none of the plain VP4’s limits fall on it')
    const { am4VolumeWay, am4VolumeShut } = await import('../mobile/src/lib/am4Volume.js')
    assert.equal(am4VolumeWay({ slug: 'vp4am4', open: true, demo: false, bluetooth: false, older: false }), 'computer', 'its volume through a computer')
    assert.equal(am4VolumeShut({ slug: 'vp4am4', open: true, demo: false, bluetooth: false, older: true }), 'old')
    const cu = await import('../mobile/src/lib/captureUnit.js')
    assert.equal(cu.unitOfNam(0xd1, 'VP4'), 'VP4', 'the capture tools say VP4')
    assert.equal(cu.unitOfNam(0xd1, 'AM4'), 'AM4')
    assert.equal(cu.firstNamOf('VP4'), 0xd1)
    assert.equal(cu.forUnit('Sent to an Axe-Fx III.', 'VP4'), 'Sent to a VP4.')
    assert.equal(cu.forUnit('An Axe-Fx III slot.', 'VP4'), 'A VP4 slot.')
    assert.equal(cu.forUnit('Sent to an Axe-Fx III.', 'AM4'), 'Sent to an AM4.')
    const tw = await import('../mobile/src/lib/tone3000Words.js')
    assert.equal(tw.noUnitForCaptures({ deviceName: 'VP4', slug: 'vp4am4' }), null, 'TONE3000 sends to a VP4 driven as an AM4')
    assert.match(tw.noUnitForCaptures({ deviceName: 'VP4', slug: 'vp4' }), /The VP4 has no NAM block/, 'a plain VP4 is still refused')
    const { layoutsFor } = await import('../mobile/src/lib/footswitchMirror.js')
    assert.deepEqual(layoutsFor('vp4am4'), ['unit'])
    const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8')
    assert.match(read('../mobile/src/lib/rig.js'), /deviceName: caps\?\.capabilities\?\.shownAs \|\| caps\?\.short \|\| caps\?\.name \|\| ''/, 'the rig names it the AM4')
    assert.match(read('../mobile/src/lib/captureListHere.js'), /st\?\.deviceSlug === 'vp4am4' \? 'vp4'/, 'its captures are listed with the AM4’s')
    assert.match(read('../mobile/src/lib/device.js'), /chainCaps\?\.likeAm4 === true \? list\.filter/, 'Quick build and the chain editor offer it an amp')
    assert.match(read('../src/lib/forgefx.js'), /if \(label\) unitSlug = deviceSlug\(res\)/, 'the browser files it as the AM4')
  })

  test('a VP4 as an AM4 is offered one NAM block, never a second, and NAM 2 is never sent to its slots (18 December 2026)', async () => {
    const chain = await import('../mobile/src/lib/am4-chain.js')
    const own = await import('../mobile/src/lib/ownBlocks.js')
    /* Over Bluetooth or the cable: the AM4's list has both, the VP4's the first only. */
    const names = (list) => list.filter((b) => b.family === 'NAM').map((b) => b.name)
    assert.deepEqual(names(chain.am4Palette(true)), ['NAM', 'NAM 2'])
    assert.deepEqual(names(chain.am4Palette(true, true)), ['NAM'])
    assert.equal(chain.buildAm4Slot(2, chain.AM4_NAM2_PLACE.page, true, true), null, 'NAM 2 can be built for a VP4’s slot')
    assert.ok(chain.buildAm4Slot(2, chain.AM4_NAM_PLACE.page, true, true), 'the VP4’s one NAM block cannot be placed')
    assert.ok(chain.buildAm4Slot(2, chain.AM4_NAM2_PLACE.page, true), 'an AM4 lost its second NAM block')
    const f = chain.buildAm4Slot(2, chain.AM4_NAM2_PLACE.page, true)
    assert.equal(chain.am4SlotAllowed(f, [f], true, true), false, 'the way out lets NAM 2 through to a VP4')
    assert.equal(chain.am4SlotAllowed(f, [f], true), true)
    /* Through a computer: the same, by the VP4's own slug. */
    const base = [{ page: 0x42, name: 'Reverb', slug: 'reverb', family: 'reverb' }]
    assert.deepEqual(names(own.am4NamInPalette(base, 'am4', true)), ['NAM', 'NAM 2'])
    assert.deepEqual(names(own.am4NamInPalette(base, 'vp4am4', true)), ['NAM'])
    /* The wire a VP4 is driven by says so. */
    assert.match(readFileSync(new URL('../mobile/src/lib/bleWire.js', import.meta.url), 'utf8'), /createBleWireFor\(\{ \.\.\.opts, unit: 'am4', oneNam: true,/)
  })
}

