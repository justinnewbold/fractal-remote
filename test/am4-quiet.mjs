/**
 * WHAT AN AM4 IS ASKED AFTER A PRESS, now that it is only what the press
 * changed (ForgeFX src/am4Block.ts; mobile/src/lib/device.js oneKnob, rig.js
 * takeBoost; src/lib/forgefx.js readParam, deviceState.js takeBoost).
 *
 * "After you press buttons on Fractal Remote ... I hear an interruption from
 * my amp and I see something taking place on the app screen" (a customer, 30
 * December 2026, his AM4 through an Orange Pi). Sending a block's settings is
 * what interrupts an AM4's sound, so nothing here may ask for one after a
 * scene, a preset or a knob. The computer's half is counted on the wire in
 * ForgeFX test/drivers/am4-quiet.test.ts.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { advance, drive, seeded } from './bluetooth.mjs'
import { jack } from './am4-quick.mjs'
import { rigOnTheBench } from './mobile.mjs'
import { forgefxOnABench } from './link-now.mjs'

const flat = (f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ')
const WHOLE = /^GET \/preset\/blocks\/\d+\/params$/
const fail = (status) => Object.assign(new Error('no'), { status })
const BOOST = { value: 0, options: [{ value: 0, label: 'OFF' }, { value: 1, label: 'ON' }] }

/* An AM4 through a computer app that says the amp's boost with its pedals, or (`old`) one that does not. */
const am4 = (over = {}) => ({
  short: 'AM4',
  capabilities: { scenes: 4, sceneCount: 4, slotModel: 'linear', slotCount: 4, channelNames: ['A', 'B', 'C', 'D'], meters: { outputLevels: false } },
  namesInChain: false,
  boosts: { A: false, B: true },
  old: false,
  blocks: [
    { slug: 'drive', name: 'Drive 1', effectId: 118, bypassed: true, channel: 'A' },
    { slug: 'amp', name: 'Amp 1', effectId: 58, bypassed: false, channel: 'A', boost: false }
  ],
  amp() {
    return this.blocks[1]
  },
  to(channel, on = this.boosts[channel]) {
    this.boosts[channel] = on
    this.blocks[1] = { ...this.blocks[1], channel, ...(this.old ? {} : { boost: on }) }
  },
  status() {
    return this.blocks.map(({ effectId, bypassed, channel, boost }) => ({ effectId, bypassed, channel, ...(typeof boost === 'boolean' ? { boost } : {}) }))
  },
  params() {
    return { slug: 'amp', named: [], enums: [{ id: 150, name: 'Out Boost', ...BOOST, value: this.boosts[this.amp().channel] ? 1 : 0 }] }
  },
  put(path, body) {
    if (path === '/preset/blocks/58/params/150') this.to(this.amp().channel, body.value === 1)
    return { ok: true }
  },
  ...over
})

