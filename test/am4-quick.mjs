/**
 * AN AM4 OVER BLUETOOTH, QUICKER (3.0.56): lib/bleWire askEach, am4Placed,
 * lookAgain, am4Scene and am4SceneNames, and lib/rig AM4_SETTLE_MS.
 *
 * A customer's email said Bluetooth was slow, and then: "That's the set up I
 * use for my AM4" (24 December 2026: an AM4 through a CME WIDI Jack). Two logs
 * of Justin's own VP4 through a WIDI Jack, driven by the AM4's code, had where
 * the time went: every pedal's on and off
 * and channel asked one at a time across the Bluetooth hop, and the scene
 * names read out of the stored preset whole, four seconds with nothing else
 * sent, nine seconds after landing on a preset.
 *
 * Everything here is run: the real wire (and at the end the app's real store
 * and device layer over it) against the pretend AM4 of test/bluetooth.mjs, at
 * the end of a pretend WIDI Jack: 31,250 baud each way with one message on
 * the cable at a time, and the Bluetooth hop's own time on top. NOBODY HAS
 * SEEN IT ON A UNIT: what a VP4 did is from a recording of VP4-Edit.
 */
import assert from 'node:assert/strict'
import { advance, drive, onTheLine } from './bluetooth.mjs'
import { rigOnTheBench } from './mobile.mjs'

const WIRE = '../mobile/src/lib/bleWire.js'
/* What a MIDI cable carries in a millisecond. */
const CABLE = 3.125
/* Each way over a WIDI Jack, as his logs had it. */
const HOP = 24
const BLOCKS = [0x3a, 0x76, 0x77, 0x42]
const CH = 'ABCD'

/* How the pedals stand on each of four scenes, every one different: what preset and scene the unit is on says which. */
const LOOKS = [0, 1, 2, 3].map((s) => ({
  bypass: new Map(BLOCKS.map((b, i) => [b, (s + i) % 2 === 0])),
  channel: new Map(BLOCKS.map((b, i) => [b, (s + i) % 4]))
}))
const pedals = (look) => BLOCKS.map((b) => ({ effectId: b, bypassed: look.bypass.get(b), channel: CH[look.channel.get(b)] }))

/**
 * An AM4 at the end of a WIDI Jack. `loses(frame)` is an answer that never
 * arrives, and `drops(frame)` a message that never gets to the unit; `deaf` a
 * unit that misses whatever reaches it while it is still sending; `think` how
 * long it takes over each message first; `lag` how long its pedals go on
 * answering for the scene or preset it has just left. `asks()` is what has
 * been asked, by name, with when, and `reached` what got to the unit;
 * `freeze(ms)` a link that stands still that long, both ways, and then hands
 * over everything in its order.
 */
async function jack({ hop = HOP, loses = () => false, drops = () => false, deaf = false, think = 0, lag = 0, ...options } = {}) {
  let t = null
  let out = 0
  let frozen = 0
  const say = (bytes, after = 0) => {
    const now = t.clock.now()
    const from = Math.max(now + after, out)
    out = from + bytes.length / CABLE
    return loses(bytes) ? 0 : t.say(bytes, Math.max(from + hop, frozen) - now)
  }
  t = await onTheLine('am4', { rate: CABLE, say, ...options })
  const { state } = t.unit
  state.slots = [...BLOCKS]
  const looks = LOOKS.map((l) => ({ bypass: new Map(l.bypass), channel: new Map(l.channel) }))
  const on = () => (state.location + state.scene) % 4
  let left = null
  const answers = () => looks[left && t.clock.now() < left.until ? left.look : on()]
  Object.defineProperty(state, 'bypass', { get: () => answers().bypass })
  Object.defineProperty(state, 'channel', { get: () => answers().channel })
  const missed = []
  const reached = []
  const hear = t.unit.hear
  t.unit.hear = (b) => {
    if (drops(b)) return
    t.clock.setTimeout(() => {
      if (deaf && t.clock.now() < out) return missed.push(b)
      t.clock.setTimeout(() => {
        const was = on()
        reached.push(b)
        hear(b)
        if (lag && on() !== was) left = { look: was, until: t.clock.now() + lag }
      }, think)
    }, Math.max(hop + b.length / CABLE, frozen - t.clock.now()))
  }
  const freeze = (ms) => (frozen = t.clock.now() + ms)
  const asks = (from = 0) => t.sent.slice(from).map((s) => ({ at: s.at, what: t.sx.am4Allowed(s.bytes)?.name ?? 'a short message', block: s.bytes[6] | (s.bytes[7] << 7), bytes: s.bytes }))
  return Object.assign(t, { missed, reached, asks, freeze, now: () => looks[on()] })
}
const PEDAL_READS = ['block on/off read', 'block channel read']
/* A tap, with a tap's own deadline, as lib/device sends one. */
const TAP_MS = 1500
const scene = (t, index) => t.wire.request('/scene', { method: 'POST', body: JSON.stringify({ index }), deadline: t.clock.now() + TAP_MS })
const states = (t) => t.wire.request('/preset/scene-state')
/* A scene as the rig changes one: the write, then the small read of the pedals. */
const change = (t, index) => drive(t.clock, scene(t, index).then(() => states(t)))
/* A preset the same way: the write, which preset and scene it is on now, and the pedals 300 ms after the write (lib/rig AM4_SETTLE_MS). */
const load = async (t, number) => {
  const at = t.clock.now()
  await t.post('/preset/select', { number })
  await t.get('/preset')
  await t.get('/scene')
  await advance(t.clock, Math.max(0, at + 300 - t.clock.now()))
  return (await t.get('/preset/blocks')).map(({ effectId, bypassed, channel }) => ({ effectId, bypassed, channel }))
}
const linesOf = (t, re) => t.logs.filter((l) => re.test(l))

