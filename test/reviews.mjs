/*
 * ASKING FOR A REVIEW (lib/review-rules, 23 December 2026): the row that
 * opens the store's page, and the store's own stars, asked for after a save
 * and never by a card of the app's own.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const RULES = '../mobile/src/lib/review-rules.js'
const DAY = 24 * 60 * 60 * 1000
const NOON = new Date(2026, 11, 23, 12).getTime()

export function run(test) {
  test('reviews: due after four different days with a unit, and not again for 120 days', async () => {
    const { ASK_AGAIN_DAYS, readKept, reviewDue, withDay } = await import(RULES)
    let kept = readKept(null)
    for (let d = 0; d < 3; d++) kept = withDay(withDay(kept, NOON + d * DAY), NOON + d * DAY + 1000)
    assert.equal(kept.days.length, 3, 'a day counted twice')
    assert.equal(reviewDue(kept, NOON + 3 * DAY), false, 'asked too soon')
    kept = withDay(kept, NOON + 3 * DAY)
    assert.equal(reviewDue(kept, NOON + 3 * DAY), true)
    assert.equal(withDay(kept, NOON + 9 * DAY), kept, 'it goes on writing days it does not need')
    const asked = { ...kept, askedAt: NOON }
    assert.equal(reviewDue(asked, NOON + (ASK_AGAIN_DAYS - 1) * DAY), false)
    assert.equal(reviewDue(asked, NOON + ASK_AGAIN_DAYS * DAY), true)
    assert.equal(reviewDue(asked, NOON - 5 * DAY), true, 'a clock put right means never again')
    for (const bad of ['', 'x', '[]', '{"days":"a","askedAt":"b"}', '{"days":[1,"2026-1-1"]}']) assert.deepEqual(readKept(bad), { days: [], askedAt: 0 }, bad)
  })

  test('reviews: the row opens this device’s own store, and names no other', async () => {
    const { RATE_ROW, REVIEW_PAGE, rateLine } = await import(RULES)
    const { STORE_PAGE } = await import('../mobile/src/lib/store-rule.js')
    assert.equal(REVIEW_PAGE.ios, `${STORE_PAGE.ios}?action=write-review`)
    assert.equal(REVIEW_PAGE.android, STORE_PAGE.android)
    assert.ok(!/google|play/i.test(rateLine('ios')) && !/app store/i.test(rateLine('android')))
    assert.equal(RATE_ROW, 'Rate Fractal Remote')
    assert.match(read('mobile/src/screens/Settings.js'), /<SetupRow title=\{RATE_ROW\} status=\{rateLine\(Platform\.OS\)\} onPress=\{openReviewPage\} \/>/)
  })

  test('reviews: the stars come after a save, only with a real unit, nothing tapped since, and only from the store’s own part', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'reviews-'))
    const put = (name, text) => writeFileSync(join(dir, name), text)
    put('package.json', '{"type":"module"}')
    put('review-rules.js', read('mobile/src/lib/review-rules.js').replace('AFTER_SAVE_MS = 4000', 'AFTER_SAVE_MS = 5'))
    put('savedToast.js', read('mobile/src/lib/savedToast.js'))
    put('bench.js', "export const b = { m: {}, hears: null, opened: [], asked: 0, can: true, rig: { unit: 'present', simulated: false }, app: { currentState: 'active' }, part: null }")
    put('stubs.js', [
      "import { b } from './bench.js'",
      "export default { getItem: async (k) => b.m[k] ?? null, setItem: async (k, v) => void (b.m[k] = v) }",
      'export const requireOptionalNativeModule = () => b.part',
      "export const AppState = b.app\nexport const Platform = { OS: 'ios' }\nexport const Linking = { openURL: async (u) => void b.opened.push(u) }",
      "export const logDebug = () => {}\nexport const onDebugLog = (fn) => void (b.hears = fn)\nexport const getState = () => b.rig\nexport const PLAY_APP_LINK = 'market://x'"
    ].join('\n'))
    put('reviews.js', read('mobile/src/lib/reviews.js').replace(/from '(@react-native-async-storage\/async-storage|expo|react-native|\.\/debugLog|\.\/rig|\.\/store-rule)'/g, "from './stubs.js'").replace("'./review-rules'", "'./review-rules.js'").replace("'./savedToast'", "'./savedToast.js'").replace('setInterval(look, DAY_LOOK_MS)', ''))
    const at = (f) => pathToFileURL(join(dir, f)).href
    const { b } = await import(at('bench.js'))
    const { showSaved } = await import(at('savedToast.js'))
    const { REVIEW_KEY } = await import(at('review-rules.js'))
    b.part = { isAvailableAsync: async () => b.can, requestReview: async () => void (b.asked += 1) }
    b.m[REVIEW_KEY] = JSON.stringify({ days: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'], askedAt: 0 })
    const { openReviewPage, startReviews } = await import(at('reviews.js'))
    await startReviews()
    const wait = () => new Promise((r) => setTimeout(r, 30))
    assert.equal(b.asked, 0, 'asked as the app opens')
    b.rig.simulated = true; showSaved('Saved'); await wait()
    assert.equal(b.asked, 0, 'asked in the demo')
    b.rig.simulated = false; showSaved('Saved'); b.hears({ source: 'tap', message: 'press Next' }); await wait()
    assert.equal(b.asked, 0, 'asked over somebody still playing')
    b.can = false; showSaved('Saved'); await wait()
    assert.equal(b.asked, 0, 'asked where the store cannot')
    assert.equal(JSON.parse(b.m[REVIEW_KEY]).askedAt, 0, 'and counted as asked')
    b.can = true; showSaved('Saved'); await wait(); showSaved('Saved'); await wait()
    assert.equal(b.asked, 1, 'not once')
    assert.ok(JSON.parse(b.m[REVIEW_KEY]).askedAt > 0)
    await openReviewPage()
    assert.match(b.opened[0], /action=write-review$/)
    assert.match(read('mobile/App.js'), /startPulse\(\)\n[^\n]*\n\s+startReviews\(\)\n/, 'the app never starts it')
  })

  test('reviews: the package waits as a patch for the next build, and says so', () => {
    if (process.env.PENDING_APPLIED === '1' || !existsSync(new URL('../docs/pending/store-review.patch', import.meta.url))) {
      assert.match(read('mobile/package.json'), /"expo-store-review": "~57\.0\.3"/)
      return
    }
    assert.doesNotMatch(read('mobile/package.json'), /expo-store-review/, 'the package is on main: no update reaches the copies in the stores')
    assert.match(read('docs/pending/store-review.patch'), /^\+\s+"expo-store-review": "~57\.0\.3",$/m)
    assert.match(read('docs/pending/README.md'), /^\| `store-review\.patch` \|.*\| \*\*android and ios\*\*/m)
  })
}
