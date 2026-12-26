/**
 * AN AM4 OVER A LINK THAT LOSES THINGS: every change followed until it has
 * arrived, and every question asked until it is answered (lib/bleWire `sure`,
 * lib/am4-receipt, lib/am4-askings, lib/askAgain; lib/rig chainMissed).
 *
 * "It seems 'a little' more responsive than before over wireless MIDI, but
 * 50% of the time you still get non-response ("didn't answer in time";
 * "refused"). It gets confusing ... It's not gig-reliable yet - which would
 * be my goal." (A customer, 24 December 2026: an AM4 through a CME WIDI Jack.)
 *
 * What a real unit does is from Justin's recording of VP4-Edit driving his
 * VP4 (16 December 2026), whose messages are the AM4's with another model
 * byte: the frames in PAIRS are that recording's own. The rest is the real
 * wire, store and device layer over the pretend AM4 at the end of a pretend
 * WIDI Jack (test/am4-quick.mjs), with messages lost, late or twice. NOBODY
 * HAS SEEN IT ON A UNIT.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { advance, drive, seeded } from './bluetooth.mjs'
import { BLOCKS, CH, jack, pedals, phone, scene, states, TAP_MS } from './am4-quick.mjs'

const lib = (f) => import(`../mobile/src/lib/${f}`)
const bytes = (s) => s.trim().split(/\s+/).map((x) => parseInt(x, 16))
const hex = (f) => f.map((x) => x.toString(16).padStart(2, '0')).join(' ')

/* A change VP4-Edit sent, and the VP4's receipt for it: [what, change, receipt]. */
const PAIRS = [
  ['a pedal off', 'f0 00 01 74 14 01 52 00 03 00 01 00 00 00 04 00 00 00 10 03 78 2f f7', 'f0 00 01 74 14 01 52 00 03 00 01 00 00 00 28 00 7f 5f 70 03 78 00 01 00 1f 50 4b 15 02 05 26 53 22 51 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 52 f7'],
  ['a pedal on', 'f0 00 01 74 14 01 5a 00 03 00 01 00 00 00 04 00 00 00 00 00 00 4c f7', 'f0 00 01 74 14 01 5a 00 03 00 01 00 00 00 28 00 7f 5f 60 00 00 00 00 00 00 11 29 64 3a 05 0e 45 22 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 2a f7'],
  ['a channel', 'f0 00 01 74 14 01 5a 00 52 0f 01 00 00 00 04 00 00 00 10 03 78 79 f7', 'f0 00 01 74 14 01 5a 00 52 0f 01 00 00 00 28 00 4d 4f 50 03 78 00 00 00 00 16 24 60 00 01 4a 26 00 00 0d 12 30 00 00 6f 13 00 00 07 59 18 00 00 40 49 40 00 04 0c 4c 00 00 23 64 60 00 00 17 f7'],
  ['a scene', 'f0 00 01 74 14 01 4e 01 0d 00 01 00 00 00 04 00 00 40 00 00 00 17 f7', 'f0 00 01 74 14 01 4e 01 0d 00 01 00 00 00 28 00 00 40 00 00 05 2e 55 2a 1f 0c 20 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 5c f7'],
  ['a preset', 'f0 00 01 74 14 01 4e 01 0a 00 01 00 00 00 04 00 00 00 08 04 00 5c f7', 'f0 00 01 74 14 01 4e 01 0a 00 01 00 00 00 28 00 01 40 08 04 00 66 35 6e 1e 0c 60 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 7e f7'],
  ['a knob', 'f0 00 01 74 14 01 51 01 0b 00 02 00 00 00 04 00 64 57 5f 63 70 32 f7', 'f0 00 01 74 14 01 51 01 0b 00 02 00 00 00 28 00 17 1f 7f 63 77 75 3b 7e 1f 0b 26 02 71 44 66 20 32 10 40 00 02 21 74 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 44 f7'],
  ['a save', 'f0 00 01 74 14 01 00 00 00 00 1b 00 00 00 04 00 00 40 00 00 00 4f f7', 'f0 00 01 74 14 01 00 00 00 00 1b 00 00 00 00 00 0b f7']
]

/* What a frame of the app's is, for a test that loses one. */
const isPedal = (b) => b.length === 23 && b[10] === 1 && b[8] === 3 && b[9] === 0 && b[7] === 0
const isScene = (b) => b.length === 23 && b[10] === 1 && b[6] === 0x4e && b[7] === 1 && b[8] === 0x0d && b[9] === 0
const isPreset = (b) => b.length === 23 && b[10] === 1 && b[6] === 0x4e && b[7] === 1 && b[8] === 0x0a && b[9] === 0
const isSave = (b) => b.length === 23 && b[10] === 0x1b
const isSlot = (b) => b.length === 23 && b[10] === 1 && b[6] === 0x4e && b[7] === 1 && b[8] >= 0x0f && b[8] <= 0x13 && b[9] === 0
const isStructure = (b) => b[10] === 0x1f && b[6] === 0x4e
/* And of the unit's: its answer to "which preset?", and its receipts. */
const isPresetSaid = (f) => f.length === 238
const isReceipt = (f) => (f.length === 64 || f.length === 18) && [1, 2, 0x0c, 0x1b].includes(f[10])
/* The first `n` that are `is`: true, and never again. */
const first = (n, is) => {
  let left = n
  return (b) => is(b) && left > 0 && left-- > 0
}
const tap = (t, eid, off) => t.wire.request(`/preset/blocks/${eid}/bypass`, { method: 'POST', body: JSON.stringify({ bypassed: off }), deadline: t.clock.now() + TAP_MS })
const choose = (t, number) => t.wire.request('/preset/select', { method: 'POST', body: JSON.stringify({ number }), deadline: t.clock.now() + TAP_MS })
const sentOf = (t, is, from = 0) => t.sent.slice(from).filter((s) => is(s.bytes))
/* A connection that has had a receipt: what it was asked first has been answered, and one pedal pressed. */
const warm = async (t) => {
  await t.get('/preset')
  await t.get('/preset/blocks')
  await drive(t.clock, tap(t, 0x42, true))
  await advance(t.clock, 500)
  return t
}

