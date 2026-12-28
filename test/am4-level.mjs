/**
 * AN AM4'S OWN LEVELS (mobile/src/lib/am4-level.js): its Preset Level and
 * its four scene levels, at register 42.
 *
 * The frames below are literals, worked out once from forgefx-midi at the
 * pinned commit a17eb4a (buildReadParam with READ_TYPE_LONG, and
 * buildSetFloatParam, at pidLow 0x2A) and written here by hand: the file is
 * held to them, never to itself. Nothing at this register has been sent to
 * an AM4 from the app, so what may be built, and what may leave, is held as
 * tightly as it can be.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const H = (s) => s.trim().split(/\s+/).map((x) => parseInt(x, 16))
const lib = () => import('../mobile/src/lib/am4-level.js')
const sysex = () => import('../mobile/src/lib/fractal-sysex.mjs')

const READS = {
  0: H('f0 00 01 74 15 01 2a 00 00 00 0d 00 00 00 00 00 36 f7'),
  0x18: H('f0 00 01 74 15 01 2a 00 18 00 0d 00 00 00 00 00 2e f7'),
  0x19: H('f0 00 01 74 15 01 2a 00 19 00 0d 00 00 00 00 00 2f f7'),
  0x1a: H('f0 00 01 74 15 01 2a 00 1a 00 0d 00 00 00 00 00 2c f7'),
  0x1b: H('f0 00 01 74 15 01 2a 00 1b 00 0d 00 00 00 00 00 2d f7')
}
const WRITES = [
  [0, 3, H('f0 00 01 74 15 01 2a 00 00 00 01 00 00 00 04 00 00 00 08 04 00 32 f7')],
  [0, -20, H('f0 00 01 74 15 01 2a 00 00 00 01 00 00 00 04 00 00 00 14 0c 08 2e f7')],
  [0, 20, H('f0 00 01 74 15 01 2a 00 00 00 01 00 00 00 04 00 00 00 14 04 08 26 f7')],
  [0, 0, H('f0 00 01 74 15 01 2a 00 00 00 01 00 00 00 04 00 00 00 00 00 00 3e f7')],
  [0, -0.1, H('f0 00 01 74 15 01 2a 00 00 00 01 00 00 00 04 00 66 73 19 4b 68 11 f7')],
  [0, -6.3, H('f0 00 01 74 15 01 2a 00 00 00 01 00 00 00 04 00 4d 26 39 1c 00 70 f7')],
  [0x18, 3, H('f0 00 01 74 15 01 2a 00 18 00 01 00 00 00 04 00 00 00 08 04 00 2a f7')],
  [0x18, -20, H('f0 00 01 74 15 01 2a 00 18 00 01 00 00 00 04 00 00 00 14 0c 08 36 f7')],
  [0x1b, 3, H('f0 00 01 74 15 01 2a 00 1b 00 01 00 00 00 04 00 00 00 08 04 00 29 f7')]
]
/* NEVER SENT: the place write (action 2) and the short read (action 0x0E) at that register. */
const PLACE_WRITE = H('f0 00 01 74 15 01 2a 00 00 00 02 00 00 00 04 00 00 00 00 03 78 46 f7')
const SHORT_READ = H('f0 00 01 74 15 01 2a 00 00 00 0e 00 00 00 00 00 35 f7')

/* An answer as the AM4 makes one: 64 bytes, 40 packed eight into seven (high bit first), the place in the first two and the words from the ninth. */
const packMsb = (raw) => {
  const out = []
  let acc = 0
  let bits = 0
  for (const x of raw) {
    acc = (acc << 8) | x
    bits += 8
    while (bits >= 7) {
      out.push((acc >>> (bits - 7)) & 0x7f)
      bits -= 7
    }
    acc &= (1 << bits) - 1
  }
  if (bits) out.push((acc << (7 - bits)) & 0x7f)
  return out
}
export async function levelAnswer(setting, wire, words, action = 0x0d) {
  const { am4Frame } = await sysex()
  const raw = new Array(40).fill(0)
  raw[0] = wire & 0xff
  raw[1] = (wire >> 8) & 0xff
  for (let i = 0; i < words.length && i < 31; i++) raw[8 + i] = words.charCodeAt(i)
  return am4Frame({ pidLow: 0x2a, pidHigh: setting, action, hdr4: 0x28, payload: packMsb(raw) })
}

