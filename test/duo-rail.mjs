/*
 * On an iPhone Duo the top bar's buttons stand in the system's side strip, under its clock and
 * battery, as the Claude app's do (Justin, 21 December 2026).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

export function run(test) {
  test('duo rail: the side the system keeps its bar on puts the top bar down that strip, where it is a button wide', async () => {
    const { railSideOf, railOn } = await import('../mobile/src/lib/barEdge.js')
    assert.equal(railSideOf('trailing'), 'right')
    assert.equal(railSideOf('leading'), 'left')
    assert.equal(railSideOf('unspecified'), null)
    assert.equal(railSideOf(null), null)
    assert.equal(railOn('right', 84), 'right')
    assert.equal(railOn('right', 20), null, 'a strip too narrow for a button')
    assert.equal(railOn(null, 84), null)
    const bar = read('mobile/src/components/TopBar.js')
    assert.match(bar, /const rail = railAsked && railWide >= 44 && \(!lead \|\| railLead\) \? railAsked : null/)
    assert.match(bar, /slim \? SLIM : null, rail \? railStyle\(rail, railWide\) : null\]\}/)
    assert.match(bar, /const showPhoto = !rail && /)
    assert.match(bar, /function Notes\(\{ rail, children \}\) \{\s*return rail \? <View pointerEvents="box-none" style=\{railNotes\(rail\)\}>\{children\}<\/View> : children/, 'a note still hangs under a bar that is a column')
    /* The unit is a round like the rest, by the pill's own button, and the three buttons are drawn bigger there (22 December 2026). */
    assert.match(read('mobile/src/components/RailUnit.js'), /return cloneElement\(\s*children,/)
    assert.equal((bar.match(/<InRail rail=\{rail\}>/g) || []).length, 3)
    const app = read('mobile/App.js')
    assert.match(app, /const barSide = useBarSide\(\)/)
    assert.match(app, /rail=\{barSide\}/)
  })
}
