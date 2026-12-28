import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

/*
 * CHECK THE WATCH (lib/watchCheck, components/WatchCheck): "not connecting,
 * not responding to touches. How can we diagnose this?" (Justin, 28 December
 * 2026.) The steps and the pretend picture here; that nothing reaches the
 * unit while it runs is run on the bridge itself (test/link-now.mjs).
 */
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const load = async () => ({ ...(await import(`data:text/javascript,${encodeURIComponent(read('mobile/src/lib/watchCheck.js'))}`)), ...(await import('../shared/watch-link.mjs')) })

export function run(test) {
  test('the watch’s check: the steps tick as the watch gets through, and say what to do until then', async () => {
    const m = await load()
    const steps = (o) => m.checkSteps({ now: 10_000, ...o })
    assert.deepEqual(steps({}).map((s) => s.done), [false, false, false])
    assert.doesNotMatch(steps({})[0].body, /Google Play/, 'an iPhone is told of Google Play')
    assert.equal(steps({ missing: 'Look there.' })[0].body, 'Look there.')
    assert.deepEqual(steps({ paired: true }).map((s) => s.done), [true, false, false])
    /* A watch that has spoken has the app, whatever the phone's own list says. */
    assert.deepEqual(steps({ heardAt: 9_500 }).map((s) => s.done), [true, true, false])
    assert.match(steps({ heardAt: 9_500 })[1].body, /just now/)
    assert.match(steps({ heardAt: 4_000 })[1].body, /6 seconds ago/)
    assert.deepEqual(steps({ heardAt: 9_500, tapped: 'Test 2' }).map((s) => s.done), [true, true, true])
    /* The tap it asks for is on the page it sends. */
    assert.ok(m.CHECK_SCENES.some((s) => steps({})[2].body.includes(s)))
  })

  test('the watch’s check: the picture is one a watch draws, Scenes first and shown whatever is hidden', async () => {
    const m = await load()
    const s = m.watchState(m.checkPicture({ scene: 2, takesPages: true }))
    assert.deepEqual([s.linked, s.scene, s.scenes.length, s.pages[0]], [true, 2, 4, 'scenes'])
    assert.ok(!s.hidden.includes('scenes') && !s.hidden.includes('presets'))
    assert.deepEqual([...s.pages].sort(), [...m.WATCH_PAGES].sort())
    /* A watch that does not take its pages from the phone is sent neither. */
    const old = m.watchState(m.checkPicture({}))
    assert.ok(!('pages' in old) && !('hidden' in old))
    assert.equal(m.watchState(m.checkPicture({ over: true })).linked, false)
    assert.equal(m.checkTapped({ do: 'scene', index: 3 }), 'Test 4')
    for (const cmd of [null, { do: 'here' }, { do: 'hello' }, { do: 'scene', index: 9 }]) assert.equal(m.checkTapped(cmd), null)
  })

  test('the watch’s check is on the watch’s page, ends with the page, and never says the unit was touched', () => {
    const page = read('mobile/src/components/WatchCheck.js')
    assert.match(page, /useEffect\(\(\) => end, \[\]\)/, 'leaving the page does not end the check')
    assert.match(read('mobile/src/screens/Settings.js'), /<WatchTunerStays \/>[\s\S]{0,400}<WatchCheck \/>/)
    assert.match(read('mobile/src/lib/watchCheck.js'), /Nothing in this check is sent to your unit\./)
  })
}
