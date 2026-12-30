import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { rigOnTheBench } from './mobile.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/*
 * Next pressed while the unit is not saying which preset it is on
 * (mobile/src/lib/lastKnown.js; a log of 29 December 2026: preset -1 on
 * screen, Next, "select preset 0").
 */
export function run(test) {
  const SILENT = () => ({ number: -1, name: '' })
  const selects = (b, from = 0) => b.wire.slice(from).filter((l) => /select/.test(l))

  /* Play's own rule for Previous and Next, cut out of the screen and run on the store's preset. */
  const landings = async () => {
    const stage = code(read('mobile/src/screens/Stage.js'))
    const cut = (start, stop) => {
      const from = stage.indexOf(start)
      const end = stage.indexOf(stop, from)
      assert.ok(from > 0 && end > from, `Stage.js moved; this test reads ${start}`)
      return stage.slice(from, end)
    }
    const text = `${cut('const stepsFrom = lastKnown(preset)', '\n')}\n${cut('const landing = (by) =>', '\n\n')}\nreturn landing`
    const setlists = await import('../mobile/src/lib/setlists.js')
    const { stepSlot } = await import('../mobile/src/lib/unit.mjs')
    const { lastKnown } = await import('../mobile/src/lib/lastKnown.js')
    return (preset, { source = 'all', lists = [], caps = { presets: { count: 512 } } } = {}) => {
      const order = setlists.orderFor(source, { favourites: [], lists })
      return new Function('preset', 'order', 'source', 'favourites', 'lists', 'caps', 'noSlotSteps', 'stepTarget', 'stepSlot', 'lastKnown', text)(
        preset, order, source, [], lists, caps, false, setlists.stepTarget, stepSlot, lastKnown
      )
    }
  }
  const SET = { source: 'sat', lists: [{ id: 'sat', name: 'Saturday', presets: [40, 77, 200] }] }

  test('last known preset: the unit’s own word first, then the last it was known to be on, and nothing made up', async () => {
    const { lastKnown, withLast } = await import('../mobile/src/lib/lastKnown.js')
    assert.equal(lastKnown({ number: 45 }), 45)
    assert.equal(lastKnown({ number: 0, last: 9 }), 0, 'preset 0 is a preset')
    assert.equal(lastKnown({ number: -1, last: 45 }), 45)
    assert.equal(lastKnown({ number: -1, last: 0 }), 0)
    for (const nothing of [null, undefined, {}, { number: -1 }, { number: -1, last: null }, { number: -1, last: -1 }, { number: null, last: 45 }]) {
      assert.equal(lastKnown(nothing), undefined, JSON.stringify(nothing))
    }
    assert.deepEqual(withLast({ number: -1, name: '' }, 45), { number: -1, name: '', last: 45 })
    for (const [fresh, last] of [[{ number: -1, name: '' }, null], [{ number: 7, name: 'x' }, 45], [null, 45], [{ number: null }, 45]]) {
      assert.equal(withLast(fresh, last), fresh, 'a read with nothing to add to it was changed')
    }
  })

  test('Next on a unit that missed the question goes one on from where it was, never to preset 0 or back to song 1', async () => {
    const landing = await landings()
    const b = await rigOnTheBench()
    b.unit.number = 77
    await b.rig.refreshPreset()
    assert.equal(b.rig.getState().preset.number, 77)
    /* One answer missed. */
    b.unit.which = SILENT
    await b.rig.refreshPreset()
    const silent = b.rig.getState().preset
    assert.equal(silent.number, -1, 'the screen says a preset the unit did not say')
    assert.equal(b.rig.getState().unit, 'silent')
    assert.deepEqual([landing(silent)(1), landing(silent)(-1)], [78, 76], 'slot by slot')
    assert.deepEqual([landing(silent, SET)(1), landing(silent, SET)(-1)], [200, 40], 'in a setlist')
    /* Again and again unanswered: still from there. */
    await b.rig.refreshPreset()
    assert.equal(landing(b.rig.getState().preset)(1), 78)
    /* And the unit's own word once it says one. */
    b.unit.which = null
    b.unit.number = 12
    await b.rig.refreshPreset()
    assert.equal(landing(b.rig.getState().preset)(1), 13)
    assert.equal(b.rig.getState().preset.last, undefined)
  })

  test('a unit that takes presets and never says which it is on is stepped through them one by one', async () => {
    const landing = await landings()
    const b = await rigOnTheBench()
    b.unit.which = SILENT
    for (const want of [101, 102, 103]) {
      const from = b.wire.length
      const next = want === 101 ? 101 : landing(b.rig.getState().preset)(1)
      assert.equal(next, want)
      const loading = b.rig.loadPreset(next)
      await b.clock.advance(5000)
      await loading
      assert.equal(selects(b, from).length, 1)
      assert.equal(b.rig.getState().preset.number, -1, 'the unit said nothing, and the screen says a preset')
    }
    assert.equal(landing(b.rig.getState().preset)(-1), 102)
  })

  test('nothing to count from: Previous and Next wait, and a select the unit refused is not where it is', async () => {
    const landing = await landings()
    for (const preset of [null, { number: -1, name: '' }]) {
      assert.deepEqual([landing(preset)(1), landing(preset)(-1)], [null, null], 'a step from a preset nobody knows')
    }
    /* A setlist knows its own order, so it still starts at its first song. */
    assert.equal(landing({ number: -1 }, SET)(1), 40)
    const b = await rigOnTheBench()
    b.unit.number = 77
    await b.rig.refreshPreset()
    b.unit.which = SILENT
    b.unit.refuseSelect = true
    const loading = b.rig.loadPreset(300)
    await b.clock.advance(5000)
    assert.equal(await loading, false)
    await b.rig.refreshPreset()
    assert.equal(landing(b.rig.getState().preset)(1), 78, 'counted from a preset the unit never took')
  })

  test('the last known preset goes with the unit it was said of', async () => {
    const { lastKnown } = await import('../mobile/src/lib/lastKnown.js')
    for (const leave of ['computerChanged', 'startClean']) {
      const b = await rigOnTheBench()
      b.unit.number = 300
      await b.rig.refreshPreset()
      b.rig[leave]()
      b.unit.which = SILENT
      await b.rig.refreshPreset()
      assert.equal(lastKnown(b.rig.getState().preset), undefined, `${leave}: the next unit is stepped from the last one's preset`)
    }
    /* Nor does a preset landing on the computer just left say where the new one's unit is. */
    const b = await rigOnTheBench()
    b.unit.lag = (line) => (/select/.test(line) ? 800 : 0)
    const loading = b.rig.loadPreset(300)
    await b.clock.advance(100)
    b.rig.computerChanged()
    b.unit.which = SILENT
    await b.clock.advance(8000)
    await loading
    await b.rig.refreshPreset()
    assert.equal(lastKnown(b.rig.getState().preset), undefined, 'a select landed on the last computer and the new one is stepped from it')
  })

  test('what counts from the preset goes by the last known one, and what is lit as playing by the unit’s word alone', () => {
    const stage = code(read('mobile/src/screens/Stage.js')).replace(/\s+/g, ' ')
    assert.match(stage, /const at = order \? positionIn\(order, stepsFrom\) : 0/, 'the count beside Setlists goes blank for one missed answer')
    assert.match(stage, /count: loadCount\(sync\), current: stepsFrom \?\? null,/, 'the preset tiles jump to their first page for one missed answer')
    assert.equal((stage.match(/<PresetTiles numbers=\{[^}]+\} current=\{preset\?\.number \?\? null\}/g) || []).length, 2, 'a preset tile is lit on a guess')
    assert.match(stage, /<PresetList key=\{listed\.source\} numbers=\{listed\.numbers\} current=\{preset\?\.number \?\? null\}/)
    assert.match(stage, /\{ step, goTo, current: preset\?\.number \?\? null, from: stepsFrom \?\? null,/)
    const sides = code(read('mobile/src/components/DuoSides.js')).replace(/\s+/g, ' ')
    assert.match(sides, /tilesFor\(\{ source, count: [^,]+, [^,]+, current: hands\.from,/)
    assert.match(sides, /current=\{hands\.current\}/)
    /* The song's own notes stay up. */
    assert.match(code(read('mobile/src/components/SongNotes.js')), /current: lastKnown\(preset\)/)
    /* And a preset nobody has named is not one to star or add to a setlist. */
    assert.match(code(read('mobile/src/screens/Setlists.js')), /const here = Number\.isInteger\(current\) && current >= 0/)
  })
}
