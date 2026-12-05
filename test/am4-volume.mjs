/**
 * AN AM4'S VOLUME ON THE SCREEN (mobile/src/lib/am4Volume.js): where the
 * speaker is drawn for one, what the slider and − and + may send, and the
 * words. Pure, so it is run as it is.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const lib = () => import('../mobile/src/lib/am4Volume.js')
const ROW = { id: 0, name: 'Level', unit: 'dB', min: -20, max: 20, value: 0, at: 5 }

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.(m?js|jsx|ts|tsx)$/.test(name)) out.push(full)
  }
  return out
}

export function run(test) {
  test('an AM4’s volume: it is offered over the wire only, on an AM4, for an account it is open to, with Edit open there, never in the demo, and never through a computer', async () => {
    const V = await lib()
    const yes = { slug: 'am4', open: true, demo: false, bluetooth: true, editOpen: true }
    assert.equal(V.am4VolumeWay(yes), 'wire')
    assert.equal(V.AM4_VOLUME_FROM, null, 'through a computer is Stage 2')
    for (const [what, change] of [
      ['another unit', { slug: 'fm3' }],
      ['a VP4', { slug: 'vp4' }],
      ['no unit', { slug: null }],
      ['an account it is not open to', { open: false }],
      ['open not said', { open: undefined }],
      ['the demo', { demo: true }],
      ['Edit shut over the wire', { editOpen: false }],
      ['Edit not said', { editOpen: undefined }],
      ['through a computer', { bluetooth: false }],
      ['through a computer, newer', { bluetooth: false, older: false }],
      ['the connection not said', { bluetooth: undefined }]
    ])
      assert.equal(V.am4VolumeWay({ ...yes, ...change }), null, what)
    assert.equal(V.am4VolumeWay(), null)
  })

  test('an AM4’s volume: with no AM4 way the speaker’s block is exactly what it always was, and the stand-in is register 42 and nothing else', async () => {
    const V = await lib()
    const { volumeOutput } = await import('../mobile/src/lib/sceneLevel.js')
    const chains = [
      [],
      [{ slug: 'amp', effectId: 58 }],
      [{ slug: 'output', name: 'Output 2', effectId: 43 }, { slug: 'output', name: 'Output 1', effectId: 42 }],
      [{ slug: 'input', effectId: 37 }, { slug: 'output', effectId: 42 }]
    ]
    for (const blocks of chains)
      for (const levels of [true, false])
        for (const am4 of [null, undefined, false, ''])
          assert.deepEqual(V.volumeTarget(blocks, levels, am4), volumeOutput(blocks, levels))
    assert.deepEqual(V.volumeTarget([], false, 'wire'), { slug: 'output', name: 'Output', effectId: 42 })
    assert.equal(V.volumeTarget(chains[2], true, 'wire'), V.AM4_OUTPUT)
    assert.ok(Object.isFrozen(V.AM4_OUTPUT))
  })

  test('an AM4’s volume: the slider’s level is setting 0, called exactly Level, in dB from -20 to +20, read on a preset. Never a scene’s level in its place', async () => {
    const V = await lib()
    assert.equal(V.am4LevelParam([ROW]), ROW)
    assert.equal(V.am4LevelParam([{ ...ROW, id: 24, name: 'Scene 1 Level' }, ROW]), ROW)
    for (const [what, named] of [
      ['a scene’s level alone', [{ ...ROW, id: 24, name: 'Scene 1 Level' }]],
      ['a scene’s level called Level', [{ ...ROW, id: 24 }]],
      ['setting 0 by another name', [{ ...ROW, name: 'Output Level' }]],
      ['not dB', [{ ...ROW, unit: '%' }]],
      ['another range', [{ ...ROW, min: -80 }]],
      ['another top', [{ ...ROW, max: 12 }]],
      ['no preset', [{ ...ROW, at: null }]],
      ['a preset that is no whole number', [{ ...ROW, at: 5.5 }]],
      ['no value', [{ ...ROW, value: null }]],
      ['a value that is no number', [{ ...ROW, value: '0' }]],
      ['nothing', []],
      ['no list', null]
    ])
      assert.equal(V.am4LevelParam(named), null, what)
    /* A level the AM4 holds under the floor is still the level: it is shown. */
    assert.equal(V.am4LevelParam([{ ...ROW, value: -42.5 }]).value, -42.5)
  })

  test('an AM4’s volume: a drag lands on a tenth of a dB from -20 to +20, and from a level not known or under the floor it draws and sends nothing', async () => {
    const V = await lib()
    assert.equal(V.am4Dragged(ROW, 0, 3.14159), 3.1)
    assert.equal(V.am4Dragged(ROW, 0, -6.25), -6.2)
    assert.equal(V.am4Dragged(ROW, 0, -0.04), 0)
    assert.ok(Object.is(V.am4Dragged(ROW, 0, -0.04), 0), 'minus nought')
    assert.equal(V.am4Dragged(ROW, 0, -80), -20)
    assert.equal(V.am4Dragged(ROW, 0, 99), 20)
    assert.equal(V.am4Dragged(ROW, -20, -19.96), -20)
    for (const [what, args] of [
      ['a level not known', [ROW, null, 3]],
      ['a level not a number', [ROW, NaN, 3]],
      ['under the floor', [ROW, -20.1, 3]],
      ['far under the floor', [ROW, -80, 0]],
      ['no row', [null, 0, 3]],
      ['nowhere to go', [ROW, 0, NaN]]
    ])
      assert.equal(V.am4Dragged(...args), null, what)
    /* A row that says a lower bottom still stops at the floor. */
    assert.equal(V.am4Dragged({ ...ROW, min: -80 }, 0, -50), -20)
    assert.equal(V.am4Floor({ ...ROW, min: -80 }), -20)
    assert.equal(V.am4Floor({ ...ROW, min: -10 }), -10)
  })

  test('an AM4’s volume: − and + step a whole dB on the half-dB grid, stop at -20 and +20, and from under the floor only + moves, to -20', async () => {
    const V = await lib()
    assert.equal(V.am4Pressed(ROW, 0, 1), 1)
    assert.equal(V.am4Pressed(ROW, 0, -1), -1)
    assert.equal(V.am4Pressed(ROW, 0.3, 1), 1.5)
    assert.equal(V.am4Pressed(ROW, -6.3, -1), -7.5)
    assert.equal(V.am4Pressed(ROW, 19.6, 1), 20)
    assert.equal(V.am4Pressed(ROW, -19.4, -1), -20)
    assert.equal(V.am4Pressed(ROW, 20, 1), null, 'at the top')
    assert.equal(V.am4Pressed(ROW, -20, -1), null, 'at the floor')
    assert.equal(V.am4Pressed(ROW, -42.5, 1), -20)
    assert.equal(V.am4Pressed(ROW, -42.5, -1), null)
    assert.equal(V.am4Pressed(ROW, -20.1, -1), null)
    for (const [what, args] of [
      ['a level not known', [ROW, null, 1]],
      ['no row', [null, 0, 1]],
      ['no direction', [ROW, 0, 0]],
      ['two steps', [ROW, 0, 2]]
    ])
      assert.equal(V.am4Pressed(...args), null, what)
    /* Every press from every tenth lands on something the wire would send. */
    for (let t = -200; t <= 200; t++)
      for (const d of [1, -1]) {
        const next = V.am4Pressed(ROW, t / 10, d)
        if (next !== null) assert.ok(V.am4Sends(ROW, next), `${t / 10} ${d} → ${next}`)
      }
  })

  test('an AM4’s volume: only a tenth of a dB from the floor to the top may go, and under the floor is said as under', async () => {
    const V = await lib()
    for (const v of [-20, -19.9, 0, 0.1, 20]) assert.equal(V.am4Sends(ROW, v), true, String(v))
    for (const v of [-20.1, 20.1, 0.05, -80, NaN, null, '3']) assert.equal(V.am4Sends(ROW, v), false, String(v))
    assert.equal(V.am4Sends(null, 0), false)
    assert.equal(V.am4Under(ROW, -20.1), true)
    assert.equal(V.am4Under(ROW, -20), false)
    assert.equal(V.am4Under(ROW, null), false)
  })

  test('an AM4’s volume: why there is no slider is said as it is, and no sentence names the phone, a "yet", or a knob on the unit', async () => {
    const V = await lib()
    assert.equal(V.am4Missed([ROW], null), null)
    assert.equal(V.am4Missed([], null), 'none')
    assert.equal(V.am4Missed([{ ...ROW, id: 24, name: 'Scene 1 Level' }], null), 'none')
    assert.equal(V.am4Missed([ROW], { status: 409, am4Level: 'moved' }), 'moved')
    assert.equal(V.am4Missed([ROW], { status: 409, am4Level: 'unread' }), 'moved')
    /* A bare 409 is not "the AM4 changed preset": the scene changed before a write, a capture going. */
    assert.equal(V.am4Missed([ROW], { status: 409 }), 'silent')
    assert.equal(V.am4Missed([ROW], { status: 409, am4Level: 'gone' }), 'gone')
    assert.equal(V.am4Missed([], null, 'gone'), 'gone')
    assert.equal(V.am4Missed([], null, 'refused'), 'refused')
    assert.equal(V.am4Missed([], null, 'anything'), 'none')
    assert.equal(V.am4Missed([ROW], null, null), null)
    /* Which refusals drop the level on screen: the wire's own three words, and nothing else. */
    assert.equal(V.am4Refusal({ status: 409, am4Level: 'unread' }), 'moved')
    assert.equal(V.am4Refusal({ status: 409, am4Level: 'gone' }), 'gone')
    assert.equal(V.am4Refusal({ status: 409, am4Level: 'refused' }), 'refused')
    for (const e of [{ status: 409 }, { status: 409, am4Level: 'moved' }, { status: 409, am4Level: 'scene' }, { status: 504 }, null, undefined, new Error('x')]) assert.equal(V.am4Refusal(e), null, JSON.stringify(e))
    assert.equal(V.am4MissedWords('gone'), V.AM4_GONE)
    assert.equal(V.am4MissedWords('refused'), V.AM4_REFUSED)
    assert.match(V.AM4_GONE, /didn’t answer when asked for its level/)
    assert.match(V.AM4_REFUSED, /refused when asked for its level/)
    assert.doesNotMatch(V.AM4_GONE + V.AM4_REFUSED, /answered, but/)
    assert.equal(V.am4Missed([ROW], { status: 504 }), 'silent')
    assert.equal(V.am4Missed(null, new Error('x')), 'silent')
    assert.equal(V.am4MissedWords('moved'), V.AM4_MOVED)
    assert.equal(V.am4MissedWords('none'), V.AM4_NONE_WIRE)
    assert.equal(V.am4MissedWords('silent'), V.AM4_SILENT)
    assert.equal(V.am4MissedWords(undefined), V.AM4_SILENT)
    assert.match(V.AM4_SILENT, /Nothing was changed\./)
    assert.match(V.AM4_NONE_WIRE, /Nothing was changed\./)
    assert.equal(V.am4BelowFloor('−42.5 dB'), 'The AM4 has this preset at −42.5 dB, lower than this slider goes. Press + to bring it up to −20 dB.')
    for (const s of [V.AM4_SILENT, V.AM4_MOVED, V.AM4_NONE_WIRE, V.AM4_GONE, V.AM4_REFUSED, V.am4BelowFloor('−42.5 dB')]) {
      assert.doesNotMatch(s, /\bphone\b|\byet\b|coming|knob on the unit|Bluetooth|computer/i, s)
      assert.doesNotMatch(s, /—/, 'a dash in a sentence a player reads')
    }
  })

  test('an AM4’s volume: the stand-in Output never leaks. Only the top bar and the pop-up are handed it, and only they and the one hook ask whether it is offered', () => {
    const uses = (re) =>
      walk('mobile/src')
        .map((f) => f.replaceAll('\\', '/'))
        .filter((f) => re.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')))
        .sort()
    assert.deepEqual(uses(/\bAM4_OUTPUT\b/), ['mobile/src/lib/am4Volume.js'])
    assert.deepEqual(uses(/\bvolumeTarget\b/), ['mobile/src/components/TopBar.js', 'mobile/src/components/Volume.js', 'mobile/src/lib/am4Volume.js'])
    assert.deepEqual(uses(/\buseAm4VolumeWay\b/), ['mobile/src/components/TopBar.js', 'mobile/src/components/Volume.js', 'mobile/src/lib/useAm4Volume.js'])
    assert.deepEqual(uses(/\bam4VolumeWay\b/), ['mobile/src/lib/am4Volume.js', 'mobile/src/lib/useAm4Volume.js'])
    assert.deepEqual(uses(/\buseAm4VolumeHere\b/), ['mobile/src/lib/bluetooth.js', 'mobile/src/lib/useAm4Volume.js'])
    /* The hook asks the account, the unit, the demo, the connection and Edit's own door, and hands on nothing else. */
    const hook = readFileSync('mobile/src/lib/useAm4Volume.js', 'utf8').replace(/\s+/g, ' ')
    assert.match(hook, /am4VolumeWay\(\{ slug: useRig\(ofSlug\), open: useAm4VolumeHere\(\), demo: useRig\(ofSimulated\), bluetooth: useBluetoothOn\(\), editOpen: editOverBluetooth\('am4'\), version: null, older: null \}\)/)
    /* The chain's own files never hear of it: Play, Edit and the rig read no stand-in. */
    for (const f of ['mobile/src/lib/rig.js', 'mobile/src/screens/Stage.js', 'mobile/src/screens/Edit.js', 'mobile/src/lib/sceneLevel.js'])
      assert.doesNotMatch(readFileSync(f, 'utf8'), /am4Volume|AM4_OUTPUT|volumeTarget/, f)
  })

  test('an AM4’s volume: the rules’ file reads three files of the phone’s and nothing else, and nothing in the browser, the shared files or the computer app reads it', () => {
    const text = readFileSync('mobile/src/lib/am4Volume.js', 'utf8')
    assert.deepEqual([...text.matchAll(/from '([^']+)'/g)].map((m) => m[1]).sort(), ['./am4-level.js', './blockLevel.js', './sceneLevel.js'])
    assert.doesNotMatch(text.replace(/\/\*[\s\S]*?\*\//g, ''), /require\(|import\(/)
    for (const dir of ['src', 'shared', 'desktop'])
      for (const f of walk(dir))
        assert.doesNotMatch(readFileSync(f, 'utf8'), /am4Volume|am4-level|AM4_VOLUME_FOR_EVERYONE/, f.replaceAll('\\', '/'))
  })
}
