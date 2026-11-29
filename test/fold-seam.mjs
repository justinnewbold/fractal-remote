/**
 * A screen with a fold down its middle (mobile/src/lib/foldSeam.js), and
 * Play's tiles either side of it (lib/squarePlay tilePlan `seam`).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const ASK = { gap: 8, head: 26, between: 16, beside: 24 }

export function run(test) {
  test('fold seam: the Duo opened sideways and an Android fold opened have one, and nothing else does', async () => {
    const f = await import('../mobile/src/lib/foldSeam.js')
    /* The Duo, as his picture has it: 867 across less the strip, 84 down the right. */
    assert.equal(f.foldSeam({ os: 'ios', wide: true, across: 867, tall: 600, left: 0, right: 84 }), true)
    assert.equal(f.foldSeam({ os: 'ios', wide: true, across: 867, tall: 600, left: 84, right: 0 }), true)
    /* An iPad either way up, an iPhone on its side (the same down both sides), the Duo upright. */
    assert.equal(f.foldSeam({ os: 'ios', wide: true, across: 1194, tall: 760, left: 0, right: 0 }), false)
    assert.equal(f.foldSeam({ os: 'ios', wide: true, across: 832, tall: 380, left: 62, right: 62 }), false)
    assert.equal(f.foldSeam({ os: 'ios', wide: true, across: 669, tall: 800, left: 0, right: 84 }), false)
    /* A Pixel Fold opened and held sideways; not upright, not a tablet on its side, not a phone. */
    assert.equal(f.foldSeam({ os: 'android', wide: true, across: 841, tall: 610 }), true)
    assert.equal(f.foldSeam({ os: 'android', wide: true, across: 673, tall: 780 }), false)
    assert.equal(f.foldSeam({ os: 'android', wide: true, across: 1280, tall: 740 }), false)
    assert.equal(f.foldSeam({ os: 'android', wide: true, across: 411, tall: 800 }), false)
    /* Never in a side of two, never before Play is opened up or measured, never in the browser. */
    assert.equal(f.foldSeam({ os: 'ios', wide: true, inSide: true, across: 867, tall: 600, right: 84 }), false)
    assert.equal(f.foldSeam({ os: 'ios', wide: false, across: 867, tall: 600, right: 84 }), false)
    assert.equal(f.foldSeam({ os: 'ios', wide: true, across: 867, tall: 0, right: 84 }), false)
    assert.equal(f.foldSeam({ os: 'web', wide: true, across: 867, tall: 600, right: 84 }), false)
    assert.doesNotMatch(read('mobile/src/lib/foldSeam.js'), /^import /m)
  })

  test('fold seam: side by side the two halves are equal, so the gap between them is the fold; one over the other every row is an even count', async () => {
    const r = await import('../mobile/src/lib/squarePlay.js')
    /* His picture: eight scenes and twelve pedals on the Duo. Without the seam every tile is one width, and the halves are three sevenths and four. */
    const was = r.tilePlan({ width: 751, room: 310, scenes: 8, pedals: 12, ...ASK })
    assert.equal(was.scene.wide, was.pedal.wide)
    assert.equal(was.half, undefined)
    const now = r.tilePlan({ width: 751, room: 310, scenes: 8, pedals: 12, seam: true, ...ASK })
    assert.equal(now.beside, true)
    assert.equal(now.half, Math.floor((751 - 24) / 2))
    for (const [cols, wide] of [[now.sceneCols, now.scene.wide], [now.chainCols, now.pedal.wide]]) {
      const grid = r.gridWide(cols, wide, 8)
      assert.ok(grid <= now.half && grid > now.half - cols, `a half's tiles are ${grid} across in a half of ${now.half}`)
    }
    /* Over a sweep: with the seam no grid is ever wider than its half, and a stacked row is never an odd count of more than one. */
    for (const width of [700, 751, 809, 900]) {
      for (const room of [240, 310, 420]) {
        for (const scenes of [0, 1, 4, 8]) {
          for (const pedals of [0, 1, 3, 4, 7, 12, 16]) {
            const plan = r.tilePlan({ width, room, scenes, pedals, seam: true, ...ASK })
            if (!plan || plan.scrolls) continue
            if (plan.beside) {
              assert.ok(plan.half > 0)
              assert.ok(r.gridWide(plan.sceneCols, plan.scene.wide, 8) <= plan.half)
              assert.ok(r.gridWide(plan.chainCols, plan.pedal.wide, 8) <= plan.half)
            } else {
              assert.equal(plan.half, undefined)
              if (scenes > 1) assert.equal(plan.sceneCols % 2, 0, `${scenes} scenes ${plan.sceneCols} across on a fold`)
              if (pedals > 1) assert.equal(plan.chainCols % 2, 0, `${pedals} pedals ${plan.chainCols} across on a fold`)
            }
          }
        }
      }
    }
    /* And with no seam asked for, every answer is the one it always was. */
    for (const args of [{ width: 1148, room: 560, scenes: 8, pedals: 7 }, { width: 780, room: 898, scenes: 4, pedals: 4 }]) {
      assert.deepEqual(r.tilePlan({ ...args, seam: false, ...ASK }), r.tilePlan({ ...args, ...ASK }))
    }

    /* Play asks, centres itself on the screen for it, and gives each half its half. */
    const stage = read('mobile/src/screens/Stage.js').replace(/\s+/g, ' ')
    assert.ok(stage.includes('const seam = bigTiles && !lined && foldSeam({ os: Platform.OS, wide: shape.wide, inSide, across: playWidth, tall: playTall, left: insets.left, right: insets.right })'))
    assert.ok(stage.includes('const fillEdge = lined || seam ? foldInset(insets.left, insets.right) : fold'))
    assert.ok(stage.includes('const centre = lined || seam ? foldInset(insets.left, insets.right) : fold'))
    assert.ok(stage.includes('{ width: fill.beside && fill.half ? fill.half : cols > 0 ? gridWide(cols, wide, space.sm) : fillRow }'))
  })
}