/*
 * THE WHOLE APP'S SIDE OF IT: the real store and device layer (lib/rig,
 * lib/device, on test/mobile.mjs's bench) over the real wire over the
 * pretend AM4, on one clock.
 */
async function phone(over = {}) {
  const b = await rigOnTheBench({ short: 'AM4', capabilities: { scenes: 4, sceneCount: 4, slotModel: 'linear' }, namesInChain: false, scenes: ['', '', '', ''] })
  const t = await jack({ clock: b.clock, edit: () => true, ...over })
  for (let n = 0; n < 104; n++) {
    t.unit.state.stored.set(n, `SONG ${n}`)
    t.unit.state.sceneNames.set(n, [`Clean ${n}`, `Lead ${n}`, '', ''])
  }
  b.ble.__wire(t.wire)
  t.wire.subscribe((e) => b.rig.handleEvent(e))
  t.wire.startPolls()
  b.rig.refreshAll().catch(() => {})
  await b.clock.advance(5000)
  const right = () => {
    const s = b.rig.getState()
    return s.allBlocks.length === 4 && s.allBlocks.every((x) => x.bypassed === t.now().bypass.get(x.effectId) && x.channel === CH[t.now().channel.get(x.effectId)])
  }
  const until = async (is, most = 6000) => {
    const from = b.clock.now()
    while (!is() && b.clock.now() - from < most) await b.clock.advance(5)
    return b.clock.now() - from
  }
  return { ...b, t, right, until }
}

export { BLOCKS, CH, jack, load, phone, pedals, scene, states, TAP_MS }