export function run(test) {
  test('an AM4’s levels: the five reads and the writes are the codec’s own frames, byte for byte', async () => {
    const L = await lib()
    assert.deepEqual([...L.AM4_LEVEL_SETTINGS], [0, 0x18, 0x19, 0x1a, 0x1b])
    assert.equal(L.AM4_LEVEL_BLOCK, 0x2a)
    for (const [s, f] of Object.entries(READS)) assert.deepEqual(L.buildAm4LevelRead(Number(s)), f, `the read of setting ${s}`)
    for (const [s, db, f] of WRITES) assert.deepEqual(L.buildAm4LevelWrite(s, db), f, `setting ${s} to ${db} dB`)
  })

  test('an AM4’s levels: nothing is built for any other setting, or for a level outside -20 to +20 dB or finer than a tenth', async () => {
    const L = await lib()
    for (const s of [1, 2, 0x16, 0x17, 0x1c, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, -1, 1.5, '0', null, undefined]) {
      assert.equal(L.buildAm4LevelRead(s), null, `a read of setting ${s}`)
      assert.equal(L.buildAm4LevelWrite(s, 0), null, `a write of setting ${s}`)
      assert.equal(L.isAm4LevelSetting(s), false)
    }
    for (const db of [-20.1, 20.1, -80, NaN, Infinity, -Infinity, 3.05, 0.01, '3', null, undefined]) assert.equal(L.buildAm4LevelWrite(0, db), null, `a write of ${db} dB`)
    /* And there is no builder for the other way at all. */
    const text = readFileSync(new URL('../mobile/src/lib/am4-level.js', import.meta.url), 'utf8')
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '')
    assert.doesNotMatch(code, /SET_NORM|READ_SHORT|action: (2|0x0*2|0x0*e)\b/i, 'the file can build the place write or the short read')
    assert.deepEqual([...code.matchAll(/action: ([\w.]+)/g)].map((m) => m[1]), ['AM4.READ_LONG', 'AM4.SET'], 'the file builds a frame under some other action')
    assert.deepEqual([...text.matchAll(/^import .* from '([^']+)'/gm)].map((m) => m[1]), ['./fractal-sysex.mjs'], 'the file imports something besides the frames')
  })

  test('an AM4’s levels: every tenth from -20 to +20 on every setting is a 23-byte frame that reads back as itself, and the place along -20 to +20 comes back to the same tenth', async () => {
    const L = await lib()
    const { am4ReadFloat } = await sysex()
    let n = 0
    for (const s of L.AM4_LEVEL_SETTINGS) {
      for (let t = -200; t <= 200; t++) {
        const db = L.am4Tenth(t / 10)
        const f = L.buildAm4LevelWrite(s, db)
        assert.equal(f.length, 23)
        assert.equal(L.am4Tenth(am4ReadFloat(f.slice(16, 21))), db)
        assert.ok(L.am4LevelAllowed(f, f), `setting ${s} at ${db} dB is refused with itself in hand`)
        n++
      }
    }
    assert.equal(n, 2005)
    for (let t = -200; t <= 200; t++) {
      const db = L.am4Tenth(t / 10)
      assert.equal(L.am4LevelPlace(db), (db + 20) / 40)
      assert.equal(L.am4LevelFromPlace(L.am4LevelPlace(db)), db, `${db} dB does not come back from its place`)
    }
    assert.ok(Object.is(L.am4LevelFromPlace(0.5), 0), 'the middle is -0')
    assert.equal(L.am4LevelFromPlace(0.575), 3)
    for (const bad of [-0.01, 1.01, NaN, Infinity, '0.5', null, undefined, true]) assert.equal(L.am4LevelFromPlace(bad), null, `a place of ${bad}`)
    for (const bad of [-20.1, 20.1, -35, NaN, '3', null]) assert.equal(L.am4LevelPlace(bad), null, `a level of ${bad}`)
    /* A tenth, never a hundredth. */
    assert.equal(L.am4Tenth(3.14), 3.1)
    assert.equal(L.am4Tenth(-0.04), 0)
    assert.ok(Object.is(L.am4Tenth(-0.04), 0))
  })

  test('an AM4’s levels: the level is the AM4’s own words in dB, and words that are not dB are no level', async () => {
    const L = await lib()
    for (const [words, db] of [['0.00 dB', 0], ['-3.5 dB', -3.5], ['+3.0 dB', 3], ['12.5dB', 12.5], [' -20.0 dB ', -20], ['-35.0 db', -35]]) assert.equal(L.am4LevelDb(words), db, words)
    for (const words of ['MUTE', 'OFF', '-INF dB', '', '0.00', '- 3.5 dB', '3 dB extra', 'dB', null, undefined, '3,5 dB']) assert.equal(L.am4LevelDb(words), null, String(words))
  })

  test('an AM4’s levels: an answer is read only when it is whole, the AM4’s, for that setting and under that action', async () => {
    const L = await lib()
    const good = await levelAnswer(0, 52427, '0.0 dB')
    assert.equal(good.length, 64)
    assert.deepEqual(L.readAm4Level(good, 0), { wire: 52427, text: '0.0 dB' })
    assert.equal(L.readAm4Level(good, 0x18), null, 'the Level’s answer was taken for a scene’s')
    assert.equal(L.readAm4Level(good.slice(0, 63), 0), null)
    const damaged = [...good]
    damaged[30] ^= 1
    assert.equal(L.readAm4Level(damaged, 0), null, 'an answer with a wrong checksum was read')
    assert.equal(L.readAm4Level(await levelAnswer(0, 1, '0.0 dB', 0x01), 0), null, 'a write’s answer was taken for a read’s')
    const other = [...good]
    other[6] = 0x3a
    assert.equal(L.readAm4Level(other, 0), null)
    assert.equal(L.readAm4Level(good, 2), null)
    /* The write's answer: the same 64 bytes under the write's action; never the write's own 23 coming back, nor a read's answer. */
    const set = await levelAnswer(0x18, 100, '3.0 dB', 0x01)
    assert.deepEqual(L.readAm4LevelSet(set, 0x18), { wire: 100, text: '3.0 dB' })
    assert.equal(L.readAm4LevelSet(WRITES[6][2], 0x18), null, 'the write’s own bytes were taken for its answer')
    assert.equal(L.readAm4LevelSet(good, 0), null)
    /* What the place would be along the codec's travel, for the log only. */
    assert.equal(L.am4LevelGuess(0, 52427), 0)
    assert.equal(L.am4LevelGuess(0x18, 32767), 0)
    assert.equal(L.am4LevelGuess(5, 1), null)
  })

  test('an AM4’s levels: the way out. Any message at register 42 is a level’s, and one goes only as the frame in hand AND only if the file builds it', async () => {
    const L = await lib()
    const { AM4, AM4_ALLOWED, AM4_BLOCKS, AM4_NEW_BLOCKS, am4Allowed, am4Frame, am4Float } = await sysex()
    const meter = am4Frame({ pidLow: 0x2a, pidHigh: 0x16, action: 0x10 })
    const whole = am4Frame({ pidLow: 0x2a, pidHigh: 0, action: 0x1f })
    const balance = am4Frame({ pidLow: 0x2a, pidHigh: 2, action: AM4.SET, hdr4: 4, payload: am4Float(0) })
    const eq = am4Frame({ pidLow: 0x2a, pidHigh: 28, action: AM4.SET, hdr4: 4, payload: am4Float(0) })
    const tooHigh = am4Frame({ pidLow: 0x2a, pidHigh: 0, action: AM4.SET, hdr4: 4, payload: am4Float(20.1) })
    const tooLow = am4Frame({ pidLow: 0x2a, pidHigh: 0, action: AM4.SET, hdr4: 4, payload: am4Float(-20.1) })
    const never = [PLACE_WRITE, SHORT_READ, meter, whole, balance, eq, tooHigh, tooLow]
    for (const f of [...never, ...Object.values(READS), ...WRITES.map((w) => w[2])]) assert.equal(L.am4LevelShaped(f), true, 'a message at register 42 is not seen as a level’s')
    /* Nothing the AM4 was ever sent before has that shape. */
    for (const entry of AM4_ALLOWED) assert.notEqual(entry.pidLow, 0x2a, `${entry.name} is at register 42`)
    assert.equal(AM4_ALLOWED.length, 16)
    for (const code of [...Object.values(AM4_BLOCKS), ...Object.values(AM4_NEW_BLOCKS), 0, 1, 0xce]) {
      assert.notEqual(code, 0x2a, 'register 42 is a block of the AM4’s')
      assert.equal(L.am4LevelShaped(am4Frame({ pidLow: code, pidHigh: 0, action: AM4.READ_LONG })), false)
    }
    /* With one frame in hand, only it passes. */
    const hand = WRITES[0][2]
    assert.equal(L.am4LevelAllowed(hand, hand), true)
    for (const f of [...Object.values(READS), ...WRITES.slice(1).map((w) => w[2]), ...never]) assert.equal(L.am4LevelAllowed(f, hand), false)
    assert.equal(L.am4LevelAllowed(hand, null), false)
    assert.equal(L.am4LevelAllowed(hand, undefined), false)
    /* And what the file would not build is refused EVEN IN HAND. */
    for (const f of never) assert.equal(L.am4LevelAllowed(f, f), false, 'a frame the file does not build passed because it was in hand')
    /* None of them is on the AM4's allow-list. */
    for (const f of [...Object.values(READS), ...WRITES.map((w) => w[2])]) assert.ok(!am4Allowed(f), 'a level frame is on the AM4’s allow-list')
  })

  test('an AM4’s levels: the names, the floor and the row are the house’s own', async () => {
    const L = await lib()
    const { LEVEL_FLOOR_DB } = await import('../mobile/src/lib/blockLevel.js')
    const { sceneLevelName } = await import('../mobile/src/lib/sceneLevel.js')
    assert.equal(L.AM4_LEVEL_FLOOR_DB, LEVEL_FLOOR_DB)
    assert.equal(L.AM4_LEVEL_TOP_DB, 20)
    assert.equal(L.am4LevelName(0), 'Level')
    for (let i = 0; i < 4; i++) {
      assert.equal(L.am4LevelName(0x18 + i), sceneLevelName(i))
      assert.equal(L.am4SceneOf(0x18 + i), i)
    }
    assert.equal(L.am4SceneOf(0), null)
    assert.equal(L.am4SceneOf(28), null)
    assert.equal(L.am4LevelName(2), null)
    assert.equal(L.isAm4Level(42, 0), true)
    assert.equal(L.isAm4Level('42', '26'), true)
    assert.equal(L.isAm4Level(42, 2), false)
    assert.equal(L.isAm4Level(58, 0), false)
    assert.deepEqual(L.am4LevelRow(0, -3.5, 7), { id: 0, name: 'Level', value: -3.5, norm: 16.5 / 40, unit: 'dB', min: -20, max: 20, at: 7 })
    /* A level under the floor is passed as it is, at the bottom of the travel. */
    assert.deepEqual(L.am4LevelRow(0, -35, 7), { id: 0, name: 'Level', value: -35, norm: 0, unit: 'dB', min: -20, max: 20, at: 7 })
    assert.equal(L.am4LevelRowOk(L.am4LevelRow(0x18, 0, 0)), true)
    for (const bad of [null, { unit: 'dB', min: -80, max: 20, at: 1 }, { unit: 'dB', min: -20, max: 20 }, { unit: '%', min: -20, max: 20, at: 1 }, { unit: 'dB', min: -20, max: 20, at: 1.5 }, { unit: 'dB', min: -20, max: 10, at: 1 }]) assert.equal(L.am4LevelRowOk(bad), false, JSON.stringify(bad))
  })
}

