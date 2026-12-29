/*
 * PLAY IN ONE HALF OF THE iPHONE DUO HELD UPRIGHT (mobile/src/lib/squarePlay.js
 * halfPlan; screens/Stage `stacked`; App.js `stackSides`): "Need to make it
 * more like an iPad view on the top type screen" (Justin, 23 December 2026,
 * his Axe-Fx III with the pedals cut off and Swap under the Live pill). And
 * the words of Laptop mode and Stage view, which are sized to their room.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const flat = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ')
/* What Stage hands it on his Duo: 637 across, 256 from the headings to the foot of the page. */
const HIS = { width: 637, room: 256, gap: 8, head: 26, between: 16, beside: 24 }

export function run(test) {
  test('the Duo’s half: an iPad’s shape, scenes beside pedals in level rows, with nothing to scroll and no tile a thumb would miss', async () => {
    const { HALF_LEAST, HALF_SCENE, gridTall, gridWide, halfPlan } = await import('../mobile/src/lib/squarePlay.js')
    /* His own preset: eight scenes and twelve pedals, three rows of each, every tile one size. */
    const his = halfPlan({ ...HIS, scenes: 8, pedals: 12 })
    assert.deepEqual([his.beside, his.sceneCols, his.chainCols, his.scrolls], [true, 3, 4, false])
    assert.deepEqual(his.scene, his.pedal)
    for (const scenes of [0, 4, 8]) {
      for (let pedals = scenes ? 0 : 1; pedals <= 20; pedals++) {
        const p = halfPlan({ ...HIS, scenes, pedals })
        const at = `${scenes} scenes and ${pedals} pedals`
        assert.equal(p.scrolls, false, `${at} scroll`)
        const kinds = [[scenes, p.sceneCols, p.scene], [pedals, p.chainCols, p.pedal]].filter(([n]) => n)
        for (const [, , t] of kinds) assert.ok(t.wide >= HALF_LEAST && t.high >= HALF_LEAST, `${at}: a tile of ${t.wide} by ${t.high}`)
        const wide = kinds.map(([, cols, t]) => gridWide(cols, t.wide))
        const tall = kinds.map(([n, cols, t]) => HIS.head + gridTall(Math.ceil(n / cols), t.high))
        assert.ok((p.beside ? wide[0] + wide[1] + HIS.beside : Math.max(...wide)) <= HIS.width, `${at} run off the side`)
        assert.ok((p.beside ? Math.max(...tall) : tall.reduce((a, b) => a + b) + (kinds.length - 1) * HIS.between) <= HIS.room, `${at} run under the buttons`)
        if (p.beside) assert.ok(p.scene.wide >= HALF_SCENE, `${at}: a scene too narrow for its name`)
      }
    }
    /* A long chain leaves a scene no room for its name beside it, so the scenes go over the pedals in one row. */
    const long = halfPlan({ ...HIS, scenes: 8, pedals: 16 })
    assert.deepEqual([long.beside, long.sceneCols, long.chainCols], [false, 8, 8])
  })

  test('the Duo’s half: only beside a tool with the fold across; six short buttons in one row, the preset up in the bar, and round icons there', () => {
    const app = flat(read('mobile/App.js'))
    const stage = flat(read('mobile/src/screens/Stage.js'))
    assert.match(app, /const stackSides = stacked && twoSidesUp /)
    assert.match(app, /stacked=\{stackSides && playBeside\}/)
    assert.match(app, /\{stackSides && !sideFull \? <PlayHead onOpenPresets=\{demo \|\| link\.link === 'connected' \? \(\) => setScreen\('presets'\) : null\} \/> : null\}/)
    for (const kind of ['pick', 'split', 'full', 'swap']) assert.match(app, new RegExp(`<RailIcon bar=\\{stackSides\\} kind="${kind}"`), `${kind} is not an icon there`)
    assert.match(stage, /stacked = false, /, 'every other Play is told nothing')
    assert.match(stage, /\? \(stacked \? halfPlan : steady \? steadyPlan : tilePlan\)\(\{ width: fillRow,/)
    assert.match(stage, /if \(stacked\) Object\.assign\(footing, \{ oneRow: true, lined: false, foot: LOW_HEAD, snug: true \}\)/)
    assert.match(stage, /const headOver = headUp \|\| \(stacked && awake\) /)
    assert.match(stage, /sayPlayHead\( headOver \? \{/)
    assert.match(stage, /setlists: stacked \? null : order \?/)
    assert.match(flat(read('mobile/src/components/PlayHead.js')), /\{head\.setlists === null \? null : <Press caption="Setlists"/)
    assert.doesNotMatch(read('mobile/src/components/SidesLead.js'), /stacked/, 'the words that ran under the pill are still there')
    /* A tile of a scene with little height keeps its height: less round the words, no rule, a third line. */
    assert.match(stage, /bar=\{!stacked\} snug=\{stacked\}/)
    const tile = flat(read('mobile/src/components/Tile.js'))
    assert.match(tile, /snug = false, /)
    assert.match(tile, /paddingVertical: cornered \? space\.xs : space\.sm, \.\.\.\(snug \? SNUG : null\),/)
  })

  test('Laptop mode and Stage view: words sized to their room are not made bigger again by the device’s own text size', () => {
    for (const [file, sizes] of [['LaptopView', ['nameSize', 'sceneSize', 'nextSize']], ['StageView', ['nameSize', 'sceneSize', 'nextSize', 'Math.max(font.small']]]) {
      const src = flat(read(`mobile/src/components/${file}.js`))
      for (const size of sizes) {
        const at = src.indexOf(`fontSize: ${size}`)
        assert.ok(at > 0, `${file} has no ${size}`)
        const tag = src.slice(src.lastIndexOf('<Text', at), at)
        assert.match(tag, /^<Text allowFontScaling=\{false\} /, `${file}: ${size} grows with the text size and runs off the screen`)
      }
    }
  })
}