/**
 * The scenes stay up beside a block's knobs (Stage `laneStack`, tilePlan
 * `stacked`): the column beside the panel is the scenes over the pedals.
 */
export function runLaneStack(test) {
  test('knobs panel: the column beside it holds the scenes over the pedals, never side by side, down to its own least tile', async () => {
    const { tilePlan, SQUARE_LEAST } = await import('../mobile/src/lib/squarePlay.js')
    const ask = { gap: 8, head: 26, between: 16, beside: 24 }
    /* An AM4 on the Duo opened: four scenes and four pedals in about half the screen. */
    const am4 = tilePlan({ width: 420, room: 400, scenes: 4, pedals: 4, ...ask, stacked: true, least: 56 })
    assert.equal(am4.beside, false)
    assert.equal(am4.scrolls, false)
    assert.ok(am4.sceneCols > 0 && am4.chainCols > 0)
    for (const k of [am4.scene, am4.pedal]) assert.ok(k.wide >= 56 && k.high >= 56)
    /* Asked the usual way the same room may go side by side; stacked never does, at any size. */
    for (const [w, h, s, p] of [[420, 400, 4, 4], [900, 500, 8, 12], [600, 700, 8, 6], [1200, 300, 4, 4]]) {
      const plan = tilePlan({ width: w, room: h, scenes: s, pedals: p, ...ask, stacked: true, least: 56 })
      assert.equal(plan.beside, false, `${w}x${h} went side by side`)
    }
    /* Eight scenes over twelve pedals in a shorter column fit under the usual least and not at it. */
    const ax3 = tilePlan({ width: 420, room: 340, scenes: 8, pedals: 12, ...ask, stacked: true, seam: true, least: 56 })
    assert.equal(ax3.scrolls, false)
    assert.ok(Math.min(ax3.scene.high, ax3.pedal.wide) < SQUARE_LEAST)
    assert.ok(ax3.sceneCols % 2 === 0 && ax3.chainCols % 2 === 0, 'the rows are not even counts')
    assert.equal(tilePlan({ width: 420, room: 340, scenes: 8, pedals: 12, ...ask, stacked: true, seam: true }).scrolls, true)
    /* And with nothing said, tilePlan is what it was. */
    assert.deepEqual(tilePlan({ width: 900, room: 500, scenes: 8, pedals: 12, ...ask }), tilePlan({ width: 900, room: 500, scenes: 8, pedals: 12, ...ask, stacked: false, least: SQUARE_LEAST }))
    const stage = read('mobile/src/screens/Stage.js')
    assert.match(stage, /const laneStack = laneBoth && !laneBoth\.scrolls \? laneBoth : null\n/)
    assert.match(stage, /seam: even,\s*stacked: true,\s*least: LANE_LEAST/)
    assert.match(stage, /const laneBoth = laneEven && laneEven\.scrolls \? laneAsk\(false\) : laneEven\n/)
    assert.match(stage, /<LaneStack on=\{Boolean\(knobsLane && laneStack\)\} wide=\{laneWide\} gap=\{fillAsk\.between\}>/)
    assert.match(stage, /return on \? <View style=\{\{ width: wide, gap \}\}>\{children\}<\/View> : children/)
  })
}