/*
 * THE WIRE (mobile/src/lib/bleWire.js), run against the pretend AM4 of
 * test/bluetooth.mjs, which knows the long read of the five levels and the
 * level written as dB, and freezes on anything else at register 42.
 */
const hex = (f) => f.map((x) => x.toString(16).padStart(2, '0')).join(' ')
const STRUCTURE = 'f0 00 01 74 15 01 4e 01 00 00 1f 00 00 00 00 00 41 f7'
const at42 = (f) => f[0] === 0xf0 && f[4] === 0x15 && f[5] === 0x01 && f[6] === 0x2a && f[7] === 0x00
const PARAMS = '/preset/blocks/42/params'

export function runWire(test) {
  const bench = async (options = {}) => {
    const { onTheLine, drive, advance } = await import('./bluetooth.mjs')
    /* `o` is the line's own options, read as each answer is sent: `o.delay` is how long the AM4's answers take from then on. With `stalls`, `stall(ms)` is an adapter that freezes for that long and then hands over everything in the order it was said. */
    let t = null
    let [heldUntil, lastAt] = [0, 0]
    const inOrder = (bytes, after) => {
      const now = t.clock.now()
      lastAt = Math.max(now + (after ?? o.delay ?? 6), heldUntil, lastAt)
      return t.say(bytes, lastAt - now)
    }
    const o = { level: true, edit: () => true, am4Level: () => true, ...options, ...(options.stalls ? { say: inOrder } : {}) }
    t = await onTheLine('am4', o)
    const stall = (ms) => (heldUntil = t.clock.now() + ms)
    const errors = []
    const asks = (path, o = {}) =>
      drive(t.clock, t.wire.request(path, { editing: true, ...o })).catch((e) => {
        errors.push(e)
        throw e
      })
    const read = () => asks(PARAMS)
    const put = (id, db, at = 5, more = {}) => asks(`${PARAMS}/${id}`, { method: 'PUT', body: { value: (db + 20) / 40, continuous: true, at, ...more } })
    const levelFrames = () => t.frames().filter(at42).map(hex)
    const writes = () => t.unit.state.levelHeard.filter((h) => h.write)
    const sane = () => {
      assert.equal(t.unit.state.frozen, false, `the AM4 froze on ${t.unit.state.unknown.map(hex).join(', ')}`)
      for (const e of errors) {
        assert.notEqual(e.status, 501, `a level route answered 501: ${e.message}`)
        assert.doesNotMatch(String(e.message), /unsupported|not over Bluetooth/i)
      }
    }
    return { t, o, asks, read, put, stall, levelFrames, writes, sane, errors, advance: (ms) => advance(t.clock, ms), drive }
  }

  test('an AM4’s levels on the wire: the read is the AM4 asked which preset it is on, the five settings one at a time with Level first, and which preset again; every row carries that preset', async () => {
    const b = await bench({ lv: { at: { 0: 3, 0x19: -6.3 } } })
    const p = await b.read()
    assert.deepEqual(b.t.frames().map(hex), [STRUCTURE, ...[0, 0x18, 0x19, 0x1a, 0x1b].map((s) => hex(READS[s])), STRUCTURE])
    assert.deepEqual(
      p.named.map((r) => [r.id, r.name, r.value, r.unit, r.min, r.max, r.at]),
      [
        [0, 'Level', 3, 'dB', -20, 20, 5],
        [24, 'Scene 1 Level', 0, 'dB', -20, 20, 5],
        [25, 'Scene 2 Level', -6.3, 'dB', -20, 20, 5],
        [26, 'Scene 3 Level', 0, 'dB', -20, 20, 5],
        [27, 'Scene 4 Level', 0, 'dB', -20, 20, 5]
      ]
    )
    assert.equal(p.named[0].norm, 23 / 40)
    assert.deepEqual([p.slug, p.levels, p.enums, p.type, p.at], ['output', 'am4', [], null, { preset: 5, scene: 1 }])
    assert.ok(b.t.logs.some((l) => /the AM4’s answer to its Level’s read, as it came: F0 00 01 74 15 01 2A 00 00 00 0D/.test(l)), b.t.logs.join('\n'))
    assert.ok(b.t.logs.some((l) => /read the AM4’s level one setting at a time in \d+\.\d s, preset B02, as the AM4 words them: Level “3\.0 dB”, Scene 1 Level “0\.0 dB”, Scene 2 Level “-6\.3 dB”/.test(l)), b.t.logs.join('\n'))
    assert.ok(!b.t.logs.some((l) => /RANGE IS WRONG/.test(l)))
    /* The first answer is written down once a connection, not at every read. */
    await b.read()
    assert.equal(b.t.logs.filter((l) => /as it came/.test(l)).length, 1)
    b.sane()
  })

  test('an AM4’s levels on the wire: the level is the AM4’s own words, never the place worked out along a travel, and a travel that disagrees is said in the log', async () => {
    /* A unit whose Preset Level runs -20 to +20, where the codec says -80 to +20: the place is another number, the words are the level. */
    const b = await bench({ lv: { at: { 0: 3 }, span: [-20, 20] } })
    const p = await b.read()
    assert.equal(p.named[0].value, 3)
    assert.ok(b.t.logs.some((l) => /THE APP’S RANGE IS WRONG for Level: the AM4 says 3, the app worked out -22\.5/.test(l)), b.t.logs.join('\n'))
    /* Under the floor it is passed on as it is, at the bottom of the travel. */
    const u = await bench({ lv: { at: { 0: -35 } } })
    const q = await u.read()
    assert.deepEqual([q.named[0].value, q.named[0].norm, q.named[0].min], [-35, 0, -20])
    /* And is never written there: the wire has no frame for it. */
    await assert.rejects(u.put(0, -35), (e) => e.status === 400 && /isn’t a level the app can send/.test(e.message))
    assert.deepEqual(u.writes(), [])
    u.sane()
  })

  test('an AM4’s levels on the wire: for an account they are not open to, with Edit shut, or from a request that is not Edit’s, block 42 answers what it always did and not one byte goes', async () => {
    const { onTheLine, drive } = await import('./bluetooth.mjs')
    const cases = [
      ['no option', { level: true, edit: () => true }, 400, 'There is no block 42 here.'],
      ['the option false', { level: true, edit: () => true, am4Level: () => false }, 400, 'There is no block 42 here.'],
      ['the option not a function', { level: true, edit: () => true, am4Level: true }, 400, 'There is no block 42 here.'],
      ['Edit shut', { level: true, edit: () => false, am4Level: () => true }, 501, 'unsupported'],
      ['no Edit at all', { level: true, am4Level: () => true }, 501, 'unsupported']
    ]
    for (const [what, options, status, words] of cases) {
      const t = await onTheLine('am4', options)
      const is = (e) => e.status === status && e.message === words
      await assert.rejects(drive(t.clock, t.wire.request(PARAMS, { editing: true })), is, `${what}: the read`)
      await assert.rejects(drive(t.clock, t.wire.request(`${PARAMS}/0`, { editing: true, method: 'PUT', body: { value: 0.5, continuous: true, at: 5 } })), is, `${what}: the write`)
      await assert.rejects(drive(t.clock, t.wire.request(`${PARAMS}/24`, { editing: true, method: 'PUT', body: { value: 0.5, continuous: true, at: 5 } })), is, `${what}: a scene’s write`)
      assert.deepEqual(t.frames().map(hex), [], `${what}: something was sent`)
      assert.deepEqual(t.unit.state.levelHeard, [])
    }
    /* Open, a request that does not say it is Edit’s is still not answered here. */
    const t = await onTheLine('am4', { level: true, edit: () => true, am4Level: () => true })
    await assert.rejects(drive(t.clock, t.wire.request(PARAMS)), (e) => e.status === 501)
    await assert.rejects(drive(t.clock, t.wire.request(`${PARAMS}/0`, { method: 'PUT', body: { value: 0.5, continuous: true, at: 5 } })), (e) => e.status === 501)
    assert.deepEqual(t.frames().map(hex), [])
    /* And Play’s own reads of a closed account are, frame for frame, the ones an account with no option makes. */
    const script = async (options) => {
      const s = await onTheLine('am4', options)
      await s.get('/preset')
      await s.get('/preset/blocks')
      await s.get('/scene')
      return s.frames().map(hex)
    }
    assert.deepEqual(await script({ level: true, edit: () => true, am4Level: () => true }), await script({ edit: () => true }))
  })

  test('an AM4’s levels on the wire: the account is asked again as each frame leaves, and a frame at register 42 goes only as the one in hand', async () => {
    let open = true
    const b = await bench({ am4Level: () => open, lv: { slow: 40 } })
    /* Shut while the Level's read is out: the scene levels' reads are not sent. */
    b.t.clock.setTimeout(() => (open = false), 30)
    await b.read().catch(() => {})
    assert.deepEqual(b.levelFrames(), [hex(READS[0])])
    assert.ok(b.t.logs.some((l) => /no level read or write in hand sends that/.test(l)), b.t.logs.join('\n'))
    assert.equal(b.t.unit.state.frozen, false)
    /* The sender itself, eleven arguments, the last the frame in hand. */
    const { am4Sender } = await import('../mobile/src/lib/bleWire.js')
    const L = await lib()
    const none = () => null
    for (const [hand, frame, goes] of [
      [null, READS[0], false],
      [READS[0], READS[0], true],
      [READS[0], READS[0x18], false],
      [WRITES[0][2], WRITES[0][2], true],
      [WRITES[0][2], WRITES[1][2], false],
      [PLACE_WRITE, PLACE_WRITE, false],
      [SHORT_READ, SHORT_READ, false]
    ]) {
      const out = []
      const said = []
      const send = am4Sender((x) => (out.push(x), true), (l) => said.push(l), none, none, none, none, none, () => false, none, () => false, () => hand)
      const r = send(frame)
      assert.equal(out.length === 1, goes, `${hex(frame)} with ${hand ? hex(hand) : 'nothing'} in hand`)
      if (!goes) {
        assert.equal(r, 'refused')
        assert.match(said.join('\n'), /no level read or write in hand sends that/)
      }
    }
    /* With no eleventh argument nothing at register 42 leaves at all. */
    const out = []
    am4Sender((x) => (out.push(x), true))(READS[0])
    am4Sender((x) => (out.push(x), true))(WRITES[0][2])
    assert.deepEqual(out, [])
    assert.equal(L.am4LevelShaped(READS[0]), true)
    const text = readFileSync('mobile/src/lib/bleWire.js', 'utf8')
    assert.match(text, /export function am4Sender\(send, log = \(\) => \{\}, learned = \(\) => null, placed = \(\) => null, saving = \(\) => null, slotting = \(\) => null, naming = \(\) => null, newBlocks = \(\) => false, capturing = \(\) => null, placesNam = \(\) => false, leveling = \(\) => null, oneNam = false, tuning = \(\) => null\) \{/)
    assert.match(text, /\(\) => \(levelOn\(\) \? levelHand : null\), oneNam, \(\) => \(pageHand \? \[\.\.\.\(tuner\.unitGiving \|\| \[\]\), pageHand\] : tuner\.unitGiving\)\)/)
    assert.match(text, /const levelOn = \(\) => am4 && editOn\(\) && typeof am4Level === 'function' && am4Level\(\) === true/)
  })

  test('an AM4’s levels on the wire: a write is the dB itself, byte for byte, after the AM4 has said afresh which preset it is on', async () => {
    const b = await bench()
    await b.read()
    b.t.sent.length = 0
    assert.deepEqual(await b.put(0, 3), { ok: true })
    assert.deepEqual(b.t.frames().map(hex), [STRUCTURE, hex(WRITES[0][2])])
    b.t.sent.length = 0
    assert.deepEqual(await b.put(0, -6.3), { ok: true })
    assert.deepEqual(b.t.frames().map(hex), [STRUCTURE, hex(WRITES[5][2])])
    assert.deepEqual(b.writes().map((w) => [w.setting, Math.round(w.value * 10) / 10]), [[0, 3], [0, -6.3]])
    assert.ok(b.t.logs.some((l) => /sent the AM4’s Level to \+3\.0 dB/.test(l)), b.t.logs.join('\n'))
    /* And the read after it is the AM4's own answer. */
    assert.equal((await b.read()).named[0].value, -6.3)
    assert.ok(!b.t.frames().some((f) => at42(f) && f[10] !== 0x01 && f[10] !== 0x0d), 'another action went to register 42')
    b.sane()
  })

  test('an AM4’s levels on the wire: what a write refuses before the line is touched', async () => {
    const b = await bench()
    await b.read()
    b.t.sent.length = 0
    for (const id of [1, 2, 3, 23, 28, 42]) await assert.rejects(b.put(id, 0), (e) => e.status === 400 && /can’t change that setting of the AM4’s/.test(e.message), `setting ${id}`)
    assert.deepEqual(await b.put(0, 3, 5, { continuous: false }), { ok: false, unsent: true })
    assert.ok(b.t.logs.some((l) => /a level is never sent the other way: nothing sent/.test(l)))
    for (const value of [1.5, -0.1, NaN, '0.5', null, undefined])
      await assert.rejects(b.asks(`${PARAMS}/0`, { method: 'PUT', body: { value, continuous: true, at: 5 } }), (e) => e.status === 400 && /isn’t a level the app can send/.test(e.message), `value ${value}`)
    for (const at of [undefined, null, '5', 5.5])
      await assert.rejects(b.asks(`${PARAMS}/0`, { method: 'PUT', body: { value: 0.5, continuous: true, at } }), (e) => e.status === 409 && /hasn’t been read on the preset it is on now\. Nothing was changed\./.test(e.message), `at ${at}`)
    assert.deepEqual(b.t.frames().map(hex), [], 'the line was touched')
    assert.deepEqual(b.writes(), [])
    b.sane()
  })

  test('an AM4’s levels on the wire: never written from a level that was not read on the preset the AM4 is on, by the row’s own word, the wire’s, and the AM4’s fresh answer, all three', async () => {
    const unread = /hasn’t been read on the preset it is on now\. Nothing was changed\./
    const no = (e) => e.status === 409 && unread.test(e.message)
    /* Before any read on the connection. */
    const a = await bench()
    await assert.rejects(a.put(0, 3), no)
    assert.deepEqual(a.writes(), [])
    assert.ok(a.t.logs.some((l) => /not sent, the level was read on B02 and the AM4 is on B02 \(its level has not been read on this connection/.test(l)), a.t.logs.join('\n'))
    /* A row from another preset: the wire read on 5, the row says 6. */
    const b = await bench()
    await b.read()
    await assert.rejects(b.put(0, 3, 6), no)
    assert.deepEqual(b.writes(), [])
    /* That refusal dropped what the wire knew: the right word alone is not enough until it is read again. */
    await assert.rejects(b.put(0, 3, 5), no)
    await b.read()
    assert.deepEqual(await b.put(0, 3, 5), { ok: true })
    /* The preset chosen from the app, the same one too: read again first. */
    await b.t.post('/preset/select', { number: 5 })
    await b.advance(600)
    await assert.rejects(b.put(0, 4, 5), no)
    await b.t.post('/preset/select', { number: 6 })
    await b.advance(600)
    await assert.rejects(b.put(0, 4, 5), no)
    await assert.rejects(b.put(0, 4, 6), no)
    assert.equal(b.writes().length, 1)
    /* Read on 5, then on 6: a row still carrying 5 is refused, one carrying 6 goes. */
    const c = await bench()
    await c.read()
    c.t.unit.state.location = 6
    await c.advance(500)
    /* The read's own first question is how the phone learns of that step: the levels are preset 6's, at once, and the rig is told. */
    c.t.events.length = 0
    assert.equal((await c.read()).named[0].at, 6)
    assert.deepEqual(c.t.events.filter((e) => e.type === 'changed'), [{ type: 'changed', scope: 'preset' }])
    await assert.rejects(c.put(0, 3, 5), no)
    await c.read()
    assert.deepEqual(await c.put(0, 3, 6), { ok: true })
    assert.deepEqual(c.writes().map((w) => w.location), [6])
    for (const x of [a, b, c]) x.sane()
  })

  test('an AM4’s levels on the wire: the AM4 is asked which preset it is on afresh before every write, so a footswitch a moment after a read sends nothing', async () => {
    const b = await bench()
    await b.read()
    /* Stepped on at the unit straight after the read's own closing question: nothing tells the phone. */
    b.t.unit.state.location = 6
    b.t.sent.length = 0
    await assert.rejects(b.put(0, 3), (e) => e.status === 409 && /hasn’t been read on the preset it is on now/.test(e.message))
    assert.deepEqual(b.t.frames().map(hex), [STRUCTURE], 'the kept copy was gone by, or a level was written')
    assert.deepEqual(b.writes(), [])
    assert.ok(b.t.logs.some((l) => /not sent, the level was read on B02 and the AM4 is on B03/.test(l)), b.t.logs.join('\n'))
    /* And between two writes. */
    const c = await bench()
    await c.read()
    assert.deepEqual(await c.put(0, 3), { ok: true })
    c.t.unit.state.location = 6
    await assert.rejects(c.put(0, 4), (e) => e.status === 409)
    assert.deepEqual(c.writes().map((w) => [w.location, w.value]), [[5, 3]])
    b.sane()
    c.sane()
  })

  test('an AM4’s levels on the wire: a scene’s level is written only for the scene the AM4 is on, and the preset’s own on any scene', async () => {
    const b = await bench()
    b.t.unit.state.scene = 0
    await b.read()
    b.t.sent.length = 0
    for (const id of [25, 26, 27]) await assert.rejects(b.put(id, 3), (e) => e.status === 409 && e.message === 'The AM4 is on another scene now, so that scene’s level wasn’t sent.', `scene level ${id}`)
    assert.deepEqual(b.levelFrames(), [])
    assert.ok(b.t.logs.some((l) => /not sent, the AM4 is on scene 1 and that is scene 3’s level/.test(l)), b.t.logs.join('\n'))
    assert.deepEqual(await b.put(24, 3), { ok: true })
    assert.deepEqual(b.levelFrames(), [hex(WRITES[6][2])])
    /* A scene changed at the unit between the read and the write: the fresh answer says so. */
    b.t.unit.state.scene = 3
    await assert.rejects(b.put(24, 4), (e) => e.status === 409)
    assert.deepEqual(await b.put(27, 3), { ok: true })
    assert.deepEqual(await b.put(0, 3), { ok: true })
    assert.deepEqual(b.writes().map((w) => [w.setting, w.scene]), [[24, 0], [27, 3], [0, 3]])
    b.sane()
  })

  test('an AM4’s levels on the wire: a scene’s level that says nothing is left out and the rest asked, and only that one is left alone until its late answer can no longer come', async () => {
    const b = await bench({ lv: { silent: [0x19] } })
    const p = await b.read()
    assert.deepEqual(p.named.map((r) => r.id), [0, 24, 26, 27])
    /* Asked three times, since one may have been lost on the way. */
    assert.deepEqual(b.levelFrames(), [0, 0x18, 0x19, 0x19, 0x19, 0x1a, 0x1b].map((s) => hex(READS[s])))
    assert.ok(b.t.logs.some((l) => l.includes('Scene 2 Level did not answer: left out, the rest asked')), b.t.logs.join('\n'))
    /* Inside two seconds: Level and the others are asked, Scene 2 is not. */
    b.t.unit.state.lv.silent = []
    b.t.sent.length = 0
    assert.deepEqual((await b.read()).named.map((r) => r.id), [0, 24, 26, 27])
    assert.deepEqual(b.levelFrames(), [0, 0x18, 0x1a, 0x1b].map((s) => hex(READS[s])))
    /* Past the two seconds it is asked again. */
    await b.advance(2100)
    b.t.sent.length = 0
    assert.deepEqual((await b.read()).named.map((r) => r.id), [0, 24, 25, 26, 27])
    b.sane()
    /* A Scene 2 answer that comes late, alone on the line while Scene 3 is being asked and says nothing: it is nobody's, least of all Scene 3's. Later than the asking again, that is: one that comes while Scene 2 is still being asked is Scene 2's. */
    const c = await bench({ lv: { at: { 0x19: 12 }, silent: [0x19, 0x1a], late: { 0x19: 2000 } } })
    const q = await c.read()
    assert.deepEqual(q.named.map((r) => [r.id, r.value]), [[0, 0], [24, 0], [27, 0]])
    const soon = await bench({ lv: { at: { 0x19: 12 }, silent: [0x19], late: { 0x19: 650 } } })
    assert.deepEqual((await soon.read()).named.map((r) => [r.id, r.value]), [[0, 0], [24, 0], [25, 12], [26, 0], [27, 0]])
    soon.sane()
    /* And the next read, inside the quiet, asks neither. */
    c.t.sent.length = 0
    assert.deepEqual((await c.read()).named.map((r) => r.id), [0, 24, 27])
    assert.deepEqual(c.levelFrames(), [0, 0x18, 0x1b].map((s) => hex(READS[s])))
    c.sane()
  })

  test('an AM4’s levels on the wire: a Level that says nothing is a failed read with nothing made up, not asked again inside two seconds, and given up for the connection after two with never an answer', async () => {
    const silent = (e) => e.status === 504 && e.message === 'The AM4 didn’t say its level. Try again.'
    const b = await bench({ lv: { silent: [0] } })
    await assert.rejects(b.read(), silent)
    assert.deepEqual(b.levelFrames(), [0, 0, 0].map((s) => hex(READS[s])), 'the scene levels were asked after a silent Level, or it was not asked three times')
    b.t.sent.length = 0
    await assert.rejects(b.read(), silent)
    assert.deepEqual(b.t.frames().map(hex), [], 'asked again inside its quiet')
    await b.advance(2100)
    await assert.rejects(b.read(), silent)
    assert.ok(b.t.logs.some((l) => /has not answered its Level’s read on this connection: not asked again/.test(l)), b.t.logs.join('\n'))
    await b.advance(2100)
    b.t.sent.length = 0
    const p = await b.read()
    assert.deepEqual([p.named, p.levels, p.at], [[], 'am4', null])
    await assert.rejects(b.put(0, 3), (e) => e.status === 409 && /isn’t answering its level on this connection\. Nothing was changed\./.test(e.message))
    assert.deepEqual(b.t.frames().map(hex), [])
    b.sane()
    /* One that has answered is asked again however often it then misses. */
    const c = await bench()
    await c.read()
    c.t.unit.state.lv.silent = [0]
    for (let i = 0; i < 3; i++) {
      await assert.rejects(c.read(), silent)
      await c.advance(2100)
    }
    c.t.unit.state.lv.silent = []
    assert.equal((await c.read()).named.length, 5)
    /* A new connection starts again. */
    const d = await bench({ lv: { silent: [0] } })
    await assert.rejects(d.read(), silent)
    await d.advance(2100)
    await assert.rejects(d.read(), silent)
    d.t.reconnect()
    d.t.unit.state.lv.silent = []
    assert.equal((await d.drive(d.t.clock, d.t.wire.request(PARAMS, { editing: true }))).named.length, 5)
    /* A damaged answer is no answer. */
    const e = await bench({ lv: { damage: 0 } })
    await assert.rejects(e.read(), silent)
    /* The phone's own question come back (MIDI Thru) is no answer either. */
    const f = await bench({ thru: true, lv: { silent: [0] } })
    await assert.rejects(f.read(), silent)
    const g = await bench({ thru: true })
    assert.equal((await g.read()).named.length, 5)
    for (const x of [c, d, e, f, g]) x.sane()
  })

  test('an AM4’s levels on the wire: a preset stepped to at the unit while the five were read is nobody’s level, and nothing is written from it', async () => {
    const b = await bench({ lv: { stepAfterReads: 3 } })
    await b.t.get('/preset')
    b.t.events.length = 0
    await assert.rejects(b.read(), (e) => e.status === 409 && e.message === 'The AM4 changed preset while its level was read. Try again.')
    assert.ok(b.t.logs.some((l) => /changed preset while its level was read \(B02, then B03\): nothing kept/.test(l)), b.t.logs.join('\n'))
    await assert.rejects(b.put(0, 3, 5), (e) => e.status === 409)
    await assert.rejects(b.put(0, 3, 6), (e) => e.status === 409)
    assert.deepEqual(b.writes(), [])
    /* The phone hears of the step: the rig reads the new preset. */
    assert.deepEqual(b.t.events.filter((e) => e.type === 'changed'), [{ type: 'changed', scope: 'preset' }])
    assert.equal((await b.read()).named[0].at, 6)
    assert.deepEqual(await b.put(0, 3, 6), { ok: true })
    b.sane()
  })

  test('an AM4’s levels on the wire: words that are not dB are no level, and a refusal ends the asking for the connection', async () => {
    const b = await bench({ lv: { words: { 0: 'MUTED' } } })
    const p = await b.read()
    assert.deepEqual(p.named, [])
    assert.deepEqual(b.levelFrames(), [hex(READS[0])])
    assert.ok(b.t.logs.some((l) => /words its Level as “MUTED”, which is not dB: no level this time/.test(l)), b.t.logs.join('\n'))
    await assert.rejects(b.put(0, 3), (e) => e.status === 409)
    /* Asked again at the next read: it is not given up. */
    b.t.unit.state.lv.words = { 0x1a: '50 %' }
    const q = await b.read()
    assert.deepEqual(q.named.map((r) => r.id), [0, 24, 25, 27])
    assert.ok(b.t.logs.some((l) => /words its Scene 3 Level as “50 %”, which is not dB: left out/.test(l)))
    b.sane()
    const r = await bench({ lv: { refuses: 0x04 } })
    assert.deepEqual((await r.read()).named, [])
    assert.ok(r.t.logs.some((l) => /the AM4 refused its Level’s read .*not asked again on this connection/.test(l)), r.t.logs.join('\n'))
    r.t.unit.state.lv.refuses = 0
    r.t.sent.length = 0
    assert.deepEqual((await r.read()).named, [])
    await assert.rejects(r.put(0, 3), (e) => e.status === 409)
    assert.deepEqual(r.t.frames().map(hex), [])
    r.sane()
    /* A write the AM4 refuses is said, and ends it too. */
    const w = await bench()
    await w.read()
    w.t.unit.state.lv.refuses = 0x04
    await assert.rejects(w.put(0, 3), (e) => e.status !== 501)
    w.t.unit.state.lv.refuses = 0
    await assert.rejects(w.put(0, 3), (e) => e.status === 409 && /isn’t answering its level on this connection/.test(e.message))
    w.sane()
  })

  test('an AM4’s levels on the wire: the first write’s answer is written down, never judged and never waited for, and a write the AM4 did not hear is sent again', async () => {
    const b = await bench()
    await b.read()
    /* An AM4 that answers the write with other words than were asked. */
    b.t.unit.state.lv.words = { 0: '-12.0 dB' }
    const sent = b.t.clock.now()
    assert.deepEqual(await b.put(0, 3), { ok: true })
    assert.ok(b.t.clock.now() - sent < 150, 'the first write waited for its answer')
    await b.advance(100)
    assert.ok(b.t.logs.some((l) => /the AM4 answered that level write with “-12\.0 dB”, \d+ ms after it went/.test(l)), b.t.logs.join('\n'))
    /* Only the read back decides. */
    assert.equal((await b.read()).named[0].value, -12)
    const before = b.t.clock.now()
    assert.deepEqual(await b.put(0, 4), { ok: true })
    assert.ok(b.t.clock.now() - before < 150, 'a later write waited for an answer')
    assert.equal(b.t.logs.filter((l) => /answered that level write/.test(l)).length, 1)
    /* One that answers a write with nothing: sent four times, the AM4 asked after each where it is, and from then on known to send none. */
    const c = await bench({ lv: { noWriteAnswer: true } })
    await c.read()
    assert.deepEqual(await c.put(0, 3), { ok: true })
    assert.equal((await c.read()).named[0].value, 3)
    assert.deepEqual(c.writes().map((w) => w.value), [3, 3, 3, 3])
    assert.ok(c.t.logs.some((l) => l.includes('this AM4 sends no receipt for a change: each is sent once from here on this connection')), c.t.logs.join('\n'))
    assert.deepEqual(await c.put(0, 4), { ok: true })
    await c.advance(3000)
    assert.deepEqual(c.writes().map((w) => w.value), [3, 3, 3, 3, 4])
    /* One lost on the way to the AM4 goes again by itself, while it is still where the level was read; and the read that checks it waits for that. */
    const e = await bench()
    await e.read()
    let drop = 1
    const hear = e.t.unit.hear
    e.t.unit.hear = (b) => (at42(b) && b.length === 23 && drop-- > 0 ? undefined : hear(b))
    assert.deepEqual(await e.put(0, 3), { ok: true })
    assert.equal((await e.read()).named[0].value, 3, 'a level lost on the way was never sent again')
    assert.deepEqual(e.writes().map((w) => w.value), [3])
    e.sane()
    /* And never onto another preset, stepped to at the unit meanwhile. */
    const f = await bench()
    await f.read()
    drop = 1
    const hearF = f.t.unit.hear
    f.t.unit.hear = (b) => {
      if (!(at42(b) && b.length === 23 && drop-- > 0)) return hearF(b)
      f.t.unit.state.location = 6
    }
    await f.put(0, 3)
    await f.advance(3000)
    assert.deepEqual(f.writes(), [], 'a level lost on the way was sent again onto the next preset')
    f.sane()
    /* And one that takes it and changes nothing. */
    const d = await bench({ lv: { ignores: true } })
    await d.read()
    assert.deepEqual(await d.put(0, 3), { ok: true })
    assert.equal((await d.read()).named[0].value, 0)
    for (const x of [b, c, d]) x.sane()
  })

  test('an AM4’s levels on the wire: one read or write at a time, each whole before the next begins', async () => {
    const b = await bench()
    const both = await b.drive(b.t.clock, Promise.all([b.t.wire.request(PARAMS, { editing: true }), b.t.wire.request(PARAMS, { editing: true })]))
    assert.equal(both[0].named.length, 5)
    assert.equal(both[1].named.length, 5)
    const order = b.t.unit.state.levelHeard.map((h) => h.setting)
    assert.deepEqual(order, [0, 24, 25, 26, 27, 0, 24, 25, 26, 27])
    /* A write asked while a read is out goes after it, on the level that read found. */
    b.t.unit.state.levelHeard.length = 0
    const mixed = await b.drive(b.t.clock, Promise.all([b.t.wire.request(PARAMS, { editing: true }), b.t.wire.request(`${PARAMS}/0`, { editing: true, method: 'PUT', body: { value: 23 / 40, continuous: true, at: 5 } })]))
    assert.deepEqual(mixed[1], { ok: true })
    assert.deepEqual(b.t.unit.state.levelHeard.map((h) => [h.setting, h.write]), [[0, false], [24, false], [25, false], [26, false], [27, false], [0, true]])
    b.sane()
  })

  /*
   * WHAT AN INDEPENDENT READ OF THE FIRST CUT FOUND (5 December 2026), each
   * fixed, and each test seen to fail with its fix taken out.
   */
  test('an AM4’s levels on the wire: a “which preset?” that went unanswered may be answered late, and no answer to one asked before the press ever vouches for its level', async () => {
    const unread = (e) => e.status === 409 && e.am4Level === 'unread' && /hasn’t been read on the preset it is on now\. Nothing was changed\./.test(e.message)
    /* The adapter stalls with the AM4 on B02; the player steps to B03 at the unit and presses +; the stalled answers (B02) come while the write's own question is out. */
    const b = await bench({ stalls: true })
    await b.read()
    await b.advance(500)
    b.stall(5000)
    assert.deepEqual(await b.t.get('/preset'), { number: -1, name: '' }, 'the stalled question was answered in time: the test proves nothing')
    b.t.unit.state.location = 6
    await assert.rejects(b.put(0, 3, 5), unread)
    assert.deepEqual(b.writes(), [], 'a level went to the preset the AM4 had been stepped to, on a stalled answer’s word')
    /* The row's own word is not enough after it either: the level is read again first. */
    await assert.rejects(b.put(0, 3, 6), unread)
    assert.deepEqual(b.writes(), [])
    assert.equal((await b.read()).named[0].at, 6)
    assert.deepEqual(await b.put(0, 3, 6), { ok: true })
    assert.deepEqual(b.writes().map((w) => w.location), [6])
    b.sane()
    /* With no footswitch at all, the AM4 says so to a question asked after the press, and the level goes. */
    const c = await bench({ stalls: true })
    await c.read()
    await c.advance(500)
    c.stall(5000)
    await c.t.get('/preset')
    assert.deepEqual(await c.put(0, 3, 5), { ok: true })
    assert.deepEqual(c.writes().map((w) => [w.location, w.value]), [[5, 3]])
    c.sane()
    /* A level's READ in that time: the late answers are neither its first nor its closing one. */
    const d = await bench({ stalls: true, lv: { at: { 0: 2 } } })
    await d.read()
    await d.advance(500)
    d.stall(5000)
    await d.t.get('/preset')
    d.t.unit.state.location = 6
    const p = await d.read()
    assert.deepEqual([p.at.preset, p.named.length, ...new Set(p.named.map((r) => r.at))], [6, 5, 6])
    d.sane()
  })

  test('an AM4’s levels on the wire: a level write asked before a scene or preset change from the app is never sent after it, and the line is not touched for it', async () => {
    const movedFirst = (e) => e.status === 409 && e.am4Level === undefined && /The scene or preset changed before that was sent/.test(e.message)
    const body = (db) => ({ editing: true, method: 'PUT', body: { value: (db + 20) / 40, continuous: true, at: 5 } })
    const scene = (t) => t.wire.request('/scene', { method: 'POST', body: JSON.stringify({ index: 1 }) })
    /* The scene chosen before the write has had its turn: refused before the AM4 is asked anything for it. */
    const b = await bench()
    await b.read()
    b.t.sent.length = 0
    const w = b.t.wire.request(`${PARAMS}/0`, body(3))
    const s = scene(b.t)
    const [wr] = await b.drive(b.t.clock, Promise.allSettled([w, s]))
    assert.equal(wr.status, 'rejected')
    assert.ok(movedFirst(wr.reason), String(wr.reason?.message))
    assert.deepEqual(b.writes(), [])
    assert.ok(!b.t.frames().map(hex).includes(STRUCTURE), 'the AM4 was asked which preset it is on for a write that was already out of date')
    assert.ok(b.t.logs.some((l) => /not sent, the scene or preset changed first: the AM4’s Level to \+3\.0 dB/.test(l)), b.t.logs.join('\n'))
    /* The scene chosen while the write's own "which preset?" is out: the answer comes, and the level still does not go. */
    const c = await bench()
    await c.read()
    c.t.sent.length = 0
    let late = null
    c.t.clock.setTimeout(() => (late = scene(c.t).catch(() => null)), 2)
    const cw = await c.drive(c.t.clock, Promise.allSettled([c.t.wire.request(`${PARAMS}/0`, body(3))]))
    assert.equal(cw[0].status, 'rejected')
    assert.ok(movedFirst(cw[0].reason), String(cw[0].reason?.message))
    assert.ok(c.t.frames().map(hex).includes(STRUCTURE), 'the scene was chosen before the write’s question went: this case proves nothing')
    await c.advance(600)
    await late
    assert.deepEqual(c.writes(), [], 'a level asked for before the scene changed was written after it')
    for (const x of [b, c]) x.sane()
  })

  test('an AM4’s levels on the wire: each refusal says what kind it is, an AM4 given up on says so in its empty answer, and the frame in hand is let go of when its job ends', async () => {
    /* Another preset's level, or none: `am4Level: 'unread'`. A scene's hold: a 409 with no such word. */
    const b = await bench()
    b.t.unit.state.scene = 0
    await assert.rejects(b.put(0, 3), (e) => e.status === 409 && e.am4Level === 'unread')
    await assert.rejects(b.asks(`${PARAMS}/0`, { method: 'PUT', body: { value: 0.5, continuous: true } }), (e) => e.am4Level === 'unread')
    const p = await b.read()
    assert.equal(p.gone, null)
    await assert.rejects(b.put(0, 3, 6), (e) => e.am4Level === 'unread')
    await b.read()
    await assert.rejects(b.put(26, 3), (e) => e.status === 409 && e.am4Level === undefined)
    /* The preset stepped to under the read: 'moved'. */
    const m = await bench({ lv: { stepAfterReads: 3 } })
    await assert.rejects(m.read(), (e) => e.status === 409 && e.am4Level === 'moved')
    /* Given up on, never having answered: 'gone', in the empty answer and on a write. */
    const g = await bench({ lv: { silent: [0] } })
    await g.read().catch(() => {})
    await g.advance(2100)
    await g.read().catch(() => {})
    const empty = await g.read()
    assert.deepEqual([empty.named, empty.gone], [[], 'gone'])
    await assert.rejects(g.put(0, 3), (e) => e.status === 409 && e.am4Level === 'gone')
    /* Refused: 'refused'. */
    const r = await bench({ lv: { refuses: 0x04 } })
    assert.deepEqual([(await r.read()).named, (await r.read()).gone], [[], 'refused'])
    await assert.rejects(r.put(0, 3), (e) => e.status === 409 && e.am4Level === 'refused')
    /* Words that are not dB are an answer, and not a giving up. */
    const w = await bench({ lv: { words: { 0: 'MUTED' } } })
    assert.equal((await w.read()).gone, null)
    for (const x of [b, m, g, r, w]) x.sane()
    /* The hand: set as a frame goes and let go of straight after, in the one place, by both kinds of level frame, so nothing of that shape leaves once no job is in hand (the sender itself is run with nothing in hand above). */
    const wire = readFileSync('mobile/src/lib/bleWire.js', 'utf8').replace(/\s+/g, ' ')
    assert.match(wire, /const levelInHand = \(out\) => \{ levelHand = out Promise\.resolve\(\)\.then\(\(\) => \{ if \(levelHand === out\) levelHand = null \}\) \}/)
    assert.match(wire, /const levelSend = \(out, opts\) => ex\(out, \{ \.\.\.opts, sent: \(\) => levelInHand\(out\) \}\)/)
    assert.match(wire, /const run = sure\(out, what, \{ kind: 'level',[^}]*sent: \(\) => levelInHand\(out\),/)
    assert.equal(wire.split('levelInHand(out)').length, 3, 'a level frame is put in hand somewhere this test has not read')
    assert.equal(wire.split('levelHand = out').length, 2)
  })

  test('an AM4’s levels on the wire: the pretend AM4 knows the long read and the dB write of the five and freezes on anything else at register 42, as on every message there without them', async () => {
    const { onTheLine } = await import('./bluetooth.mjs')
    for (const frame of [READS[0], READS[0x1b], WRITES[0][2], WRITES[8][2]]) {
      const t = await onTheLine('am4', { level: true })
      t.unit.hear([...frame])
      assert.equal(t.unit.state.frozen, false, hex(frame))
      const old = await onTheLine('am4', {})
      old.unit.hear([...frame])
      assert.equal(old.unit.state.frozen, true, `without its levels the pretend AM4 took ${hex(frame)}`)
    }
    const L = await lib()
    const { am4Frame, am4Float, AM4 } = await sysex()
    const others = [PLACE_WRITE, SHORT_READ, am4Frame({ pidLow: 0x2a, pidHigh: 2, action: AM4.READ_LONG, hdr4: 0, payload: [] }), am4Frame({ pidLow: 0x2a, pidHigh: 0x1c, action: AM4.SET, hdr4: 4, payload: am4Float(0) }), am4Frame({ pidLow: 0x2a, pidHigh: 1, action: AM4.SET, hdr4: 4, payload: am4Float(0) })]
    for (const frame of others) {
      assert.equal(L.am4LevelShaped(frame), true)
      const t = await onTheLine('am4', { level: true })
      t.unit.hear([...frame])
      assert.equal(t.unit.state.frozen, true, `the pretend AM4 took ${hex(frame)}`)
    }
  })

  test('an AM4’s levels on the wire: the switch is open to every account, lib/bluetooth alone reads it and hands the wire one answer, and a preset change lets go of what was read', () => {
    const features = readFileSync('mobile/src/lib/features.js', 'utf8')
    assert.match(features, /export const AM4_VOLUME_FOR_EVERYONE = true\n/, 'the AM4’s volume is his account’s alone again: it opened to everyone on his word (“Yes, let’s open up the AM4 volume to everybody”, 11 December 2026)')
    const bluetooth = readFileSync('mobile/src/lib/bluetooth.js', 'utf8')
    assert.match(bluetooth, /export const am4VolumeHere = \(\) => allUnits === true \|\| AM4_VOLUME_FOR_EVERYONE\n/)
    assert.match(bluetooth, /export const useAm4VolumeHere = \(\) => useBluetoothAdmin\(\) \|\| AM4_VOLUME_FOR_EVERYONE\n/)
    assert.equal(bluetooth.split('am4Level: () => am4VolumeHere()').length, 2, 'the wire is handed the answer once, as a function asked each time')
    const walk = (dir, out = []) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules') continue
        const full = join(dir, name)
        if (statSync(full).isDirectory()) walk(full, out)
        else if (/\.(m?js|jsx)$/.test(name)) out.push(full.replaceAll('\\', '/'))
      }
      return out
    }
    const readers = walk('mobile/src').filter((f) => /AM4_VOLUME_FOR_EVERYONE/.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')))
    assert.deepEqual(readers.sort(), ['mobile/src/lib/bluetooth.js', 'mobile/src/lib/features.js'])
    const wire = readFileSync('mobile/src/lib/bleWire.js', 'utf8')
    assert.match(wire, /\bam4Level: 600,/)
    assert.match(wire, /if \(am4 && opts\?\.editing === true && levelOn\(\) && part\[0\] === 'preset' && part\[1\] === 'blocks' && isNum\(part\[2\]\) && Number\(part\[2\]\) === AM4_LEVEL_BLOCK\)/)
    const flat = wire.replace(/\s+/g, ' ')
    assert.match(flat, /function presetMoved\(\) \{[^}]*levelSeen = null/)
    assert.match(flat, /async function am4SelectPreset\(number\) \{.{0,1500}?levelSeen = null/)
    assert.equal((wire.match(/AM4_ALLOWED/g) || []).length > 0, true)
  })
}
