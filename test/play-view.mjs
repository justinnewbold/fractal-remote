import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const flat = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ')
const store = () => {
  const kept = new Map()
  return { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), kept }
}

/* Play's views: preset tiles on Play, and the round View button (mobile/src/lib/playView.js). */
export function run(test) {
  test('play view: the View sheet\'s pictures start at their least width in a row that wraps, never at nought', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('../mobile/src/components/PlayViewButton.js', import.meta.url), 'utf8')
    /* From a basis of nought each name was measured a letter wide, and the rows grew off a Duo's sheet (19 December 2026). */
    assert.match(src, /\.\.\.\(width \? \{ width \} : grow \? \(least \? \{ flexGrow: 1, flexShrink: 1, flexBasis: least \} : \{ flex: 1 \}\) : null\)/)
    assert.match(src, /flexWrap: 'wrap', alignItems: 'flex-start'/, 'a picture is stretched to the tallest in its row')
    assert.match(src, /width=\{tileWide\}/, 'the wrapping pictures are not a fixed width')
    /* Three across in half an opened iPhone Duo (about 358 points of row), so every view is in sight. */
    assert.match(src, /const LEAST = 100\n/)
    assert.equal(Math.max(2, Math.floor((358 + 8) / (100 + 8))), 3)
    assert.match(src, /tall=\{wraps \? 84 : 72\}/, 'the small phones are not drawn at their size')
    /* Each picture is a small phone with Play's parts in it (20 December 2026): squares for tiles, numbered scenes, round switches, the button row. */
    assert.match(src, /aspectRatio: across \? 1\.6 : 0\.56/)
    assert.match(src, /<Squares key=\{part\} part=\{part\} flex=\{flex\} numbered=\{part === 'scenes'\} \/>/)
    assert.match(src, /part === 'switches' \? \(\s*<Switches key=\{part\} flex=\{flex\} \/>/)
    assert.match(src, /\{view === 'setlist' \? \(/, 'Setlist’s picture does not show its song’s name')
    assert.match(src, /<Text numberOfLines=\{2\}/, 'a picture’s name can grow without end')
    assert.doesNotMatch(src, /flex: grow \? 1 : undefined/)
  })
  test('play view: each way of holding the device keeps its own view, and is offered only what it can draw', async () => {
    const v = await import('../mobile/src/lib/playView.js')
    assert.equal(v.postureOf({ wide: false, across: 390, tall: 700 }), 'phone')
    assert.equal(v.postureOf({ wide: true, across: 1100, tall: 700 }), 'wide')
    assert.equal(v.postureOf({ wide: true, across: 700, tall: 900 }), 'tall')
    assert.equal(v.postureOf({ wide: true, across: 700, tall: 0 }), 'wide', 'a height not measured yet')
    assert.deepEqual([...v.viewsFor('phone')], ['rig', 'top', 'both', 'presets', 'scenes', 'stomps', 'setlist', 'switches'])
    assert.deepEqual([...v.viewsFor('wide')], ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'])
    assert.deepEqual([...v.viewsFor('tall')], ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'])
    const s = store()
    assert.equal(v.loadView(s, 'phone'), 'rig', 'Play is not as it was until a view is chosen')
    assert.equal(v.saveView('presets', 'phone', s), true)
    assert.equal(v.loadView(s, 'phone'), 'presets')
    assert.equal(v.loadView(s, 'wide'), 'rig', 'a phone\'s view was carried to a big screen')
    assert.equal(v.saveView('both', 'wide', s), false, 'a big screen kept a view it is not offered')
    s.setItem(v.viewKey('wide'), 'presets')
    assert.equal(v.loadView(s, 'wide'), 'rig', 'a view kept by hand that the posture cannot draw was drawn')
    assert.equal(v.loadSource(s), 'around')
    assert.equal(v.loadCount(s), 8)
    assert.equal(v.saveCount(5, s), false)
    assert.equal(v.saveCount(12, s), true)
    assert.equal(v.loadCount(s), 12)
    assert.equal(v.saveSource('starred', s), true)
    assert.equal(v.loadSource(s), 'starred')
    assert.equal(v.loadView({ getItem() { throw new Error('no') } }, 'phone'), 'rig')
  })

  test('play view: the two views that hide something are only a plain phone page\'s, and a phone on its side stays as it was', async () => {
    const v = await import('../mobile/src/lib/playView.js')
    for (const view of v.VIEWS) assert.equal(v.viewDrawn(view, { plain: true }), view)
    assert.equal(v.viewDrawn('both', { plain: false }), 'top')
    assert.equal(v.viewDrawn('presets', { plain: false }), 'top')
    assert.equal(v.viewDrawn('rig', { plain: false }), 'rig')
    for (const view of v.VIEWS) assert.equal(v.viewDrawn(view, { plain: false, short: true }), 'rig')
    assert.equal(v.viewDrawn('nonsense'), 'rig')
    assert.deepEqual(v.VIEWS.map((x) => [v.showsPresets(x), v.showsScenes(x), v.showsPedals(x)]), [
      [false, true, true],
      [true, true, true],
      [true, true, false],
      [true, false, false],
      [false, true, false],
      [false, false, true],
      [false, true, false],
      [false, false, false]
    ])
    /* Scenes only and Stomps only fall back to Play as it was, never to preset tiles (14 December 2026). */
    assert.equal(v.viewDrawn('scenes', { plain: false }), 'rig')
    assert.equal(v.viewDrawn('stomps', { plain: false }), 'rig')
    assert.deepEqual(v.bigDrawn('scenes', { inSide: true }), { view: 'rig', why: 'side' })
    assert.deepEqual(v.bigDrawn('stomps', {}), { view: 'stomps', why: null })
    /* The Setlist view: the song big and what is next, the scenes, no pedals (14 December 2026). */
    assert.equal(v.songBig('setlist'), true)
    assert.equal(v.songBig('rig'), false)
    assert.equal(v.viewDrawn('setlist', { plain: false }), 'rig')
    const stage = readFileSync(new URL('../mobile/src/screens/Stage.js', import.meta.url), 'utf8')
    assert.ok(stage.includes("{songBig(view) && ahead.shown ? <Press label={`Next: ${ahead.shown}`} after={chevronIcon} height={TAP} onPress={() => void step(1)} accessibilityLabel={ahead.said} /> : null}"))
  })

  test('play view: the tiles are a page that holds the preset the unit is on, and stand still while it moves within the page', async () => {
    const v = await import('../mobile/src/lib/playView.js')
    const around = (current, count = 8, slots = 512) => v.tilesFor({ source: 'around', count, current, slots }).numbers
    assert.deepEqual(around(47), [40, 41, 42, 43, 44, 45, 46, 47])
    assert.deepEqual(around(40), around(47), 'the tiles moved when the preset moved within its page')
    assert.deepEqual(around(48), [48, 49, 50, 51, 52, 53, 54, 55])
    assert.deepEqual(around(510), [504, 505, 506, 507, 508, 509, 510, 511])
    assert.deepEqual(around(102, 4, 104), [100, 101, 102, 103])
    assert.deepEqual(around(1, 16, 5), [0, 1, 2, 3, 4], 'tiles past the last preset')
    assert.deepEqual(around(null, 4), [0, 1, 2, 3])
    assert.deepEqual(v.tilesFor({ source: 'around', count: 8, current: 3, slots: 0 }).numbers, [], 'tiles before the unit said how many presets it has')
    for (let n = 0; n < 512; n++) assert.ok(around(n, 12).includes(n), `preset ${n} is not among its own tiles`)
  })

  test('play view: a setlist, the starred and one color are paged the same way, and fall back to the presets around this one when empty', async () => {
    const v = await import('../mobile/src/lib/playView.js')
    const order = [30, 4, 200, 17, 9, 88]
    const set = v.tilesFor({ source: 'setlist', count: 4, current: 9, slots: 512, order })
    assert.deepEqual(set, { numbers: [9, 88], source: 'setlist', fell: false })
    assert.deepEqual(v.tilesFor({ source: 'setlist', count: 4, current: 4, slots: 512, order }).numbers, [30, 4, 200, 17], 'a setlist is not in its own order')
    assert.deepEqual(v.tilesFor({ source: 'setlist', count: 4, current: 300, slots: 512, order }).numbers, [30, 4, 200, 17], 'off the setlist, its first page')
    assert.deepEqual(v.tilesFor({ source: 'setlist', count: 4, current: 9, slots: 512, order: null }), { numbers: [8, 9, 10, 11], source: 'around', fell: true })
    assert.deepEqual(v.tilesFor({ source: 'starred', count: 4, current: 9, slots: 512, starred: [70, 3, 9, 3, 600, -1, 2.5] }).numbers, [3, 9, 70], 'the starred are not in slot order, once each, and only real slots')
    assert.equal(v.tilesFor({ source: 'starred', count: 4, current: 9, slots: 512, starred: [] }).fell, true)
    assert.deepEqual(v.tilesFor({ source: 'colour', count: 4, current: 9, slots: 512, sameColour: [5, 9, 12, 40, 41] }).numbers, [5, 9, 12, 40])
    assert.equal(v.tilesFor({ source: 'colour', count: 4, current: 9, slots: 512, sameColour: [] }).source, 'around')
    for (const s of ['setlist', 'starred', 'colour']) assert.ok(v.SOURCE_EMPTY[s], `no words for an empty ${s}`)
  })

  test('play view: how many tiles to a row, and how tall, for each view', async () => {
    const v = await import('../mobile/src/lib/playView.js')
    assert.equal(v.presetCols('top', { posture: 'phone', count: 8 }), 4)
    assert.equal(v.presetCols('both', { posture: 'phone', count: 8 }), 2)
    assert.equal(v.presetCols('presets', { posture: 'phone', count: 8 }), 2)
    assert.equal(v.presetCols('top', { posture: 'wide', count: 16 }), 8)
    assert.equal(v.presetCols('top', { posture: 'wide', count: 4 }), 4)
    assert.equal(v.presetCols('top', { posture: 'tall', count: 12 }), 6)
    assert.equal(v.presetTall({ view: 'top', room: 900, presetRows: 2 }), v.TOP_TILE, 'the block on top is not a fixed height')
    /* Alone: four rows share 600 with three gaps of 8, less the spare point. */
    assert.equal(v.presetTall({ view: 'presets', room: 600, presetRows: 4, gap: 8 }), 143)
    assert.equal(v.presetTall({ view: 'presets', room: 100, presetRows: 4, gap: 8 }), v.TILE_LEAST, 'a tile under a thumb\'s 44')
    /* With the scenes: half of 600 for four rows of each. */
    assert.equal(v.presetTall({ view: 'both', room: 600, presetRows: 4, sceneRows: 4, gap: 8, most: 96 }), 68)
    assert.equal(v.presetTall({ view: 'both', room: 2000, presetRows: 2, sceneRows: 2, gap: 8, most: 96 }), 96)
    assert.equal(v.presetTall({ view: 'both', room: 0, presetRows: 4, sceneRows: 4, plainTall: 72 }), 72, 'before Play is measured')
    assert.equal(v.presetTall({ view: 'presets', room: 600, presetRows: 4, plainTall: 72, fit: false }), 72, 'Fit off still filled the screen')
    /* The rows and their gaps never come to more than the room they were given. */
    for (let room = 300; room < 1000; room += 13) {
      for (const rows of [1, 2, 4, 6, 8]) {
        const tall = v.presetTall({ view: 'presets', room, presetRows: rows, gap: 8 })
        if (tall > v.TILE_LEAST) assert.ok(rows * tall + (rows - 1) * 8 <= room, `${rows} rows of ${tall} in ${room}`)
      }
    }
  })

  test('play view: his account only, the button between the speaker and the gear on Play, and nothing changes for any other account', () => {
    assert.match(read('mobile/src/lib/features.js'), /export const PLAY_VIEWS_FOR_EVERYONE = false\n/, 'Play\'s views are open to everybody before he said so')
    assert.match(flat('mobile/src/lib/usePlayViews.js'), /export const usePlayViews = \(\) => \{ const his = useBluetoothAdmin\(\) return PLAY_VIEWS_FOR_EVERYONE \|\| his \}/)
    const bar = flat('mobile/src/components/TopBar.js')
    assert.match(bar, /const viewHere = Boolean\(onPlay\) && views /, 'the View button is drawn off Play, or for an account the views are not open to')
    assert.ok(bar.indexOf('accessibilityLabel="Volume"') < bar.indexOf('{viewHere ? <InRail rail={rail}><PlayViewButton /></InRail> : null}'), 'the View button is before the speaker')
    assert.ok(bar.indexOf('{viewHere ? <PlayViewButton /> : null}') < bar.indexOf('accessibilityLabel="Connection and setup"'), 'the View button is after the gear')
    assert.match(bar, /const PHOTO = 30 /, 'the photo is not the size of the round of glass behind the speaker and the gear')
    assert.match(flat('mobile/src/components/PlayViewButton.js'), /<GlassDisc size=\{30\} box=\{BOX\} \/>/, 'the View button is not the speaker\'s round of glass')
    assert.match(flat('mobile/App.js'), /onPlay=\{screen === 'stage'\}/)
    const stage = flat('mobile/src/screens/Stage.js')
    /* A big screen asks lib/playView bigDrawn (test/play-view-big.mjs); a phone's half is the phone's rule word for word, and an account the views are not open to is 'rig'. */
    assert.match(stage, /const view = playViews \? \(bigView \? bigView\.view : viewDrawn\(loadView\(sync, posture\), \{ plain: posture === 'phone' && !inSide && !low, short: brief \}\)\) : 'rig' /, 'an account the views are not open to is drawn a view')
    assert.match(stage, /const bigView = playViews && posture !== 'phone' \? bigDrawn\(/, 'a phone, or an account the views are not open to, is asked the big screen\'s rule')
    assert.match(stage, /const presetBlockDrawn = showsPresets\(view\) && presetTiles\.numbers\.length \? \( <View key="preset-tiles" onLayout=\{\(e\) => setPresetBlock\(e\.nativeEvent\.layout\.height\)\}> <PresetTiles /)
    assert.match(stage, /onPick=\{\(n\) => goTo\(n\)\}/, 'a preset tile does not load its preset the way Next does')
    /* The tiles never ask the unit for a name: Play is no reason to read a preset mid-song. */
    assert.doesNotMatch(read('mobile/src/components/PresetTiles.js'), /\bwant\(|wantOnly|refresh\(/)
    /* The block runs across both lanes, so its tiles are sized from its own measured width, never only Play's lane (a Pixel Fold's eight tiles filled half the row). */
    assert.match(flat('mobile/src/components/PresetTiles.js'), /const wide = tileWidth\(own \|\| row, cols, space\.sm\)/, 'the preset tiles are sized from the lane, not their own width')
    assert.match(flat('mobile/src/components/PresetTiles.js'), /setOwn\(w\)/)
    assert.doesNotMatch(read('mobile/src/lib/playView.js'), /^import /m, 'the rules import something, so the test no longer runs them whole')
  })

  test('play view: the preset tiles can go under the scenes and pedals, right above the buttons, and the layouts that end at the bottom leave them room', async () => {
    const v = await import('../mobile/src/lib/playView.js')
    const s = store()
    assert.equal(v.loadPlace(s), 'top', 'the tiles moved before anybody chose')
    assert.equal(v.savePlace('middle', s), false)
    assert.equal(v.loadPlace(s), 'top')
    assert.equal(v.savePlace('bottom', s), true)
    assert.equal(v.loadPlace(s), 'bottom')
    s.setItem(v.PLACE_KEY, 'sideways')
    assert.equal(v.loadPlace(s), 'top', 'something kept that is no place')
    /* Only where the tiles share Play with something. */
    assert.equal(v.presetsLow('top', 'bottom'), true)
    assert.equal(v.presetsLow('both', 'bottom'), true)
    assert.equal(v.presetsLow('presets', 'bottom'), false, 'tiles that are the whole page')
    assert.equal(v.presetsLow('rig', 'bottom'), false, 'a Play with no preset tiles')
    assert.equal(v.presetsLow('top', 'top'), false)
    assert.equal(v.presetsLow('top', undefined), false)
    assert.equal(v.viewWord('top', 'top'), 'Presets on top')
    assert.equal(v.viewWord('top', 'bottom'), 'Presets at the bottom', 'the sheet says on top of tiles drawn at the bottom')
    assert.equal(v.viewWord('both', 'bottom'), 'Scenes & presets')
    assert.equal(v.viewWord('presets', 'bottom'), 'Presets only')
    assert.equal(v.viewWord('rig', 'bottom'), 'Scenes & pedals')
    /* What is left under the scenes and pedals: the block and the page's gap, and nothing on top or with no tiles. */
    assert.equal(v.roomUnder({ low: true, shown: true, block: 140, gap: 16 }), 156)
    assert.equal(v.roomUnder({ low: false, shown: true, block: 140, gap: 16 }), 0, 'room left under the lanes for tiles drawn over them')
    assert.equal(v.roomUnder({ low: true, shown: false, block: 140, gap: 16 }), 0, 'room left for tiles that are not drawn')
    assert.equal(v.roomUnder({ low: true, shown: true, block: 0, gap: 16 }), 0, 'not measured yet')
    assert.equal(v.roomUnder(), 0)

    const stage = flat('mobile/src/screens/Stage.js')
    assert.match(stage, /const presetsUnder = presetsLow\(view, loadPlace\(sync\)\) /)
    /* Drawn once: over the lanes, or between them and the buttons. */
    const over = stage.indexOf('{presetsUnder ? null : presetBlockDrawn}')
    const lanes = stage.indexOf('onLayout={(e) => setLanesAt(e.nativeEvent.layout.y)}')
    const under = stage.indexOf('{presetsUnder ? presetBlockDrawn : null}')
    const foot = stage.indexOf('{shape.footFixed ? null : <PlayFoot {...footing} />}')
    assert.ok(over > 0 && lanes > over && under > lanes && foot > under, 'the tiles are not over the scenes or right above the buttons')
    assert.equal(stage.split('presetBlockDrawn}').length - 1 + (stage.split('presetBlockDrawn :').length - 1), 2, 'the block of tiles is drawn somewhere else too')
    assert.match(stage, /const underLanes = roomUnder\(\{ low: presetsUnder, shown: presetTiles\.numbers\.length > 0, block: presetBlock, gap: tight \? space\.md : space\.lg \}\)/)
    assert.match(stage, /const laneRoom = lanesAt > 0 \? viewport - lanesAt - LANE_HEAD - space\.sm - \(tight \? space\.md : space\.lg\) - underLanes : viewport \/ 2 /, 'the lined-up tiles run under the preset tiles')
    assert.match(stage, /const fillRoom = viewport - lanesAt - pageFoot - underLanes /, 'the filled tiles run under the preset tiles')
    const sheet = flat('mobile/src/components/PlayViewButton.js')
    assert.match(sheet, /\{placeMatters\(view\) \? \( <> <Text style=\{\[HEADING, \{ color: color\.silkFaint \}\]\}>\{PRESETS_GO\}<\/Text>/, 'the place is offered for a view it changes nothing in')
    assert.match(sheet, /onPress=\{\(\) => savePlace\(p, sync\)\}/)
  })
}
