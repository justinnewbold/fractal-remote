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
  test('an AM4’s volume: it is offered over the wire on an AM4, for an account it is open to, with Edit open there, never in the demo; and through a computer unless its app is known to be older than the release that has it', async () => {
    const V = await lib()
    const yes = { slug: 'am4', open: true, demo: false, bluetooth: true, editOpen: true }
    assert.equal(V.am4VolumeWay(yes), 'wire')
    /* Known older than the release is no way at all over the wire's rules either: `older` is the computer's, and the wire never asks it. */
    assert.equal(V.am4VolumeWay({ ...yes, older: true }), 'wire')
    for (const [what, change] of [
      ['another unit', { slug: 'fm3' }],
      ['a VP4', { slug: 'vp4' }],
      ['no unit', { slug: null }],
      ['an account it is not open to', { open: false }],
      ['open not said', { open: undefined }],
      ['the demo', { demo: true }],
      ['Edit shut over the wire', { editOpen: false }],
      ['Edit not said', { editOpen: undefined }],
      ['through a computer app known to be older', { bluetooth: false, older: true }],
      ['through a computer, for an account it is not open to', { bluetooth: false, older: false, open: false }],
      ['through a computer, another unit', { bluetooth: false, older: false, slug: 'fm3' }],
      ['through a computer, the demo', { bluetooth: false, older: false, demo: true }]
    ])
      assert.equal(V.am4VolumeWay({ ...yes, ...change }), null, what)
    assert.equal(V.am4VolumeWay(), null)
    /* THROUGH A COMPUTER (ForgeFX am4Levels.ts): at the release or newer, and one that has said no version (let try: the pop-up says so where it answers with nothing). Edit's door over the wire is not asked there. */
    const { isOlder } = await import('../shared/versions.mjs')
    const through = (version) => V.am4VolumeWay({ ...yes, bluetooth: false, editOpen: false, version, older: isOlder(version, V.AM4_VOLUME_FROM) })
    for (const v of [V.AM4_VOLUME_FROM, '2.7.3', '2.8.0', '3.0.0']) assert.equal(through(v), 'computer', v)
    for (const v of [null, undefined, '', 'dev', '2.7']) assert.equal(through(v), 'computer', `a version not said (${v}) is let try`)
    for (const v of ['2.7.1', '2.5.5', '1.90.63', '2.6.9']) assert.equal(through(v), null, `${v} is older: no speaker`)
    assert.equal(V.am4VolumeWay({ ...yes, bluetooth: false, older: null }), 'computer')
    for (const b of [undefined, null, 0, 'no']) assert.equal(V.am4VolumeWay({ ...yes, bluetooth: b, older: false }), null, 'a connection not said is neither road')
    /* THE RELEASE: three numbers, this app's own or older, and the computer the phone NEEDS did not move for it. */
    assert.match(V.AM4_VOLUME_FROM, /^\d+\.\d+\.\d$/)
    assert.equal(V.AM4_VOLUME_FROM, '2.7.2')
    const app = JSON.parse(readFileSync('package.json', 'utf8')).version
    assert.notEqual(isOlder(app, V.AM4_VOLUME_FROM), true, 'the phone asks for a computer app newer than any there is')
    const versions = await import('../shared/versions.mjs')
    assert.equal(versions.COMPUTER_NEEDED, '1.87.23', 'an AM4’s volume is his account’s: no player is told to update the computer for it')
  })

  test('an AM4’s volume through a computer: an answer that is not the new engine’s own is said as a computer app to update, by name, and never as the AM4’s fault', async () => {
    const V = await lib()
    /* An older computer app's answer at the register, word for word (ForgeFX before am4Levels.ts): an empty list and no mark. */
    const old = { block: '0x2a', slug: '', page: -1, named: [], enums: [], type: null }
    const none = { block: 'output', slug: 'output', page: -1, named: [], enums: [], type: null, levels: 'am4', at: null }
    assert.equal(V.am4Unmarked('computer', old), true)
    assert.equal(V.am4Unmarked('computer', none), false)
    assert.equal(V.am4Unmarked('computer', null), true)
    /* Over the wire the question is never asked: the wire's own empty answer is the AM4's. */
    for (const res of [old, none, null]) assert.equal(V.am4Unmarked('wire', res), false)
    assert.equal(V.am4Unmarked(null, old), false)
    assert.equal(V.am4Missed(old.named, null, undefined, V.am4Unmarked('computer', old)), 'old')
    assert.equal(V.am4Missed(none.named, null, undefined, V.am4Unmarked('computer', none)), 'none', 'the new engine’s own empty answer (a Level that is not dB) is not a computer to update')
    assert.equal(V.am4Missed([], null, undefined, V.am4Unmarked('wire', old)), 'none')
    /* A level that is there is there, whatever the mark; and a failure is still said as a failure. */
    assert.equal(V.am4Missed([ROW], null, undefined, true), null)
    assert.equal(V.am4Missed(null, { status: 404 }, undefined, true), 'silent', 'the computer’s 404 for a read the AM4 did not answer')
    for (const junk of [1, 'yes', {}, null]) assert.equal(V.am4Missed([], null, undefined, junk), 'none')
    assert.equal(V.am4MissedWords('old', 'raspberry pi 3'), 'The computer app on raspberry pi 3 didn’t give the AM4’s level. Update the computer app to version 2.7.2 or later, then open this again.')
    assert.equal(V.am4MissedWords('old'), 'The computer app didn’t give the AM4’s level. Update the computer app to version 2.7.2 or later, then open this again.')
    assert.equal(V.am4MissedWords('old', ''), V.am4NoneComputer(null))
    assert.equal(V.am4NoneComputer('Pi', '9.9.9'), 'The computer app on Pi didn’t give the AM4’s level. Update the computer app to version 9.9.9 or later, then open this again.')
    /* Every other word is what it was, with a computer's name handed in or not. */
    for (const m of ['moved', 'none', 'gone', 'refused', 'silent', undefined]) assert.equal(V.am4MissedWords(m, 'raspberry pi 3'), V.am4MissedWords(m))
    assert.doesNotMatch(V.am4NoneComputer('x'), /\bphone\b|\byet\b|coming|knob on the unit|Bluetooth/i)
    /* The pop-up asks it of the read it has just made, and names the computer driven. */
    const vol = readFileSync('mobile/src/components/Volume.js', 'utf8').replace(/\s+/g, ' ')
    assert.match(vol, /if \(am4 && !found\) setMissed\(am4Missed\(res\?\.named, null, res\?\.gone, am4Unmarked\(am4, res\)\)\)/)
    assert.match(vol, /<Note tone="warn">\{am4MissedWords\(missed, am4Computer\)\}<\/Note>/)
    assert.match(vol, /const am4Computer = useAm4VolumeComputer\(\)/)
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

  test('an AM4’s volume: where a computer app has SAID it is too old, the speaker stays and there is a reason to give; nowhere else', async () => {
    const V = await lib()
    const { isOlder } = await import('../mobile/src/lib/versions.js')
    const yes = { slug: 'am4', open: true, demo: false, bluetooth: false }
    const shut = (version, more = {}) => V.am4VolumeShut({ ...yes, older: isOlder(version, V.AM4_VOLUME_FROM), ...more })
    assert.equal(shut('2.5.5'), 'old')
    assert.equal(shut('2.7.1'), 'old')
    /* New enough, or not said: no reason (the way is the computer's own, and its answer says the rest). */
    assert.equal(shut('2.7.2'), null)
    assert.equal(shut('2.7.10'), null)
    assert.equal(shut(null), null)
    assert.equal(shut('nonsense'), null)
    for (const [what, change] of [
      ['another unit', { slug: 'fm3' }],
      ['a VP4', { slug: 'vp4' }],
      ['no unit', { slug: null }],
      ['an account it is not open to', { open: false }],
      ['open not said', { open: undefined }],
      ['the demo', { demo: true }],
      ['over Bluetooth or a cable', { bluetooth: true }],
      ['a connection not said', { bluetooth: undefined }]
    ])
      assert.equal(shut('2.5.5', change), null, what)
    assert.equal(V.am4VolumeShut(), null)
    /* Exactly one of the two answers, or neither: a way and a reason never stand together from the same facts. */
    for (const version of ['2.5.5', '2.7.2', null])
      for (const bluetooth of [true, false, undefined])
        for (const open of [true, false]) {
          const facts = { slug: 'am4', open, demo: false, bluetooth, editOpen: true, older: isOlder(version, V.AM4_VOLUME_FROM) }
          assert.ok(!(V.am4VolumeWay(facts) && V.am4VolumeShut(facts)), `a way and a reason together: ${JSON.stringify(facts)}`)
        }

    /* The speaker: a level to move, or that reason. Nothing else draws it. */
    assert.equal(V.speakerHere(42, null), true)
    assert.equal(V.speakerHere(undefined, 'old'), true)
    assert.equal(V.speakerHere(undefined, null), false)
    assert.equal(V.speakerHere(null, undefined), false)
    assert.equal(V.speakerHere('42', null), false)
    assert.equal(V.speakerHere(undefined, 'anything else'), false)

    /* The words: which computer, its version, the version that has it, where the update is. No knob, no promise. */
    assert.equal(
      V.am4OldComputer('raspberry pi 3', '2.5.5'),
      'The computer app on raspberry pi 3 is version 2.5.5. The AM4’s volume needs version 2.7.2 or later. Update the computer app, then open this again. Settings → Phone & computer shows how its update is going.'
    )
    assert.equal(V.am4OldComputer(null, '2.5.5'), 'The computer app is version 2.5.5. The AM4’s volume needs version 2.7.2 or later. Update the computer app, then open this again. Settings → Phone & computer shows how its update is going.')
    assert.match(V.am4OldComputer('Pi', null), /^The computer app on Pi is an older version\. /)
    assert.match(V.am4OldComputer('Pi', '1.0.0', { from: '9.9.9' }), /needs version 9\.9\.9 or later/)
    assert.doesNotMatch(V.am4OldComputer('x', '2.5.5'), /\byet\b|coming|knob on the unit|Bluetooth/i)
    /*
     * THE PAGE IS NAMED AS THE DEVICE IN HAND NAMES IT (an iPad's row is
     * "iPad & computer"), and the sentence says what that page SHOWS, never
     * that it "has how": for a computer that says it is up to date, or
     * nothing, the page has no steps (an independent read).
     */
    const words = await import('../mobile/src/lib/device-word.js')
    for (const kind of ['phone', 'ipad', 'tablet']) {
      const page = words.pairTitle(kind)
      assert.ok(V.am4OldComputer('Pi', '2.5.5', { page }).endsWith(`Settings → ${page} shows how its update is going.`), kind)
    }
    assert.equal(words.pairTitle('ipad'), 'iPad & computer')
    assert.doesNotMatch(V.am4OldComputer('Pi', '2.5.5'), /has how/)
    const pop = readFileSync('mobile/src/components/Volume.js', 'utf8')
    assert.match(pop, /am4OldComputer\(am4Computer, am4Version, \{ page: am4VolumePage\(\) \}\)/)

    /* Only the top bar, the pop-up and the one hook ask. */
    const uses = (re) =>
      walk('mobile/src')
        .map((f) => f.replaceAll('\\', '/'))
        .filter((f) => re.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')))
        .sort()
    assert.deepEqual(uses(/\buseAm4VolumeShut\b/), ['mobile/src/components/TopBar.js', 'mobile/src/components/Volume.js', 'mobile/src/lib/useAm4Volume.js'])
    assert.deepEqual(uses(/\bam4VolumeShut\b/), ['mobile/src/lib/am4Volume.js', 'mobile/src/lib/useAm4Volume.js'])
    assert.deepEqual(uses(/\bspeakerHere\b/), ['mobile/src/components/TopBar.js', 'mobile/src/lib/am4Volume.js'])
    assert.deepEqual(uses(/\bam4OldComputer\b/), ['mobile/src/components/Volume.js', 'mobile/src/lib/am4Volume.js'])
    /* And each half is wired to the real thing: the version the sentence prints is the computer's VERSION, the page's name the device's own, and the top bar's and the pop-up's reason is the hook's answer (each could be broken with every other test green: the same read). */
    const hookText = readFileSync('mobile/src/lib/useAm4Volume.js', 'utf8')
    assert.match(hookText, /const versionNow = \(\) => linkState\(\)\.hostVersion \?\? null/)
    assert.match(hookText, /export const useAm4VolumeVersion = \(\) => useSyncExternalStore\(subscribeLink, versionNow, versionNow\)/)
    assert.match(hookText, /export const am4VolumePage = \(\) => pairTitle\(\)/)
    for (const f of ['mobile/src/components/TopBar.js', 'mobile/src/components/Volume.js']) {
      assert.match(readFileSync(f, 'utf8'), /\n  const am4Shut = useAm4VolumeShut\(\)\n/, `${f} does not take its reason from the hook`)
    }
    assert.match(pop, /\n  const am4Version = useAm4VolumeVersion\(\)\n/)
    const hook = readFileSync('mobile/src/lib/useAm4Volume.js', 'utf8').replace(/\s+/g, ' ')
    assert.match(hook, /export const useAm4VolumeShut = \(\) => \{ const version = useSyncExternalStore\(subscribeLink, versionNow, versionNow\) return am4VolumeShut\(\{ slug: useRig\(ofSlug\), open: useAm4VolumeHere\(\), demo: useRig\(ofSimulated\), bluetooth: useBluetoothOn\(\), older: isOlder\(version, AM4_VOLUME_FROM\) \}\) \}/)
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
    /* The hook asks the account, the unit, the demo, the connection, Edit's own door, and the version the driven computer's app has said (redrawn when the link says another), and hands on nothing else. */
    const hook = readFileSync('mobile/src/lib/useAm4Volume.js', 'utf8').replace(/\s+/g, ' ')
    assert.match(hook, /const version = useSyncExternalStore\(subscribeLink, versionNow, versionNow\) return am4VolumeWay\(\{ slug: useRig\(ofSlug\), open: useAm4VolumeHere\(\), demo: useRig\(ofSimulated\), bluetooth: useBluetoothOn\(\), editOpen: editOverBluetooth\('am4'\), version, older: isOlder\(version, AM4_VOLUME_FROM\) \}\)/)
    assert.match(hook, /const versionNow = \(\) => linkState\(\)\.hostVersion \?\? null/)
    assert.match(hook, /import \{ isOlder \} from '\.\/versions'/)
    assert.deepEqual(uses(/\buseAm4VolumeComputer\b/), ['mobile/src/components/Volume.js', 'mobile/src/lib/useAm4Volume.js'])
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