export function run(test) {
  test('phone: after a scene on an AM4 its pedals are asked and nothing else: the amp’s boost comes with them, and no block’s settings are read', async () => {
    const { rig, clock, unit, wire, asked } = await rigOnTheBench(am4())
    await clock.advance(0)
    assert.equal(rig.boostNow(), 'off', 'the boost in the chain was not taken')
    assert.equal(asked(WHOLE), 0)
    unit.to('B')
    const went = rig.writeScene(1)
    await clock.advance(3000)
    await went
    assert.equal(rig.boostNow(), 'on', 'the scene’s boost is not on the pedal')
    assert.deepEqual(wire.filter((l) => l !== 'GET /tempo'), ['POST /scene', 'GET /preset/scene-state'], 'more than the pedals was asked after a scene')
    /* One the unit has moved on the same channel is followed too. */
    unit.to('B', false)
    await rig.refreshSceneState()
    assert.equal(rig.boostNow(), 'off', 'the unit’s boost was not believed over the one shown')
    /* And a preset: its chain, and never the amp's settings, though its read is held to be judged. */
    unit.to('A', true)
    const loaded = rig.loadPreset(13)
    await clock.advance(4000)
    await loaded
    assert.equal(rig.boostNow(), 'on')
    assert.equal(asked(WHOLE), 0, 'a preset read the amp’s settings')
    /* A read that is held until the computer's copy is judged says it when it is. */
    const { rig: other, clock: turn, unit: here, asked: count } = await rigOnTheBench(am4({ capabilities: { ...am4().capabilities, meters: { outputLevels: true } }, copy: () => ({ name: 'SONG 12', scenes: ['VERSE', 'CHORUS', '', ''], cells: [] }) }))
    await turn.advance(0)
    here.to('B')
    await other.retryChain()
    await turn.advance(3000)
    assert.equal(other.boostNow(), 'on', 'a read that was held to be judged lost the boost it carried')
    assert.equal(count(WHOLE), 0, 'a read that was held to be judged had the amp’s settings read after it')
  })

  test('phone: a computer app that does not say the boost has it read as before, and a tap is never put back by an answer from before it', async () => {
    const old = am4({ old: true })
    delete old.blocks[1].boost
    const was = await rigOnTheBench(old)
    await was.clock.advance(0)
    was.unit.to('B')
    await was.rig.refreshSceneState()
    await was.clock.advance(0)
    assert.equal(was.rig.boostNow(), 'on')
    assert.equal(was.asked('GET /preset/blocks/58/params'), 1)

    const { rig, clock, unit, asked } = await rigOnTheBench(am4())
    await clock.advance(0)
    /* The pedals asked, the boost tapped while they are on their way, and the answer says what it was. */
    unit.lag = (line) => (line === 'GET /preset/scene-state' ? 400 : 0)
    const before = unit.status()
    unit.status = () => before
    const read = rig.refreshSceneState()
    await clock.advance(50)
    assert.equal(await rig.tapBoost(58), true)
    assert.equal(rig.boostNow(), 'on')
    await clock.advance(1000)
    await read
    assert.equal(rig.boostNow(), 'on', 'an answer from before the tap put Boost off back')
    /* Asked after it, and still from a copy that says off: the tap is believed until the next scene or preset. */
    const again = rig.refreshSceneState()
    await clock.advance(1000)
    await again
    assert.equal(rig.boostNow(), 'on')
    /* And one asked before a tap that a scene has since followed: the tap is not held to any more, and the answer is still the older. */
    const late = rig.refreshSceneState()
    await clock.advance(50)
    assert.equal(await rig.tapBoost(58), true)
    assert.equal(await rig.tapBoost(58), true)
    /* (The bench answers when the wait is over: the first of these is the one asked before the taps.) */
    let said = 0
    unit.status = () => (said++ ? unit.blocks.map(({ effectId, bypassed, channel }) => ({ effectId, bypassed, channel })) : before)
    const scene = rig.writeScene(1)
    await clock.advance(360)
    assert.equal(rig.boostNow(), 'on', 'an answer from before the tap was taken once a scene had followed it')
    await clock.advance(2000)
    await Promise.all([late, scene])
    assert.equal(asked(WHOLE), 0)
  })

  test('phone: a knob let go of on an AM4 is checked by one question about that knob; the whole block only where that one is not answered', async () => {
    const GAIN = { id: 11, name: 'Gain', min: 0, max: 10, value: 5 }
    const knobs = { 11: 5 }
    const { device, wire, unit, log } = await rigOnTheBench(
      am4({
        put(path, body) {
          knobs[11] = body.value * 10
          return { ok: true }
        },
        params: () => ({ slug: 'amp', named: [{ ...GAIN, value: knobs[11] }], enums: [] }),
        one: (eid, id) => ({ id, value: knobs[id], norm: knobs[id] / 10 })
      })
    )
    const turn = async (value) => {
      wire.length = 0
      return device.setParamConfirmed(58, 11, value, GAIN)
    }
    const ONE = 'GET /preset/blocks/58/params/11'
    const PUT = 'PUT /preset/blocks/58/params/11'
    const ALL = 'GET /preset/blocks/58/params'
    const took = await turn(7)
    assert.deepEqual({ ...took, one: { ...took.one } }, { ok: true, continuous: true, retried: false, one: { value: 7, norm: 0.7 } })
    assert.deepEqual(wire, [PUT, ONE])
    /* One the unit did not answer that way: the block, that time, and the short question again the next. */
    unit.one = () => {
      throw fail(504)
    }
    assert.deepEqual(await turn(6), { ok: true, continuous: true, retried: false }, 'a value read out of the block is said to be read by itself')
    assert.deepEqual(wire, [PUT, ONE, ALL])
    /* An answer for another knob, and a computer app from before 3.0.88, which answers with its web page: never believed, and not asked again. */
    for (const odd of [{ id: 12, value: 4, norm: 0.4 }, '<!doctype html>']) {
      unit.one = () => odd
      assert.equal((await turn(4)).ok, true)
      assert.deepEqual(wire, [PUT, ONE, ALL])
      assert.equal((await turn(3)).ok, true)
      assert.deepEqual(wire, [PUT, ALL], 'asked again of a computer that has no such answer')
      wire.length = 0
      await device.detect()
    }
    /* A unit found again is asked it again. */
    unit.one = (eid, id) => ({ id, value: knobs[id], norm: knobs[id] / 10 })
    assert.equal((await turn(2)).one.value, 2)
    assert.ok(!log.some((l) => /did not take/.test(l)), log.join('\n'))
  })

  test('phone: only an AM4 is asked for one knob: an FM3’s blocks are read as they were, and an AM4’s own level keeps its own way', async () => {
    const { device, wire } = await rigOnTheBench({ capabilities: { scenes: 8, gridRouting: true }, put: () => ({ ok: true }), params: () => ({ named: [{ id: 11, value: 7 }], enums: [] }), one: () => assert.fail('an FM3 was asked for one knob') })
    assert.equal((await device.setParamConfirmed(58, 11, 7, { id: 11, name: 'Gain', min: 0, max: 10 })).ok, true)
    assert.deepEqual(wire, ['PUT /preset/blocks/58/params/11', 'GET /preset/blocks/58/params'])
    assert.match(flat('mobile/src/lib/device.js'), /async function oneKnob\(eid, paramId\) \{ if \(!onAm4\(\) \|\| am4LevelHere\(eid, paramId\) \|\| am4Block\(Number\(eid\)\)\?\.own\) return null/)
  })

  test('phone: a NAM knob on an AM4, and a Pitch block’s, is checked by its block’s own read at once: the one question both ends turn down for them is never asked', async () => {
    const LEVEL = { id: 0, name: 'Level', min: -80, max: 20, value: 0 }
    let holds = 0
    const { device, wire, log } = await rigOnTheBench(
      am4({
        put(path, body) {
          holds = -80 + body.value * 100
          return { ok: true }
        },
        params: () => ({ slug: 'nam', named: [{ ...LEVEL, value: holds }], enums: [] }),
        /* As the computer app answers it for these blocks, in words that blame the unit. */
        one: () => {
          throw fail(504)
        }
      })
    )
    for (const eid of [209, 210, 110, 74]) {
      wire.length = 0
      assert.equal((await device.setParamConfirmed(eid, 0, -10, LEVEL)).ok, true)
      assert.deepEqual(wire, [`PUT /preset/blocks/${eid}/params/0`, `GET /preset/blocks/${eid}/params`], `block ${eid} was asked for one setting first`)
    }
    /* An amp's knob still is, as its block's settings are what an AM4's sound is interrupted by. */
    wire.length = 0
    await device.setParamConfirmed(58, 0, -10, LEVEL)
    assert.ok(wire.includes('GET /preset/blocks/58/params/0'), wire.join(' | '))
    assert.ok(!log.some((l) => /did not take/.test(l)), log.join('\n'))
  })

  test('browser: the same two rules: the boost comes with the pedals, and one knob is checked by itself', async () => {
    const ds = await import('../src/lib/deviceState.js')
    const unit = am4()
    let reads = 0
    let hold = null
    const settled = () => new Promise((go) => setImmediate(go))
    ds.reset()
    ds.attachDriver({
      unitSlug: () => 'am4',
      presetBlocks: async () => unit.blocks.map((b) => ({ ...b })),
      sceneState: async () => {
        const said = unit.status()
        if (hold) await hold
        return said
      },
      blockParams: async () => (reads++, unit.params()),
      setAmpBoost: async (ask) => unit.put(ask.path, ask.body),
      getScene: async () => ({ index: 0, names: [] })
    })
    ds.set({ preset: { number: 12, name: 'SONG' } })
    await ds.refreshBlocks()
    await settled()
    assert.equal(ds.boostNow(), 'off')
    unit.to('B')
    await ds.refreshSceneState()
    assert.equal(ds.boostNow(), 'on')
    unit.to('B', false)
    await ds.refreshSceneState()
    assert.equal(ds.boostNow(), 'off')
    let go
    hold = new Promise((done) => (go = done))
    const read = ds.refreshSceneState()
    await ds.tapBoost(58)
    go()
    await read
    assert.equal(ds.boostNow(), 'on', 'an answer from before the tap was put over it')
    assert.equal(reads, 0, 'the amp’s settings were read for its boost')
    /* App's own read hands its list over the same way, and one with no boost in it is read. */
    hold = null
    ds.boostFrom([{ effectId: 58, channel: 'B' }], ds.boostAsked())
    await settled()
    assert.equal(reads, 0, 'a boost just tapped was read over')
    ds.reset()

    const { ffx, relay } = await forgefxOnABench()
    const asked = []
    const held = { 11: 5 }
    let one = (id) => ({ id, value: held[id], norm: held[id] / 10 })
    relay.answer = (path, o = {}) => {
      const line = `${o.method || 'GET'} ${path}`
      if (path === '/device/detect') return { connected: true, name: unit.short, short: unit.short, capabilities: unit.capabilities }
      asked.push(line)
      if (o.method === 'PUT') return (held[11] = JSON.parse(o.body).value * 10), { ok: true }
      if (path === '/preset/blocks/58/params') return { slug: 'amp', named: [{ id: 11, value: held[11] }], enums: [] }
      if (path === '/preset/blocks/58/params/11') return one(11)
      return {}
    }
    await ffx.detect()
    const turn = async (v) => {
      asked.length = 0
      return ffx.setParamConfirmed(58, 11, v, { id: 11, name: 'Gain', min: 0, max: 10 })
    }
    const [PUT, ONE, ALL] = ['PUT /preset/blocks/58/params/11', 'GET /preset/blocks/58/params/11', 'GET /preset/blocks/58/params']
    assert.deepEqual((await turn(7)).one, { value: 7, norm: 0.7 })
    assert.deepEqual(asked, [PUT, ONE])
    one = () => '<!doctype html>'
    assert.equal((await turn(4)).one, undefined)
    assert.deepEqual(asked, [PUT, ONE, ALL])
    await turn(3)
    assert.deepEqual(asked, [PUT, ALL])
    unit.short = 'FM3'
    unit.capabilities = { scenes: 8, gridRouting: true }
    one = () => assert.fail('an FM3 was asked for one knob')
    await ffx.detect()
    assert.equal((await turn(2)).ok, true)
    assert.deepEqual(asked, [PUT, ALL])
  })

  test('Bluetooth: a setting asked by itself is read under the bits an AM4 lays over a small number: a list’s, and a whole step’s, never a knob’s place', async () => {
    const e = await import('../mobile/src/lib/am4-edit.js')
    const read = (p, wire) => e.registerFromEach(p.code, p.pidLow, new Map([[p.pidHigh, wire]])).values[p.pidHigh]
    const all = ['amp', 'delay', 'reverb', 'drive'].flatMap((slug) => e.settingsOf(slug).map((p) => ({ ...p, code: { amp: 0x3a, delay: 0x46, reverb: 0x42, drive: 0x76 }[slug] })))
    const mode = all.find((p) => p.label === 'Bypass Mode' && p.enumValues?.[3])
    assert.deepEqual([read(mode, 0x7f03), read(mode, 3), read(mode, 0)], [3, 3, 0])
    const step = all.find((p) => e.isWholeAm4(p) && p.min >= 0 && p.max < 256)
    assert.deepEqual([read(step, 0x7f00 | step.max), read(step, step.max), read(step, 0x7f00 | 255)], [step.max, step.max, 0x7fff])
    const knob = all.find((p) => p.label === 'Gain' || p.label === 'Mix')
    assert.equal(read(knob, 0x7f03), 0x7f03)
  })

  test('Bluetooth: one knob is asked by its own short question and is what the whole block says, for every knob of an amp and a drive', async () => {
    const { settingsOf } = await import('../mobile/src/lib/am4-edit.js')
    const random = seeded(31)
    const held = new Map()
    for (const [slug, reg] of [['amp', 0x3a], ['amp', 0x3e], ['drive', 0x76]]) {
      const own = settingsOf(slug).filter((p) => p.pidLow === reg && p.pidHigh < 0x700)
      const stride = Math.max(...own.map((p) => p.pidHigh)) + 3
      const values = Array.from({ length: stride * 4 }, () => Math.floor(random() * 65535))
      for (const p of own) {
        const numbers = p.unit === 'enum' ? Object.keys(p.enumValues ?? {}).map(Number) : []
        for (let ch = 0; numbers.length && ch < 4; ch++) values[ch * stride + p.pidHigh] = numbers[Math.floor(random() * numbers.length)]
      }
      held.set(reg, { count: stride * 4, values })
    }
    const t = await jack({ edit: () => true, settings: held })
    await t.get('/preset')
    await t.get('/preset/blocks')
    const ask = (path) => drive(t.clock, t.wire.request(path, { editing: true }))
    for (const code of [0x3a, 0x76]) {
      const all = await ask(`/preset/blocks/${code}/params`)
      const from = t.sent.length
      for (const k of all.named) {
        const one = await ask(`/preset/blocks/${code}/params/${k.id}`)
        assert.deepEqual([one.id, one.value], [k.id, k.value], `${k.name} by itself is not what the block says`)
        assert.ok(Math.abs(one.norm - k.norm) < 1e-9, k.name)
      }
      const sent = t.sent.slice(from).map((s) => s.bytes)
      assert.equal(sent.filter((b) => b[5] === 0x1f).length, 0, 'the whole block was read for one knob')
      assert.equal(sent.filter((b) => b[10] === 0x0d).length, all.named.length, 'not one question a knob')
      /* A list is no knob, and a setting nobody named is not asked for. */
      for (const id of [all.enums.find((e) => e.id !== 0xffff).id, 0x3fff]) {
        const at = t.sent.length
        await assert.rejects(ask(`/preset/blocks/${code}/params/${id}`), (e) => e.status === 404)
        assert.equal(t.sent.length, at, 'something was sent for it')
      }
    }
    await assert.rejects(ask('/preset/blocks/78/params/1'), (e) => e.status === 409, 'a block that is not in the preset')
    assert.equal(t.unit.state.frozen, false)
    await advance(t.clock, 100)
  })

  test('Edit, at both ends, puts the checked knob on screen and does not read the block again; a miss still does', () => {
    assert.match(flat('mobile/src/screens/Edit.js'), /if \(!res\.one\) fresh = await blockParams\(eid\)/)
    assert.match(flat('mobile/src/screens/Edit.js'), /\} else if \(res\.one\) \{ setParams\(\(prev\) => prev\.map\(\(q\) => \(q\.id === p\.id \? \{ \.\.\.q, \.\.\.res\.one \} : q\)\)\) \} else \{/)
    assert.match(flat('src/components/Console.jsx'), /const fresh = res\.one \? null : await blockParams\(eid\)/)
    assert.match(flat('src/components/Console.jsx'), /setParams\(\(prev\) => \(res\.one \? prev\.map\(\(q\) => \(q\.id === p\.id \? \{ \.\.\.q, \.\.\.res\.one \} : q\)\) : fresh\?\.named \|\| \[\]\)\)/)
  })
}