export function run(test) {
  test('an AM4’s receipt for a change: every kind a real unit sent, told from any other message, and by the value it says', async () => {
    const { receiptOf } = await lib('am4-receipt.js')
    for (const [what, change, receipt] of PAIRS) {
      const [out, back] = [bytes(change), bytes(receipt)]
      assert.equal(receiptOf(back, out), 'same', `the receipt for ${what} is not known`)
      assert.equal(receiptOf(out, out), null, `${what} come back to the phone is taken for its receipt`)
      for (const [other, , theirs] of PAIRS) if (other !== what) assert.equal(receiptOf(bytes(theirs), out), null, `the receipt for ${other} is taken for ${what}’s`)
    }
    /* "Off" is not "on", and scene 3 is not scene 2, whatever is said beside it. */
    const on = [...bytes(PAIRS[0][1])]
    on.splice(16, 5, 0, 0, 0, 0, 0)
    assert.equal(receiptOf(bytes(PAIRS[0][2]), on), 'other')
    const three = [...bytes(PAIRS[3][1])]
    three.splice(16, 5, 1, 0, 0, 0, 0)
    assert.equal(receiptOf(bytes(PAIRS[3][2]), three), 'other')
    /* A question's own answer is nobody's receipt: it says it was a question. */
    const asked = [...bytes(PAIRS[0][2])]
    asked[10] = 0x0d
    assert.equal(receiptOf(asked, bytes(PAIRS[0][1])), null)
    for (const nothing of [null, undefined, [], [0xf0, 0xf7], bytes(PAIRS[0][2]).slice(0, 40)]) assert.equal(receiptOf(nothing, bytes(PAIRS[0][1])), null)
  })

  test('which asking an AM4’s answer is for: the oldest that can still be answered, and the ones before it are lost; a unit that answers out of turn is found out', async () => {
    const { ASKING_KEPT_MS, createAskings } = await lib('am4-askings.js')
    /* Longer than any freeze an answer has been seen to sit out, and not for ever. */
    assert.ok(ASKING_KEPT_MS >= 5000 && ASKING_KEPT_MS <= 30000)
    let now = 0
    const a = createAskings({ now: () => now })
    const q = (setting) => [0xf0, 0, 1, 0x74, 0x15, 1, 0x3a, 0, setting, 0, 0x0d, 0, 0, 0, 0, 0, 0, 0xf7]
    const answer = (setting) => [...q(setting).slice(0, 16), ...new Array(48).fill(0)]
    assert.equal(a.heard(answer(3)), null, 'an answer nobody asked for is for something')
    const one = a.went(q(3))
    now = 100
    const two = a.went(q(4))
    now = 200
    const three = a.went(q(3))
    /* Asked twice, and one answer: the older one's, as far as anyone can say. */
    now = 300
    assert.equal(a.heard(answer(3)), one)
    assert.equal(a.waiting(q(3)), true)
    assert.equal(a.heard(answer(3)), three)
    assert.equal(two.lost, true, 'a question asked before one that was answered is not taken as lost')
    assert.equal(three.lost, false)
    assert.equal(a.waiting(q(3)), false)
    /* Taken as lost, and answered after all: that unit answers out of turn, and nothing is taken as lost by it again. */
    assert.equal(a.heard(answer(4)), two)
    assert.equal(two.lost, false)
    const five = a.went(q(5))
    a.went(q(6))
    assert.equal(a.heard(answer(6))?.key, a.went(q(6)).key)
    assert.equal(five.lost, false)
    /* A message that is no plain question is no asking, and one that never went is none either. */
    assert.equal(a.went([0xf0, 0, 1, 0x74, 0x15, 0x1f, 0x3a, 0, 0x35, 0xf7]), null)
    const gone = a.went(q(7))
    a.unsent(gone)
    assert.equal(a.waiting(q(7)), false)
    /* And an asking is let go of in the end. */
    a.went(q(8))
    now += ASKING_KEPT_MS + 1
    assert.equal(a.waiting(q(8)), false)
  })

  test('the waits go by the link: nothing added on one as quick as they were written for, more on a slow one, and never for an answer that may be for either of two askings', async () => {
    const { createAskings, LINK_SLOW_MOST_MS } = await lib('am4-askings.js')
    const q = [0xf0, 0, 1, 0x74, 0x15, 1, 0x3a, 0, 3, 0, 0x0d, 0, 0, 0, 0, 0, 0, 0xf7]
    const answer = [...q.slice(0, 16), ...new Array(48).fill(0)]
    const link = (took) => {
      let now = 0
      const a = createAskings({ now: () => now })
      const ask = (ms = took) => {
        a.went(q)
        now += ms
        a.heard(answer)
        now += 50
      }
      return { a, ask, twice: () => {
        a.went(q)
        now += 700
        a.went(q)
        now += took
        a.heard(answer)
        a.heard(answer)
        now += 50
      } }
    }
    const quick = link(80)
    for (let i = 0; i < 20; i++) quick.ask()
    assert.equal(quick.a.slow(), 0)
    /* One asking lost, and asked again: that is a lost message, not a slow link, which must be asked again sooner and not later. */
    const loses = link(80)
    for (let i = 0; i < 20; i++) loses.twice()
    assert.equal(loses.a.slow(), 0, 'a link that loses messages is taken for a slow one')
    const slow = link(620)
    for (let i = 0; i < 20; i++) slow.ask()
    assert.ok(slow.a.slow() >= 430 && slow.a.slow() <= LINK_SLOW_MOST_MS, `${slow.a.slow()} ms`)
    /* A freeze is soon forgotten. */
    quick.ask(3000)
    assert.ok(quick.a.slow() > 0)
    for (let i = 0; i < 12; i++) quick.ask()
    assert.ok(quick.a.slow() < 30, `one freeze left every wait ${quick.a.slow()} ms longer, a dozen answers on`)
  })

  /* ---------------------------------------------------------------- */
  /* The wire: a change lost on the way, or its receipt               */
  /* ---------------------------------------------------------------- */

  test('a pedal, a channel, a scene or a tempo lost on the way to an AM4 goes again by itself in under half a second, nobody is told, and the log says so', async () => {
    const t = await jack({ drops: (b) => lost(b) })
    let lost = () => false
    await warm(t)
    const changes = [
      ['a pedal', isPedal, () => tap(t, 0x3a, !t.now().bypass.get(0x3a)), () => t.now().bypass.get(0x3a)],
      ['a scene', isScene, () => scene(t, 3), () => t.unit.state.scene],
      ['a channel', (b) => b.length === 23 && b[8] === 0x52 && b[9] === 0x0f, () => t.wire.request('/preset/blocks/118/channel', { method: 'POST', body: JSON.stringify({ channel: 'D' }), deadline: t.clock.now() + TAP_MS }), () => t.now().channel.get(0x76)],
      ['a tempo', (b) => hex([...b]) === hex(t.sx.buildAm4Tempo(133)), () => t.wire.request('/tempo', { method: 'POST', body: JSON.stringify({ bpm: 133 }), deadline: t.clock.now() + TAP_MS }), () => t.unit.state.bpm]
    ]
    for (const [what, is, change, holds] of changes) {
      const [before, from, at] = [holds(), t.sent.length, t.clock.now()]
      lost = first(1, is)
      assert.deepEqual(await drive(t.clock, change()), { ok: true }, what)
      assert.notEqual(holds(), before, `${what} never reached the unit`)
      const went = sentOf(t, is, from)
      assert.equal(went.length, 2, `${what} was sent ${went.length} times`)
      assert.ok(went[1].at - at <= 420, `${what} went again ${went[1].at - at} ms later`)
      await advance(t.clock, 700)
    }
    /* The scene's by the pedals asked for as it went, whose answers came with no receipt before them. */
    assert.equal(t.logs.filter((l) => /^no receipt for .* (in \d+ ms|before the answer to something asked after it): sent again, 2 of 6$/.test(l)).length, 4, t.logs.join('\n'))
    assert.equal(t.unit.state.frozen, false)
  })

  test('a pedal changed by something else, over and over: the log counts the AM4’s answers against what this app sent, and says nothing of the app’s own, resent ones too', async () => {
    const line = /^the AM4 answered (\d+) changes? to block 42’s on and off in \d+ ms, and this app sent (\d+): something else is changing it, or messages are going round \(the last it said: (.*)\)$/
    let lost = () => false
    const t = await jack({ loses: (f) => lost(f) })
    await warm(t)
    /* Its own, one receipt lost and so sent twice: nothing to say. */
    lost = first(1, isReceipt)
    await drive(t.clock, tap(t, 0x42, false))
    await advance(t.clock, 12000)
    assert.ok(!t.logs.some((l) => line.test(l)), t.logs.join('\n'))
    /* One tap, and then answers to changes nobody here sent, as in a customer's video. */
    await drive(t.clock, tap(t, 0x42, true))
    const [off, on] = [PAIRS[0][2], PAIRS[1][2]].map((r) => {
      const f = bytes(r)
      f[4] = 0x15
      f[6] = 0x42
      f[63] = 0
      f[62] = f.slice(0, 62).reduce((x, b) => x ^ b, 0) & 0x7f
      f[63] = 0xf7
      return f
    })
    const from = t.sent.length
    for (let i = 0; i < 20; i++) {
      t.say(i % 2 ? off : on)
      await advance(t.clock, 250)
    }
    const said = t.logs.map((l) => line.exec(l)).filter(Boolean)
    /* Twice as many more each time, so a long burst is a few lines and never a log full. */
    assert.ok(said.length >= 3 && said.length <= 6, t.logs.slice(-12).join('\n'))
    assert.equal(said[0][2], '1')
    assert.match(said.at(-1)[3], /on, off/)
    /* Nothing is sent to the pedal for it. */
    assert.equal(sentOf(t, isPedal, from).length, 0)
  })

  test('a receipt lost on the way back: the change goes once more, which does nothing twice, and the pedals are right', async () => {
    let lost = () => false
    const t = await jack({ loses: (f) => lost(f) })
    await warm(t)
    const off = !t.now().bypass.get(0x77)
    lost = first(1, isReceipt)
    assert.deepEqual(await drive(t.clock, tap(t, 0x77, off)), { ok: true })
    assert.equal(sentOf(t, isPedal).length, 3, 'one press before this, and this one twice')
    assert.deepEqual(await drive(t.clock, states(t)), pedals(t.now()))
    assert.equal(t.now().bypass.get(0x77), off)
  })

  test('an AM4 that hears nothing at all is asked how it stands before a tap is said to have failed, in words that say what happened', async () => {
    let gone = false
    const t = await jack({ drops: () => gone })
    await warm(t)
    gone = true
    const at = t.clock.now()
    const said = await drive(t.clock, tap(t, 0x3a, true)).then(() => null, (e) => e)
    assert.equal(said?.message, 'That didn’t get through to the AM4. Tap it again.')
    assert.deepEqual([said.status, said.late, said.lost], [504, true, true])
    const went = sentOf(t, isPedal).filter((s) => s.at >= at)
    /* Twice, and then only asked: what is sent into a link that stands still is played later, all of it. */
    assert.equal(went.length, 2, `sent ${went.length} times`)
    assert.ok(went.at(-1).at - at < TAP_MS, 'sent past its own deadline')
    assert.ok(t.logs.some((l) => /never got through: sent \d times, and nothing came back to say so \(1 lost and \d+ sent again on this connection, of 2 changes\)$/.test(l)), t.logs.slice(-4).join('\n'))
    /* And only its receipts lost, every one: the pedal itself says it is as asked, so nothing failed. */
    let deaf = false
    const u = await jack({ loses: (f) => deaf && isReceipt(f) })
    await warm(u)
    deaf = true
    assert.deepEqual(await drive(u.clock, tap(u, 0x3a, true)), { ok: true })
    assert.ok(!u.logs.some((l) => /never got through/.test(l)))
  })

  test('an answer to something asked after a change says the change was lost, and it goes again there and then', async () => {
    let lost = () => false
    const t = await jack({ drops: (b) => lost(b) })
    await warm(t)
    await advance(t.clock, 3000)
    lost = first(1, isPedal)
    const at = t.clock.now()
    const pressed = tap(t, 0x3a, true)
    const read = t.get('/tempo')
    await Promise.all([drive(t.clock, pressed), read])
    const went = sentOf(t, isPedal).filter((s) => s.at >= at)
    assert.equal(went.length, 2)
    assert.ok(went[1].at - went[0].at < 200, `${went[1].at - went[0].at} ms: its whole time was waited out`)
    assert.ok(t.logs.some((l) => /^no receipt for .* before the answer to something asked after it: sent again, 2 of 6$/.test(l)), t.logs.slice(-6).join('\n'))
  })

  test('a pedal pressed while a question goes unanswered goes out at once, beside it', async () => {
    let lost = () => false
    const t = await jack({ loses: (f) => lost(f) })
    await warm(t)
    await advance(t.clock, 3000)
    for (const wait of [5, 60, 250, 480]) {
      lost = first(1, isPresetSaid)
      const asked = t.wire.request('/preset')
      await advance(t.clock, wait)
      const at = t.clock.now()
      const off = !t.now().bypass.get(0x3a)
      await drive(t.clock, tap(t, 0x3a, off))
      assert.equal(sentOf(t, isPedal).filter((s) => s.at >= at)[0]?.at, at, `a press ${wait} ms into a lost question waited for it`)
      /* Its receipt comes behind that answer's own 76 ms on the cable. */
      assert.ok(t.clock.now() - at < 200, `${t.clock.now() - at} ms`)
      assert.equal((await drive(t.clock, asked)).number, 5, 'the question itself was not answered in the end')
      await advance(t.clock, 3000)
    }
  })

  test('“which preset?” is asked until the AM4 says, and only then is it said not to have answered', async () => {
    let lost = () => false
    const t = await jack({ loses: (f) => lost(f) })
    await warm(t)
    await advance(t.clock, 3000)
    lost = first(3, isPresetSaid)
    const at = t.clock.now()
    assert.equal((await t.get('/preset')).number, 5)
    assert.ok(t.clock.now() - at < 2600, `${t.clock.now() - at} ms`)
    await advance(t.clock, 3000)
    lost = isPresetSaid
    await assert.rejects(t.get('/preset/blocks'), (e) => e.status === 504 && /did not answer in time/.test(e.message))
    assert.equal(sentOf(t, isStructure).filter((s) => s.at > at + 3000).length, 4)
  })

  test('a preset is never loaded twice over a lost receipt, goes again only when the AM4 says it is elsewhere, and one chosen again is loaded again', async () => {
    let [lost, drop] = [() => false, () => false]
    const t = await jack({ loses: (f) => lost(f), drops: (b) => drop(b) })
    await warm(t)
    const loads = () => t.reached.filter(isPreset).length
    /* Its receipt lost, and the first answer to "which preset?" with it. */
    lost = first(2, (f) => isReceipt(f) || isPresetSaid(f))
    assert.deepEqual(await drive(t.clock, choose(t, 6)), { ok: true })
    assert.equal(loads(), 1, 'a preset that had landed was sent again: the sound cuts twice')
    assert.equal(t.unit.state.location, 6)
    await advance(t.clock, 3000)
    /* The message itself lost: the AM4 says it is still on the last one, and it goes again. */
    drop = first(1, isPreset)
    const at = t.clock.now()
    assert.deepEqual(await drive(t.clock, choose(t, 7)), { ok: true })
    assert.equal(loads(), 2)
    assert.equal(t.unit.state.location, 7)
    assert.ok(t.clock.now() - at < 1000, `${t.clock.now() - at} ms`)
    await advance(t.clock, 3000)
    /* Chosen again while it is on it, to put it back as it is stored: where the AM4 is says nothing of that, so it is sent until it is receipted. */
    drop = first(1, isPreset)
    assert.deepEqual(await drive(t.clock, choose(t, 7)), { ok: true })
    assert.equal(loads(), 3, 'a preset chosen again was not loaded again')
    await advance(t.clock, 3000)
    /* The message lost, and with it two answers to "which preset?", the question asked as it goes: that question is being asked again as the preset's own time is up, and its answer is the one waited for. One more of them asked behind it is an answer's time later, in a tap that has a second and a half. */
    await drive(t.clock, states(t))
    drop = first(1, isPreset)
    lost = first(2, isPresetSaid)
    const from = t.sent.length
    assert.deepEqual(await drive(t.clock, choose(t, 8)), { ok: true })
    const since = t.sent.slice(from).map((s) => s.bytes)
    const again = since.findIndex((b, i) => i > 0 && isPreset(b))
    assert.equal(since.slice(0, again).filter(isStructure).length, 3, 'a preset sent again waited for a question more than it had to')
    assert.equal(t.unit.state.location, 8)
    await advance(t.clock, 3000)
    await drive(t.clock, choose(t, 7))
    await advance(t.clock, 3000)
    drop = isPreset
    await assert.rejects(drive(t.clock, choose(t, 7)), (e) => e.lost === true, 'a preset chosen again that never got there was said to be loaded')
  })

  test('the adapter going while a change is still on its way: whoever waits is told at once, and nothing more is sent for it', async () => {
    for (const change of [(t) => tap(t, 0x3a, !t.now().bypass.get(0x3a)), (t) => scene(t, 3)]) {
      let drop = () => false
      const t = await jack({ drops: (b) => drop(b) })
      await warm(t)
      drop = (b) => isPedal(b) || isScene(b)
      let ended = null
      change(t).then(
        () => (ended = 'done'),
        (e) => (ended = e)
      )
      await advance(t.clock, 100)
      assert.equal(ended, null)
      const from = t.sent.length
      t.wire.close()
      await advance(t.clock, 1)
      assert.equal(ended?.status, 503, 'a tap went on waiting for an adapter that has gone')
      await advance(t.clock, 4000)
      assert.equal(t.sent.length, from, 'something was sent after the adapter had gone')
    }
  })

  test('what follows a scene waits for it: a scene lost on the way takes the pedal pressed after it, and the reads, with it, and a pedal pressed before it is not pressed again on the next', async () => {
    let drop = () => false
    const t = await jack({ drops: (b) => drop(b) })
    await warm(t)
    const at = (s, eid) => {
      const was = t.unit.state.scene
      t.unit.state.scene = s
      const off = t.now().bypass.get(eid)
      t.unit.state.scene = was
      return off
    }
    /* The scene lost: the pedal is pressed on the scene it was meant for, and "which scene?" is not answered with the one being left. */
    assert.equal(t.unit.state.scene, 1)
    const [left, next] = [at(1, 0x3a), at(3, 0x3a)]
    drop = first(1, isScene)
    const going = scene(t, 3)
    await advance(t.clock, 5)
    const [, pressed, which, seen] = await drive(t.clock, Promise.all([going, tap(t, 0x3a, !next), t.wire.request('/scene'), states(t)]))
    assert.deepEqual(pressed, { ok: true })
    assert.equal(which.index, 3, '“which scene?” was answered with the scene being left')
    assert.deepEqual([at(1, 0x3a), at(3, 0x3a)], [left, !next], 'a pedal pressed on a scene that had not arrived went to the scene being left')
    assert.deepEqual(seen, pedals(t.now()))
    await advance(t.clock, 3000)
    /* A pedal lost, and a scene chosen before it could be sent again: the scene it was pressed on has gone. (On scenes 2 and 4 the drive stands the same, so a press meant for one shows on the other.) */
    const other = at(1, 0x76)
    assert.equal(at(3, 0x76), other)
    drop = first(1, isPedal)
    const lost = tap(t, 0x76, !other).catch(() => null)
    await advance(t.clock, 60)
    await drive(t.clock, Promise.all([lost, scene(t, 1)]))
    await advance(t.clock, 3000)
    assert.equal(t.unit.state.scene, 1)
    assert.equal(at(1, 0x76), other, 'a pedal pressed on the last scene was pressed again on this one')
    /* With nothing else asked beside it, too: a scene lost, and "which scene?" asked before it has gone again. */
    const u = await jack({ drops: (b) => drop(b) })
    await u.get('/preset/blocks')
    for (const [v, when] of [[t, 'on a connection that has had a receipt'], [u, 'as the first change of a connection']]) {
      await advance(v.clock, 3000)
      drop = first(1, isScene)
      const alone = v.wire.request('/scene', { method: 'POST', body: JSON.stringify({ index: 2 }) })
      await advance(v.clock, 5)
      const [, said] = await drive(v.clock, Promise.all([alone, v.wire.request('/scene')]))
      assert.equal(said.index, 2, `“which scene?” was answered with the scene being left, ${when}`)
      await advance(v.clock, 3000)
    }
    /* And a question out as a scene goes: its answer is from before the scene, and is not taken for this one. */
    const asked = t.wire.request('/scene')
    await advance(t.clock, 8)
    const [now] = await drive(t.clock, Promise.all([asked, scene(t, 0)]))
    assert.equal(now.index, 0, '“which scene?” asked before the scene went was believed after it')
  })

  test('the pedals are not read as they were before a press that is still on its way', async () => {
    let drop = () => false
    const t = await jack({ drops: (b) => drop(b) })
    await warm(t)
    for (const eid of [0x3a, 0x77]) {
      const off = !t.now().bypass.get(eid)
      drop = first(1, isPedal)
      const pressed = tap(t, eid, off)
      await advance(t.clock, 5)
      const [seen] = await drive(t.clock, Promise.all([states(t), pressed]))
      assert.deepEqual(seen, pedals(t.now()), 'a pedal was read as it was before the press that had to go again')
      assert.equal(t.now().bypass.get(eid), off)
      await advance(t.clock, 2000)
    }
    /* The first press of a connection, before the AM4 has been heard to send a receipt at all. */
    const u = await jack({ drops: (b) => drop(b) })
    await u.get('/preset/blocks')
    const off = !u.now().bypass.get(0x3a)
    drop = first(1, isPedal)
    const pressed = tap(u, 0x3a, off)
    await advance(u.clock, 5)
    assert.deepEqual((await drive(u.clock, Promise.all([states(u), pressed])))[0], pedals(u.now()))
    assert.equal(u.now().bypass.get(0x3a), off)
  })

  test('the watch says nothing of the scene being left while the one just tapped is still on its way', async () => {
    /* A connection's first change, before the AM4 has been heard to send a receipt: nothing but its own time says the scene was lost. At every part of the watch's two seconds; with no deadline, so nothing else is asked for beside it. */
    let asked = 0
    for (let k = 0; k < 18; k++) {
      let drop = () => false
      const t = await jack({ drops: (b) => drop(b) })
      await t.get('/preset/blocks')
      t.wire.startPolls()
      await advance(t.clock, 2500 + k * 120)
      const heard = []
      t.wire.subscribe((e) => {
        if (e.type === 'scene') heard.push(e.index)
      })
      drop = first(2, isScene)
      const from = t.sent.length
      await drive(t.clock, t.wire.request('/scene', { method: 'POST', body: JSON.stringify({ index: 3 }) }))
      asked += sentOf(t, isStructure, from).length
      await advance(t.clock, 2500)
      assert.deepEqual(heard, [3], `the last scene was announced over the one tapped, ${k * 120} ms on`)
      t.wire.stopPolls()
    }
    /* The scene's own question, once a time, after two of it went into silence; never the watch's beside it. */
    assert.ok(asked <= 18, `the watch asked where the AM4 is while a scene was on its way to it: ${asked}`)
  })

  test('a unit slow only over its receipts is given longer for them, and is soon sent each change once or twice and not again and again', async () => {
    const t = await jack({ receiptAfter: 700 })
    await t.get('/preset')
    await t.get('/preset/blocks')
    const sends = []
    for (let k = 0; k < 14; k++) {
      const from = t.sent.length
      await drive(t.clock, tap(t, BLOCKS[k % 4], !t.now().bypass.get(BLOCKS[k % 4])))
      await advance(t.clock, 2500)
      sends.push(sentOf(t, isPedal, from).length)
    }
    assert.equal(sends[0], 2, `sent ${sends}`)
    assert.ok(sends.slice(2).every((n) => n <= 2) && sends.at(-1) === 1, `sent ${sends}`)
  })

  test('two scenes or two presets tapped one straight after the other: the first is overtaken, with nothing said of it, and never twice loaded', async () => {
    const t = await jack({ edit: () => true })
    await warm(t)
    t.events.length = 0
    const one = scene(t, 2).then(() => 'landed', (e) => e)
    await advance(t.clock, 30)
    const two = scene(t, 3)
    const [a, b] = await drive(t.clock, Promise.all([one, two]))
    assert.deepEqual([a.overtaken, a.late, a.status], [true, true, 504], `the first scene came to ${a.message ?? a}`)
    assert.deepEqual(b, { ok: true })
    assert.deepEqual(t.events.filter((e) => e.type === 'scene'), [{ type: 'scene', index: 3 }], 'the scene tapped over was announced')
    assert.equal(t.unit.state.scene, 3)
    await advance(t.clock, 2000)
    t.events.length = 0
    const first1 = choose(t, 6)
    await advance(t.clock, 40)
    const [x, y] = await drive(t.clock, Promise.all([first1, choose(t, 7)]))
    assert.deepEqual([x, y], [{ ok: true, overtaken: true }, { ok: true }])
    assert.equal(t.events.filter((e) => e.type === 'changed' && e.scope === 'preset').length, 1, 'the preset tapped over was announced')
    assert.equal(t.unit.state.location, 7)
    assert.deepEqual(t.reached.filter(isPreset).map((b) => t.sx.am4ReadFloat(b, 16)), [6, 7])
    /* And a tempo tapped over another is not read back as one the AM4 refused. */
    const slow = t.wire.request('/tempo', { method: 'POST', body: JSON.stringify({ bpm: 100 }), deadline: t.clock.now() + TAP_MS }).then(() => 'landed', (e) => e)
    await advance(t.clock, 25)
    const [s, f] = await drive(t.clock, Promise.all([slow, t.wire.request('/tempo', { method: 'POST', body: JSON.stringify({ bpm: 140 }), deadline: t.clock.now() + TAP_MS })]))
    assert.equal(s.overtaken, true, s.message ?? s)
    assert.deepEqual(f, { ok: true })
    assert.equal(t.unit.state.bpm, 140)
  })

  test('a save is said to be saved only once the AM4 has said so: one lost on the way goes again while it is still on that preset, never onto the next, and with no word it is said not to be confirmed', async () => {
    let [lost, drop] = [() => false, () => false]
    const open = { edit: () => true, save: () => true, loses: (f) => lost(f), drops: (b) => drop(b) }
    const t = await jack(open)
    await warm(t)
    drop = first(1, isSave)
    assert.deepEqual(await drive(t.clock, t.wire.storePreset(5)), { ok: true, number: 5 })
    assert.deepEqual(t.unit.state.saved, [5])
    assert.equal(sentOf(t, isSave).length, 2)
    /* The preset changed at the unit while the app waited for word of a save that never arrived: nothing is saved over the next one. */
    await advance(t.clock, 3000)
    drop = (b) => {
      if (!first1(b)) return false
      t.unit.state.location = 6
      return true
    }
    const first1 = first(1, isSave)
    await assert.rejects(drive(t.clock, t.wire.storePreset(5)), (e) => e.status === 409 && /changed preset before it said it had saved/.test(e.message))
    assert.deepEqual(t.unit.state.saved, [5], 'a save was sent again onto the preset the AM4 had been stepped to')
    /* Nothing at all of them arrives, on a connection where a save has been answered. */
    t.unit.state.location = 5
    await advance(t.clock, 3000)
    drop = isSave
    await assert.rejects(drive(t.clock, t.wire.storePreset(5)), (e) => e.status === 504 && e.message === 'The AM4 didn’t confirm the save, so it may not be saved. Tap Save again.')
    assert.deepEqual(t.unit.state.saved, [5])
    /* And an AM4 that takes a save and says nothing of it (none has been seen to) is found out by that one save, and believed. */
    drop = () => false
    const w = await jack({ ...open, saveUnanswered: true })
    await warm(w)
    assert.deepEqual(await drive(w.clock, w.wire.storePreset(5)), { ok: true, number: 5 })
    const saves = w.unit.state.saved.length
    assert.equal(saves, 4)
    assert.deepEqual(await drive(w.clock, w.wire.storePreset(5)), { ok: true, number: 5 })
    assert.equal(w.unit.state.saved.length, saves + 1, 'a unit known to send no word of a save was sent the next one again and again')
  })

  test('a name lost on the way goes again, and is never written into the next preset', async () => {
    let drop = () => false
    const t = await jack({ edit: () => true, editTools: () => true, drops: (b) => drop(b) })
    await warm(t)
    const isName = (b) => b[10] === 0x0c && b.length === 60
    const name = (n) => drive(t.clock, t.wire.request('/preset/name', { method: 'POST', editing: true, body: JSON.stringify({ name: n }) }))
    drop = first(1, isName)
    assert.deepEqual(await name('Encore'), { ok: true })
    assert.deepEqual(t.unit.state.named, ['preset'])
    drop = (b) => {
      if (!first1(b)) return false
      t.unit.state.location = 6
      return true
    }
    const first1 = first(1, isName)
    await assert.rejects(name('Finale'), (e) => e.status === 409)
    assert.deepEqual(t.unit.state.named, ['preset'], 'a name went into the preset the AM4 had been stepped to')
  })

  test('a block put in a slot: one that never got there, and one the AM4 heard and did not take, are told apart, and each is said in its own words', async () => {
    const w = await lib('chainAdd.js')
    let drop = () => false
    const open = { edit: () => true, chain: () => true, drops: (b) => drop(b) }
    const cell = (t, col, blockId) => t.wire.request('/preset/grid/cell', { method: 'PUT', editing: true, body: JSON.stringify({ row: 1, col, blockId }) })
    const t = await jack(open)
    await t.get('/preset/grid')
    drop = first(2, isSlot)
    assert.deepEqual(await drive(t.clock, cell(t, 2, 0x46)), { ok: true, arrived: true }, 'a block whose message was lost twice was not put in')
    assert.equal(t.unit.state.slots[1], 0x46)
    drop = isSlot
    const never = await drive(t.clock, cell(t, 3, 0x4e))
    assert.deepEqual([never.ok, never.arrived], [false, false])
    const u = await jack({ ...open, slotIgnored: true })
    drop = () => false
    await u.get('/preset/grid')
    const left = await drive(u.clock, cell(u, 2, 0x46))
    assert.deepEqual([left.ok, left.arrived], [false, true])
    /* The words: never "refused", which an AM4 does not say. */
    const at = { name: 'Pitch', at: 'slot 2', slug: 'pitch' }
    assert.equal(w.notAddedWords(never, at), 'Pitch didn’t get through to the AM4, so nothing was added at slot 2. Tap it again.')
    assert.equal(w.notAddedWords(left, at), 'The AM4 got the message but left slot 2 as it was. Pitch needs firmware 3.00 or later on the AM4.')
    assert.equal(w.notAddedWords(left, { ...at, name: 'Delay', slug: 'delay' }), 'The AM4 got the message but left slot 2 as it was. Try again, or add Delay on the AM4 itself.')
    assert.match(w.notAddedWords(left, { ...at, unit: 'VP4' }), /^The VP4 got the message .* on the VP4 itself\.$/)
    assert.match(w.notRemovedWords(never, { at: 'slot 3' }), /^That didn’t get through to the AM4, so slot 3 still holds its block\. Tap Remove again\.$/)
    assert.match(w.notRemovedWords(left, { at: 'slot 3' }), /got the message, but slot 3 still holds a block/)
    assert.equal(w.notMovedWords([{ ok: true, arrived: true }, never, never], {}), '2 of the 3 steps didn’t get through to the AM4. Try the move again.')
    assert.equal(w.notMovedWords([left, { ok: true, arrived: true }], {}), 'The AM4 got every step. Try the move again.')
    /* A computer's answer, or a gen-3 unit's, is said as it always was. */
    for (const other of [{ ok: false, refused: 'x' }, { ok: true }, null]) for (const words of [w.notAddedWords, w.notRemovedWords]) assert.equal(words(other, at), null)
    assert.equal(w.notMovedWords([{ ok: false, refused: 'x' }], {}), null)
    assert.equal(w.addedUnread('Pitch', 'slot 2'), '✓ Added Pitch at slot 2. The chain hasn’t been read back yet; the app is asking for it again.')
    assert.equal(w.addedUnread('Pitch', 'slot 2', false), 'Sent Pitch to slot 2. The chain hasn’t been read back yet; the app is asking for it again.')
    assert.equal(w.removedUnread('slot 2'), '✓ Slot 2 is empty now. The chain hasn’t been read back yet; the app is asking for it again.')
  })

  test('an AM4 that sends no receipts is found out in two presses, neither of them said to have failed, and each change is sent once from then on', async () => {
    const t = await jack({ noReceipts: true })
    await t.get('/preset')
    await t.get('/preset/blocks')
    for (const off of [true, false]) assert.deepEqual(await drive(t.clock, tap(t, 0x3a, off)), { ok: true })
    assert.ok(t.logs.includes('this AM4 sends no receipt for a change: each is sent once from here on this connection'), t.logs.join('\n'))
    const from = t.sent.length
    for (const off of [true, false, true]) await drive(t.clock, tap(t, 0x3a, off))
    await advance(t.clock, 3000)
    assert.equal(sentOf(t, isPedal, from).length, 3)
    assert.equal(t.now().bypass.get(0x3a), true)
    assert.ok(!t.logs.some((l) => /never got through/.test(l)))
  })

  test('a link that freezes: a pedal is not lit the wrong way by an answer from before it was pressed, and what comes late is known for what it is', async () => {
    const t = await jack({})
    await warm(t)
    for (let k = 0; k < 6; k++) {
      await advance(t.clock, 2500)
      const eid = BLOCKS[k % 4]
      const off = !t.now().bypass.get(eid)
      const read = states(t)
      await advance(t.clock, 12)
      t.freeze(400 + k * 350)
      const pressed = tap(t, eid, off).catch(() => null)
      const [seen] = await drive(t.clock, Promise.all([read, pressed]))
      assert.equal(t.now().bypass.get(eid), off, `the press never reached the unit, frozen ${400 + k * 350} ms`)
      assert.deepEqual(seen, pedals(t.now()), `a pedal is lit the wrong way after ${400 + k * 350} ms of nothing`)
    }
  })

  test('over a link with a third of a second each way every wait is longer, once said in the log, and the pedals are right', async () => {
    const t = await jack({ hop: 300 })
    await warm(t)
    const random = seeded(11)
    for (let k = 0; k < 10; k++) {
      const eid = BLOCKS[Math.floor(random() * 4)]
      const off = !t.now().bypass.get(eid)
      const pressed = tap(t, eid, off)
      await advance(t.clock, Math.floor(random() * 700))
      const [, seen] = await drive(t.clock, Promise.all([pressed, states(t)]))
      assert.equal(t.now().bypass.get(eid), off)
      assert.deepEqual(seen, pedals(t.now()), `wrong after press ${k + 1}`)
      await advance(t.clock, 400)
    }
    assert.equal(t.logs.filter((l) => /^this link is slow: an answer takes about \d+ ms beyond its own time on the cable, so each is given \d+ ms longer$/.test(l)).length, 1)
  })

  /* ---------------------------------------------------------------- */
  /* Edit: a block's settings                                         */
  /* ---------------------------------------------------------------- */

  /* What the pretend AM4 holds for the amp (both its registers) and the drive, every value another: as many as a real one has, so an amp is a couple of thousand bytes (the channel, at 2002, is no part of it). */
  const settings = async () => {
    const { settingsOf } = await lib('am4-edit.js')
    const random = seeded(29)
    const held = new Map()
    for (const [slug, reg] of [['amp', 0x3a], ['amp', 0x3e], ['drive', 0x76]]) {
      const own = settingsOf(slug).filter((p) => p.pidLow === reg && p.pidHigh < 0x700)
      const stride = Math.max(...own.map((p) => p.pidHigh)) + 3
      const values = Array.from({ length: stride * 4 }, () => Math.floor(random() * 65535))
      /* A switch holds one of its own numbers. */
      for (const p of own) {
        const numbers = p.unit === 'enum' ? Object.keys(p.enumValues ?? {}).map(Number) : []
        for (let ch = 0; numbers.length && ch < 4; ch++) values[ch * stride + p.pidHigh] = numbers[Math.floor(random() * numbers.length)]
      }
      held.set(reg, { count: stride * 4, values })
    }
    return held
  }
  /* A switch reads as one of its own numbers, as a real one's does. */
  const told = (r) => JSON.stringify([r.named.map((k) => [k.id, k.value]), r.enums.map((e) => [e.id, e.value]), r.channel, r.type?.value ?? null])
  const open = (t, code) => t.wire.request(`/preset/blocks/${code}/params`, { editing: true })
  /* A piece of a block read whole (function 0x75, after its head, 0x74), and the question for one; and the first piece of each of the next `n` answers. */
  const isPiece = (f) => f[5] === 0x75
  const isWhole = (b) => b[5] === 0x1f
  const onePiece = (n) => {
    let [left, due] = [n, false]
    return (f) => {
      if (f[5] === 0x74) due = left > 0 && left-- > 0
      if (f[5] !== 0x75 || !due) return false
      due = false
      return true
    }
  }

  test('a block’s settings with a piece lost on the way are read again, never drawn with every value after it on another knob', async () => {
    let lost = () => false
    const t = await jack({ edit: () => true, settings: await settings(), loses: (f) => lost(f) })
    await warm(t)
    const right = told(await drive(t.clock, open(t, 0x3a)))
    await advance(t.clock, 6000)
    for (const [n, what] of [[1, 'one piece'], [2, 'a piece twice running']]) {
      const from = t.sent.length
      lost = onePiece(n)
      assert.equal(told(await drive(t.clock, open(t, 0x3a))), right, `${what} lost, and the amp shows other knobs than the unit holds`)
      assert.equal(sentOf(t, isWhole, from).length, 2 + n, `${what} lost`)
      await advance(t.clock, 6000)
    }
    assert.ok(t.logs.some((l) => /^the amp’s settings came \d+ values short$/.test(l)), t.logs.slice(-9).join('\n'))
    /* With all of its pieces lost, or its first message: read again too. */
    for (const is of [isPiece, (f) => f[5] === 0x74]) {
      lost = first(2, is)
      assert.equal(told(await drive(t.clock, open(t, 0x76))), told(await (async () => (await advance(t.clock, 6000), drive(t.clock, open(t, 0x76))))()))
      await advance(t.clock, 6000)
    }
    /* The amp's boost level alone, once at each opening: its words say how far it goes (lib/am4-edit OUT_BOOST). */
    assert.equal(t.unit.state.onesAsked ?? 0, 3, 'a setting was asked for by itself where the block could be read whole')
  })

  test('a block whose settings never come back whole is asked for one setting at a time, and shows the very same knobs', async () => {
    let lost = () => false
    const t = await jack({ edit: () => true, settings: await settings(), loses: (f) => lost(f) })
    await warm(t)
    /* On each block's channel as it stands, B to D among them: a setting asked by itself is the channel the block is on. */
    const right = new Map()
    for (const code of [0x3a, 0x76]) right.set(code, told(await drive(t.clock, open(t, code))))
    await advance(t.clock, 6000)
    lost = isPiece
    for (const code of [0x3a, 0x76]) {
      const at = t.clock.now()
      assert.equal(told(await drive(t.clock, open(t, code))), right.get(code), 'asked one at a time, a block shows other knobs than it does read whole')
      assert.ok(t.clock.now() - at < 13000, `${t.clock.now() - at} ms`)
    }
    assert.ok(t.unit.state.onesAsked > 150)
    assert.equal(t.unit.state.frozen, false)
    assert.ok(t.logs.some((l) => /^the amp’s settings asked one at a time: (\d+) of \1 answered$/.test(l)), t.logs.slice(-6).join('\n'))
    /* And it goes back to reading it whole as soon as that works. */
    await advance(t.clock, 6000)
    lost = () => false
    const from = t.unit.state.onesAsked
    assert.equal(told(await drive(t.clock, open(t, 0x3a))), right.get(0x3a))
    assert.equal(t.unit.state.onesAsked, from + 1, 'only the boost level’s words')
  })

  test('a knob turned over a link that drops one of its messages ends where it was left, and is never sent onto another preset', async () => {
    let drop = () => false
    const t = await jack({ edit: () => true, settings: await settings(), drops: (b) => drop(b) })
    await warm(t)
    const read = await drive(t.clock, open(t, 0x76))
    const knob = read.named.find((k) => k.unit !== 'enum' && k.id > 4)
    const turn = (value) => t.wire.request(`/preset/blocks/118/params/${knob.id}`, { method: 'PUT', editing: true, body: JSON.stringify({ value, continuous: true }) })
    const isKnob = (b) => b.length === 23 && b[6] === 0x76 && b[7] === 0 && b[10] === 2
    /* The last of three lost: it goes again, and the read that checks it waits for that. */
    let n = 0
    drop = (b) => isKnob(b) && ++n === 3
    for (const v of [0.2, 0.3, 0.4]) await drive(t.clock, turn(v))
    const after = (await drive(t.clock, open(t, 0x76))).named.find((k) => k.id === knob.id)
    assert.deepEqual(t.unit.state.edits.map((e) => Number(e.value.toFixed(2))), [0.2, 0.3, 0.4], 'the value a knob was left on was lost')
    assert.notEqual(after.value, knob.value)
    await advance(t.clock, 6000)
    assert.equal(after.value, (await drive(t.clock, open(t, 0x76))).named.find((k) => k.id === knob.id).value, 'the knob was read before its last turn had landed')
    /* Lost, and the preset stepped at the unit: not sent again, since the next preset has a knob there too. */
    await advance(t.clock, 3000)
    n = 0
    drop = (b) => {
      if (!isKnob(b) || ++n !== 1) return false
      t.unit.state.location = 6
      return true
    }
    await drive(t.clock, turn(0.9))
    await advance(t.clock, 4000)
    assert.equal(t.unit.state.edits.length, 3, 'a knob turn lost on the way was sent again onto the next preset')
  })

  test('a panel’s read is made again by itself where nothing answered, there and then where a scene was tapped under it, and never where the answer was no or nobody waits', async () => {
    const { askAgain, PANEL_AGAIN_MS } = await lib('askAgain.js')
    const run = async (fails, over = () => false) => {
      const waits = []
      let asked = 0
      const out = await askAgain(
        async () => {
          asked += 1
          if (fails.length) throw fails.shift()
          return 'read'
        },
        { over, wait: async (ms) => void waits.push(ms) }
      ).then((v) => v, (e) => e.message)
      return { out, asked, waits }
    }
    const err = (message, more) => Object.assign(new Error(message), more)
    const silent = () => err('silent', { status: 504 })
    assert.deepEqual(await run([]), { out: 'read', asked: 1, waits: [] })
    assert.deepEqual(await run([silent(), silent()]), { out: 'read', asked: 3, waits: [...PANEL_AGAIN_MS] })
    assert.deepEqual(await run([silent(), silent(), silent()]), { out: 'silent', asked: 3, waits: [...PANEL_AGAIN_MS] })
    assert.deepEqual(await run([err('moved', { status: 409, moved: true })]), { out: 'read', asked: 2, waits: [0] })
    assert.deepEqual(await run([err('not in this preset', { status: 409 })]), { out: 'not in this preset', asked: 1, waits: [] })
    assert.deepEqual(await run([err('damaged', { status: 502 })]), { out: 'damaged', asked: 1, waits: [] })
    assert.deepEqual(await run([silent()], () => true), { out: 'silent', asked: 1, waits: [] })
    assert.deepEqual(PANEL_AGAIN_MS, [1000, 3000])
  })

  test('what a VP4 driven as an AM4 says of a failure names the VP4', async () => {
    const t = await jack({ vp4: true, drops: () => gone })
    let gone = false
    await warm(t)
    gone = true
    await assert.rejects(drive(t.clock, tap(t, 0x3a, true)), (e) => e.message === 'That didn’t get through to the VP4. Tap it again.' && e.lost === true)
  })

  /* ---------------------------------------------------------------- */
  /* The whole phone: the real store and device layer over the wire   */
  /* ---------------------------------------------------------------- */

  /* Every state the screens would have drawn, sampled as time goes by. */
  const watched = async (p, ms, look, step = 5) => {
    const seen = []
    for (let i = 0; i < ms; i += step) {
      await p.clock.advance(step)
      seen.push(look(p.rig.getState()))
    }
    return seen
  }

  test('the whole phone: a chain that could not be read is asked for again by itself, with nothing said of the first miss, and the words of a second go when it is read', async () => {
    let lost = () => false
    const p = await phone({ loses: (f) => lost(f) })
    assert.equal(p.rig.chainAsksAgain(), true)
    /* What the watch heard a moment ago has to be out of the way first, or the read is answered from that. Then one read of it that gets nothing: four askings. */
    let left = 0
    lost = (f) => isPresetSaid(f) && (left === null || (left > 0 && left-- > 0))
    const missing = async (reads) => {
      left = null
      await p.clock.advance(2600)
      left = reads * 4 + (reads - 1)
      p.rig.refreshBlocks({ quiet: true }).catch(() => {})
    }
    await missing(1)
    const one = await watched(p, 9000, (s) => [s.chain, s.error, s.chainBusy])
    /* And the screen goes on saying that it is being read, until it is. */
    const settled = one.findIndex((x) => x[2] === false)
    assert.ok(settled > 4500 / 5 && one.slice(settled).every((x) => x[2] === false), `the chain was said to be read ${settled * 5} ms in, with nothing read`)
    assert.ok(one.every(([chain, error]) => error === null && chain !== 'failed'), `one read missed was said: ${JSON.stringify(one.find(([c, e]) => e !== null || c === 'failed'))}`)
    assert.deepEqual([one.at(-1)[0], p.right()], ['ok', true])
    /* And twice: said, once, and taken down again by the read that lands. */
    await p.clock.advance(3000)
    await missing(2)
    const two = await watched(p, 14000, (s) => [s.chain, s.error])
    const said = two.findIndex(([chain, error]) => chain === 'failed' && /did not answer in time/.test(error ?? ''))
    assert.ok(said > 0, 'two reads missed and nothing was said')
    assert.deepEqual([...two.at(-1), p.right()], ['ok', null, true], 'a chain read in the end still says it was not')
    /* An AM4 the app has called silent is not asked for its chain until it is back. */
    /* The wire's own watch is off here: it asks for the pedals only just after the AM4 has answered it, so of a silent one never. */
    p.t.wire.stopPolls()
    await missing(1)
    await p.until(() => p.t.logs.length >= 0 && left === 0, 5000)
    await p.clock.advance(1400)
    p.rig.handleEvent({ type: 'quiet', since: 0, ms: 30000 })
    assert.equal(p.rig.getState().unit, 'silent')
    const from = p.t.reached.length
    await p.clock.advance(12000)
    assert.ok(p.t.reached.slice(from).every((b) => b[8] !== 0x5d), 'a silent AM4 was asked for its pedals')
  })

  test('the whole phone: a pedal the AM4 never answered for keeps what it showed and is asked about again until it does', async () => {
    let lost = () => false
    const p = await phone({ loses: (f) => lost(f) })
    const state = () => p.rig.getState()
    for (const change of [() => p.rig.writeScene(2), () => p.rig.loadPreset(22)]) {
      /* Every answer about the drive lost for twelve seconds, across a scene, or a preset, that changes it. */
      const until = p.clock.now() + 12000
      lost = (f) => f[6] === 0x76 && f[7] === 0 && f[10] === 0x0d && p.clock.now() < until
      change()
      await p.clock.advance(5500)
      for (const b of state().allBlocks) if (b.effectId !== 0x76) assert.equal(b.bypassed, p.t.now().bypass.get(b.effectId), 'one pedal unheard held the rest back')
      assert.equal(p.right(), false, 'the drive stands the same on both: the test proves nothing')
      await p.until(() => p.right(), 24000)
      assert.equal(p.right(), true, 'a pedal left as the last scene, or the last preset, had it')
      assert.equal(state().error, null)
      await p.clock.advance(3000)
    }
  })

  test('the whole phone: two scenes, or two presets, tapped a moment apart: the screen goes to the second and never back to the first', async () => {
    for (const gap of [15, 45, 90]) {
      const p = await phone()
      p.rig.writeScene(2)
      await p.clock.advance(gap)
      p.rig.writeScene(3)
      const scenes = await watched(p, 2500, (s) => s.sceneIndex)
      assert.deepEqual([...new Set(scenes)], [3], `${gap} ms apart the scene flashed back`)
      assert.equal(p.t.unit.state.scene, 3)
      assert.equal(p.right(), true)
      await p.clock.advance(3000)
      const from = p.t.reached.length
      p.rig.loadPreset(20)
      await p.clock.advance(gap)
      p.rig.loadPreset(21)
      const numbers = await watched(p, 3000, (s) => s.preset?.number)
      assert.deepEqual([...new Set(numbers)], [21], `${gap} ms apart the preset flashed back`)
      assert.equal(p.t.unit.state.location, 21)
      assert.ok(p.t.reached.slice(from).filter(isPreset).length <= 2, 'a preset was loaded twice')
      assert.equal(p.right(), true)
      assert.equal(p.rig.getState().error, null)
    }
  })

  test('the whole phone: a pedal given up on in a freeze and landing after it is shown as it is, a moment after the link is back', async () => {
    const p = await phone()
    /* One pressed first: a connection that has had a receipt. */
    p.rig.writeBlockBypass(0x42, !p.rig.getState().allBlocks.find((b) => b.effectId === 0x42).bypassed)
    await p.clock.advance(3000)
    const eid = 0x77
    const off = !p.rig.getState().allBlocks.find((b) => b.effectId === eid).bypassed
    p.t.freeze(6000)
    p.rig.writeBlockBypass(eid, off)
    await p.clock.advance(5500)
    const state = () => p.rig.getState().allBlocks.find((b) => b.effectId === eid).bypassed
    assert.equal(state(), !off, 'a pedal said not to have got through is still shown as pressed')
    assert.match(p.rig.getState().dropped ?? p.rig.getState().error ?? '', /didn’t get through to the AM4\. Tap it again\./)
    await p.clock.advance(3500)
    assert.equal(p.t.now().bypass.get(eid), off, 'the press never landed: the test proves nothing')
    assert.equal(state(), off, 'the pedal landed after all, and the screen shows it as it was')
  })

  /* "The app and device go into a death spiral of communications ... You can see the reverb block going on/off/on/off" (26 December 2026). */
  test('the whole phone: pedals pressed into a link that stands still are not all played by the AM4 when it is back', async () => {
    const eid = 0x42
    const shown = (p) => p.rig.getState().allBlocks.find((b) => b.effectId === eid).bypassed
    for (const ms of [1500, 4000, 6000]) {
      const p = await phone()
      p.rig.writeBlockBypass(eid, !shown(p))
      await p.clock.advance(3000)
      const from = p.t.reached.length
      p.t.freeze(ms)
      let presses = 0
      for (let at = 0; at < ms; at += 500) {
        p.rig.writeBlockBypass(eid, !shown(p))
        presses++
        await p.clock.advance(500)
      }
      await p.clock.advance(6000)
      const played = p.t.reached.slice(from).filter((b) => isPedal(b) && b[6] === eid)
      assert.ok(played.length <= 4, `${presses} presses over ${ms} ms of nothing were ${played.length} messages, all played at once`)
      assert.ok(p.right(), `the pedal is lit the wrong way after ${ms} ms of nothing`)
    }
  })

  test('a pedal pressed again while nothing at all is coming back is held until the AM4 says something, and only the newest is sent', async () => {
    const t = await jack({})
    await warm(t)
    t.freeze(1300)
    const eid = 0x77
    const was = t.now().bypass.get(eid)
    const one = tap(t, eid, !was).catch((e) => e)
    await advance(t.clock, 500)
    const from = t.sent.length
    const two = tap(t, eid, was).catch((e) => e)
    await advance(t.clock, 100)
    const three = tap(t, eid, !was).catch((e) => e)
    await advance(t.clock, 100)
    assert.equal(sentOf(t, isPedal, from).length, 0, 'a press was sent on top of one nothing has come back for')
    assert.deepEqual(await drive(t.clock, two), { ok: true }, 'a press overtaken by a newer one is said to have failed')
    assert.deepEqual(await drive(t.clock, three), { ok: true })
    await drive(t.clock, one)
    await advance(t.clock, 2000)
    assert.equal(t.now().bypass.get(eid), !was)
    assert.ok(sentOf(t, isPedal, from).every((s) => s.bytes[16] === sentOf(t, isPedal, from)[0].bytes[16] && s.bytes.join() === sentOf(t, isPedal, from)[0].bytes.join()), 'the press in the middle was sent')
    assert.ok(t.logs.some((l) => /nothing has come back since the last one to it went \d+ ms ago, so it is not sent on top of it/.test(l)))
  })

  /* "I'd think your app would still check state every once in a while - 'oh, the Reverb is off! change state on the app'" (the same email). */
  test('the whole phone: a pedal or a channel changed on the AM4 itself is shown a moment later, and with nothing changed Play is never told so', async () => {
    const p = await phone()
    await p.clock.advance(4000)
    const news = []
    p.t.wire.subscribe((e) => e.type === 'changed' && news.push(e))
    await p.clock.advance(20000)
    assert.deepEqual(news, [], 'Play was told of a change nobody made')
    for (const eid of [0x42, 0x42, 0x77, 0x3a]) {
      p.t.now().bypass.set(eid, !p.t.now().bypass.get(eid))
      const ms = await p.until(p.right, 6000)
      assert.ok(p.right() && ms < 3200, `block ${eid} switched on the unit was not shown in ${ms} ms`)
      await p.clock.advance(700)
    }
    p.t.now().channel.set(0x77, (p.t.now().channel.get(0x77) + 1) % 4)
    assert.ok((await p.until(p.right, 12000)) < 9500, 'a channel changed on the unit was not shown')
    await p.clock.advance(4000)
    /* The app's own press is shown already, and is no news. */
    const said = p.t.logs.length
    p.rig.writeBlockBypass(0x42, !p.t.now().bypass.get(0x42))
    await p.clock.advance(9000)
    assert.ok(!p.t.logs.slice(said).some((l) => /switched at the AM4 itself/.test(l)), 'the app took its own press for the footswitch’s')
    assert.ok(p.right())
  })

  test('an AM4 whose answers do not come is left alone by the pedal watch for a while, and is not asked while a press is on its way', async () => {
    let lost = () => false
    const t = await jack({ loses: (f) => lost(f) })
    const isAsk = (b) => b.length === 18 && b[8] === 3 && b[9] === 0 && b[10] === 0x0d
    await warm(t)
    t.wire.startPolls()
    await advance(t.clock, 6000)
    lost = (f) => f.length === 64 && f[8] === 3 && f[10] === 0x0d
    let from = t.sent.length
    await advance(t.clock, 10000)
    assert.ok(sentOf(t, isAsk, from).length > 0 && sentOf(t, isAsk, from).length <= 8, `${sentOf(t, isAsk, from).length} questions into a link that answers none of them`)
    t.wire.stopPolls()
  })

  /*
   * THE CUSTOMER'S LINK, AS NEAR AS ANYONE CAN SAY: one message in ten lost
   * each way. Before this change the bench lost 13 pedals of 94, 8 scenes of
   * 44 and a preset, left the screen wrong after 37 taps of 150, and could
   * not open the amp in 14 tries of 30.
   */
  test('the whole phone over a link that loses one message in ten each way: every tap arrives, the screen is right after each, and nothing is said to have failed', async () => {
    const random = seeded(41)
    let bad = false
    const p = await phone({ loses: () => bad && random() < 0.1, drops: () => bad && random() < 0.1 })
    bad = true
    const said = []
    for (let k = 0; k < 60; k++) {
      const what = random()
      const state = p.rig.getState()
      if (what < 0.6) {
        const eid = BLOCKS[Math.floor(random() * 4)]
        p.rig.writeBlockBypass(eid, !state.allBlocks.find((b) => b.effectId === eid).bypassed)
      } else if (what < 0.9) p.rig.writeScene((state.sceneIndex + 1 + Math.floor(random() * 3)) % 4)
      else p.rig.loadPreset((state.preset.number + 1) % 104)
      await p.clock.advance(2600 + Math.floor(random() * 600))
      if (!p.right()) await p.until(() => p.right(), 5000)
      const now = p.rig.getState()
      assert.ok(p.right(), `the pedals are wrong after tap ${k + 1}`)
      assert.deepEqual([now.sceneIndex, now.preset.number], [p.t.unit.state.scene, p.t.unit.state.location], `the screen names another scene or preset after tap ${k + 1}`)
      if (now.error || now.dropped) said.push(now.error || now.dropped)
    }
    assert.deepEqual(said, [])
    assert.ok(p.t.logs.some((l) => /sent again, 2 of 6$/.test(l)), 'nothing was lost: the test proves nothing')
    assert.equal(p.t.unit.state.frozen, false)
  })

  test('Edit says what became of a block’s read and what to press, over the phone’s own wire the read is made again by itself, and the other screens’ words follow', () => {
    const flat = (f) => readFileSync(`mobile/src/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ')
    const edit = flat('screens/Edit.js')
    assert.match(edit, /\{missed && !loading && !shown\.length \? \( <Press label="Try again" sub=\{`\$\{titled\(block\.name\)\}’s settings didn’t come through`\} tone="signal" on onPress=\{\(\) => \{ onError\(null\) setReadAgain\(\(n\) => n \+ 1\) \}\} \/> \) : null\}/)
    assert.match(edit, /\} catch \(err\) \{ if \(!stop\) \{ onError\(err\.message\) setMissed\(true\) \} \} finally/)
    assert.match(edit, /setAnswered\(true\) setMissed\(false\)/)
    assert.match(edit, /so these are whatever it last told us\.\{chainAsksAgain\(\) \? ' The app is asking again\.' : ''\}/)
    const live = flat('lib/liveKnobsHere.js')
    assert.match(live, /const firstRead = useCallback\(\(eid\) => \{ const read = \(\) => \(openNow\.current \? liveBlockParams\(eid\) : blockParams\(eid\)\) if \(!bluetoothWire\(\)\) return read\(\) return askAgain\(read, \{ over: \(\) => !up\.current \|\| now\.current\.eid !== eid,/, 'a panel’s read through a computer is made again by itself, or one over Bluetooth is not')
    /* A tap the AM4 never got is a dropped tap, in the wire's own words; one a newer press took over says nothing. */
    assert.match(flat('lib/device.js'), /const tapOverBle = \(options, err\) => options\?\.deadline && !err\?\.notSent && \(err\?\.away \|\| err\?\.late\) \? notSentError\(\{ late: err\.late === true, words: err\.lost === true \? err\.message : null, overtaken: err\.overtaken === true \}\) : err/)
  })
}
