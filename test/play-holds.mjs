/*
 * Hold a scene, and hold the preset's name, on Play (lib/playHolds): where
 * each hold is offered, what the menus' rows do, the one-press-at-a-time
 * scene level (lib/sceneLevelHold), and the wiring in Play and in the two
 * menus.
 *
 * "We still have a lot of buttons that don't really have a have to hold
 * feature, like scene names and the preset name. Is there anything you think
 * that would be helpful on those" (Justin, 12 December 2026), then "Yes" to
 * the two that were offered first, on his account first.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
const read = (p) => readFileSync(repo(p), 'utf8')
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
const flat = (src) => code(src).replace(/\s+/g, ' ')

/* Every .js file under mobile/src, by its path from the repository's root with forward slashes (the suite runs on Windows too). */
const phoneFiles = () => {
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (/\.(js|mjs)$/.test(name)) out.push(full.replaceAll('\\', '/').split('/mobile/src/')[1])
    }
  }
  walk(repo('mobile/src'))
  return out.sort()
}

/* A clock the level's tests can step: every promise settled, in order. */
const settle = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve()
}

/* A unit's Output block as a read gives it: Scene 1 to 8 Level, -20 to +20 dB (ids 18 to 25, as each gen-3 catalog has them). */
const outputRead = (levels) => ({
  named: [{ id: 0, name: 'Level', min: -80, max: 20, value: 0 }, ...levels.map((value, i) => ({ id: 18 + i, name: `Scene ${i + 1} Level`, min: -20, max: 20, value }))]
})

