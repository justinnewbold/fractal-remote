/*
 * HOW THE COMPUTER HAS BEEN DOING (lib/pulse-rules, 23 December 2026): when
 * it is asked, and what the log says of the answer.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const RULES = '../mobile/src/lib/pulse-rules.js'
const WORST = { lateMs: 4200, freeMb: 41, swapMb: 380, load: 6.2, tempC: 71, lowPower: false, wifiDbm: -58 }
const PULSE = { minutes: 14, totalMb: 906, cpus: 4, slots: 84, now: null, worst: WORST, drops: [{ agoS: 40, outS: 37, why: 'heartbeat timeout' }] }

export function run(test) {
  test('pulse: a bad spell is a slow answer from the computer, or the computer back after not answering', async () => {
    const { badSpell } = await import(RULES)
    const line = (source, message) => ({ source, message, detail: '' })
    /* From his log, 23 December 2026. */
    assert.equal(badSpell(line('wire', 'PUT /preset/grid/cell — 11876ms')), true)
    assert.equal(badSpell(line('link', 'up — Play is live again')), true)
    for (const e of [line('wire', 'GET /healthz — 2213ms'), line('wire', 'GET /pulse — 9000ms'), line('tap', 'press Next — 8817ms'), line('wire', 'GET /preset failed'), line('link', 'no-answer → connected'), null]) assert.equal(badSpell(e), false, e?.message)
    /* Both are lines the app really writes. */
    assert.ok(read('mobile/src/lib/relay.js').includes('logDebug(\'wire\', `${method} ${path} — ${took}ms`)'))
    assert.ok(read('mobile/src/lib/link.js').includes("'up — Play is live again'"))
  })

  test('pulse: the log says what was wrong with the computer, or that nothing it measures was', async () => {
    const { pulseWords, whatHurt } = await import(RULES)
    assert.deepEqual(pulseWords(PULSE), {
      message: 'it struggled: almost out of memory, frozen for a moment',
      detail: 'the worst of 14 min: held up 4.2 s; 41 of 906 MB free; 380 MB swapped; load 6.2 on 4; 71°C; power fine; Wi-Fi -58 dBm; its connection was lost 40 s ago for 37 s (heartbeat timeout)'
    })
    const well = { ...PULSE, worst: { ...WORST, lateMs: 12, freeMb: 400, lowPower: null, tempC: null, swapMb: null, wifiDbm: null }, drops: [] }
    assert.deepEqual(whatHurt(well), [])
    assert.deepEqual(pulseWords(well), { message: 'nothing it measures was bad', detail: 'the worst of 14 min: held up 0.0 s; 400 of 906 MB free; load 6.2 on 4; no Wi-Fi in use; its own connection was never lost' })
    assert.deepEqual(whatHurt({ worst: { ...WORST, freeMb: 400, lateMs: 0, wifiDbm: -81, lowPower: true, tempC: 83 } }), ['short of power (its power supply or cable)', 'weak Wi-Fi', 'too hot'])
    assert.equal(pulseWords({ ...PULSE, worst: null }).message, 'it has only just started')
    /* An older computer app answers a road it does not know with its web page. */
    for (const old of ['<!doctype html>', null, {}]) assert.match(pulseWords(old).message, /its computer app is older/)
  })

  test('pulse: asked once a spell, through a computer only, and nothing but /pulse', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'pulse-'))
    const put = (name, text) => writeFileSync(join(dir, name), text)
    put('package.json', '{"type":"module"}')
    put('pulse-rules.js', read('mobile/src/lib/pulse-rules.js').replace('ASK_AFTER_MS = 5000', 'ASK_AFTER_MS = 5'))
    put('bench.js', "export const b = { hears: null, said: [], asked: [], link: { link: 'connected', macName: 'pedalboard' }, via: 'computer', app: { currentState: 'active' }, answer: null }")
    put('stubs.js', "import { b } from './bench.js'\nexport const AppState = b.app\nexport const logDebug = (...a) => void b.said.push(a)\nexport const onDebugLog = (fn) => void (b.hears = fn)\nexport const linkState = () => b.link\nexport const linkVia = () => b.via\nexport const remoteRequest = async (p) => { b.asked.push(p); if (b.answer instanceof Error) throw b.answer; return b.answer }")
    put('pulse.js', read('mobile/src/lib/pulse.js').replace(/from '(react-native|\.\/debugLog|\.\/link|\.\/relay)'/g, "from './stubs.js'").replace("'./pulse-rules'", "'./pulse-rules.js'"))
    const { b } = await import(pathToFileURL(join(dir, 'bench.js')).href)
    const { startPulse } = await import(pathToFileURL(join(dir, 'pulse.js')).href)
    const wait = () => new Promise((r) => setTimeout(r, 30))
    const slow = { source: 'wire', message: 'GET /preset — 7040ms' }
    startPulse()
    b.via = 'bluetooth'; b.hears(slow); await wait()
    assert.deepEqual(b.asked, [], 'asked over Bluetooth')
    b.via = 'computer'; b.link = { link: 'no-answer' }; b.hears(slow); await wait()
    assert.deepEqual(b.asked, [], 'asked of a computer that is not answering')
    b.link = { link: 'connected', macName: 'pedalboard' }; b.answer = PULSE
    b.hears(slow); b.hears(slow); await wait(); b.hears(slow); await wait()
    assert.deepEqual(b.asked, ['/pulse'], 'not once a spell')
    assert.equal(b.said.length, 1)
    assert.equal(b.said[0][0], 'computer')
    assert.match(b.said[0][1], /^pedalboard: it struggled: /)
    assert.match(read('mobile/App.js'), /startProblemNotes\(\)\n[^\n]*\n\s+startPulse\(\)\n/, 'the app never starts it')
  })
}