export function run(test) {
  test('an AM4’s scene names come with the answer that says which preset it is on: nothing more is asked, and never for another preset', async () => {
    const t = await jack()
    const structures = () => t.asks().filter((a) => a.what === 'structure read').length
    assert.deepEqual(await t.get('/preset'), { number: 5, name: 'Clean Room' })
    assert.deepEqual(await t.get('/scene'), { index: 1, number: 5, names: ['CLEAN', 'CRUNCH', 'LEAD BOOST', ''] })
    assert.deepEqual(await t.get('/presets/5/scenes'), { number: 5, names: ['CLEAN', 'CRUNCH', 'LEAD BOOST', ''] })
    assert.equal(structures(), 1, 'the names took another question')
    /* A scene renamed on the unit since: as it is there now, and one small question for it. */
    t.unit.state.sceneNames.set(5, ['CLEAN', 'CRUNCH', 'SOLO', ''])
    await advance(t.clock, 3000)
    const [from, at] = [t.sent.length, t.clock.now()]
    assert.deepEqual((await t.get('/presets/5/scenes')).names, ['CLEAN', 'CRUNCH', 'SOLO', ''])
    assert.deepEqual(t.asks(from).map((a) => a.what), ['structure read'])
    assert.ok(t.clock.now() - at < 200, `the names took ${t.clock.now() - at} ms`)
    /* A preset it is not on: it names only the one it is on, so that is refused, never answered with this one's. */
    await assert.rejects(t.get('/presets/6/scenes'), (e) => e.status === 409)
    /* Scenes with no names are an answer, and the stored preset is not read whole for them. */
    t.unit.state.location = 6
    await advance(t.clock, 3000)
    assert.deepEqual(await t.get('/presets/6/scenes'), { number: 6, names: ['', '', '', ''] })
    assert.deepEqual(await t.get('/scene'), { index: 1, number: 6, names: ['', '', '', ''] })
    await advance(t.clock, 20000)
    assert.deepEqual(t.unit.state.dumped, [], 'a stored preset was read whole with nobody asking')
    /* Refresh names pressed: asked afresh, and with names there the stored preset is still left alone. */
    t.unit.state.location = 5
    await advance(t.clock, 3000)
    await t.get('/preset')
    t.unit.state.sceneNames.set(5, ['CLEAN', 'CRUNCH', 'FRESH', ''])
    t.wire.forgetSceneNames()
    assert.deepEqual((await t.get('/presets/5/scenes')).names, ['CLEAN', 'CRUNCH', 'FRESH', ''], 'Refresh names was answered from a moment before')
    assert.deepEqual(t.unit.state.dumped, [])
    assert.equal(t.unit.state.frozen, false)
  })

  test('an AM4’s scene names from a damaged answer are not believed until two agree', async () => {
    const t = await jack()
    /* The first answer comes with a letter of a scene's name changed on the way, its checksum no longer right. */
    let damage = 1
    const heard = t.wire.heard
    t.wire.heard = (f) => heard(f.length === 238 && damage-- > 0 ? f.map((b, i) => (i === 16 + 100 ? b ^ 1 : b)) : f)
    const first = await t.get('/scene')
    assert.ok(first.index === 1 && first.names === undefined, `names off a damaged answer were handed on: ${JSON.stringify(first)}`)
    assert.deepEqual((await t.get('/presets/5/scenes')).names, ['CLEAN', 'CRUNCH', 'LEAD BOOST', ''], 'they were not asked for again')
  })

  test('after a scene an AM4’s pedals are asked close together, each once the last one’s answer has had its time on the MIDI cable, and the slots are not asked for again', async () => {
    const t = await jack()
    await t.get('/preset/blocks')
    await advance(t.clock, 1500)
    const [from, at] = [t.sent.length, t.clock.now()]
    assert.deepEqual(await change(t, 2), pedals(t.now()))
    const took = t.clock.now() - at
    assert.ok(took < 330, `the pedals took ${took} ms after a scene; one at a time they took 640 and the slots 150 more`)
    const asked = t.asks(from)
    assert.deepEqual(asked.map((a) => a.what), ['scene change', ...BLOCKS.flatMap(() => PEDAL_READS)], 'something else was asked, or asked twice')
    assert.deepEqual(asked.slice(1).map((a) => a.block), BLOCKS.flatMap((b) => [b, b]))
    /* Never faster than the unit can answer: 64 bytes for an on or off, 80 for a channel. */
    for (let i = 1; i + 1 < asked.length; i++) {
      const [gap, bytes] = [asked[i + 1].at - asked[i].at, asked[i].what === 'block on/off read' ? 64 : 80]
      assert.ok(gap >= bytes / CABLE, `asked ${gap} ms after a question whose answer takes ${bytes / CABLE} ms to send`)
      assert.ok(gap < bytes / CABLE + 8, `${gap} ms between two questions: waited for the answer to come back`)
    }
    assert.equal(t.unit.state.frozen, false)
  })

  test('no more than four questions are ever out at once, however long the Bluetooth hop; on the unit’s own USB cable the next goes as the last is answered', async () => {
    const { EACH_MOST } = await import(WIRE)
    assert.equal(EACH_MOST, 4)
    const far = await jack({ hop: 150 })
    assert.deepEqual(await drive(far.clock, states(far)), pedals(far.now()))
    /* No answer is back sooner than two hops after its question: how many were out as each one went. */
    const asked = far.asks().filter((a) => PEDAL_READS.includes(a.what))
    const out = asked.map((q) => asked.filter((a) => a.at <= q.at && q.at < a.at + 300).length)
    assert.equal(asked.length, 8)
    assert.equal(Math.max(...out), EACH_MOST, `${out} out at a time`)
    /* The unit's own USB port into the phone: no cable time and no hop. */
    const usb = await onTheLine('am4', { delay: 2 })
    await usb.get('/preset/blocks')
    const at = usb.clock.now()
    await drive(usb.clock, states(usb))
    assert.ok(usb.clock.now() - at < 60, `the pedals took ${usb.clock.now() - at} ms over the unit’s own USB cable`)
  })

  test('a pedal tapped while the others are being read goes first, and is never lit the wrong way by an answer from before the tap', async () => {
    for (const [eid, when] of [[0x3a, 'its question already answered'], [0x76, 'its question out'], [0x42, 'its question still to come']]) {
      const t = await jack()
      await t.get('/preset/blocks')
      await advance(t.clock, 1500)
      const reading = drive(t.clock, scene(t, 2).then(() => states(t)))
      await advance(t.clock, 165)
      const want = !t.now().bypass.get(eid)
      const from = t.sent.length
      const tapped = t.clock.now()
      const tap = t.wire.request(`/preset/blocks/${eid}/bypass`, { method: 'POST', body: JSON.stringify({ bypassed: want }) })
      const said = await reading
      await drive(t.clock, tap)
      const [first] = t.asks(from)
      assert.equal(first.what, 'block on/off', `${when}: ${first.what} went before the tap`)
      assert.ok(first.at - tapped <= 130, `${when}: the tap waited ${first.at - tapped} ms`)
      assert.deepEqual(said, pedals(t.now()), `${when}: the pedals were lit as they were before the tap`)
      assert.equal(said.find((b) => b.effectId === eid).bypassed, want)
    }
    /* And a channel picked meanwhile. */
    const t = await jack()
    await t.get('/preset/blocks')
    await advance(t.clock, 1500)
    const reading = drive(t.clock, scene(t, 2).then(() => states(t)))
    await advance(t.clock, 165)
    const pick = t.wire.request(`/preset/blocks/${0x3a}/channel`, { method: 'POST', body: JSON.stringify({ channel: 'D' }) })
    assert.equal((await reading)[0].channel, 'D')
    await drive(t.clock, pick)
  })

  test('an answer lost on the way is asked for again by itself, and said in the log', async () => {
    let drop = 1
    const t = await jack({ loses: (f) => f.length === 80 && f[6] === 0x76 && f[7] === 0 && drop-- > 0 })
    await t.get('/preset/blocks')
    assert.deepEqual(await change(t, 3), pedals(t.now()))
    assert.equal(t.asks().filter((a) => a.what === 'block channel read' && a.block === 0x76).length, 3, 'asked for once with each read, and once more for the lost one')
    assert.deepEqual(linesOf(t, /asked close together/), ['1 of 8 questions asked close together went unanswered (block 76’s channel)'])
    /* One that came damaged is said as that. */
    let spoil = 1
    const d = await jack()
    const heard = d.wire.heard
    d.wire.heard = (f) => (f.length === 80 && f[6] === 0x76 && spoil-- > 0 ? heard(f.map((b, i) => (i === f.length - 2 ? b ^ 1 : b))) : heard(f))
    assert.deepEqual((await d.get('/preset/blocks')).map((b) => b.channel), pedals(d.now()).map((b) => b.channel))
    assert.deepEqual(linesOf(d, /asked close together/), ['1 of 8 questions asked close together went unanswered (block 76’s channel): 80 bytes came in meanwhile, 1 whole message that was not its answer (the last 80 bytes, function 0x01, ITS CHECKSUM WRONG)'])
  })

  test('a unit that misses questions while it is talking is asked one at a time from then on that connection, and every answer is right all along', async () => {
    const t = await jack({ deaf: true, think: 12 })
    await t.get('/preset/blocks')
    for (const index of [2, 3, 0, 1]) assert.deepEqual(await change(t, index), pedals(t.now()))
    assert.ok(t.missed.length > 0, 'the pretend unit missed nothing')
    const off = linesOf(t, /; asked one at a time from here on this connection$/)
    assert.equal(off.length, 1, t.logs.filter((l) => /asked/.test(l)).join('\n'))
    /* One at a time: each question after the last one's answer is back. */
    const [from, misses] = [t.sent.length, t.missed.length]
    assert.deepEqual(await change(t, 2), pedals(t.now()))
    const asked = t.asks(from).slice(1)
    for (let i = 1; i < asked.length; i++) assert.ok(asked[i].at - asked[i - 1].at >= 2 * HOP + 64 / CABLE, 'two questions were out at once')
    assert.equal(t.missed.length, misses, 'a question was missed by a unit asked one at a time')
    /* The next connection finds out for itself. */
    t.reconnect()
    const again = t.sent.length
    await t.get('/preset/blocks')
    const gaps = t.asks(again).filter((a) => PEDAL_READS.includes(a.what)).map((a, i, all) => (i ? a.at - all[i - 1].at : 99))
    assert.ok(Math.min(...gaps) < 2 * HOP, 'a new connection was held to what the last one found')
  })

  test('the slots an AM4 last said are used for five seconds, then asked for again; a preset change or a block moved forgets them at once', async () => {
    const { SLOTS_KNOWN_MS } = await import(WIRE)
    const t = await jack()
    await t.get('/preset/blocks')
    await advance(t.clock, SLOTS_KNOWN_MS + 100)
    let from = t.sent.length
    /* A block added at the unit since: its pedal is asked about too. */
    t.unit.state.slots = [0x3a, 0x76, 0x77, 0x46]
    assert.deepEqual((await change(t, 2)).map((b) => b.effectId), [0x3a, 0x76, 0x77, 0x46])
    assert.equal(t.asks(from).filter((a) => a.what === 'structure read').length, 1)
    /* Another preset, its blocks there from the moment it is: never the last one's slots. */
    Object.defineProperty(t.unit.state, 'slots', { get: () => (t.unit.state.location === 6 ? [0x76, 0, 0, 0] : [0x3a, 0x76, 0x77, 0x46]), set: () => {}, configurable: true })
    from = t.sent.length
    await t.post('/preset/select', { number: 6 })
    await advance(t.clock, 100)
    assert.deepEqual((await drive(t.clock, states(t))).map((b) => b.effectId), [0x76])
    assert.equal(t.asks(from).filter((a) => a.what === 'block on/off read').length, 1, 'the last preset’s blocks were asked about')
  })

  test('a preset chosen asks an AM4 which preset it is on once, on a slow link too: the log’s own check goes by that answer', async () => {
    for (const hop of [HOP, 150]) {
      const t = await jack({ hop })
      await t.get('/preset/blocks')
      const from = t.sent.length
      assert.deepEqual(await load(t, 11), pedals(t.now()))
      await advance(t.clock, 1500)
      assert.equal(t.asks(from).filter((a) => a.what === 'structure read').length, 1, `${hop} ms away it was asked twice`)
      assert.ok(t.logs.includes('the AM4 is on C04'), 'where it landed is not in the log')
    }
  })

  test('a scene tapped over one whose pedals are still being read: the first read stops and says nothing, the second is right', async () => {
    const t = await jack()
    await t.get('/preset/blocks')
    await advance(t.clock, 1500)
    const first = drive(t.clock, scene(t, 2).then(() => states(t)))
    await advance(t.clock, 120)
    const from = t.sent.length
    const second = drive(t.clock, scene(t, 3).then(() => states(t)))
    assert.deepEqual(await first, [], 'the pedals of a scene already left were handed on')
    assert.deepEqual(await second, pedals(t.now()))
    assert.equal(t.asks(from)[0].what, 'scene change', 'the second scene waited behind the first one’s questions')
    assert.equal(t.asks(from).length, 9, 'the first scene’s questions went on being asked')
  })

  test('the first few scenes and presets on a connection are looked at twice: the same, and the log says so and nothing more is done', async () => {
    const { AM4_LOOKS } = await import(WIRE)
    const t = await jack()
    await t.get('/preset/blocks')
    for (let k = 0; k < AM4_LOOKS + 2; k++) {
      await change(t, (k + 2) % 4)
      await advance(t.clock, 1300)
    }
    assert.deepEqual(linesOf(t, /^the pedals asked/), [1, 2, 3].map((n) => `the pedals asked 40 ms after the scene was chosen were the same 600 ms after it, ${n} of 3`))
    /* Each preset opens on another scene than the one the unit was on, which is part of choosing it. */
    const presetLooks = () => linesOf(t, /^the pedals asked 300 ms after the preset was chosen were the same 1200 ms after it, \d of 3$/).length
    for (let k = 0; k < AM4_LOOKS + 1; k++) {
      await change(t, 2)
      await advance(t.clock, 1300)
      assert.deepEqual(await load(t, 10 + k), pedals(t.now()))
      await advance(t.clock, 3000)
      assert.equal(presetLooks(), Math.min(k + 1, AM4_LOOKS), t.logs.filter((l) => /pedals/.test(l)).join('\n'))
    }
    /* The line in use when the time for it comes: a moment later instead. */
    const busy = await jack()
    await busy.get('/preset/blocks')
    await change(busy, 2)
    await advance(busy.clock, busy.asks().find((a) => a.what === 'scene change').at + 560 - busy.clock.now())
    await busy.get('/preset')
    assert.equal(linesOf(busy, /^the pedals asked/).length, 0)
    await advance(busy.clock, 1000)
    assert.equal(linesOf(busy, /^the pedals asked/).length, 1, 'a second look that found the line in use was given up on')
    assert.ok(!t.events.some((e) => e.scope === 'grid'), 'the pedals were read again with nothing changed')
    /* A pedal pressed between the two looks is the player's, not the unit being slow. */
    const p = await jack()
    await p.get('/preset/blocks')
    await change(p, 2)
    await p.post(`/preset/blocks/${0x76}/bypass`, { bypassed: !p.now().bypass.get(0x76) })
    p.events.length = 0
    await advance(p.clock, 2000)
    assert.equal(linesOf(p, /had changed/).length, 0, 'the player’s own press was taken for a slow unit')
    assert.equal(linesOf(p, /^the pedals asked/).length, 1)
    assert.deepEqual(p.events, [])
  })

  test('an AM4 still answering for the scene or preset it left is found out: its pedals are read again, and after twice it is given the old time', async () => {
    const t = await jack({ lag: 120 })
    await t.get('/preset/blocks')
    const wrong = []
    for (const index of [2, 3]) {
      t.events.length = 0
      wrong.push(JSON.stringify(await change(t, index)) !== JSON.stringify(pedals(t.now())))
      await advance(t.clock, 3000)
      assert.deepEqual(t.events.filter((e) => e.scope === 'grid'), [{ type: 'changed', scope: 'grid' }], 'the app was not told to read the pedals again')
    }
    assert.deepEqual(wrong, [true, true], 'the pretend unit was not slow enough to show anything')
    const said = linesOf(t, /had changed 600 ms after it/)
    assert.equal(said.length, 2)
    assert.match(said[1], /: read again, and from here on this connection the AM4 is given 200 ms after a scene$/)
    /* From here on it is asked when it always was, and is right the first time. */
    const from = t.sent.length
    assert.deepEqual(await change(t, 0), pedals(t.now()))
    const asked = t.asks(from)
    const first = asked.find((a) => PEDAL_READS.includes(a.what))
    assert.ok(first.at - asked[0].at >= 200, `asked ${first.at - asked[0].at} ms after the scene`)

    /* A preset the same way. */
    const p = await jack({ lag: 500 })
    await p.get('/preset/blocks')
    for (const n of [11, 12]) {
      assert.notDeepEqual(await load(p, n), pedals(p.now()))
      await advance(p.clock, 3000)
    }
    assert.match(linesOf(p, /had changed 1200 ms after it/)[1], /the AM4 is given 800 ms after a preset$/)
    assert.deepEqual(await load(p, 13), pedals(p.now()), 'a unit known to be slow was not given its time')
  })

  test('the AM4’s tuner asks its three readings together, six or more a second over a WIDI Jack, and a set with one missing is not drawn', async () => {
    let lose = false
    const t = await jack({ loses: (f) => lose && f.length === 23 && f[6] === 0x23 && f[8] === 0x03 })
    await t.post('/tuner', { on: true })
    await advance(t.clock, 1000)
    const tunings = () => t.events.filter((e) => e.type === 'tuner')
    t.events.length = 0
    await advance(t.clock, 5000)
    assert.ok(tunings().length >= 30, `${tunings().length / 5} readings a second; four questions one after another gave two`)
    assert.deepEqual(tunings()[0], { type: 'tuner', freq: 110, note: 'A', octave: 2, cents: -3 })
    const polls = [...new Set(t.asks().filter((a) => a.block === 0x23).map((a) => a.bytes[8]))]
    assert.deepEqual(polls.sort(), [1, 2, 3], 'the string is asked for, which nothing draws')
    /* The cents lost: nothing half-known is drawn, and it goes on asking. */
    lose = true
    await advance(t.clock, 600)
    t.events.length = 0
    await advance(t.clock, 3000)
    assert.deepEqual(tunings(), [], 'a note was drawn with no cents')
    lose = false
    await advance(t.clock, 2000)
    assert.ok(tunings().length > 3, 'the tuner never came back')
    await t.post('/tuner', { on: false })
    const from = t.sent.length
    await advance(t.clock, 2000)
    assert.equal(t.sent.length, from, 'the tuner went on asking after it closed')
  })

  test('a VP4 driven as an AM4 gets all of it: its scene names at once, its pedals asked close together', async () => {
    const v = await jack({ vp4: true })
    assert.deepEqual(await v.get('/scene'), { index: 1, number: 5, names: ['CLEAN', 'CRUNCH', 'LEAD BOOST', ''] })
    await v.get('/preset/blocks')
    await advance(v.clock, 1500)
    const at = v.clock.now()
    assert.deepEqual(await change(v, 2), pedals(v.now()))
    assert.ok(v.clock.now() - at < 330, `${v.clock.now() - at} ms`)
    assert.ok(v.sent.every((s) => s.bytes[4] === 0x14), 'an AM4’s message went to a VP4')
    assert.equal(v.unit.state.frozen, false)
  })

  test('the whole phone over a WIDI Jack: a scene’s pedals within a third of a second, a new preset’s scene names in a third and its pedals within six tenths', async () => {
    const p = await phone()
    assert.equal(p.rig.getState().capabilities?.via, 'bluetooth')
    p.rig.writeScene(2)
    const lit = await p.until(() => p.rig.getState().sceneIndex === 2 && p.right())
    assert.ok(lit <= 340, `the pedals were right ${lit} ms after the scene`)
    await p.clock.advance(4000)
    p.rig.loadPreset(20)
    const named = await p.until(() => p.rig.getState().sceneNames[0] === 'Clean 20')
    assert.ok(named <= 330, `the scenes were named ${named} ms after the preset`)
    const pedalsIn = named + (await p.until(() => p.rig.getState().chainFor === 20 && p.rig.getState().chain === 'ok' && p.right()))
    assert.ok(pedalsIn <= 620, `the pedals were right ${pedalsIn} ms after the preset`)
    assert.deepEqual(p.t.unit.state.dumped, [], 'the stored preset was read whole')
    /* Stepped on the unit's own footswitch: heard at the next look, then as quick. */
    p.t.unit.state.location = 31
    p.t.unit.state.scene = 0
    await p.until(() => p.rig.getState().preset?.number === 31)
    const after = await p.until(() => p.rig.getState().chainFor === 31 && p.right() && p.rig.getState().sceneNames[0] === 'Clean 31')
    assert.ok(after <= 700, `${after} ms from hearing of a preset stepped on the unit to its pedals and scenes`)
  })

  test('the whole phone over a WIDI Jack: a pedal tapped at any moment after a new preset reaches the unit, at once', async () => {
    const p = await phone()
    const waits = []
    for (let k = 0; k < 14; k++) {
      p.rig.loadPreset(40 + k)
      await p.clock.advance(700 + k * 640)
      const [from, at] = [p.t.sent.length, p.clock.now()]
      const eid = BLOCKS[k % 4]
      const want = !p.rig.getState().allBlocks.find((b) => b.effectId === eid).bypassed
      Promise.resolve(p.rig.writeBlockBypass(eid, want)).catch(() => {})
      await p.clock.advance(3000)
      const went = p.t.asks(from).find((a) => a.what === 'block on/off')
      assert.ok(went, `a pedal tapped ${700 + k * 640} ms after a new preset was never sent`)
      waits.push(went.at - at)
      assert.equal(p.t.now().bypass.get(eid), want)
      assert.ok(p.right(), `the pedals are wrong after a tap ${700 + k * 640} ms after a new preset`)
    }
    assert.ok(Math.max(...waits) <= 150, `a tap waited ${Math.max(...waits)} ms: ${waits.map(Math.round)}`)
  })
}