export async function run(test) {
  const h = await import('../mobile/src/lib/playHolds.js')
  const { sceneLevelHold } = await import('../mobile/src/lib/sceneLevelHold.js')
  const { heldSceneCopy } = await import('../mobile/src/lib/sceneCopyHeld.js')

  test('play holds: his account until the switch, and the switch is off', () => {
    assert.equal(h.playHoldsOn({ admin: true, everyone: false }), true)
    assert.equal(h.playHoldsOn({ admin: false, everyone: true }), true)
    assert.equal(h.playHoldsOn({ admin: false, everyone: false }), false)
    assert.equal(h.playHoldsOn(), false)
    for (const odd of ['yes', 1, null, undefined, {}]) assert.equal(h.playHoldsOn({ admin: odd, everyone: odd }), false, `${String(odd)} opened the holds`)
    const features = read('mobile/src/lib/features.js')
    assert.match(features, /\nexport const PLAY_HOLDS_FOR_EVERYONE = false\n/, 'the holds were opened to every account without his word')
    assert.match(
      flat(read('mobile/src/lib/usePlayHolds.js')),
      /export const usePlayHolds = \(\) => playHoldsOn\(\{ admin: useBluetoothAdmin\(\), everyone: PLAY_HOLDS_FOR_EVERYONE \}\)/,
      'the hook is not his account or the switch'
    )
    /* The switch is read by its hook and nothing else. */
    const readers = phoneFiles().filter((f) => /PLAY_HOLDS_FOR_EVERYONE/.test(code(read(`mobile/src/${f}`))))
    assert.deepEqual(readers, ['lib/features.js', 'lib/usePlayHolds.js'], 'something but the hook reads the switch')
  })

  test('play holds: a scene’s menu is offered exactly where Edit offers Rename, and the rule is Edit’s own', () => {
    const computer = { opens: true, vp4: false, viaBle: false, caps: {}, elsewhere: false }
    assert.equal(h.renameOnPlay(computer), true)
    /* Edit does not open here at all (its door shut over Bluetooth, the link down): nothing to rename with. */
    assert.equal(h.renameOnPlay({ ...computer, opens: false }), false)
    assert.equal(h.renameOnPlay({ ...computer, opens: 'yes' }), false, 'anything but a plain yes opened it')
    /* Never a VP4, and never over a chain that is another preset's or not read. */
    assert.equal(h.renameOnPlay({ ...computer, vp4: true }), false)
    assert.equal(h.renameOnPlay({ ...computer, elsewhere: true }), false)
    /* Over Bluetooth or a USB cable: only where the wire says names can be written. */
    assert.equal(h.renameOnPlay({ ...computer, viaBle: true }), false)
    assert.equal(h.renameOnPlay({ ...computer, viaBle: true, caps: { namesWritable: false } }), false)
    assert.equal(h.renameOnPlay({ ...computer, viaBle: true, caps: { namesWritable: 'true' } }), false)
    assert.equal(h.renameOnPlay({ ...computer, viaBle: true, caps: { namesWritable: true } }), true)
    assert.equal(h.renameOnPlay({ ...computer, viaBle: true, caps: null }), false)
    assert.equal(h.renameOnPlay(), false)

    /* Edit's own line, which this is asked beside: change one and this fails until the other is looked at. */
    const edit = read('mobile/src/screens/Edit.js')
    assert.match(edit, /const renameHere = !vp4Bench\(\) && \(!viaBle \|\| caps\?\.namesWritable === true\) && !chainNow\.elsewhere/)
    assert.match(edit, /const vp4Bench = \(\) => vp4Here\(\) \|\| \(isDemo\(\) && demoUnit\(\) === 'vp4'\)/)
    /* And every combination comes out as Edit's would, once Edit opens. */
    for (const vp4 of [false, true])
      for (const viaBle of [false, true])
        for (const names of [true, false, undefined])
          for (const elsewhere of [false, true]) {
            const caps = { namesWritable: names }
            const edits = !vp4 && (!viaBle || caps?.namesWritable === true) && !elsewhere
            assert.equal(h.renameOnPlay({ opens: true, vp4, viaBle, caps, elsewhere }), edits, JSON.stringify({ vp4, viaBle, names, elsewhere }))
            assert.equal(h.renameOnPlay({ opens: false, vp4, viaBle, caps, elsewhere }), false)
          }
    /* Asked of this device as Edit asks: the same VP4 (the demo's too) and the same connection. */
    assert.match(
      flat(read('mobile/src/lib/playHoldsHere.js')),
      /export const renameOnPlayHere = \(\{ opens = false, caps = null, elsewhere = false \} = \{\}\) => renameOnPlay\(\{ opens, vp4: vp4Here\(\) \|\| \(isDemo\(\) && demoUnit\(\) === 'vp4'\), viaBle: overBluetooth\(caps\), caps, elsewhere \}\)/
    )

    /* A scene's hold: open to the account, a unit with scenes, and Rename offered. */
    assert.equal(h.sceneHoldHere({ on: true, hasScenes: true, rename: true }), true)
    for (const off of [{ on: false }, { hasScenes: false }, { rename: false }, { on: 'yes' }, { rename: 1 }]) assert.equal(h.sceneHoldHere({ on: true, hasScenes: true, rename: true, ...off }), false, JSON.stringify(off))
    assert.equal(h.sceneHoldHere(), false)

    /* Which scene's menu is up: only one the unit has, and only while the hold is offered. */
    assert.equal(h.heldSceneNow({ here: true, held: 2, count: 8 }), 2)
    assert.equal(h.heldSceneNow({ here: true, held: 0, count: 4 }), 0)
    assert.equal(h.heldSceneNow({ here: false, held: 2, count: 8 }), null, 'a menu stayed up where the hold is no longer offered')
    assert.equal(h.heldSceneNow({ here: true, held: 4, count: 4 }), null, 'a menu for a scene the unit does not have')
    for (const none of [null, undefined, -1, 1.5, '2']) assert.equal(h.heldSceneNow({ here: true, held: none, count: 8 }), null, String(none))
    assert.equal(h.heldSceneNow(), null)
  })

  test('play holds: the preset’s menu is offered where the unit and its preset are known', () => {
    const ok = { on: true, device: 'fm3', preset: { number: 12, name: 'Lead Rig' } }
    assert.equal(h.presetHoldHere(ok), true)
    assert.equal(h.presetHoldHere({ ...ok, preset: { number: 0 } }), true, 'the first slot has no menu')
    assert.equal(h.presetHoldHere({ ...ok, on: false }), false)
    /* Nothing to file a star or a setlist under before a unit has answered. */
    for (const device of [null, undefined, '', 0]) assert.equal(h.presetHoldHere({ ...ok, device }), false, String(device))
    /* No preset said, one still being changed to, or a number that is none. */
    for (const preset of [null, undefined, {}, { number: null }, { number: -1 }, { number: 1.5 }, { number: 12, pending: true }]) assert.equal(h.presetHoldHere({ ...ok, preset }), false, JSON.stringify(preset))
    assert.equal(h.presetHoldHere(), false)
  })

  test('play holds: the titles, a typed name, and what a landed save does', () => {
    assert.equal(h.sceneTitle(2, 'Lead'), 'Scene 3 · Lead')
    assert.equal(h.sceneTitle(0, '  Clean  '), 'Scene 1 · Clean')
    assert.equal(h.sceneTitle(7, ''), 'Scene 8')
    assert.equal(h.sceneTitle(7, null), 'Scene 8')
    assert.equal(h.presetTitle('012', 'Lead Rig'), '012 Lead Rig')
    assert.equal(h.presetTitle('012', ''), '012')
    assert.equal(h.presetTitle('', 'Lead Rig'), 'Lead Rig')
    assert.equal(h.presetTitle(null, null), '')

    /* A name as typed: trimmed, no longer than the unit keeps; the same name and an empty one send nothing. */
    assert.deepEqual(h.nameAsked('  Lead 2 ', 'Lead'), { send: 'Lead 2' })
    assert.deepEqual(h.nameAsked('Lead', ' Lead '), { same: true })
    assert.deepEqual(h.nameAsked('   ', 'Lead'), { empty: true })
    assert.deepEqual(h.nameAsked('', ''), { empty: true })
    assert.deepEqual(h.nameAsked(null, 'Lead'), { empty: true })
    assert.deepEqual(h.nameAsked('x'.repeat(40), 'Lead'), { send: 'x'.repeat(32) })
    /* The most a name has is the wire's own figure. */
    assert.match(read('mobile/src/lib/bleNames.js'), /export const NAME_PLACES = 32\n/)
    assert.equal(h.NAME_MOST, 32)
    /*
     * WHAT IS SENT, NOTED AND SAID IS THE NAME AS THE UNIT WILL HOLD IT. Both
     * roads keep printable ASCII and drop the rest (the wire's own rule,
     * below): so letters a unit throws away never reach "is called X now",
     * and a name of nothing but those is an empty one, said in the box.
     */
    assert.match(read('mobile/src/lib/bleNames.js'), /export const cleanName = \(name\) =>\n\s*String\(name \?\? ''\)\n\s*\.replace\(\/\[\^\\x20-\\x7e\]\/g, ''\)\n\s*\.slice\(0, NAME_PLACES\)\n/, 'the wire cleans a name another way now: lib/playHolds nameCleaned has to follow it')
    assert.deepEqual(h.nameAsked('\u{1F3B8}\u{1F3B8}', 'Lead'), { empty: true, dropped: true }, 'a name of nothing a unit keeps was sent, as a blank one')
    /* Nothing typed and nothing kept are two different things to be told. */
    assert.deepEqual(h.nameAsked('   ', 'Lead'), { empty: true })
    assert.equal(h.RENAME_BOX.empty, 'Type a name first.')
    assert.equal(h.RENAME_BOX.dropped, 'A unit can’t keep any of that. Names are plain letters, numbers and signs only.')
    /* Signs alone are a name a unit keeps: the words never say a letter or a number is needed. */
    assert.deepEqual(h.nameAsked('--', 'Lead'), { send: '--' })
    assert.ok(!/at least one letter/.test(JSON.stringify(h.RENAME_BOX)))
    assert.deepEqual(h.nameAsked('Caf\u00e9 Lead', 'Lead'), { send: 'Caf Lead' })
    assert.deepEqual(h.nameAsked('Lead \u{1F3B8}', 'Lead'), { same: true }, 'a name that is the old one once cleaned was sent again')
    /* A phone's keyboard types curly quotes: they become the straight ones a unit keeps, not nothing. */
    assert.deepEqual(h.nameAsked('Bob\u2019s \u201cClean\u201d', ''), { send: 'Bob\'s "Clean"' })
    assert.equal(h.nameCleaned('  \u2018A\u2019  '), "'A'")
    /* Cut to the unit's 32 after the cleaning, and never left ending in a space. */
    assert.equal(h.nameCleaned(`${'x'.repeat(31)} y`), 'x'.repeat(31))
    assert.equal(h.nameCleaned(`\u00e9${'x'.repeat(32)}`), 'x'.repeat(32))
    /* Spaces in front do not use up the unit's 32 places. */
    assert.equal(h.nameCleaned(`   ${'x'.repeat(32)}`), 'x'.repeat(32))
    for (const typed of ['Lead', 'Bob\u2019s', 'Caf\u00e9', '\u{1F3B8}', 'x'.repeat(50), '  a  b  ']) {
      const cleaned = h.nameCleaned(typed)
      assert.ok(/^[\x20-\x7e]*$/.test(cleaned) && cleaned.length <= 32 && cleaned === cleaned.trim(), JSON.stringify(typed))
    }

    /* Which edit buffer is loaded, as one word: the unit, the preset and the count of loads. */
    assert.equal(h.holdKey({ slug: 'fm3', number: 12, reloads: 3 }), 'fm3:12:3')
    assert.equal(h.holdKey({ slug: 'fm3', number: 12 }), 'fm3:12:0')
    assert.notEqual(h.holdKey({ slug: 'fm3', number: 12, reloads: 0 }), h.holdKey({ slug: 'fm3', number: 13, reloads: 0 }))
    assert.notEqual(h.holdKey({ slug: 'fm3', number: 12, reloads: 0 }), h.holdKey({ slug: 'fm3', number: 12, reloads: 1 }), 'the same preset loaded again reads as the same edit buffer')
    assert.notEqual(h.holdKey({ slug: 'fm3', number: 12, reloads: 0 }), h.holdKey({ slug: 'axe-fx-iii', number: 12, reloads: 0 }))
    assert.equal(h.holdKey({ slug: null, number: null, reloads: null }), ':?:0')
    assert.equal(h.holdKey(), ':?:0')

    /* A save that lands in a menu: back to Play, unless something in it is still going; said on Play when the menu had been closed. */
    assert.equal(h.holdSavedDoes({ open: true, busy: false }), 'close')
    assert.equal(h.holdSavedDoes({ open: true, busy: true }), 'stay')
    assert.equal(h.holdSavedDoes({ open: false, busy: false }), 'said')
    assert.equal(h.holdSavedDoes({ open: false, busy: true }), 'said')
    assert.equal(h.holdSavedDoes(), 'said')

    /* The copy says what it does to what is heard: both scenes by number. */
    assert.equal(h.SCENE_HOLD.copySwitches(0, 2), 'The unit goes to scene 1 to read it, then to scene 3.')
    /* Never "stays on": a copy that stops part-way can leave the unit on the scene it was reading, and then the menu says which. */
    assert.ok(!/stays on/.test(h.SCENE_HOLD.copySwitches(0, 2)))
    assert.equal(h.SCENE_HOLD.copyLeftOn(0), 'The unit is on scene 1 now.')
    assert.equal(h.SCENE_HOLD.copyNotStarted, 'The preset changed, so nothing was copied.')
    assert.equal(h.SCENE_HOLD.copyOtherPreset, 'The unit is on another preset now, so nothing was copied.')
    assert.equal(h.SCENE_HOLD.copyQuiet, 'The unit didn’t say which preset it’s on, so nothing was copied. Try again.')
    assert.equal(h.SCENE_HOLD.copyStopped(h.SCENE_HOLD.copyMoved), 'Copying stopped: the preset changed, so nothing more was sent.')
    assert.equal(h.SCENE_HOLD.copyStopped(h.SCENE_HOLD.copyWentQuiet), 'Copying stopped: the unit didn’t say which preset it’s on, so nothing more was sent.')

    /*
     * WHAT THE MENU SAYS AFTER A COPY, for every answer lib/sceneCopyHeld
     * gives. Nothing where the menu has gone; never "Tap Save" where there is
     * no Save to tap (nothing differed, or the preset does not count as
     * changed); the scene the unit is on after a copy that stopped for its
     * own reasons, and never after one a preset change stopped.
     */
    const at = { source: 0, to: 2, on: 0, unsaved: true }
    assert.equal(h.heldCopySaid({ started: false, why: 'gone' }, at), null)
    assert.deepEqual(h.heldCopySaid({ started: false, why: 'moved' }, at), { bad: true, text: 'The preset changed, so nothing was copied.' })
    assert.deepEqual(h.heldCopySaid({ started: false, why: 'other' }, at), { bad: true, text: 'The unit is on another preset now, so nothing was copied.' })
    assert.deepEqual(h.heldCopySaid({ started: false, why: 'quiet' }, at), { bad: true, text: 'The unit didn’t say which preset it’s on, so nothing was copied. Try again.' })
    assert.deepEqual(h.heldCopySaid(null, at), { bad: true, text: h.SCENE_HOLD.copyQuiet }, 'no answer at all read as a copy that ran')
    assert.deepEqual(h.heldCopySaid({ started: true, ok: true, changed: 2 }, at), { bad: false, text: 'Scene 1 copied onto scene 3 — 2 changes. Tap Save, at the top, to keep it.' })
    assert.deepEqual(h.heldCopySaid({ started: true, ok: true, changed: 1 }, at), { bad: false, text: 'Scene 1 copied onto scene 3 — 1 change. Tap Save, at the top, to keep it.' })
    assert.deepEqual(h.heldCopySaid({ started: true, ok: true, changed: 1 }, { ...at, unsaved: false }), { bad: false, text: 'Scene 1 copied onto scene 3 — 1 change.' }, 'Save was named where the preset does not count as changed')
    assert.deepEqual(h.heldCopySaid({ started: true, ok: true, changed: 0 }, at), { bad: false, text: 'Scene 3 already matches scene 1, so nothing was changed. The unit is on scene 3 now.' }, 'a copy that changed nothing told the player to save')
    assert.deepEqual(h.heldCopySaid({ started: true, ok: false, changed: 0, error: 'Scene 1 could not be read.', stopped: null }, at), { bad: true, text: 'Copying stopped: Scene 1 could not be read. The unit is on scene 1 now.' })
    assert.deepEqual(h.heldCopySaid({ started: true, ok: false, changed: 0, error: 'Scene 1 could not be read.', stopped: null }, { ...at, on: null }), { bad: true, text: 'Copying stopped: Scene 1 could not be read.' })
    assert.deepEqual(h.heldCopySaid({ started: true, ok: false, changed: 1, error: h.SCENE_HOLD.copyMoved, stopped: 'moved' }, at), { bad: true, text: 'Copying stopped: the preset changed, so nothing more was sent.' }, 'the scene of ANOTHER preset was said after a copy a preset change stopped')
    assert.deepEqual(h.heldCopySaid({ started: true, ok: false, changed: 1, error: h.SCENE_HOLD.copyWentQuiet, stopped: 'quiet' }, at), { bad: true, text: 'Copying stopped: the unit didn’t say which preset it’s on, so nothing more was sent. The unit is on scene 1 now.' })
    assert.equal(h.heldCopySaid({ started: true, ok: false, changed: 1, error: h.SCENE_HOLD.copyMenuGone, stopped: 'gone' }, at), null)
    assert.equal(h.SCENE_HOLD.missed(2, '+3.0 dB', '+1.0 dB'), 'Scene 3’s level didn’t take. You asked for +3.0 dB; the unit says +1.0 dB.')
    assert.equal(h.SCENE_HOLD.missed(2, '+3.0 dB', null), 'Scene 3’s level didn’t take. You asked for +3.0 dB.')
    /* No sentence names the device in hand as a phone, and none says a thing was tried. */
    const words = JSON.stringify([
      ...Object.values(h.SCENE_HOLD).map((w) => (typeof w === 'function' ? w(0, 1, 2, true) : w)),
      ...Object.values(h.PRESET_HOLD).map((w) => (typeof w === 'function' ? w('A') : w)),
      ...Object.values(h.RENAME_BOX)
    ])
    assert.ok(!/this phone|this iPhone|tested|tried/i.test(words), words)
  })

  test('scene level: read once, found by the scene’s own name, whichever scene is playing', async () => {
    const seen = []
    const asked = []
    const unit = { levels: [0, 1.5, -3, 0, 0, 0, 0, 0] }
    const level = sceneLevelHold({
      read: async (eid) => {
        asked.push(eid)
        return outputRead(unit.levels)
      },
      write: async () => ({ ok: true }),
      where: () => 'fm3:12:0',
      tell: (s) => seen.push(s)
    })
    assert.equal(level.state().status, 'idle')
    const going = level.open(2, 42)
    assert.equal(level.state().status, 'reading')
    await going
    assert.deepEqual(asked, [42], 'the Output block was asked more than once, or another block was')
    const s = level.state()
    assert.equal(s.status, 'ready')
    assert.equal(s.value, -3)
    assert.equal(s.param.id, 20, 'scene 3’s level is not the setting named Scene 3 Level')
    assert.equal(s.param.index, 2)
    assert.equal(s.busy, false)
    assert.ok(seen.length >= 2)

    /* A read that names no level for this scene: no row, and nothing to press. */
    const none = sceneLevelHold({ read: async () => ({ named: [{ id: 0, name: 'Level', min: -80, max: 20, value: 0 }] }), write: async () => assert.fail('written'), where: () => 'k' })
    await none.open(2, 42)
    assert.equal(none.state().status, 'none')
    assert.equal(await none.press(1), false)
    /* A level with no number is no level. */
    const blank = sceneLevelHold({ read: async () => ({ named: [{ id: 20, name: 'Scene 3 Level', min: -20, max: 20, value: null }] }), write: async () => assert.fail('written'), where: () => 'k' })
    await blank.open(2, 42)
    assert.equal(blank.state().status, 'none')

    /* A read that fails says so; one made over a preset change is nobody's. */
    const failing = sceneLevelHold({ read: async () => { throw new Error('The unit did not answer in time.') }, write: async () => assert.fail('written'), where: () => 'k' })
    await failing.open(2, 42)
    assert.equal(failing.state().status, 'failed')
    assert.equal(await failing.press(1), false)
    let at = 'fm3:12:0'
    const moved = sceneLevelHold({
      read: async () => {
        at = 'fm3:13:0'
        return outputRead(unit.levels)
      },
      write: async () => assert.fail('written'),
      where: () => at
    })
    await moved.open(2, 42)
    assert.equal(moved.state().status, 'failed', 'a level read while the preset changed was shown as this preset’s')
  })

  test('scene level: one checked write a press, a whole dB, never past either end, and never two at once', async () => {
    const sent = []
    const edits = []
    let release = null
    const level = sceneLevelHold({
      read: async () => outputRead([0, 0, 0, 0, 0, 0, 0, 0]),
      write: (eid, id, value, param, opts) => {
        sent.push([eid, id, value, param.name, typeof opts?.still])
        return new Promise((done) => {
          release = () => done({ ok: true })
        })
      },
      where: () => 'fm3:12:0',
      edited: () => edits.push('edited')
    })
    await level.open(2, 42)
    const first = level.press(1)
    await settle()
    assert.deepEqual(sent, [[42, 20, 1, 'Scene 3 Level', 'function']])
    assert.equal(level.state().value, 1, 'the level did not show where the press is going')
    assert.equal(level.state().busy, true)
    assert.deepEqual(edits, ['edited'], 'Save was not told as the level went')
    /* A press while one is out is not taken: nothing more is sent, and the level does not move again. */
    assert.equal(await level.press(1), false)
    assert.equal(await level.press(-1), false)
    assert.equal(sent.length, 1)
    assert.equal(level.state().value, 1)
    release()
    assert.equal(await first, true)
    assert.equal(level.state().busy, false)
    assert.deepEqual(edits, ['edited'], 'Save was told twice of one press')
    /* The next press steps from where the last one landed. */
    const second = level.press(-1)
    await settle()
    assert.deepEqual(sent[1].slice(0, 3), [42, 20, 0])
    release()
    await second

    /* The ends: nothing is sent past the top or under the floor. */
    const ends = []
    const top = sceneLevelHold({ read: async () => outputRead([20, -20]), write: async (...a) => (ends.push(a), { ok: true }), where: () => 'k' })
    await top.open(0, 42)
    assert.equal(await top.press(1), false)
    await top.open(1, 42)
    assert.equal(await top.press(-1), false)
    assert.deepEqual(ends, [])
    assert.equal(await top.press(1), true)
    assert.equal(ends[0][2], -19)
    /* A press that is no direction sends nothing. */
    for (const odd of [0, 2, null, undefined, '1']) assert.equal(await top.press(odd), false, String(odd))
    assert.equal(ends.length, 1)
  })

  test('scene level: the number on the row is only ever the unit’s own, or one it was just asked for', async () => {
    const bench = (answer, levels = [0, 0, 0]) => {
      const edits = []
      const reads = []
      const level = sceneLevelHold({
        read: async () => {
          reads.push(1)
          if (levels instanceof Error) throw levels
          return outputRead(levels)
        },
        write: async () => (answer instanceof Error ? Promise.reject(answer) : answer),
        where: () => 'k',
        edited: () => edits.push(1)
      })
      return { level, edits, reads }
    }
    /* A miss the check heard: the unit's own number, and the words say both. */
    let b = bench({ ok: false, actual: 0.5 })
    await b.level.open(2, 42)
    assert.equal(await b.level.press(1), true)
    assert.equal(b.level.state().value, 0.5)
    assert.deepEqual(b.level.state().said, { kind: 'missed', asked: 1, holds: 0.5 })
    assert.equal(b.edits.length, 1, 'a level that was sent did not light Save')
    assert.equal(b.reads.length, 1, 'the unit said what it holds and was asked again all the same')
    /* A miss the unit did not explain: the asked number is NOT shown as if it had taken. The unit is asked again, and its answer is the level; the words stay over the read. */
    b = bench({ ok: false, actual: null })
    await b.level.open(2, 42)
    await b.level.press(1)
    await settle()
    assert.equal(b.reads.length, 2, 'a level that did not take, with nothing read, was left showing what was asked')
    assert.equal(b.level.state().status, 'ready')
    assert.equal(b.level.state().value, 0)
    assert.equal(b.level.state().busy, false)
    assert.deepEqual(b.level.state().said, { kind: 'missed', asked: 1, holds: null })
    /* The unit answered neither read of the check: it may have taken it, so the asked number stands, said as not checked. */
    b = bench({ ok: false, unverified: true, actual: null })
    await b.level.open(2, 42)
    await b.level.press(1)
    assert.equal(b.level.state().value, 1)
    assert.deepEqual(b.level.state().said, { kind: 'unverified' })
    assert.equal(b.edits.length, 1)
    /* Nothing went at all: the level goes back. */
    b = bench({ ok: false, unsent: true })
    await b.level.open(2, 42)
    assert.equal(await b.level.press(1), false)
    assert.equal(b.level.state().value, 0)
    assert.equal(b.level.state().busy, false)
    assert.deepEqual(b.level.state().said, { kind: 'unsent' })
    assert.equal(b.reads.length, 1)
    /* A write that throws may have gone before the link failed: the old number is not put back as if it had not. The unit is asked, with the link's own words kept over the read. */
    b = bench(new Error('The app can’t change block 42 from here yet.'))
    await b.level.open(2, 42)
    await b.level.press(1)
    await settle()
    assert.equal(b.reads.length, 2, 'a write that failed left the level unread')
    assert.equal(b.level.state().status, 'ready')
    assert.equal(b.level.state().value, 0)
    assert.equal(b.level.state().busy, false)
    assert.deepEqual(b.level.state().said, { kind: 'error', text: 'The app can’t change block 42 from here yet.' })
    /* And where that read fails too (the link is down), the row says it has no level, under the same words: never a number nobody gave. */
    let fails = false
    const reads = []
    const down = sceneLevelHold({
      read: async () => {
        reads.push(1)
        if (fails) throw new Error('The unit did not answer in time.')
        return outputRead([0, 0, 0])
      },
      write: async () => {
        fails = true
        throw new Error('Not connected.')
      },
      where: () => 'k'
    })
    await down.open(2, 42)
    await down.press(1)
    await settle()
    assert.equal(down.state().status, 'failed')
    assert.equal(down.state().value, null)
    assert.deepEqual(down.state().said, { kind: 'error', text: 'Not connected.' })
    /* The next press that goes clears what was said; one that cannot go (past the end) leaves it. */
    const good = sceneLevelHold({ read: async () => outputRead([0, 0, 19]), write: async (e, i, v) => (v === 20 ? { ok: false, actual: 20, unverified: false } : { ok: true }), where: () => 'k' })
    await good.open(2, 42)
    await good.press(1)
    assert.deepEqual(good.state().said, { kind: 'missed', asked: 20, holds: 20 })
    assert.equal(await good.press(1), false, 'a press past the top was sent')
    assert.deepEqual(good.state().said, { kind: 'missed', asked: 20, holds: 20 }, 'a press that sent nothing wiped what the last one said')
    assert.equal(await good.press(-1), true)
    assert.equal(good.state().said, null)
  })

  test('scene level: the level is the preset’s, so nothing is sent or judged on another one', async () => {
    let at = 'fm3:12:0'
    const sent = []
    const reads = []
    let still = null
    let release = null
    const level = sceneLevelHold({
      read: async (eid) => {
        reads.push(at)
        return outputRead(at === 'fm3:12:0' ? [0, 0, 2] : [0, 0, -6])
      },
      write: (eid, id, value, param, opts) => {
        sent.push(value)
        still = opts.still
        return new Promise((done) => {
          release = done
        })
      },
      where: () => at
    })
    await level.open(2, 42)
    assert.equal(level.state().value, 2)
    /* Another preset (or the same one loaded again) since the read: the press sends nothing, the level is read again, and the menu says why. */
    at = 'fm3:13:0'
    assert.equal(await level.press(1), false)
    await settle()
    assert.deepEqual(sent, [], 'a level read on one preset was stepped on another')
    assert.equal(reads.length, 2)
    assert.equal(level.state().status, 'ready')
    assert.equal(level.state().value, -6)
    assert.deepEqual(level.state().said, { kind: 'moved' })

    /* A check still out when the preset changes is not judged: `still` says no, and the level is read again. */
    const going = level.press(1)
    await settle()
    assert.deepEqual(sent, [-5])
    assert.equal(still(), true)
    at = 'fm3:14:0'
    assert.equal(still(), false, 'a check is still judged after the preset under it has gone')
    release({ ok: false, superseded: true, actual: null })
    await going
    await settle()
    assert.equal(reads.length, 3)
    assert.deepEqual(level.state().said, { kind: 'moved' })

    /* The menu closed while a write is out: its answer is nobody's, and `still` says no from the moment it closes. */
    const gone = level.press(1)
    await settle()
    assert.equal(still(), true)
    level.close()
    assert.equal(still(), false)
    assert.equal(level.state().status, 'idle')
    release({ ok: false, actual: 9 })
    await gone
    assert.equal(level.state().status, 'idle', 'an answer to a closed menu’s write was shown')
    /* And a read that comes back to a closed menu is dropped too. */
    let late = null
    const slow = sceneLevelHold({ read: () => new Promise((done) => { late = done }), write: async () => ({ ok: true }), where: () => 'k' })
    const opening = slow.open(2, 42)
    slow.close()
    late(outputRead([0, 0, 0]))
    await opening
    assert.equal(slow.state().status, 'idle')
  })

  test('scene level: Save is told for the preset the level was sent on, and a late answer is nobody’s', async () => {
    /*
     * SAVE HEARS OF A PRESS AS IT GOES, on the preset it was read from. Told
     * after the answer, a footswitch during the write had the NEXT preset
     * marked unsaved; told only for an answer the menu was still up for, a
     * level the unit holds was never offered a Save.
     */
    let at = 'fm3:12:0'
    const marks = []
    let release = null
    let fail = null
    const reads = []
    const level = sceneLevelHold({
      read: async () => {
        reads.push(at)
        return outputRead([0, 0, 0])
      },
      write: () =>
        new Promise((done, no) => {
          release = done
          fail = no
        }),
      where: () => at,
      edited: () => marks.push(at)
    })
    await level.open(2, 42)
    const going = level.press(1)
    await settle()
    assert.deepEqual(marks, ['fm3:12:0'], 'Save was not told as the level went')
    at = 'fm3:13:0'
    release({ ok: true })
    await going
    assert.deepEqual(marks, ['fm3:12:0'], 'the preset the unit went to was marked unsaved for a level sent on the one before')

    /* The menu closed with a write out: Save was told when it went, and the answer changes nothing, whichever answer it is. */
    for (const answer of [{ ok: true }, { ok: false, actual: 9 }, { ok: false, actual: null }, { ok: false, unsent: true }, { ok: false, unverified: true }, { ok: false, superseded: true }, new Error('Not connected.')]) {
      at = 'fm3:12:0'
      marks.length = 0
      await level.open(2, 42)
      reads.length = 0
      const out = level.press(1)
      await settle()
      assert.deepEqual(marks, ['fm3:12:0'])
      level.close()
      if (answer instanceof Error) fail(answer)
      else release(answer)
      await out
      await settle()
      assert.equal(level.state().status, 'idle', `an answer to a closed menu’s write was shown: ${JSON.stringify(answer)}`)
      assert.deepEqual(reads, [], `a closed menu read the level again: ${JSON.stringify(answer)}`)
      assert.deepEqual(marks, ['fm3:12:0'])
    }

    /* A read that FAILS after another scene's menu has opened is the old one's failure, not the new one's. */
    let failRead = null
    let goodRead = null
    const two = sceneLevelHold({
      read: () =>
        new Promise((done, no) => {
          if (!failRead) failRead = no
          else goodRead = done
        }),
      write: async () => ({ ok: true }),
      where: () => 'k'
    })
    const first = two.open(1, 42)
    const second = two.open(2, 42)
    failRead(new Error('The unit did not answer in time.'))
    await first
    assert.equal(two.state().status, 'reading', 'an old scene’s failed read was painted over the new scene’s')
    assert.equal(two.state().index, 2)
    goodRead(outputRead([0, 0, 4]))
    await second
    assert.equal(two.state().status, 'ready')
    assert.equal(two.state().value, 4)
  })

  test('play holds: Play opens the menus on a hold and switches nothing, for an account they are open to', () => {
    const raw = read('mobile/src/screens/Stage.js')
    const stage = flat(raw)
    for (const line of [
      "import { PRESET_HOLD, heldSceneNow, presetHoldHere, sceneHoldHere } from '../lib/playHolds'",
      "import { renameOnPlayHere } from '../lib/playHoldsHere'",
      "import { usePlayHolds } from '../lib/usePlayHolds'",
      "import SceneHold from '../components/SceneHold'",
      "import PresetHold from '../components/PresetHold'"
    ])
      assert.ok(raw.includes(`${line}\n`), `Play lost: ${line}`)
    assert.match(stage, /const playHolds = usePlayHolds\(\) const renameHere = renameOnPlayHere\(\{ opens: !!onEditChain, caps, elsewhere: chainNow\.elsewhere \|\| chainNow\.known \}\)/)
    /* Never over Stage view, which has its own scene buttons. */
    assert.match(stage, /const sceneHolds = sceneHoldHere\(\{ on: playHolds && !stageView, hasScenes: scenes\.hasScenes, rename: renameHere \}\)/)
    /* And not while the preset's own button is shut (the link down): a shut button takes no hold, so no hint says it has one. */
    assert.match(stage, /const presetHolds = presetHoldHere\(\{ on: playHolds && !stageView && !!onOpenPresets, device, preset \}\)/)
    /* `opens` is App's editOpens, which Play knows by the CHAIN heading having somewhere to go. */
    assert.match(flat(read('mobile/App.js')), /onEditChain=\{ editOpens \? \(\) => \{ askChainEditor\(\) setScreen\('edit'\) \} : null \}/)

    /* A held scene opens its menu and nothing else: no scene is switched from the hold. */
    assert.match(stage, /const holdScene = \(i\) => \{ logDebug\('play', `scene \$\{i \+ 1\} held`, 'its menu opened; the scene was not switched'\) setHeldScene\(i\) \}/)
    assert.match(stage, /const holdPreset = \(\) => setPresetHeld\(true\)/)
    const tile = stage.slice(stage.indexOf('caption={String(i + 1)}'), stage.indexOf('/>', stage.indexOf('caption={String(i + 1)}')))
    assert.match(tile, /onPress=\{\(\) => writeScene\(i\)\} onLongPress=\{sceneHolds \? \(\) => holdScene\(i\) : undefined\}/, 'the scene tile’s hold is not the gated menu, or is not beside its tap')
    assert.equal((tile.match(/onLongPress/g) || []).length, 1)
    /* The preset's name, in both of Play's own layouts: the tap still opens All presets, the hold the menu. */
    const holds = stage.match(/disabled=\{!onOpenPresets\} onPress=\{onOpenPresets\} onLongPress=\{presetHolds \? holdPreset : undefined\} accessibilityHint=\{presetHolds \? PRESET_HOLD\.hint : undefined\}/g) || []
    assert.equal(holds.length, 2, 'the preset’s name is not held the same way upright and on its side')
    /* Those are the only new holds on Play: the pedals', the looper's and Tap's were there. */
    assert.equal((stage.match(/onLongPress=/g) || []).length, 6)
    /*
     * And the same hold on the preset where it is up in the app's top bar (a
     * phone on its side): Play leaves its opener in lib/playHead only while
     * the row is up there and the hold is offered, takes it back otherwise,
     * and the bar's button has no hold at all without one.
     */
    assert.ok(raw.includes("import { sayPlayHead, setPlayHeadHold } from '../lib/playHead'\n"))
    assert.match(stage, /useEffect\(\(\) => \{ setPlayHeadHold\(headOver && presetHolds \? holdPreset : null\) return \(\) => setPlayHeadHold\(null\) \}, \[headOver, presetHolds\]\)/)
    const bar = flat(read('mobile/src/components/PlayHead.js'))
    assert.match(bar, /const hold = usePlayHeadHold\(\) const head = usePlayHead\(\) if \(!head\) return null/)
    assert.match(bar, /disabled=\{!onOpenPresets\} onPress=\{onOpenPresets\} onLongPress=\{hold \|\| undefined\} accessibilityHint=\{hold \? PRESET_HOLD\.hint : undefined\}/)
    assert.equal((bar.match(/onLongPress=/g) || []).length, 1, 'Setlists in the bar took a hold')
    const store = flat(read('mobile/src/lib/playHead.js'))
    assert.match(store, /export function setPlayHeadHold\(next\) \{ const fn = typeof next === 'function' \? next : null if \(fn === hold\) return hold = fn for \(const hear of held\) hear\(\) \}/)
    assert.match(store, /export const usePlayHeadHold = \(\) => useSyncExternalStore\(listenHold, holdNow, holdNow\)/)
    /* The opener is left by Play and by nothing else. */
    const leavers = phoneFiles().filter((f) => /\bsetPlayHeadHold\(/.test(code(read(`mobile/src/${f}`))))
    assert.deepEqual(leavers, ['lib/playHead.js', 'screens/Stage.js'])

    /* Closed, not only hidden: on any other preset, and when a hold stops being offered. */
    assert.match(stage, /useEffect\(\(\) => \{ setHeldScene\(null\) setPresetHeld\(false\) \}, \[chainNow\.number\]\)/)
    assert.match(stage, /useEffect\(\(\) => \{ if \(!sceneHolds\) setHeldScene\(null\) \}, \[sceneHolds\]\)/)
    assert.match(stage, /useEffect\(\(\) => \{ if \(!presetHolds\) setPresetHeld\(false\) \}, \[presetHolds\]\)/)

    /* Drawn on Play's own frame, after the scrolling page and beside the hold pop-up, never inside the page. */
    assert.match(
      stage,
      /held=\{picking\} \/> (?:\{ \} )?<SceneHold index=\{heldSceneNow\(\{ here: sceneHolds, held: heldScene, count: scenes\.count \}\)\} onClose=\{\(\) => setHeldScene\(null\)\} \/> <PresetHold open=\{presetHolds && presetHeld\} rename=\{renameHere\} onClose=\{\(\) => setPresetHeld\(false\)\} \/>/
    )
    assert.ok(raw.indexOf('<SceneHold') > raw.lastIndexOf('</ScrollView>'), 'a held menu is inside Play’s scrolling page')
    /* No name is written from Play's own file, and nothing in it words a button of the menus (test/both-ends reads Play's labels). */
    assert.ok(!/setPresetName|setSceneName/.test(raw))
  })

  test('play holds: a held scene’s menu renames, steps the level and copies by what Edit already does, and switches nothing itself', () => {
    const raw = read('mobile/src/components/SceneHold.js')
    const sheet = flat(raw)
    assert.match(sheet, /export default function SceneHold\(\{ index, onClose \}\)/)
    /* The scene's own rename: Edit's two calls, and an answer that says no is not believed. */
    /* And a name the unit took for ONE preset is never noted on the next: what is loaded is taken before the name goes and asked again when the answer is in. */
    assert.match(
      sheet,
      /const rename = async \(wanted\) => \{ const at = holdKeyHere\(\) const res = await setSceneName\(i, wanted\) if \(res && res\.ok === false\) throw new Error\(res\.error \|\| SCENE_HOLD\.renameFailed\) if \(holdKeyHere\(\) !== at\) \{ logDebug\('play', `scene \$\{i \+ 1\}’s new name`, 'not noted: the preset changed while it was sent'\) return \} noteSceneName\(i, wanted\) setRenamed\(SCENE_HOLD\.renamed\(i, wanted\)\) \}/
    )
    /* Whatever one opening left behind (a name box up, a line said, a copy counted as going) is not the next one's. */
    assert.match(sheet, /useEffect\(\(\) => \{ setTyping\(false\) setRenamed\(null\) setCopying\(false\) \}, \[open, index\]\)/)
    assert.match(sheet, /<RenameBox open=\{open && typing\} heading=\{SCENE_HOLD\.box\(i\)\} value=\{name\} onSave=\{rename\} onClose=\{\(\) => setTyping\(false\)\} \/>/)
    /* The level: the Output block the volume moves, read and written by the calls Edit's Output block uses, one press at a time. */
    assert.match(sheet, /const levelsOpen = useOutputAndSceneLevels\(\) const eid = idOf\(volumeOutput\(allBlocks, levelsOpen\)\) const hasOutput = levelsOpen === true && Number\.isInteger\(eid\)/)
    /* WHAT IS LOADED IS READ FROM THE RIG'S STORE WHEN IT IS ASKED, never from this menu's own draw, which is a frame behind at exactly the moment the guards are for (a second read, 12 December 2026). */
    assert.ok(!/where\.current|\bholdKey\(/.test(code(raw)), 'a held scene’s menu keeps its own copy of what is loaded again')
    /* The scene last held is kept while the menu slides away, and only a scene that IS held is taken. */
    assert.match(sheet, /const last = useRef\(0\) if \(open\) last\.current = index const i = last\.current/)
    assert.match(
      sheet,
      /steps\.current = sceneLevelHold\(\{ read: \(id\) => blockParams\(id\), write: \(id, paramId, value, param, opts\) => setParamConfirmed\(id, paramId, value, param, opts\), where: holdKeyHere, edited: noteEdited, tell: setLevel, log: \(what, how\) => logDebug\('play', what, how\) \}\)/
    )
    assert.match(sheet, /useEffect\(\(\) => \{ if \(!open \|\| !hasOutput\) \{ steps\.current\.close\(\) return undefined \} steps\.current\.open\(index, eid\) return undefined \}, \[open, index, eid, hasOutput, reloads\]\)/)
    assert.match(sheet, /const levelRow = hasOutput && level\?\.status === 'ready' && level\.index === i/)
    assert.match(sheet, /disabled=\{level\.busy\} accessibilityLabel=\{SCENE_HOLD\.down\(i\)\} onPress=\{\(\) => steps\.current\.press\(-1\)\}/)
    assert.match(sheet, /disabled=\{level\.busy\} accessibilityLabel=\{SCENE_HOLD\.up\(i\)\} onPress=\{\(\) => steps\.current\.press\(1\)\}/)
    /* A scene that is not playing says the change is not heard yet; an AM4 says where its scene levels are, and never in the demo, which has no speaker for one. */
    assert.match(sheet, /\{i === playing \? null : <Note>\{SCENE_HOLD\.notPlaying\}<\/Note>\}/)
    assert.match(sheet, /: !hasOutput && isAm4\(slug\) && !isDemo\(\) \? \( <Note>\{SCENE_HOLD\.am4\}<\/Note> \) : null\}/)
    /* The copy: Edit's own, onto this scene. */
    /* The copy: Edit's own, onto this scene, held to the edit buffer it was asked on. */
    assert.match(sheet, /\{count > 1 \? <SceneCopy count=\{count\} onto=\{i\} onBusy=\{setCopying\} where=\{holdKeyHere\} \/> : null\}/)
    /* Save beside the title, and a save that lands goes back to Play unless something is still going. */
    assert.match(sheet, /const keep = useHoldSave\(\{ open, busy: \(\) => typing \|\| copying \|\| level\?\.busy === true \|\| sheetsUp\(\) > 1, onClose, what: 'a held scene’s menu' \}\)/)
    /* Not closed by hand under a copy that is going; Play's own closing (another preset) does not go through here. */
    assert.match(sheet, /const close = \(\) => \{ if \(copying\) return onClose\(\) \}/)
    assert.match(sheet, /<Sheet open=\{open\} onClose=\{close\} title=\{sceneTitle\(i, name\)\} note=\{i === playing \? SCENE_HOLD\.playing : undefined\} beside=\{keep\.button\} head=\{keep\.notes\}>/)
    /* What a press said, in the level's own words: each kind its own sentence, the unit's number never said as the one asked for. */
    assert.match(
      sheet,
      /if \(said\.kind === 'moved'\) return SCENE_HOLD\.moved if \(said\.kind === 'unsent'\) return SCENE_HOLD\.unsent\(i\) if \(said\.kind === 'unverified'\) return SCENE_HOLD\.unverified\(i\) if \(said\.kind === 'missed'\) return SCENE_HOLD\.missed\(i, volumeLabel\(said\.asked, level\.param\), said\.holds === null \? null : volumeLabel\(said\.holds, level\.param\)\) return said\.text \|\| null/
    )
    assert.match(sheet, /\{levelSaid \? <Note tone="warn">\{levelSaid\}<\/Note> : null\}/)
    /* A level that could not be read says so, with a way to ask again; the reading line only where there is an Output to read. */
    assert.match(sheet, /\) : hasOutput && level\?\.status === 'reading' \? \( <Note>\{SCENE_HOLD\.reading\}<\/Note> \) : hasOutput && level\?\.status === 'failed' \? \( <> <Note tone="warn">\{SCENE_HOLD\.unread\}<\/Note> <Press label=\{SCENE_HOLD\.again\} height=\{44\} onPress=\{\(\) => steps\.current\.open\(i, eid\)\} \/> <\/> \)/)
    assert.match(sheet, /useEffect\(\(\) => \(\) => steps\.current\.close\(\), \[\]\)/)
    /* It switches no scene and loads no preset itself, and reaches the AM4's own levels by no road. */
    const used = code(raw)
    assert.ok(!/\bwriteScene\b|\bloadPreset\b|\bsetParam\(|useAm4Volume|AM4_OUTPUT|volumeTarget/.test(used), 'a held scene’s menu reaches further than it was built to')
  })

  test('play holds: the held preset’s menu renames, stars, adds to a setlist and colours by what All presets and Edit already do', () => {
    const raw = read('mobile/src/components/PresetHold.js')
    const sheet = flat(raw)
    assert.match(sheet, /export default function PresetHold\(\{ open, rename = false, onClose \}\)/)
    /* The rig notes a preset's name on whichever preset it is on WHEN IT IS TOLD: so what is loaded is taken before the name goes, and a name whose answer comes after a footswitch is not noted at all. */
    assert.ok(!/where\.current|\bholdKey\(/.test(code(raw)), 'the held preset’s menu keeps its own copy of what is loaded again')
    assert.match(
      sheet,
      /const renameIt = async \(wanted\) => \{ const at = holdKeyHere\(\) const res = await setPresetName\(wanted\) if \(res && res\.ok === false\) throw new Error\(res\.error \|\| PRESET_HOLD\.renameFailed\) if \(holdKeyHere\(\) !== at\) \{ logDebug\('play', 'the preset’s new name', 'not noted: the preset changed while it was sent'\) return \} notePresetName\(wanted\) setRenamed\(PRESET_HOLD\.renamed\(wanted\)\) \}/
    )
    assert.match(flat(read('mobile/src/lib/rig.js')), /export function notePresetName\(name\) \{[^}]*state\.preset/, 'the rig no longer notes a name on the preset it is on: the guard above may be more than is needed')
    /* Whatever one opening left behind is not the next one's. */
    assert.match(sheet, /useEffect\(\(\) => \{ setSaid\(null\) setRenamed\(null\) setTyping\(false\) setMade\(false\) \}, \[open\]\)/)
    /* Rename only where Edit would offer it. */
    assert.match(sheet, /\{rename \? <Press label=\{PRESET_HOLD\.rename\} sub=\{presetLabel\(preset\)\} onPress=\{\(\) => setTyping\(true\)\} \/> : null\}/)
    assert.match(sheet, /<RenameBox open=\{open && rename && typing\} heading=\{PRESET_HOLD\.box\} value=\{preset\?\.name \|\| ''\} onSave=\{renameIt\} onClose=\{\(\) => setTyping\(false\)\} \/>/)
    /* The star's own call, and a star that did not save is said. */
    assert.match(sheet, /const star = \(\) => \{ if \(!device \|\| n === null\) return const after = toggleFavourite\(device, n\) const now = Array\.isArray\(after\) && after\.includes\(n\) setSaid\(now === !starred \? null : \{ text: PRESET_HOLD\.starFailed, bad: true \}\) \}/)
    /* The setlists: All presets' own two calls, and "Added to …" only of a save that reads back. */
    assert.match(sheet, /const list = listsFor\(device\)\.find\(\(l\) => l\.id === choice\.id\) const after = list \? updateList\(device, list\.id, \{ presets: addTo\(list\.presets, n\) \}\) : null const ok = Boolean\(list\) && landedIn\(after, list\.id, n\)/)
    assert.match(sheet, /const list = createList\(device\) const after = list \? updateList\(device, list\.id, \{ presets: addTo\(list\.presets, n\) \}\) : null const ok = Boolean\(list\) && landedIn\(after, list\.id, n\)/)
    assert.equal((sheet.match(/setSaid\(ok \? \{ text: addedSays\(list\?\.name\), bad: false \} : \{ text: ADD_WORDS\.failed, bad: true \}\)/g) || []).length, 2)
    /* A setlist the preset is already in is not added to again, and says so in its row. */
    assert.match(sheet, /const addHere = \(choice\) => \{ if \(!device \|\| n === null \|\| choice\.has\) return/)
    assert.match(sheet, /<Press key=\{c\.id\} label=\{c\.name\} sub=\{c\.sub\} disabled=\{c\.has\} onPress=\{\(\) => addHere\(c\)\}/)
    /* New setlist makes ONE in an opening: a second tap would only make another, so the row goes once one is made. */
    assert.match(sheet, /const addToNew = \(\) => \{ if \(!device \|\| n === null \|\| made\) return const list = createList\(device\)/)
    assert.match(sheet, /if \(list\) setMade\(true\)/)
    assert.match(sheet, /\{made \? null : <Press label=\{ADD_WORDS\.fresh\} sub=\{ADD_WORDS\.freshSub\} onPress=\{addToNew\} \/>\}/)
    /* What a star or a setlist did is said in the menu; a rename under its own row. */
    assert.match(sheet, /\{said \? <Note tone=\{said\.bad \? 'fault' : undefined\}>\{said\.text\}<\/Note> : null\}/)
    assert.match(sheet, /\{rename && renamed \? <Note>\{renamed\}<\/Note> : null\}/)
    assert.match(sheet, /label=\{starred \? PRESET_HOLD\.starred : PRESET_HOLD\.star\} sub=\{starred \? PRESET_HOLD\.starredSub : PRESET_HOLD\.starSub\} tone="signal" on=\{starred\} onPress=\{star\}/)
    assert.match(sheet, /\{target \? <Press label=\{ADD_WORDS\.colour\} onPress=\{toColour\} \/> : null\}/)
    assert.match(sheet, /useEffect\(\(\) => \(\) => clearTimeout\(colourTimer\.current\), \[\]\)/)
    /* Starred has its own button, so the setlist rows are the setlists alone. */
    assert.match(sheet, /addChoices\(\{ lists: listsFor\(device\), source: sourceFor\(device\), favourites, slot: n \}\)\.filter\(\(c\) => c\.kind === 'list'\)/)
    /* The colour sheet opens once this one is away, and is drawn beside it, never inside it. */
    assert.match(sheet, /const toColour = \(\) => \{ onClose\(\) if \(!target\) return clearTimeout\(colourTimer\.current\) colourTimer\.current = setTimeout\(\(\) => setPainting\(target\), COLOUR_AFTER_MS\) \}/)
    assert.ok(sheet.indexOf('<ColourSheet target={painting}') > sheet.indexOf('</Sheet>'), 'the colour sheet is inside the menu')
    /* Restore preset is Edit's own button, asked only while the menu is up. */
    assert.match(sheet, /\{open \? <RestorePreset \/> : null\}/)
    assert.match(sheet, /const keep = useHoldSave\(\{ open, busy: \(\) => typing \|\| sheetsUp\(\) > 1, onClose, what: 'the held preset’s menu' \}\)/)
    assert.match(sheet, /<Sheet open=\{open\} onClose=\{onClose\} title=\{words\} beside=\{keep\.button\} head=\{keep\.notes\}>/)
    /* It loads no preset and switches no scene. */
    assert.ok(!/\bloadPreset\b|\bwriteScene\b|\bsetSource\b/.test(code(raw)))

    /* The lists it reads are the lists as they are now: the stars and setlists redraw it. */
    assert.match(sheet, /useStored\(\)/)
  })

  test('play holds: a name is typed in a box up high, which writes nothing itself and keeps what was typed', () => {
    const raw = read('mobile/src/components/RenameBox.js')
    const box = flat(raw)
    assert.match(box, /export default function RenameBox\(\{ open, heading, value = '', onSave, onClose \}\)/)
    /*
     * Started from the name only as it opens (a name read again under it does
     * not wipe the typing), and IN THE SAME DRAW, so the field is drawn with
     * the name already in it. An effect afterwards drew the field with what
     * was typed and cancelled last time, focused it, and then swapped the
     * name in under the cursor.
     */
    assert.match(
      box,
      /const \[turn, setTurn\] = useState\(0\) const \[wasOpen, setWasOpen\] = useState\(false\) if \(!!open !== wasOpen\) \{ setWasOpen\(!!open\) if \(open\) \{ setTurn\(turn \+ 1\) setField\(openedOn\(value, Date\.now\(\)\)\) setBusy\(false\) setError\(null\) \} \}/
    )
    assert.ok(!/\buseEffect\b/.test(code(raw)), 'the name is put into the field by an effect again, after the field has been drawn')
    assert.match(box, /const openedOn = \(value, now\) => \{ const text = String\(value \|\| ''\) return \{ typed: text, from: text, held: true, seen: false, at: now \} \}/)
    /* A new field at each opening, the whole name selected in it and held until the player takes over (Edit's number box's rule). */
    assert.match(
      box,
      /<TextInput key=\{turn\} ref=\{box\} autoFocus selectTextOnFocus value=\{field\.typed\} selection=\{fieldSelection\(field\)\} onSelectionChange=\{\(e\) => \{ const at = e\?\.nativeEvent\?\.selection setField\(\(f\) => fieldSelectionMoved\(f, at, Date\.now\(\)\)\) \}\} onChangeText=\{\(t\) => \{ setField\(\(f\) => fieldTyped\(f, t\)\) setError\(null\) \}\}/
    )
    assert.ok(raw.includes("import { fieldSelection, fieldSelectionMoved, fieldTyped } from '../lib/value-field'\n"))
    /* The same name closes it and sends nothing; an empty one says so; a failure stays in the box with the typing. And an answer that comes back to a box closed under it (and maybe open again on another name) touches nothing. */
    /*
     * GONE IS SAID BY A CLEANUP TOO. The box is drawn inside the menu's sheet,
     * and a sheet that closes takes its children away without drawing them
     * shut first, so "-1 while shut" was never written for a box Play closed
     * under a rename, and its late answer closed the box opened since (a
     * second read, 12 December 2026). The one effect in the file is that
     * cleanup.
     */
    assert.match(box, /const opening = useRef\(0\) opening\.current = open \? turn : -1 useLayoutEffect\( \(\) => \(\) => \{ opening\.current = -1 \}, \[\] \)/)
    assert.equal((code(raw).match(/useLayoutEffect\(/g) || []).length, 1)
    /* What a typed name does is lib/playHolds nameCommitted (run below), handed this opening. */
    assert.match(box, /const commit = \(\) => \{ if \(busy\) return undefined return nameCommitted\(\{ typed: field\.typed, was: value, opening: \(\) => opening\.current, onSave, onClose, setBusy, setError \}\) \}/)
    assert.match(box, /maxLength=\{NAME_MOST\}/)
    assert.match(box, /returnKeyType="done" onSubmitEditing=\{commit\}/)
    assert.match(box, /\{error \? <Note tone="fault">\{error\}<\/Note> : null\}/)
    /* While a rename is on its way nothing closes the box: not the dim, not Cancel, not Android's back button. Closed under it, a failure would be said where nobody can see. */
    assert.match(box, /<Pressable accessible=\{false\} onPress=\{busy \? undefined : onClose\} style=\{\{ flex: 1 \}\}>/)
    assert.match(box, /<Press grow label=\{RENAME_BOX\.cancel\} disabled=\{busy\} onPress=\{onClose\} \/>/)
    assert.match(box, /<Press grow label=\{busy \? RENAME_BOX\.going : RENAME_BOX\.go\} tone="signal" on disabled=\{busy\} onPress=\{commit\} \/>/)
    assert.match(box, /const back = \(\) => \{ if \(!busy\) onClose\(\) \}/)
    /* Android asks for the keyboard again once the pop-up is shown, and only Android. */
    assert.match(box, /const shown = \(\) => \{ if \(Platform\.OS === 'android'\) box\.current\?\.focus\(\) \}/)
    /* Up high, out of the keyboard's reach, and turning every way the app may. */
    assert.match(box, /paddingTop: Math\.max\(space\.xxl, height \* 0\.1\)/)
    assert.match(box, /<Modal visible=\{!!open\} transparent animationType="fade" onRequestClose=\{back\} onShow=\{shown\} statusBarTranslucent supportedOrientations=\{ANY_WAY_UP\}>/)
    /* It reaches no unit: the menu that opened it does the writing. */
    assert.ok(!/lib\/device|lib\/rig|setSceneName|setPresetName/.test(code(raw)))
  })

  test('play holds: the names are written from three places and no more, and Edit’s copy and rename are as they were', () => {
    /* A call, not the definition, a mock's method or a route: `setSceneName(` with nothing before it. */
    const callers = phoneFiles().filter((f) => /(?<![.\w])set(?:Scene|Preset)Name\(/.test(code(read(`mobile/src/${f}`)).replace(/export const set(?:Scene|Preset)Name = /g, '')))
    /* And Quick build, which names a preset with no name after its number (20 December 2026). */
    assert.deepEqual(callers, ['components/PresetHold.js', 'components/QuickBuild.js', 'components/RenamePreset.js', 'components/SceneHold.js'], 'a name is written from somewhere new')
    assert.ok(/(?<![.\w])setSceneName\(/.test(code(read('mobile/src/components/SceneHold.js'))) && !/(?<![.\w])setPresetName\(/.test(code(read('mobile/src/components/SceneHold.js'))))
    assert.ok(/(?<![.\w])setPresetName\(/.test(code(read('mobile/src/components/PresetHold.js'))) && !/(?<![.\w])setSceneName\(/.test(code(read('mobile/src/components/PresetHold.js'))))

    /* Copy a scene: with no `onto`, Edit's, exactly as it was; with one, the same run with the target fixed and one more sentence. */
    const copy = flat(read('mobile/src/components/SceneCopy.js'))
    assert.match(copy, /export default function SceneCopy\(\{ count = 8, onto = null, onBusy = null, where = null \}\)/)
    assert.match(flat(read('mobile/src/components/RenamePreset.js')), /\{shape\.hasScenes \? <SceneCopy count=\{shape\.count\} \/> : null\}/, 'Edit’s Copy a scene was handed a target')
    assert.match(copy, /const run = async \(to, source = picked\) => \{ if \(vp4Here\(\)\) \{/)
    assert.match(copy, /const res = await copyScene\(\{ from: source, to, wire: \{ setScene: orStop\(writeScene\), sceneState, setBypass: orStop\(writeBlockBypass\), setChannel: orStop\(writeChannel\) \} \}\)/)
    assert.match(copy, /`Every block in scene \$\{to \+ 1\} takes scene \$\{source \+ 1\}’s on\/off and channel\. Its name stays\.\$\{more \? ` \$\{more\}` : ''\}`/)
    /* Edit's confirm runs Edit's copy; a held menu's (one handed `where`) runs the copy held to what was loaded when the question was put. */
    assert.match(copy, /const asked = typeof where === 'function' \? \{ at: where\(\), number: getState\(\)\.preset\?\.number \} : null Alert\.alert\(/)
    assert.match(copy, /\{ text: 'Copy it', onPress: \(\) => \(asked \? runHeld\(to, source, asked\) : run\(to, source\)\) \}/)
    /*
     * THE HELD MENU'S COPY, WHOLE, from its first line to its last: a VP4 is
     * sent nothing; the copy is lib/sceneCopyHeld's (run below) over Edit's
     * own wire; the scenes are read again unless a preset change stopped it
     * or it never began; what is said is lib/playHolds heldCopySaid (run
     * above); and "Copying…" comes down however it ends. (A second read's
     * mutants lived here: this was pinned a line at a time.)
     */
    const from = copy.indexOf('const runHeld = async (to, source, asked) => {')
    const upTo = copy.indexOf('const run = async (to, source = picked) => {')
    assert.ok(from > 0 && upTo > from)
    const runHeld = copy.slice(from, upTo).trim()
    const logLine =
      "log( !res.started ? `nothing sent: ${res.why === 'gone' ? 'the menu had closed' : res.why === 'moved' ? 'the preset changed after it was asked' : res.why === 'other' ? 'the unit is on another preset' : 'the unit did not say which preset it is on'}` : res.ok ? `copied, ${res.changed} change${res.changed === 1 ? '' : 's'}` : `stopped after ${res.changed} change${res.changed === 1 ? '' : 's'}: ${res.error}` )"
    assert.equal(
      runHeld,
      [
        'const runHeld = async (to, source, asked) => {',
        "const log = (how) => logDebug('play', `copy scene ${source + 1} onto scene ${to + 1}, from a held scene’s menu`, how)",
        'if (vp4Here()) { setSaid({ bad: true, text: VP4_CANT_YET }) return }',
        'setWorking(true) setSaid(null)',
        'try {',
        'const res = await heldSceneCopy({ from: source, to, at: asked.at, where, alive: () => alive.current, unitOn: () => unitOnPreset(asked.number), wire: { setScene: orStop(writeScene), sceneState, setBypass: orStop(writeBlockBypass), setChannel: orStop(writeChannel) }, says: { moved: SCENE_HOLD.copyMoved, quiet: SCENE_HOLD.copyWentQuiet, gone: SCENE_HOLD.copyMenuGone } })',
        "if (res.started && res.stopped !== 'moved') await refreshSceneState()",
        logLine,
        'setSaid(heldCopySaid(res, { source, to, on: getState().sceneIndex, unsaved: unsavedHere() }))',
        '} catch (err) {',
        'log(`failed: ${err?.message || err}`) setSaid({ bad: true, text: err?.message || String(err) })',
        '} finally { setWorking(false) } }'
      ].join(' ')
    )
    assert.match(copy, /const alive = useRef\(true\) useEffect\( \(\) => \(\) => \{ alive\.current = false \}, \[\] \)/)
    /* And as the component goes away, whoever asked is told no copy is going: a menu left believing one is cannot be closed by hand. */
    assert.match(copy, /useEffect\(\(\) => \(\) => heard\.current\?\.\(false\), \[\]\)/)
    /* What is loaded, and whether it counts as changed, are read from the rig's store at the moment they are asked. */
    const hereLib = flat(read('mobile/src/lib/playHoldsHere.js'))
    assert.match(hereLib, /export const holdKeyHere = \(\) => \{ const s = getState\(\) return holdKey\(\{ slug: s\.deviceSlug, number: s\.preset\?\.number, reloads: s\.bufferRev \}\) \}/)
    assert.match(hereLib, /export const unsavedHere = \(\) => \{ const s = getState\(\) return !!s\.unsaved && Number\.isInteger\(s\.preset\?\.number\) && s\.unsaved\.number === s\.preset\.number \}/)
    /* Only a held menu hands `where`: Edit's Copy a scene is handed nothing, and runs as it always did. */
    const handers = phoneFiles().filter((f) => /<SceneCopy[^>]*\bwhere=/.test(flat(read(`mobile/src/${f}`))))
    assert.deepEqual(handers, ['components/SceneHold.js'])
    assert.match(copy, /if \(Number\.isInteger\(onto\)\) \{ return \(/)
    assert.match(copy, /i === onto \? null : <Press key=\{i\} label=\{label\(i\)\} height=\{44\} disabled=\{working\} onPress=\{\(\) => ask\(onto, i, SCENE_HOLD\.copySwitches\(i, onto\)\)\} \/>/)
    /* And the held menu's branch says its heading, that a copy is going, and what became of it. */
    const ontoBranch = copy.slice(copy.indexOf('if (Number.isInteger(onto)) {'), copy.indexOf('COPY A SCENE'))
    assert.match(ontoBranch, /\{SCENE_HOLD\.copy\.toUpperCase\(\)\}/)
    assert.match(ontoBranch, /\{working \? <Note>Copying…<\/Note> : null\} \{said \? <Note tone=\{said\.bad \? 'warn' : undefined\}>\{said\.text\}<\/Note> : null\}/)
    /* Edit's two rows still pick from, then onto, with the confirm as it was. */
    assert.match(copy, /on=\{i === picked\} disabled=\{working\} onPress=\{\(\) => setFrom\(i\)\}/)
    assert.match(copy, /i === picked \? null : <Press key=\{i\} label=\{label\(i\)\} height=\{44\} disabled=\{working\} onPress=\{\(\) => ask\(i\)\} \/>/)
    /* Whoever asked hears whether a copy is going, through a ref, so a new function each draw says nothing twice. */
    assert.match(copy, /const heard = useRef\(onBusy\) heard\.current = onBusy useEffect\(\(\) => \{ heard\.current\?\.\(working\) \}, \[working\]\)/)
  })

  test('play holds: what a typed name does, and an answer to a box that has gone touches nothing', async () => {
    /* lib/playHolds nameCommitted, which is all the box's Rename button does (components/RenameBox `commit`). */
    const mk = (typed = 'Lead', was = 'Rhythm') => {
      const b = { opening: 1, calls: [], saved: [], fails: null, during: null }
      b.args = {
        typed,
        was,
        opening: () => b.opening,
        onSave: async (name) => {
          b.saved.push(name)
          b.during?.()
          if (b.fails) throw new Error(b.fails)
        },
        onClose: () => b.calls.push('close'),
        setBusy: (v) => b.calls.push(`busy ${v}`),
        setError: (e) => b.calls.push(`error ${e}`)
      }
      return b
    }
    /* A new name: sent once, as the unit will hold it, and the box closed when it lands. */
    let b = mk(' Bob’s  Clean ')
    assert.equal(await h.nameCommitted(b.args), 'sent')
    assert.deepEqual(b.saved, ["Bob's  Clean"])
    assert.deepEqual(b.calls, ['busy true', 'error null', 'close', 'busy false'])
    /* The name it already has: the box closes and nothing is sent. */
    b = mk(' Rhythm ')
    assert.equal(await h.nameCommitted(b.args), 'same')
    assert.deepEqual([b.saved, b.calls], [[], ['close']])
    /* Nothing typed, and nothing a unit keeps: each its own sentence, nothing sent, the box left open. */
    b = mk('   ')
    assert.equal(await h.nameCommitted(b.args), 'empty')
    assert.deepEqual([b.saved, b.calls], [[], [`error ${h.RENAME_BOX.empty}`]])
    b = mk('\u{1F3B8}\u{1F3B8}')
    assert.equal(await h.nameCommitted(b.args), 'empty')
    assert.deepEqual([b.saved, b.calls], [[], [`error ${h.RENAME_BOX.dropped}`]])
    /* A name the unit did not take: said in the box, which stays open with the typing. */
    b = mk()
    b.fails = 'The unit didn’t take that name. Try again.'
    assert.equal(await h.nameCommitted(b.args), 'failed')
    assert.deepEqual(b.calls, ['busy true', 'error null', 'error The unit didn’t take that name. Try again.', 'busy false'])
    /*
     * THE BOX WENT WHILE THE NAME WAS ON ITS WAY (Play closed the menu: -1),
     * or went and was opened again on another name (another opening). The
     * answer touches nothing: not the busy mark, not an error, and above all
     * not "close", which is one switch for whichever box is up.
     */
    for (const now of [-1, 2]) {
      b = mk()
      b.during = () => {
        b.opening = now
      }
      assert.equal(await h.nameCommitted(b.args), 'late', String(now))
      assert.deepEqual(b.calls, ['busy true', 'error null'], `a late answer touched the box that is up now (${now})`)
      b = mk()
      b.fails = 'The unit didn’t take that name. Try again.'
      b.during = () => {
        b.opening = now
      }
      assert.equal(await h.nameCommitted(b.args), 'failed')
      assert.deepEqual(b.calls, ['busy true', 'error null'], `a late failure was said in the box that is up now (${now})`)
    }
  })

  test('play holds: a copy confirmed from a held menu sends nothing on another preset, and stops if the preset changes under it', async () => {
    /*
     * The confirm is the phone's own alert, and it outlives the menu: a
     * footswitch to the next song closes the menu and leaves "Copy it" on the
     * screen. The plain copy then ran on the NEW preset, with nothing on
     * screen (an independent read, 12 December 2026). lib/sceneCopyHeld, run
     * whole against a stand-in unit.
     *
     * `on` is what the unit answers to "which preset are you on?": one answer
     * for every asking, or a function of which asking it is (1, 2, 3 …).
     * Channels are letters, as a unit's status read gives them: with numbers
     * the copy never writes a channel, and a guard on that write was never
     * run (a second read's finding).
     */
    const says = { moved: h.SCENE_HOLD.copyMoved, quiet: h.SCENE_HOLD.copyWentQuiet, gone: h.SCENE_HOLD.copyMenuGone }
    const bench = ({ on = 'same', states = null, words = says } = {}) => {
      const b = { at: 'fm3:12:0', alive: true, sent: [], asked: 0, scene: 0 }
      /* Scene 1: drive on, on channel B; delay off. Scene 3: both off, on channel A. So the copy has a channel and a switch to write, in that order. */
      const perScene = states || {
        0: [{ effectId: 10, bypassed: false, channel: 'B' }, { effectId: 11, bypassed: true, channel: 'A' }],
        2: [{ effectId: 10, bypassed: true, channel: 'A' }, { effectId: 11, bypassed: true, channel: 'A' }]
      }
      b.wire = {
        setScene: async (i) => {
          b.sent.push(`scene ${i + 1}`)
          b.scene = i
          b.afterScene?.(i)
          return true
        },
        sceneState: async () => perScene[b.scene],
        setBypass: async (eid, off) => {
          b.sent.push(`block ${eid} ${off ? 'off' : 'on'}`)
          return true
        },
        setChannel: async (eid, ch) => {
          b.sent.push(`block ${eid} channel ${ch}`)
          b.afterChannel?.()
          return true
        }
      }
      b.run = () =>
        heldSceneCopy({
          from: 0,
          to: 2,
          at: 'fm3:12:0',
          where: () => b.at,
          alive: () => b.alive,
          unitOn: async () => {
            b.asked += 1
            b.whileAsked?.(b.asked)
            const answer = typeof on === 'function' ? on(b.asked) : on
            if (answer instanceof Error) throw answer
            return answer
          },
          wire: b.wire,
          ...(words ? { says: words } : {})
        })
      return b
    }
    const ALL = ['scene 1', 'scene 3', 'block 10 channel B', 'block 10 on']

    /* The plain case: the copy is Edit's own, in Edit's order, and THE UNIT IS ASKED BEFORE EVERY WRITE (the answer given before the first write stands for it). */
    let b = bench()
    let res = await b.run()
    assert.deepEqual(b.sent, ALL)
    assert.equal(b.asked, ALL.length, 'the unit was not asked which preset it is on before each write')
    assert.deepEqual({ ok: res.ok, started: res.started, stopped: res.stopped, moved: res.moved, changed: res.changed }, { ok: true, started: true, stopped: null, moved: false, changed: 1 })

    /* THE FIRST FINDING: the preset on screen changed between the question and the tap on Copy it. Nothing is sent, and the unit is not even asked. */
    b = bench()
    b.at = 'fm3:13:0'
    res = await b.run()
    assert.deepEqual(b.sent, [], 'a copy confirmed after a footswitch ran on the next preset')
    assert.deepEqual({ started: res.started, why: res.why, asked: b.asked }, { started: false, why: 'moved', asked: 0 })
    /* The same preset loaded again is another edit buffer too. */
    b = bench()
    b.at = 'fm3:12:1'
    res = await b.run()
    assert.deepEqual([b.sent, res.why], [[], 'moved'])

    /* The menu that asked has gone (closed, or closed and opened again: that is another menu): nothing is sent. */
    b = bench()
    b.alive = false
    res = await b.run()
    assert.deepEqual([b.sent, res.started, res.why, b.asked], [[], false, 'gone', 0])

    /* The screen still says that preset, but THE UNIT says another (over Bluetooth a unit says nothing of its own footswitch): nothing is sent. */
    b = bench({ on: 'moved' })
    res = await b.run()
    assert.deepEqual([b.sent, res.started, res.why], [[], false, 'other'], 'a copy went to a unit that said it is on another preset')
    /* A unit that will not say, or a question that fails: nothing is sent. */
    for (const quiet of ['unknown', null, '', 'yes', new Error('The unit did not answer in time.')]) {
      b = bench({ on: quiet })
      res = await b.run()
      assert.deepEqual([b.sent, res.started, res.why], [[], false, 'quiet'], String(quiet))
    }
    /* The preset changes, or the menu goes, WHILE the unit is being asked: nothing is sent. */
    b = bench()
    b.whileAsked = () => {
      b.at = 'fm3:13:0'
    }
    res = await b.run()
    assert.deepEqual([b.sent, res.why], [[], 'moved'])
    b = bench()
    b.whileAsked = () => {
      b.alive = false
    }
    res = await b.run()
    assert.deepEqual([b.sent, res.why], [[], 'gone'])

    /* And a preset that changes ON SCREEN part-way stops the copy there: the rest is not sent into the next preset, and the copy says why. */
    b = bench()
    b.afterScene = (i) => {
      if (i === 0) b.at = 'fm3:13:0'
    }
    res = await b.run()
    assert.deepEqual(b.sent, ['scene 1'], 'the rest of a copy went into the preset the unit had moved to')
    assert.deepEqual({ ok: res.ok, started: res.started, stopped: res.stopped, moved: res.moved, error: res.error }, { ok: false, started: true, stopped: 'moved', moved: true, error: 'the preset changed, so nothing more was sent.' })
    assert.equal(b.asked, 1, 'a unit was asked about a preset the screen had already left')
    b = bench()
    b.afterScene = (i) => {
      if (i === 2) b.at = 'fm3:13:0'
    }
    res = await b.run()
    assert.deepEqual(b.sent, ['scene 1', 'scene 3'], 'a block was written in the preset the unit had moved to')
    assert.equal(res.moved, true)
    /* Between a block's channel and its switch too. */
    b = bench()
    b.afterChannel = () => {
      b.at = 'fm3:13:0'
    }
    res = await b.run()
    assert.deepEqual(b.sent, ['scene 1', 'scene 3', 'block 10 channel B'])
    assert.deepEqual([res.stopped, res.changed], ['moved', 0])

    /*
     * THE SECOND READ'S FINDING: THE SCREEN STANDS STILL AND ONLY THE UNIT
     * MOVES. Over Bluetooth a footswitch says nothing, so the number on the
     * screen is the old one for the whole of a copy; a unit asked once, before
     * the first write, took the rest of the copy into the next preset. Asked
     * before every write, it stops at the write after the footswitch,
     * whichever kind of write that is.
     */
    for (const [movesAt, sent] of [
      [2, ['scene 1']],
      [3, ['scene 1', 'scene 3']],
      [4, ['scene 1', 'scene 3', 'block 10 channel B']]
    ]) {
      b = bench({ on: (n) => (n >= movesAt ? 'moved' : 'same') })
      res = await b.run()
      assert.deepEqual(b.sent, sent, `the unit moved before write ${movesAt}, and the copy went on`)
      assert.deepEqual({ ok: res.ok, started: res.started, stopped: res.stopped, moved: res.moved, error: res.error }, { ok: false, started: true, stopped: 'moved', moved: true, error: h.SCENE_HOLD.copyMoved })
      assert.equal(b.asked, movesAt)
      assert.equal(b.at, 'fm3:12:0')
    }
    /* A unit that stops saying part-way is not written to either, and that is not called a preset change. */
    for (const quiet of ['unknown', null, new Error('The unit did not answer in time.')]) {
      b = bench({ on: (n) => (n >= 3 ? quiet : 'same') })
      res = await b.run()
      assert.deepEqual(b.sent, ['scene 1', 'scene 3'], String(quiet))
      assert.deepEqual({ ok: res.ok, stopped: res.stopped, moved: res.moved, error: res.error }, { ok: false, stopped: 'quiet', moved: false, error: 'the unit didn’t say which preset it’s on, so nothing more was sent.' })
    }
    /* The menu goes part-way (the component left the screen): nothing more is sent, and the unit is not asked for a menu that has gone. */
    b = bench()
    b.afterScene = (i) => {
      if (i === 2) b.alive = false
    }
    res = await b.run()
    assert.deepEqual(b.sent, ['scene 1', 'scene 3'])
    assert.deepEqual({ ok: res.ok, stopped: res.stopped, moved: res.moved, error: res.error, asked: b.asked }, { ok: false, stopped: 'gone', moved: false, error: 'the menu was closed, so nothing more was sent.', asked: 2 })
    /* And while the unit is being asked, part-way. */
    b = bench()
    b.whileAsked = (n) => {
      if (n === 3) b.alive = false
    }
    res = await b.run()
    assert.deepEqual([b.sent, res.stopped], [['scene 1', 'scene 3'], 'gone'])

    /* A copy that stops for its own reasons (a scene that could not be read) is not called a preset change. */
    b = bench({ states: { 0: [], 2: [] } })
    res = await b.run()
    assert.deepEqual({ ok: res.ok, started: res.started, stopped: res.stopped, moved: res.moved }, { ok: false, started: true, stopped: null, moved: false })
    assert.deepEqual(b.sent, ['scene 1'])
    /* Handed no words, it still says why it stopped. */
    b = bench({ on: (n) => (n >= 2 ? 'moved' : 'same'), words: null })
    res = await b.run()
    assert.deepEqual([b.sent, res.error], [['scene 1'], 'the preset changed'])
    /* And handed words for one reason only, the others keep their own. */
    b = bench({ on: (n) => (n >= 2 ? 'unknown' : 'same'), words: { moved: 'only this one' } })
    res = await b.run()
    assert.deepEqual([b.sent, res.stopped, res.error], [['scene 1'], 'quiet', 'the unit did not say which preset it is on'])

    /* The file reaches a unit by what it is handed and nothing else. */
    const lib = code(read('mobile/src/lib/sceneCopyHeld.js'))
    assert.deepEqual([...lib.matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['./copy-tools.js'])
  })

  test('play holds: a held menu’s Save is put away when the menu goes, and a save that lands goes back to Play', () => {
    /*
     * The two menus are drawn by Play for as long as Play is; only their
     * sheet opens and closes. So the Save's own state outlived every closing:
     * a warning nobody confirmed, or a failed save's red line, was still up
     * when the NEXT menu opened (an independent read, 12 December 2026).
     */
    const hook = flat(read('mobile/src/components/HoldSave.js'))
    assert.match(hook, /export function useHoldSave\(\{ open, busy = \(\) => false, onClose, what \}\) \{ const keep = useSaveAfterGet\(null\) const \{ landed, failed, saving \} = keep/)
    /* Landed: Play says Saved and the menu closes, unless something in it is still going; closed already, Play says it. */
    assert.match(
      hook,
      /useEffect\(\(\) => \{ if \(!landed\) return const does = holdSavedDoes\(\{ open, busy: busy\(\) === true \}\) if \(does === 'stay'\) return saySaved\(landed\.text\) keep\.clear\(\) if \(does === 'close'\) \{ logDebug\('play', `\$\{what\} closed itself`, 'its save landed: back to Play'\) onClose\(\) \} \}, \[landed\]\)/
    )
    /* Away: the warning is taken back and an answer put away; a save still out is left to answer. */
    assert.match(hook, /useEffect\(\(\) => \{ if \(open\) return keep\.disarm\(\) if \(!saving\) keep\.clear\(\) \}, \[open\]\)/)
    /* A failure that ARRIVES with the menu away is logged and put away, never kept for the next menu. */
    assert.match(hook, /useEffect\(\(\) => \{ if \(!failed \|\| open\) return logDebug\('play', `a save made in \$\{what\} failed with the menu away`, failed\.text\) keep\.clear\(\) \}, \[failed\]\)/)
    assert.match(hook, /return keep \}/)
    /* What it asks of the app's one Save, beside what the hold pop-up asks. */
    const save = flat(read('mobile/src/components/SaveAfterGet.js'))
    assert.match(save, /failed: saveTo\.said && !saveTo\.said\.done \? saveTo\.said : null, disarm: saveTo\.disarm,/)
    assert.match(flat(read('mobile/src/components/SaveToSlot.js')), /disarm: \(\) => setArmed\(false\),/)
    /* Both menus use it, and nothing else does. */
    const users = phoneFiles().filter((f) => /\buseHoldSave\(/.test(code(read(`mobile/src/${f}`))))
    assert.deepEqual(users, ['components/HoldSave.js', 'components/PresetHold.js', 'components/SceneHold.js'])
  })
}
