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
