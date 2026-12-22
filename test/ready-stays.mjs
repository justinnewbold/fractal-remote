import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

export function run(test) {
  test('new-version card: one already up when the rig connects stays five seconds, once, and none is put over a connected rig', async () => {
    const { READY_STAYS_MS, stayNext } = await import('../mobile/src/lib/readyStays.js')
    assert.equal(READY_STAYS_MS, 5000)
    const at = { ready: true, onPlay: true, connected: false }
    const on = { ...at, connected: true }
    assert.equal(stayNext('no', at), 'up')
    assert.equal(stayNext('up', on), 'staying', 'it goes the moment the rig connects')
    assert.equal(stayNext('staying', on), 'staying')
    assert.equal(stayNext('no', on), 'no', 'a download landing on a connected rig brings the card up')
    assert.equal(stayNext('staying', { ...on, ready: false }), 'spent', 'put away with its ✕ and still there')
    assert.equal(stayNext('staying', { ...on, onPlay: false }), 'spent')
    assert.equal(stayNext('up', { ...at, onPlay: false }), 'no')
    for (const s of [at, on]) assert.equal(stayNext('spent', s), 'spent', 'it comes round again mid-song')
    const here = read('mobile/src/lib/readyStaysHere.js')
    assert.match(here, /if \(now !== was\) setWas\(now\)/)
    assert.match(here, /setTimeout\(\(\) => setWas\('spent'\), READY_STAYS_MS\)/)
    const app = read('mobile/App.js')
    assert.match(app, /const readyStays = useReadyStays\(\{ onPlay: screen === 'stage', connected: link\.link === 'connected' \}\)\n/)
  })
}
