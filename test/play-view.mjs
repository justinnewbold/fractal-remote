import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const flat = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ')
const store = () => {
  const kept = new Map()
  return { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), kept }
}

/* lib/layoutRoom, run, with every rule it reads beside it: copies as they are but for the '.js' Node wants on an import. */
async function layoutRules() {
  const dir = mkdtempSync(join(tmpdir(), 'layout-room-'))
  const done = new Set()
  const bring = (name) => {
    if (done.has(name)) return
    done.add(name)
    const src = read(`mobile/src/lib/${name}.js`)
    writeFileSync(join(dir, `${name}.js`), src.replace(/from '\.\/(\w[\w-]*)'/g, "from './$1.js'"))
    for (const [, next] of src.matchAll(/^(?:import|export)[^\n]*from '\.\/(\w[\w-]*)'/gm)) bring(next)
  }
  try {
    bring('layoutRoom')
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
    return await import(pathToFileURL(join(dir, 'layoutRoom.js')).href)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/* Play's views: preset tiles on Play, and the Layout page in Settings that picks them (mobile/src/lib/playView.js). */
export function run(test) {
  test('play view: each picture on the Layout page is a fixed width in a row that wraps, and a wide one never leaves its tile', () => {
    const src = read('mobile/src/components/PlayLayout.js')
    /* From a basis of nought each name was measured a letter wide, and the rows grew off a Duo's sheet (19 December 2026). */
    assert.match(src, /\.\.\.\(width \? \{ width \} : least \? \{ flexGrow: 1, flexShrink: 1, flexBasis: least \} : \{ flex: 1 \}\)/)
    assert.match(src, /flexWrap: 'wrap', alignItems: 'flex-start'/, 'a picture is stretched to the tallest in its row')
    assert.match(src, /width=\{tileWide\}/, 'the wrapping pictures are not a fixed width')
    /* Three across in half an opened iPhone Duo (about 358 points of row), so every layout is in sight. */
    assert.match(src, /const LEAST = 100\n/)
    assert.equal(Math.max(2, Math.floor((358 + 8) / (100 + 8))), 3)
    /* A screen on its side was drawn 134 across in a tile of 100, over its neighbors (an iPad, 29 December 2026). */
    const space = { xs: 4, sm: 8 }
    const code = src.slice(src.indexOf('const TALL = 84'), src.indexOf('function Picture('))
    const picture = new Function(`${code}\nreturn picture`)()
    const edge = new Function('space', `return ${/const TILE_EDGE = ([^\n]+)/.exec(src)[1]}`)(space)
    assert.ok(edge >= 2 * space.xs + 3, 'a picture runs into the tile’s own border')
    const roomy = Number(/const ROOMY = (\d+)/.exec(src)[1])
    const roomyLeast = Number(/const ROOMY_LEAST = (\d+)/.exec(src)[1])
    for (let wide = 280; wide <= 1340; wide += 1) {
      const least = wide >= roomy ? roomyLeast : 100
      const across = Math.max(2, Math.floor((wide + 8) / (least + 8)))
      const tile = Math.floor((wide - 8 * (across - 1)) / across)
      for (const side of [true, false]) {
        const size = picture(side, tile - edge)
        assert.ok(size.width <= tile - edge && size.height <= 84, `a picture ${size.width} by ${size.height} in a tile of ${tile}, a row of ${wide}`)
      }
      assert.ok(across * tile + 8 * (across - 1) <= wide)
    }
    assert.match(src, /most=\{tileWide - TILE_EDGE\}/)
    /* Each picture is a small phone with Play's parts in it (20 December 2026): squares for tiles, numbered scenes, round switches, the button row. */
    assert.match(src, /<Squares key=\{part\} part=\{part\} flex=\{flex\} numbered=\{part === 'scenes'\} \/>/)
    assert.match(src, /part === 'switches' \? \(\s*<Switches key=\{part\} flex=\{flex\} \/>/)
    assert.match(src, /\{view === 'setlist' \? \(/, 'Setlist’s picture does not show its song’s name')
    assert.match(src, /<Text numberOfLines=\{2\}/, 'a picture’s name can grow without end')
  })

  test('play view: Settings knows how the device is held, by Play’s own word where it still holds and by Play’s own rules where it does not', async () => {
    const { layoutRoom, FOOT_STRIP } = await layoutRules()
    const v = await import('../mobile/src/lib/playView.js')
    const say = (over) => ({ posture: 'phone', across: 0, side: false, row: 0, fold: false, low: false, kept: null, drawn: null, why: null, ...over })
    const phone = { posture: 'phone', room: undefined }
    /* Nothing said, nothing measured; a phone; a phone on its side, whose Play has no layout of its own. */
    assert.deepEqual(layoutRoom(), phone)
    assert.deepEqual(layoutRoom({ said: say(), frame: { width: 393, height: 740 }, os: 'ios' }), phone)
    assert.deepEqual(layoutRoom({ said: say({ posture: 'wide', across: 832, low: true, row: 800 }), frame: { width: 440, height: 850 }, os: 'ios' }), phone, 'a phone set upright again was offered an iPad’s layouts')
    assert.deepEqual(layoutRoom({ said: say(), frame: { width: 832, height: 340, left: 62, right: 62 }, os: 'ios' }), phone)
    assert.deepEqual(layoutRoom({ said: say({ posture: 'wide', across: 832, low: true, row: 800 }), frame: { width: 832, height: 340, left: 62, right: 62 }, os: 'ios' }), phone, 'a phone on its side was taken for a big screen by Play’s own word')
    /* An iPad before Play has been drawn, both ways up: the very posture and row Play will say. */
    const wide = layoutRoom({ said: say(), frame: { width: 1194, height: 760, left: 0, right: 0 }, os: 'ios' })
    assert.deepEqual(wide, { posture: 'wide', room: { row: 1148, fold: false, low: false } })
    assert.ok(v.viewsFor(wide.posture, wide.room).includes('three'))
    assert.deepEqual(layoutRoom({ said: say(), frame: { width: 834, height: 1120 }, os: 'ios' }), { posture: 'tall', room: { row: 802, fold: false, low: false } })
    /* Play's word, while the frame is as wide as Play was: taken whole. */
    const heard = say({ posture: 'tall', across: 673, row: 641, fold: false })
    assert.deepEqual(layoutRoom({ said: heard, frame: { width: 673.4, height: 745 }, os: 'android' }), { posture: 'tall', room: { row: 641, fold: false, low: false } })
    /* The device turned with Settings open: worked out afresh. */
    assert.equal(layoutRoom({ said: say({ posture: 'wide', across: 1194, row: 1148 }), frame: { width: 834, height: 1120 }, os: 'ios' }).posture, 'tall')
    /* Said from a side of two, which is not the whole screen: never taken for it. */
    assert.equal(layoutRoom({ said: say({ posture: 'phone', across: 597, side: true }), frame: { width: 1194, height: 760 }, os: 'ios' }).posture, 'wide')
    assert.equal(layoutRoom({ said: say({ posture: 'wide', across: 700, side: true, row: 668 }), frame: { width: 700, height: 1000 }, os: 'ios' }).posture, 'tall')
    /* The Duo opened: its fold, by the strip down one side, and the row Play has with its padding. */
    const duo = layoutRoom({ said: say(), frame: { width: 867, height: 600, left: 0, right: 84 }, os: 'ios' })
    assert.deepEqual(duo, { posture: 'wide', room: { row: 751, fold: true, low: false } })
    assert.deepEqual([...v.viewsFor('wide', duo.room)], ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches', 'beside', 'list'])
    /* The strip of buttons under an opened-up Play is not Play's height: a near-square screen is judged as Play judges itself. A button's 56 and 8 over and under it. */
    assert.equal(FOOT_STRIP, 72)
    assert.match(read('mobile/src/lib/theme.js'), /export const TAP = 56\b/)
    assert.equal(layoutRoom({ said: say(), frame: { width: 700, height: 700 + FOOT_STRIP - 1 }, os: 'android' }).posture, 'wide')
    assert.equal(layoutRoom({ said: say(), frame: { width: 700, height: 700 + FOOT_STRIP + 1 }, os: 'android' }).posture, 'tall')
    /* Play says it each time it changes, in a side or not; App hands Settings its frame, both of the Duo's halves with it. */
    const stage = flat('mobile/src/screens/Stage.js')
    assert.match(stage, /notePlayPosture\(posture, \{ across: widthKey, side: inSide === true, row: viewRow, fold: viewFold, low: brief, kept: viewKept, drawn: viewKept !== null \? view : null, why: bigView\?\.why \?\? null \}\), \[posture, widthKey, inSide, viewRow, viewFold, brief, viewKept, view, bigView\?\.why\]/)
    assert.match(flat('mobile/App.js'), /<SettingsPage key=\{settingsVisit\}[\s\S]{0,900} frame=\{frame\} /)
    assert.equal(flat('mobile/src/components/DuoSettings.js').split('<Settings {...props}').length - 1, 2, 'a half of the Duo’s Settings is not handed what the other is')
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

  test('play view: every account’s, picked in Settings → Appearance → Layout and nowhere on Play, and with the switch off nothing changes for any account but his', () => {
    assert.match(read('mobile/src/lib/features.js'), /export const PLAY_VIEWS_FOR_EVERYONE = true\n/, 'Play\'s layouts are shut to customers again: tell Justin first')
    assert.match(flat('mobile/src/lib/usePlayViews.js'), /export const usePlayViews = \(\) => \{ const his = useBluetoothAdmin\(\) return PLAY_VIEWS_FOR_EVERYONE \|\| his \}/)
    /* "take it off of the Play screen header" (Justin, 29 December 2026). */
    const bar = flat('mobile/src/components/TopBar.js')
    assert.doesNotMatch(bar, /PlayView|PlayLayout|usePlayViews|viewHere|onPlay/, 'the layout button is back on the top bar')
    assert.match(bar, /const PHOTO = 30 /, 'the photo is not the size of the round of glass behind the speaker and the gear')
    const settings = flat('mobile/src/screens/Settings.js')
    const looks = settings.slice(settings.indexOf('<Group title="Appearance"'), settings.indexOf("{page === 'account' ? ("))
    assert.match(looks, /^<Group title="Appearance" hint=\{PLAY_SCREEN_HINT\}> \{\s*\} \{layoutRow\.open \? <SetupRow title=\{LAYOUT_TITLE\} status=\{layoutRow\.line\} onPress=\{\(\) => setPage\('layout'\)\} \/> : null\} <SetupRow title="Tiles & scenes"/, 'Layout is not first under Appearance, or is drawn for an account without it')
    assert.match(settings, /\{page === 'layout' && layoutRow\.open \? \( <> \{head\(LAYOUT_TITLE, 'back'\)\} <PlayLayout frame=\{frame\} \/> <\/> \) : null\}/)
    assert.match(settings, /const layoutRow = useLayoutRow\(frame\)/)
    assert.match(flat('mobile/src/components/PlayLayout.js'), /export function useLayoutRow\(frame\) \{ const open = usePlayViews\(\) const \{ view, place \} = usePicked\(frame\) return \{ open, line: viewWord\(view, place\) \} \}/)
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
    const sheet = flat('mobile/src/components/PlayLayout.js')
    assert.match(sheet, /\{placeMatters\(view\) \? \( <> <Text style=\{\[HEADING, \{ color: color\.silkFaint \}\]\}>\{PRESETS_GO\}<\/Text>/, 'the place is offered for a view it changes nothing in')
    assert.match(sheet, /onPress=\{\(\) => savePlace\(p, sync\)\}/)
  })
}
