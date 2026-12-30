/*
 * The footswitch mirror, one of Play's views (mobile/src/lib/footswitchMirror):
 * each unit's switches in its own rows, an FC-6 or FC-12 for the units that
 * stand at one, and pages of scenes then effects.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

export function run(test) {
  test('footswitch mirror: each unit’s switches, in its own rows, and the FC layouts where they belong', async () => {
    const m = await import('../mobile/src/lib/footswitchMirror.js')
    assert.deepEqual(m.rowsFor('am4', 'unit'), [4])
    assert.deepEqual(m.rowsFor('vp4', 'unit'), [4])
    assert.deepEqual(m.rowsFor('fm3', 'unit'), [3])
    assert.deepEqual(m.rowsFor('fm9', 'unit'), [3, 3, 3], 'an FM9 has nine')
    assert.deepEqual(m.rowsFor('fm3', 'fc12'), [6, 6])
    assert.deepEqual(m.rowsFor('fm9', 'fc6'), [6])
    assert.deepEqual(m.rowsFor('axefxiii', 'unit'), [6], 'an Axe-Fx III has no switches of its own: an FC-6 first')
    assert.deepEqual(m.layoutsFor('axefxiii'), ['fc6', 'fc12'])
    assert.deepEqual(m.layoutsFor('am4'), ['unit'])
    assert.deepEqual(m.rowsFor('axefxii', 'unit'), [], 'a unit the mirror does not know')
    assert.equal(m.switchCount([3, 3, 3]), 9)
  })

  test('footswitch mirror: a VP4 driven as an AM4 has its four switches, and no unit the layouts offer throws', async () => {
    const m = await import('../mobile/src/lib/footswitchMirror.js')
    /* His VP4 (slug vp4am4) closed the app when this view was picked: its layout was offered and had no rows. */
    assert.deepEqual(m.rowsFor('vp4am4', 'unit'), [4])
    for (const slug of ['am4', 'vp4', 'vp4am4', 'fm3', 'fm9', 'axefxiii', 'axefxii', 'nonsense', undefined]) {
      for (const layout of ['unit', 'fc6', 'fc12', null]) {
        const rows = m.rowsFor(slug, layout)
        assert.ok(Array.isArray(rows), `${slug} ${layout}`)
        if (m.layoutsFor(slug).length) assert.ok(rows.length > 0, `${slug} ${layout} is offered, so it has switches`)
      }
    }
  })

  test('footswitch mirror: pages of scenes then effects, as many as there are switches, scenes only on a VP4', async () => {
    const m = await import('../mobile/src/lib/footswitchMirror.js')
    const fm3 = m.pagesFor({ count: 3, scenes: 8, effects: 5 })
    assert.deepEqual(fm3.map((p) => p.name), ['Scenes 1–3', 'Scenes 4–6', 'Scenes 7–8', 'Effects 1–3', 'Effects 4–5'])
    assert.deepEqual(m.pagesFor({ count: 4, scenes: 4, effects: 4, vp4: true }).map((p) => p.kind), ['scenes'])
    assert.equal(m.pageStep(0, -1, fm3), 4, 'Layout ‹ from the first page goes round to the last')
    assert.equal(m.pageStep(4, 1, fm3), 0)
    assert.deepEqual(m.pagesFor({ count: 0, scenes: 8 }), [])
  })

  test('footswitch mirror: the layout is kept per unit, and only one the unit is offered', async () => {
    const m = await import('../mobile/src/lib/footswitchMirror.js')
    const kept = new Map()
    const store = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, v) }
    assert.equal(m.loadLayout(store, 'fm3'), 'unit')
    assert.equal(m.saveLayout(store, 'fm3', 'fc12'), true)
    assert.equal(m.loadLayout(store, 'fm3'), 'fc12')
    assert.equal(m.loadLayout(store, 'fm9'), 'unit', 'one unit’s choice is another’s')
    assert.equal(m.saveLayout(store, 'am4', 'fc6'), false, 'an AM4 is offered no FC')
    /* Three buttons to a phone's row: each label short enough to be read whole. */
    for (const slug of ['fm3', 'fm9', 'axefxiii']) for (const l of m.layoutsFor(slug)) assert.ok(m.layoutLabel(slug, l).length <= 5, `${slug} ${l}: ${m.layoutLabel(slug, l)}`)
    assert.equal(m.layoutLabel('fm9', 'unit'), 'FM9')
    const { readFileSync: file } = await import('node:fs')
    assert.ok(file(new URL('../mobile/src/components/FootswitchMirror.js', import.meta.url), 'utf8').includes('label={layoutLabel(slug, l)}'))
    assert.ok(file(new URL('../mobile/src/screens/Stage.js', import.meta.url), 'utf8').includes('slug={device}'))
    /* A unit with no switches says where another layout is picked. */
    assert.match(m.NO_SWITCHES, /Settings → Appearance → Layout/)
    assert.equal(m.loadLayout(store, 'axefxiii'), 'fc6')
  })

  test('footswitch mirror: Play draws it in the scenes’ and pedals’ place, its switches doing what Play’s tiles do', () => {
    const stage = readFileSync(new URL('../mobile/src/screens/Stage.js', import.meta.url), 'utf8')
    assert.ok(stage.includes("onPress: () => writeScene(i) })"), 'a scene switch does not pick the scene as a scene tile does')
    assert.ok(stage.includes('else writeBypass(idOf(block), !block.bypassed)'))
    assert.ok(stage.includes('{showsSwitches(view) ? ('))
    const view = readFileSync(new URL('../mobile/src/lib/playView.js', import.meta.url), 'utf8')
    assert.ok(view.includes("export const showsSwitches = (view) => view === 'switches'"))
  })
}