/** A sheet's way out says Done, and its grabber pulls it down (components/Sheet). */
export function runSheetPull(test) {
  test('a sheet: its way out says Done, and a pull down on the grabber closes it, far enough or fast enough, never while it is locked', async () => {
    const sheet = read('mobile/src/components/Sheet.js')
    assert.match(sheet, />Done<\/Text>/)
    assert.doesNotMatch(sheet, />✕<\/Text>/)
    /* The rule, run. */
    const src = sheet.match(/export const PULL_CLOSES = (\d+)[\s\S]*?export const FLICK_CLOSES = ([\d.]+)[\s\S]*?export const pullCloses = (.*)\n/)
    const PULL_CLOSES = Number(src[1])
    const FLICK_CLOSES = Number(src[2])
    const pullCloses = new Function('PULL_CLOSES', 'FLICK_CLOSES', `return ${src[3]}`)(PULL_CLOSES, FLICK_CLOSES)
    assert.equal(pullCloses(PULL_CLOSES + 1, 0), true)
    assert.equal(pullCloses(PULL_CLOSES - 10, 0), false, 'a short slow pull closes the sheet')
    assert.equal(pullCloses(30, FLICK_CLOSES + 0.2), true, 'a flick down does not close it')
    assert.equal(pullCloses(4, 5), false, 'a tap on the grabber closes it')
    assert.equal(pullCloses(-200, -3), false, 'a pull up closes it')
    /* The handler is made once: what it reaches is read from a ref, and a locked sheet takes no pull. */
    assert.match(sheet, /pull\.current = \{ onClose, locked \}/)
    assert.match(sheet, /onStartShouldSetPanResponder: \(\) => !pull\.current\.locked,/)
    assert.match(sheet, /if \(pullCloses\(g\.dy, g\.vy\)\) pull\.current\.onClose\?\.\(\)/)
    assert.match(sheet, /onPanResponderMove: \(e, g\) => drag\.setValue\(Math\.max\(0, g\.dy\)\)/, 'the sheet can be pulled up off its place')
    assert.match(sheet, /<View \{\.\.\.grab\.panHandlers\} hitSlop=\{GRAB_SLOP\}/)
    assert.match(sheet, /<Animated\.View style=\{\{ transform: \[\{ translateY: drag \}\] \}\}>/)
    /* And it comes up in its place the next time it opens. */
    assert.match(sheet, /if \(open\) drag\.setValue\(0\)/)
  })
}
