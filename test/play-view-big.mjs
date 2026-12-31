import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const flat = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\{\s*\}/g, '{}').replace(/\s+/g, ' ')
const store = () => {
  const kept = new Map()
  return { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), kept }
}
const lib = () => import('../mobile/src/lib/playView.js')

/* Play's views on a big screen (mobile/src/lib/playView.js): a preset list down the side, presets beside the scenes, all three, presets only. */
export function run(test) {
  test('big views: what each device is offered', async () => {
    const v = await lib()
    const offered = (posture, room) => [...v.viewsFor(posture, room)]
    /* Section 1's table, by Play's room across, less a fold's padding. */
    assert.deepEqual(offered('wide', { row: 1148 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list', 'three', 'presets'], 'an iPad on its side')
    assert.deepEqual(offered('tall', { row: 802 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list', 'presets'], 'an 11-inch iPad upright')
    assert.deepEqual(offered('tall', { row: 992 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list', 'presets'], 'a 13-inch iPad upright: never three')
    assert.deepEqual(offered('tall', { row: 712 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list', 'presets'], 'an iPad mini upright')
    assert.deepEqual(offered('wide', { row: 809, fold: true }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list'], 'a Pixel Fold opened')
    assert.deepEqual(offered('wide', { row: 751, fold: true }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list'], 'the Duo opened')
    assert.deepEqual(offered('tall', { row: 641 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'], 'a fold held upright, its crease across Play')
    assert.deepEqual(offered('wide', { row: 1100, low: true }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'], 'a phone on its side')
    assert.deepEqual(offered('wide'), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'], 'no room said: today\'s answer')
    assert.deepEqual(offered('wide', { row: 0 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'])
    assert.deepEqual(offered('wide', { row: 599 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'presets'])
    assert.deepEqual(offered('wide', { row: 600 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list', 'presets'])
    assert.ok(!offered('wide', { row: 959 }).includes('three'))
    assert.ok(offered('wide', { row: 960 }).includes('three'))
    assert.ok(!offered('tall', { row: 960 }).includes('three'), 'three held upright')
    assert.ok(!offered('wide', { row: 1400, fold: true }).includes('three'), 'three on a fold: the crease down a column')
    assert.ok(!offered('wide', { row: 1400, fold: true }).includes('presets'), 'presets only on a fold: the crease down a tile')
    assert.deepEqual(offered('tall', { row: 699 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'])
    assert.deepEqual(offered('tall', { row: 700 }), ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list', 'presets'])
    assert.deepEqual(offered('phone', { row: 1200 }), ['rig', 'top', 'both', 'presets', 'scenes', 'stomps', 'setlist', 'switches'], 'a phone is offered what it always was')
    assert.deepEqual(offered('phone'), ['rig', 'top', 'both', 'presets', 'scenes', 'stomps', 'setlist', 'switches'])
  })

  test('big views: a kept pick survives a narrow window and is never rewritten', async () => {
    const v = await lib()
    const s = store()
    const wide = { row: 1148 }
    assert.equal(v.saveView('three', 'wide', s, wide), true)
    for (let row = 0; row < 1400; row += 37) assert.equal(v.loadView(s, 'wide', { row }), 'three', `the pick was lost at a row of ${row}`)
    assert.equal(v.loadView(s, 'wide', { row: 700, fold: true }), 'three')
    v.bigDrawn('three', { posture: 'wide', room: { row: 700 } })
    v.bigDrawn('three', { posture: 'wide', room: { row: 700 }, inSide: true })
    assert.equal(s.getItem(v.viewKey('wide')), 'three', 'drawing another view wrote the pick down')
    assert.equal(v.saveView('three', 'wide', s, { row: 800 }), false, 'a view the window cannot draw was kept')
    assert.equal(v.saveView('list', 'wide', s, { row: 800 }), true)
    assert.equal(v.saveView('both', 'wide', s, { row: 1200 }), false, 'the phone\'s presets and scenes kept on a big screen')
    assert.equal(v.loadView(s, 'tall', { row: 900 }), 'rig', 'each posture keeps its own')
    /* Without the room, every old answer. */
    assert.equal(v.loadView(s, 'wide'), 'rig', 'a big view drawn where the room was not asked')
    assert.equal(v.saveView('list', 'wide', s), false)
    s.setItem(v.viewKey('wide'), 'both')
    assert.equal(v.loadView(s, 'wide', wide), 'rig', 'something kept a big screen is never offered')
    s.setItem(v.viewKey('phone'), 'list')
    assert.equal(v.loadView(s, 'phone', wide), 'rig', 'a phone drew a big screen\'s view')
  })

  test('big views: what is drawn beside a tool, on a phone\'s side, too narrow, with knobs', async () => {
    const v = await lib()
    const room = { row: 1148 }
    const d = (kept, more = {}) => v.bigDrawn(kept, { posture: 'wide', room, ...more })
    for (const kept of ['beside', 'list', 'three', 'presets']) assert.deepEqual(d(kept), { view: kept, why: null })
    for (const kept of ['beside', 'list', 'three', 'presets']) assert.deepEqual(d(kept, { inSide: true }), { view: 'top', why: 'side' }, `${kept} beside a tool`)
    for (const kept of ['beside', 'list', 'three', 'presets', 'top']) assert.deepEqual(d(kept, { low: true }), { view: 'rig', why: null }, `${kept} on a phone's side`)
    assert.deepEqual(d('beside', { knobs: true }), { view: 'top', why: 'knobs' })
    assert.deepEqual(d('presets', { knobs: true }), { view: 'top', why: 'knobs' })
    assert.deepEqual(d('list', { knobs: true }), { view: 'list', why: null }, 'the list moved under a thumb on a pedal')
    assert.deepEqual(d('three', { knobs: true }), { view: 'three', why: null }, 'three moved under a thumb on a pedal')
    assert.deepEqual(v.bigDrawn('three', { posture: 'wide', room: { row: 800 } }), { view: 'list', why: 'room' })
    assert.deepEqual(v.bigDrawn('three', { posture: 'wide', room: { row: 500 } }), { view: 'top', why: 'room' })
    assert.deepEqual(v.bigDrawn('presets', { posture: 'wide', room: { row: 800, fold: true } }), { view: 'top', why: 'room' })
    assert.deepEqual(v.bigDrawn('nonsense', { posture: 'wide', room }), { view: 'rig', why: null })
    assert.deepEqual(v.bigDrawn('rig', { posture: 'wide', room, inSide: true }), { view: 'rig', why: null })
    /* Rig and top are what the phone's rule gave a big screen, for every pair. */
    for (const kept of ['rig', 'top']) {
      for (const low of [false, true]) {
        for (const inSide of [false, true]) {
          assert.equal(v.bigDrawn(kept, { posture: 'wide', room, low, inSide }).view, v.viewDrawn(kept, { plain: false, short: low }), `${kept}, low ${low}, in a side ${inSide}`)
        }
      }
    }
  })

  test('big views: what each view shows', async () => {
    const v = await lib()
    assert.deepEqual(['rig', 'top', 'beside', 'list', 'three', 'presets', 'both'].map(v.presetColumn), [null, null, 'tiles', 'list', 'tiles', null, null])
    assert.deepEqual(['beside', 'list', 'three'].map((x) => [v.showsPresets(x), v.showsScenes(x), v.showsPedals(x)]), [
      [true, true, false],
      [true, true, true],
      [true, true, true]
    ])
    for (const x of ['beside', 'list', 'three']) {
      assert.equal(v.placeMatters(x), false)
      assert.equal(v.presetsLow(x, 'bottom'), false)
    }
    assert.deepEqual(v.VIEWS.map((x) => [v.showsPresets(x), v.showsScenes(x), v.showsPedals(x)]), [
      [false, true, true],
      [true, true, true],
      [true, true, false],
      [true, false, false],
      [false, true, false],
      [false, false, true],
      [false, true, false],
      [false, false, false]
    ], 'the phone\'s views changed')
    assert.equal(v.viewWord('list', 'top'), 'Preset list at the side')
    assert.equal(v.viewWord('three', 'bottom'), 'All three')
    assert.equal(v.viewWord('beside', 'top'), 'Presets beside scenes')
    assert.equal(v.countMatters('list'), false)
    assert.equal(v.countMatters('three'), true)
    assert.equal(v.showsWord('list'), v.LIST_SHOWS)
    assert.equal(v.showsWord('top'), v.TILES_SHOW)
  })

  test('big views: the column\'s width, and the crease in the gap', async () => {
    const v = await lib()
    const { tilePlan } = await import('../mobile/src/lib/squarePlay.js')
    for (let row = 600; row <= 1000; row++) {
      for (const [view, fold] of [['beside', false], ['beside', true], ['list', true]]) {
        const col = v.columnWidth({ view, row, fold })
        const rest = row - col - v.COLUMN_GAP
        assert.ok(Math.abs(col - rest) <= 1, `${view} on ${row}: ${col} against ${rest}`)
      }
    }
    for (let row = 960; row <= 1400; row += 7) {
      const col = v.columnWidth({ view: 'three', row })
      assert.ok(col * 3 + 2 * v.COLUMN_GAP <= row)
      const rest = row - col - v.COLUMN_GAP
      const plan = tilePlan({ width: rest, room: 700, scenes: 8, pedals: 12, seam: true, besideOnly: true, gap: 8, head: 26, beside: v.COLUMN_GAP })
      assert.equal(plan.beside, true, `three on ${row}: the scenes and pedals not side by side`)
      assert.ok(Math.abs(plan.half - col) <= 1, `three on ${row}: halves of ${plan.half} beside a column of ${col}`)
    }
    for (let row = 600; row <= 1400; row += 11) {
      for (const kept of [null, 0, 100, 220, 300, 500, 900]) {
        const col = v.columnWidth({ view: 'list', row, kept })
        assert.ok(col >= v.LIST_LEAST && col <= v.LIST_MOST, `the list ${col} on ${row}`)
        assert.ok(row - col - v.COLUMN_GAP >= v.REST_LEAST, `the rest under its least on ${row}`)
      }
    }
    assert.equal(v.columnWidth({ view: 'list', row: 1148 }), v.LIST_START, 'the list starts where it was not put')
    assert.equal(v.columnWidth({ view: 'list', row: 0 }), 0)
    assert.equal(v.columnWidth({ view: 'list', row: 500 }), 0, 'a list where the rest has no room')
    assert.equal(v.columnWidth({ view: 'top', row: 1148 }), 0)
    assert.equal(v.columnEven('three'), true)
    assert.equal(v.columnEven('list'), false)
    /* With besideOnly off, tilePlan is what it was. */
    const ask = { width: 1100, room: 600, scenes: 8, pedals: 12 }
    assert.deepEqual(tilePlan({ ...ask, besideOnly: false }), tilePlan(ask))
    const tall = { width: 420, room: 1300, scenes: 8, pedals: 12 }
    assert.equal(tilePlan(tall).beside, false, 'a tall narrow room no longer one over the other')
    assert.equal(tilePlan({ ...tall, besideOnly: true, seam: true }).beside, true, 'all three not side by side')
    assert.ok(tilePlan({ width: 300, room: 200, scenes: 8, pedals: 12, besideOnly: true }), 'too many to fit still answers')
  })

  test('big views: dragging the line', async () => {
    const v = await lib()
    assert.equal(v.listLineEnds({ line: 220, dx: 60, row: 1148 }), 280)
    assert.equal(v.listLineEnds({ line: 220, dx: 600, row: 1148 }), v.LIST_MOST)
    assert.equal(v.listLineEnds({ line: 220, dx: -600, row: 1148 }), v.LIST_LEAST)
    assert.equal(v.listLineEnds({ line: 220, dx: 300, row: 650 }), 650 - v.COLUMN_GAP - v.REST_LEAST, 'the rest under its least')
    assert.equal(v.listLineEnds({ line: 220, dx: 30, row: 800, fold: true }), null, 'the line moved on a fold')
    assert.equal(v.listResizes({ view: 'list', fold: false }), true)
    assert.equal(v.listResizes({ view: 'list', fold: true }), false)
    assert.equal(v.listResizes({ view: 'three' }), false)
    const s = store()
    assert.equal(v.loadListWidth(s, 'wide'), null)
    assert.equal(v.saveListWidth(260, 'wide', s), true)
    assert.equal(v.loadListWidth(s, 'wide'), 260)
    assert.equal(v.loadListWidth(s, 'tall'), null, 'each posture keeps its own')
    assert.equal(v.saveListWidth(12.5, 'wide', s), false)
    assert.equal(v.saveListWidth(9000, 'wide', s), false)
    assert.equal(v.saveListWidth('x', 'wide', s), false)
    assert.equal(v.loadListWidth(s, 'wide'), 260)
    s.setItem(v.listKey('wide'), 'junk')
    assert.equal(v.loadListWidth(s, 'wide'), null)
    assert.equal(v.saveListWidth(260, 'wide', s), true)
    assert.equal(v.saveListWidth(null, 'wide', s), true)
    assert.equal(v.loadListWidth(s, 'wide'), null, 'two taps did not put the line back')
    assert.notEqual(v.listKey('wide'), v.listKey('tall'))
  })

  test('big views: the list is the whole source', async () => {
    const v = await lib()
    const all = v.listFor({ source: 'around', current: 47, slots: 512 })
    assert.equal(all.numbers.length, 512)
    assert.equal(all.numbers[0], 0)
    assert.equal(all.numbers[511], 511)
    const order = [30, 4, 200, 17, 9, 88]
    assert.deepEqual(v.listFor({ source: 'setlist', slots: 512, order }).numbers, order, 'a setlist out of its order')
    const long = Array.from({ length: 30 }, (_, i) => 300 - i * 7)
    assert.deepEqual(v.listFor({ source: 'setlist', current: long[25], slots: 512, order: long }).numbers, long, 'the list was paged like the tiles')
    assert.deepEqual(v.listFor({ source: 'starred', slots: 512, starred: [70, 3, 9, 3, 600, -1, 2.5] }).numbers, [3, 9, 70])
    const empty = v.listFor({ source: 'starred', slots: 8, starred: [] })
    assert.deepEqual(empty, { numbers: [0, 1, 2, 3, 4, 5, 6, 7], source: 'around', fell: true })
    assert.deepEqual(v.listFor({ source: 'around', slots: 0 }).numbers, [])
    /* The tiles are what they were. */
    assert.deepEqual(v.tilesFor({ source: 'starred', count: 4, current: 9, slots: 512, starred: [70, 3, 9, 3, 600, -1, 2.5] }).numbers, [3, 9, 70])
  })

  test('big views: the list draws only near what shows', async () => {
    const v = await lib()
    for (let y = 0; y < 50000; y += 97) {
      const height = 600
      const rows = 1024
      const w = v.listWindow({ y, height, rows })
      const first = Math.floor(y / v.LIST_ROW)
      const last = Math.min(rows, Math.ceil((y + height) / v.LIST_ROW))
      assert.ok(w.from <= Math.max(0, first - v.LIST_SPARE) || w.from === 0, `not enough drawn before row ${first}`)
      assert.ok(w.to >= Math.min(rows, last + v.LIST_SPARE), `not enough drawn after row ${last}`)
      assert.ok((w.from % v.LIST_STEP === 0 || w.from === rows) && (w.to % v.LIST_STEP === 0 || w.to === rows))
      assert.ok(w.from >= 0 && w.to <= rows && w.from <= w.to)
    }
    assert.deepEqual(v.listWindow({ y: 4800, height: 600, rows: 1024 }), v.listWindow({ y: 4810, height: 600, rows: 1024 }), 'the list redraws on a small scroll')
    assert.deepEqual(v.listWindow({ y: 0, height: 600, rows: 5 }), { from: 0, to: 5 })
  })

  test('big views: a scroll is never a load, and the list follows only with hands off', async () => {
    const v = await lib()
    assert.equal(v.listTapLoads({ now: 1000, scrolledAt: 0, moving: true }), false, 'a tap while the list moves loaded')
    assert.equal(v.listTapLoads({ now: 1000, scrolledAt: 1000 - v.LIST_SETTLE_MS + 1 }), false, 'a finger stopping a scroll loaded')
    assert.equal(v.listTapLoads({ now: 1000, scrolledAt: 1000 - v.LIST_SETTLE_MS }), true)
    assert.equal(v.listFollows({ now: 5000, touchedAt: 5000 - v.LIST_QUIET_MS + 1 }), false, 'the list moved under a hand')
    assert.equal(v.listFollows({ now: 5000, touchedAt: 5000 - v.LIST_QUIET_MS }), true)
    assert.equal(v.listFollows({ now: 50000, touchedAt: 0, moving: true }), false)
    assert.equal(v.listInView({ index: 2, y: 0, height: 200 }), true)
    assert.equal(v.listInView({ index: 4, y: 0, height: 200 }), false, 'half a row counted as in view')
    assert.equal(v.listInView({ index: -1, y: 0, height: 200 }), false)
    assert.equal(v.listCentre({ index: 0, height: 600, rows: 512 }), 0)
    assert.equal(v.listCentre({ index: 511, height: 600, rows: 512 }), 512 * v.LIST_ROW - 600)
    assert.equal(v.listCentre({ index: 100, height: 600, rows: 512 }), 100 * v.LIST_ROW + v.LIST_ROW / 2 - 300)
    assert.equal(v.listCentre({ index: 3, height: 600, rows: 5 }), 0, 'a short list scrolled')
  })

  test('big views: tiles in a column', async () => {
    const v = await lib()
    assert.equal(v.columnTiles({ width: 366, count: 8, room: 700 }).cols, 2, 'two across, as his picture')
    assert.equal(v.columnTiles({ width: 140, count: 8, room: 700 }).cols, 1)
    assert.equal(v.columnTiles({ width: 900, count: 16, room: 700 }).cols, 4)
    assert.equal(v.columnTiles({ width: 900, count: 2, room: 700 }).cols, 2)
    for (let width = 150; width < 700; width += 23) {
      for (const count of [4, 8, 12, 16]) {
        for (let room = 200; room < 1100; room += 61) {
          const t = v.columnTiles({ width, count, room, gap: 8 })
          const rows = Math.ceil(count / t.cols)
          const wide = Math.floor((width - 8 * (t.cols - 1)) / t.cols)
          assert.ok(t.tall >= v.TILE_LEAST, 'a tile under a thumb')
          assert.ok(t.tall <= Math.max(v.TILE_LEAST, wide) && t.tall <= v.COLUMN_TILE_MOST, 'a tile taller than wide')
          if (!t.scrolls) assert.ok(rows * t.tall + 8 * (rows - 1) <= room, `${count} tiles ${t.tall} tall in ${room}`)
        }
      }
    }
  })

  test('big views: presets only on a big screen, and the sheet\'s pictures', async () => {
    const v = await lib()
    assert.equal(v.presetCols('presets', { posture: 'wide', count: 16 }), 4)
    assert.equal(v.presetCols('presets', { posture: 'tall', count: 16 }), 3)
    assert.equal(v.presetCols('presets', { posture: 'wide', count: 2 }), 2)
    assert.equal(v.presetCols('presets', { posture: 'phone', count: 8 }), 2, 'the phone\'s changed')
    assert.equal(v.presetCols('top', { posture: 'wide', count: 16 }), 8)
    /* The phone's four pictures are what the sheet drew before. */
    const before = (view, place) => {
      const parts = [v.showsPresets(view) ? ['presets', view === 'top' ? 1 : view === 'both' ? 2 : 3] : null, v.showsScenes(view) ? ['scenes', view === 'both' ? 2 : 3] : null, ['rig', 'top', 'stomps'].includes(view) ? ['pedals', 2] : null].filter(Boolean)
      if (v.presetsLow(view, place)) parts.push(parts.shift())
      return parts
    }
    for (const view of v.VIEWS.filter((x) => x !== 'switches')) {
      for (const place of v.PLACES) assert.deepEqual(v.pictureOf(view, place), { across: false, parts: before(view, place) }, `${view} ${place}`)
    }
    assert.deepEqual(v.pictureOf('beside'), { across: true, parts: [['presets', 1], ['scenes', 1]] })
    assert.deepEqual(v.pictureOf('three'), { across: true, parts: [['presets', 1], ['scenes', 1], ['pedals', 1]] })
    assert.deepEqual(v.pictureOf('list'), { across: true, parts: [['presets', 1], [[['scenes', 3], ['pedals', 2]], 2]] })
  })

  test('big views: Stage\'s wiring', () => {
    const stage = flat('mobile/src/screens/Stage.js')
    assert.match(stage, /const bigView = playViews && posture !== 'phone' \? bigDrawn\(loadView\(sync, posture, viewRoom\), \{ posture, room: viewRoom, inSide, low: brief, knobs: knobsAt !== null, cramped: crampedAt === crampAt \}\) : null /)
    assert.match(stage, /const view = playViews \? \(bigView \? bigView\.view : viewDrawn\(loadView\(sync, posture\), \{ plain: posture === 'phone' && !inSide && !low, short: brief \}\)\) : 'rig' /)
    assert.match(stage, /const column = presetColumn\(view\) /)
    assert.match(stage, /const presetTiles = showsPresets\(view\) && !column \? tilesFor\(tileAsk\) : NO_TILES /, 'a block of tiles drawn beside a column of them')
    assert.match(stage, /const sideWide = column && bigTiles && !inSide && viewport > 0 && lanesAt > 0 \? columnWidth\(/)
    assert.match(stage, /const fillRow = sideWide > 0 \? Math\.max\(0, fullRow - sideWide - space\.xl\) : fullRow /)
    assert.match(stage, /seam: sideWide > 0 \? columnEven\(view\) : seam, besideOnly: sideWide > 0 && columnEven\(view\),/)
    assert.equal(stage.match(/tilePlan\)?\(\{/g).length, 3, 'another tilePlan in Stage')
    /* The column is first in the lanes' row, before the scenes and the LaneStacks. */
    const lanes = stage.indexOf('onLayout={(e) => setLanesAt(e.nativeEvent.layout.y)}')
    const low = stage.indexOf('{...(low && !inSide && halves && fill ? { style: LANES_LOW } : null)}', lanes)
    const knobs = stage.indexOf('{...(sideWide > 0 ? { style: LANES_KNOBS } : null)}', lanes)
    const col = stage.indexOf('{presetColumnDrawn}', lanes)
    const outer = stage.indexOf('<LaneStack keep={sideWide > 0} on={sideWide > 0 && !knobsLane && Boolean(fill) && !fill.beside} wide={fillRow} gap={fillAsk.between}>')
    const inner = stage.indexOf('<LaneStack on={Boolean(knobsLane && laneStack)} wide={laneWide} gap={fillAsk.between}>')
    const scenes = stage.indexOf('<Label>Scenes</Label>')
    assert.ok(lanes > 0 && low > lanes && knobs > low && col > knobs && outer > col && inner > outer && scenes > inner, 'the column is not first in the lanes')
    assert.equal(stage.split('</LaneStack>').length - 1, 2)
    assert.match(stage, /\{sideWide > 0 && listResizes\(\{ view, fold: viewRoom\.fold \}\) \? <ListLine /, 'the line drawn where it cannot move')
    /* Both the list and the column's tiles load as a preset tile does. */
    const drawn = stage.slice(stage.indexOf('const presetColumnDrawn ='), stage.indexOf('return ( <View style={{ flex: 1 }}>'))
    assert.equal(drawn.split('onPick={(n) => goTo(n)}').length - 1, 2)
    assert.match(drawn, /<PresetList key=\{listed\.source\}/)
    assert.doesNotMatch(drawn, /tunerBeside/)
    const wiring = stage.slice(stage.indexOf('const viewFold ='), stage.indexOf('const column ='))
    assert.doesNotMatch(wiring, /tunerBeside/, 'the views decided by tunerBeside, which is true on every wide window')

    /* The lines run: for an account the views are not open to, or a view of rig, nothing is narrowed. */
    const src = read('mobile/src/screens/Stage.js')
    const lineOf = (start) => src.slice(src.indexOf(start), src.indexOf('\n', src.indexOf(start)))
    const body = [
      lineOf('  const bigView = '),
      lineOf('  const view = playViews ?'),
      lineOf('  const column = presetColumn(view)'),
      lineOf('  const fullRow = '),
      lineOf('  const sideWide = '),
      lineOf('  const fillRow = ')
    ].join('\n')
    return lib().then((v) => {
      const go = new Function('v', 'ctx', `const { bigDrawn, loadView, viewDrawn, presetColumn, columnWidth, loadListWidth } = v; const { playViews, posture, viewRoom, sync, inSide, low, brief = low, knobsAt, bigTiles, viewport, lanesAt, pageRow, playWidth, space, fillEdge, crampedAt = null, crampAt = 'here' } = ctx; ${body}; return { view, column, fullRow, sideWide, fillRow }`)
      const s = store()
      const base = { posture: 'wide', viewRoom: { row: 1148, fold: false, low: false }, sync: s, inSide: false, low: false, knobsAt: null, bigTiles: true, viewport: 900, lanesAt: 200, pageRow: (w) => w - 32, playWidth: 1180, space: { xl: 24, lg: 16 }, fillEdge: { left: 0, right: 0 } }
      v.saveView('three', 'wide', s, base.viewRoom)
      const theirs = go(v, { ...base, playViews: false })
      assert.equal(theirs.view, 'rig')
      assert.equal(theirs.sideWide, 0)
      assert.equal(theirs.fillRow, theirs.fullRow)
      const his = go(v, { ...base, playViews: true })
      assert.equal(his.view, 'three')
      assert.equal(his.fullRow, base.viewRoom.row, 'the column measured on another row than the views were offered by')
      assert.ok(his.sideWide > 0 && his.fillRow === his.fullRow - his.sideWide - 24)
      v.saveView('rig', 'wide', s, base.viewRoom)
      const rig = go(v, { ...base, playViews: true })
      assert.equal(rig.sideWide, 0)
      assert.equal(rig.fillRow, rig.fullRow)
      v.saveView('list', 'wide', s, base.viewRoom)
      assert.equal(go(v, { ...base, playViews: true, inSide: true }).sideWide, 0, 'a column beside a tool')
      assert.equal(go(v, { ...base, playViews: true, lanesAt: 0 }).sideWide, 0, 'a column before Play measured')
      const phone = go(v, { ...base, playViews: true, posture: 'phone' })
      assert.equal(phone.column, null, 'a phone drew a column')
    })
  })

  test('big views: the list on a fold falls back to presets on top where the rest would scroll', async () => {
    const v = await lib()
    const { tilePlan } = await import('../mobile/src/lib/squarePlay.js')
    const ask = { gap: 8, head: 40, between: 16, beside: 24, chainHead: 40, chainFoot: 0 }
    const rest = (row, room, scenes, pedals) => {
      const sideWide = v.columnWidth({ view: 'list', row, fold: true })
      const plan = tilePlan({ width: Math.max(0, row - sideWide - v.COLUMN_GAP), room, scenes, pedals, seam: false, besideOnly: false, ...ask })
      return v.listCramps({ view: 'list', fold: true, sideWide, plan })
    }
    /* The Duo opened on its side: an FM3's 8 and 12 scroll in the half left; an AM4's 4 and 4 fit. */
    assert.equal(rest(751, 310, 8, 12), true, 'the Duo with 8 scenes and 12 pedals')
    assert.equal(rest(751, 310, 4, 4), false, 'the Duo with an AM4')
    assert.equal(rest(809, 420, 8, 12), true, 'a Pixel Fold with 8 and 12')
    /* Only the list, only on a fold, only once a column is drawn, only on a plan that scrolls. */
    assert.equal(v.listCramps({ view: 'list', fold: false, sideWide: 220, plan: { scrolls: true } }), false)
    assert.equal(v.listCramps({ view: 'beside', fold: true, sideWide: 363, plan: { scrolls: true } }), false)
    assert.equal(v.listCramps({ view: 'list', fold: true, sideWide: 0, plan: { scrolls: true } }), false)
    assert.equal(v.listCramps({ view: 'list', fold: true, sideWide: 363, plan: { scrolls: false } }), false)
    assert.equal(v.listCramps({ view: 'list', fold: true, sideWide: 363, plan: null }), false)
    /* Drawn: presets on top, said as room; the kept pick is untouched. */
    const duo = { row: 751, fold: true }
    assert.deepEqual(v.bigDrawn('list', { posture: 'wide', room: duo, cramped: true }), { view: 'top', why: 'room' })
    assert.deepEqual(v.bigDrawn('list', { posture: 'wide', room: duo, cramped: false }), { view: 'list', why: null })
    assert.deepEqual(v.bigDrawn('list', { posture: 'wide', room: { row: 1148 }, cramped: true }), { view: 'list', why: null }, 'off a fold the list is narrower and keeps its place')
    assert.deepEqual(v.bigDrawn('beside', { posture: 'wide', room: duo, cramped: true }), { view: 'beside', why: null }, 'cramped is the list\'s alone')
    const s = store()
    v.saveView('list', 'wide', s, duo)
    v.bigDrawn(v.loadView(s, 'wide', duo), { posture: 'wide', room: duo, cramped: true })
    assert.equal(v.loadView(s, 'wide', duo), 'list', 'the fallback wrote over the kept pick')
    /* Kept by counts and row: new counts try the list again. */
    assert.notEqual(v.crampKey({ posture: 'wide', row: 751, scenes: 8, pedals: 12 }), v.crampKey({ posture: 'wide', row: 751, scenes: 8, pedals: 11 }))
    assert.notEqual(v.crampKey({ posture: 'wide', row: 751, scenes: 8, pedals: 12 }), v.crampKey({ posture: 'wide', row: 809, scenes: 8, pedals: 12 }))
    assert.equal(v.crampKey({ posture: 'wide', row: 751.4, scenes: 8, pedals: 12 }), v.crampKey({ posture: 'wide', row: 751, scenes: 8, pedals: 12 }))
    /* Stage: the key from the counts, asked before the view; seen after the plan; set by an effect only when it changes. */
    const stage = flat('mobile/src/screens/Stage.js')
    assert.match(stage, /const crampAt = crampKey\(\{ posture, row: viewRoom\.row, scenes: sceneShape\(caps\)\.count, pedals: blocks\.length \}\)/)
    assert.ok(stage.indexOf('const crampAt = ') < stage.indexOf('const bigView = '))
    assert.match(stage, /const listCramped = listCramps\(\{ view, fold: viewRoom\.fold, sideWide, plan: fillOwn \}\)/)
    assert.ok(stage.indexOf('const listCramped = ') > stage.indexOf('const fillOwn ='))
    assert.match(stage, /if \(listCramped && crampedAt !== crampAt\) setCrampedAt\(crampAt\)/)
  })

  test('big views: the list\'s lanes are never thrown away when the plan flips', () => {
    const stage = flat('mobile/src/screens/Stage.js')
    /* LaneStack with `keep` is one View in both states: only its style moves. */
    assert.match(stage, /function LaneStack\(\{ on, wide, gap, keep = false, children \}\) \{ if \(keep\) return <View style=\{on \? \{ width: wide, gap \} : LANES\}>\{children\}<\/View>/)
    assert.match(stage, /<LaneStack keep=\{sideWide > 0\} on=\{sideWide > 0 && !knobsLane/, 'the outer stack can drop its View when the plan flips')
    assert.doesNotMatch(stage, /<LaneStack keep=\{(?!sideWide > 0\})/, 'keep given to another stack, which would wrap the lanes for every account')
    assert.equal(stage.split('<LaneStack keep=').length - 1, 1)
  })

  test('big views: the list\'s line is a thumb wide and its guide stops where the list lands', async () => {
    const v = await lib()
    assert.equal(v.LINE_HIT, 44)
    assert.equal(v.lineHitLeft(220), 220 + 12 - 22, 'the hold centred on the gap')
    assert.equal(v.lineHitLeft(220) + v.LINE_HIT / 2, 220 + v.COLUMN_GAP / 2)
    /* The guide: a drag of 500 from 220 on an 11-inch iPad on its side stops at the list's most, not 720. */
    assert.equal(v.listGuideDx({ line: 220, dx: 500, row: 1148 }), v.LIST_MOST - 220)
    assert.equal(v.listGuideDx({ line: 220, dx: -150, row: 1148 }), v.LIST_LEAST - 220)
    assert.equal(v.listGuideDx({ line: 220, dx: 40, row: 1148 }), 40)
    assert.equal(v.listGuideDx({ line: 220, dx: 40, row: 1148, fold: true }), 0, 'a line that moves on a fold')
    for (const dx of [-400, -60, 0, 30, 90, 300, 900]) {
      assert.equal(220 + v.listGuideDx({ line: 220, dx, row: 1148 }), v.listLineEnds({ line: 220, dx, row: 1148 }), `the guide and the landing differ at ${dx}`)
    }
    const line = flat('mobile/src/components/ListLine.js')
    assert.match(line, /onPanResponderMove: \(_e, g\) => \{ const n = now\.current dx\.setValue\(listGuideDx\(\{ line: n\.line, dx: g\.dx, row: n\.row, fold: n\.fold \}\)\) \}/)
    assert.doesNotMatch(line, /dragHolds/)
    assert.match(line, /style=\{\{ position: 'absolute', left: lineHitLeft\(line\), top: 0, width: LINE_HIT, height \}\}/)
    assert.match(line, /left: LINE_HIT \/ 2 - 1, width: 2/, 'the guide off the hold\'s middle')
  })

  test('big views: a tap loads, a scroll never does', () => {
    const list = flat('mobile/src/components/PresetList.js')
    assert.equal(list.split('onPick(').length - 1, 1, 'the list loads from somewhere else')
    const press = list.slice(list.indexOf('const press = (n, on) =>'), list.indexOf('const ended ='))
    assert.match(press, /^const press = \(n, on\) => \{ if \(on\) return if \(!listTapLoads\(\{ now: Date\.now\(\), scrolledAt: scrolledAt\.current, moving: moving\.current \}\)\) return thud\(\) hands\.current\.onPick\(n\) countUse\('preset-tile'\) \}/, 'a load before the scroll is asked')
    for (const handler of ['onScroll=', 'onScrollBeginDrag=', 'onScrollEndDrag=', 'onMomentumScrollBegin=', 'onMomentumScrollEnd=', 'onTouchStart=']) {
      const at = list.indexOf(handler)
      assert.ok(at > 0, handler)
      const body = list.slice(at, list.indexOf('}}', at))
      assert.doesNotMatch(body, /onPick|goTo|press\(/, `${handler} loads a preset`)
    }
    /* The list scrolls itself only to the preset playing, on its first layout or with no hands on it. */
    const centres = list.split('centre(').length - 1
    assert.equal(centres, 3, 'the list scrolls itself somewhere new')
    assert.match(list, /if \(listFollows\(\{ now, touchedAt: touchedAt\.current, moving: moving\.current \}\)\) \{ pending\.current = null centre\(current, true\)/)
    assert.match(list, /if \(listFollows\(\{ now: Date\.now\(\), touchedAt: touchedAt\.current, moving: moving\.current \}\)\) centre\(n, true\)/)
    assert.match(list, /if \(laid\.current\) return laid\.current = true if \(current !== null\) centre\(current, false\)/)
  })

  test('big views: no name is asked of the unit from Play', () => {
    for (const file of ['mobile/src/components/PresetList.js', 'mobile/src/components/ListLine.js']) {
      const src = read(file)
      assert.doesNotMatch(src, /\bwant\(|wantOnly|useNames\(|refresh\(|FlatList|VirtualizedList/, file)
      assert.doesNotMatch(src, /from '\.\.\/lib\/(device|relay|presetNames)'/, file)
    }
    const stage = flat('mobile/src/screens/Stage.js')
    const drawn = stage.slice(stage.indexOf('const presetColumnDrawn ='), stage.indexOf('return ( <View style={{ flex: 1 }}>'))
    assert.doesNotMatch(drawn, /\bwant\(|wantOnly|useNames\(|refresh\(/)
    assert.match(drawn, /nameOf=\{nameOf\}/)
  })

  test('big views: the Layout page', async () => {
    const v = await lib()
    const page = flat('mobile/src/components/PlayLayout.js')
    assert.match(page, /const \{ posture, room \} = layoutRoom\(\{ said, frame, os: Platform\.OS \}\) return \{ said, posture, room, view: loadView\(sync, posture, room\), place: loadPlace\(sync\) \}/)
    assert.match(page, /const views = viewsFor\(posture, room\)\.filter\(\(v\) => v !== 'switches' \|\| mirrors \|\| view === 'switches'\)/)
    assert.match(page, /onPress=\{\(\) => saveView\(v, posture, sync, room\)\}/)
    assert.match(page, /\{countMatters\(view\) \? \( <> <Text style=\{\[HEADING, \{ color: color\.silkFaint \}\]\}>\{HOW_MANY\}<\/Text>/)
    assert.match(page, /\{showsWord\(view\)\}/)
    assert.match(page, /const \{ across, parts \} = pictureOf\(view, place\)/)
    /* Why Play draws another than the one picked, worked out here since Play is not on the screen: too little room, or something open beside Play. Never on a phone. */
    assert.match(page, /const big = posture !== 'phone' const cramped = said\.side !== true && said\.kept === view && said\.why === 'room' const alone = big \? bigDrawn\(view, \{ posture, room, cramped \}\) : \{ view, why: null \}/)
    assert.match(page, /const beside = big && said\.side === true \? \(said\.posture === 'phone' \? viewDrawn\(loadView\(sync, 'phone'\), \{ plain: false, short: said\.low \}\) : bigDrawn\(view, \{ posture, room, inSide: true \}\)\.view\) : view/)
    assert.match(page, /const held = alone\.why === 'room' \? HELD_WORDS\.room\(viewWord\(alone\.view, place\)\) : beside !== view \? HELD_WORDS\.side\(viewWord\(beside, place\)\) : null/)
    assert.equal(v.HELD_WORDS.side(v.viewWord('top', 'top')), 'With something open beside Play, Play shows Presets on top. Your pick comes back when Play has the screen again.')
    /* The page reads and sends nothing: what is picked is written to the device alone. */
    assert.doesNotMatch(page, /from '\.\.\/lib\/(relay|bluetooth|bleLink|presetNames)'/)
    assert.deepEqual([...page.matchAll(/import \{ ([^}]*) \} from '\.\.\/lib\/device'/g)].map((m) => m[1]), ['slotCount'])
    const said = flat('mobile/src/lib/usePlayViews.js')
    assert.match(said, /export function notePlayPosture\(posture, more = null\)/)
    assert.match(said, /if \(Object\.keys\(next\)\.every\(\(k\) => now\[k\] === next\[k\]\)\) return/)
  })

  test('big views: numbers held equal', async () => {
    const v = await lib()
    const sides = await import('../mobile/src/lib/twoSides.js')
    assert.equal(v.REST_LEAST, sides.SIDE_LEAST)
    assert.ok(v.LIST_ROW >= 44, 'a row under a thumb')
    assert.match(read('mobile/src/lib/theme.js'), new RegExp(`xl: ${v.COLUMN_GAP},`), 'the gap is not the theme\'s xl')
    assert.match(read('mobile/src/lib/features.js'), /export const PLAY_VIEWS_FOR_EVERYONE = true\n/)
    assert.doesNotMatch(read('mobile/src/lib/playView.js'), /^import /m)
    const words = [...Object.values(v.BIG_VIEW_WORDS), v.HELD_WORDS.side('Presets on top'), v.HELD_WORDS.room('All three'), v.LAYOUT_TITLE, v.LAYOUT_NOTE('iPad'), v.LIST_SHOWS]
    for (const w of words) assert.doesNotMatch(w, /—|–/, `a dash in "${w}"`)
    for (const file of ['mobile/src/components/PresetList.js', 'mobile/src/components/ListLine.js']) assert.doesNotMatch(read(file), /—/, `an em dash in ${file}`)
  })
}
