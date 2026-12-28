/*
 * THE WEAR OS WATCH'S WAY TO GOOGLE PLAY, AND THE WORKFLOW THAT BUILDS IT
 * (W5 and W6 of the Wear OS work, 11 December 2026).
 *
 * scripts/wear-keystore.mjs and scripts/wear-release.mjs only ever run for
 * real on GitHub, with the real Expo token and the real Google key, against
 * the one Play listing customers buy from. So everything they do is run here
 * against a pretend Expo and a pretend Google, with no network: the whole
 * edit (a draft, the track read, the bundle, the release, the commit), every
 * refusal and its words, the key fetched the way eas-cli fetches it, and the
 * keystore opened by the real keytool where this machine has one. And
 * .github/workflows/wear.yml is read as text, as test/structure.mjs and
 * test/mobile.mjs read the others, for the rules a slip there would break:
 * never production, never off main, every secret in one step's environment,
 * the key removed whatever happened, and the bundle kept before it is sent.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { generateKeyPairSync } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const RELEASE = '../scripts/wear-release.mjs'
const KEYSTORE = '../scripts/wear-keystore.mjs'
/* The watch app's version as it is now, and the code Play knows it by (scripts/wear-release.mjs wearVersionCode, target 35): a watch release moves both, and the tests with them. */
const { version: VERSION, rebuild: REBUILD } = JSON.parse(read('wear/version.json'))
const CODE = (await import(RELEASE)).wearVersionCode({ version: VERSION, rebuild: REBUILD }, 35)
const APP = '/androidpublisher/v3/applications/cloud.newbold.fractalremote'
const ROBOT = 'fractal-remote-listing@fractal-remote.iam.gserviceaccount.com'
const WEAR_ROBOT = 'fractal-remote-wear@fractal-remote.iam.gserviceaccount.com'

let made
const throwaway = () => {
  if (!made) made = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
  return made
}
const keyFile = (email = ROBOT) =>
  JSON.stringify({ type: 'service_account', project_id: 'fractal-remote', private_key_id: 'kid-1', private_key: throwaway(), client_email: email })

/* Google's own answer to ERROR_IF_IN_REVIEW, as its reference for edits.commit gives it (read 12 December 2026). */
const IN_REVIEW = { error: { code: 400, message: 'You already have changes in review. Cancel this review or wait for it to complete before you try again.', status: 'FAILED_PRECONDITION', details: [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: 'CHANGES_ALREADY_IN_REVIEW', domain: 'androidpublisher.googleapis.com', metadata: { method: 'edits.commit' } }] } }

const answer = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) })

/**
 * A pretend Google: the token address and the Publisher API's edits. `track`
 * is what wear:internal holds (null: Play has no such track); `refuse` answers one
 * step itself, by its name (upload, track, commit, read, edit).
 */
function pretendGoogle({ track = { track: 'wear:internal', releases: [] }, tracks = ['production', 'internal', 'wear:internal'], refuse = {}, hold = false, reviewing = false } = {}) {
  const calls = []
  const cancelled = []
  let commits = 0
  const fetch = async (url, init = {}) => {
    const u = new URL(url)
    const call = { url: String(url), path: u.pathname, query: Object.fromEntries(u.searchParams), method: init.method ?? 'GET', headers: init.headers ?? {}, body: init.body }
    calls.push(call)
    if (u.hostname === 'oauth2.googleapis.com') return answer(200, { access_token: 'ya29.pretend-token' })
    const p = u.pathname
    const step =
      p.endsWith('/edits') ? 'edit' :
      /\/bundles$/.test(p) ? 'upload' :
      /:commit$/.test(p) ? 'commit' :
      /\/tracks\/[^/]+$/.test(p) && call.method === 'PUT' ? 'track' :
      /\/tracks\/[^/]+$/.test(p) ? 'read' :
      /\/tracks$/.test(p) ? 'list' : call.method === 'DELETE' ? 'delete' : 'other'
    if (refuse[step]) return refuse[step](call)
    if (step === 'edit') return answer(200, { id: 'edit-1' })
    if (step === 'read') return track ? answer(200, track) : answer(404, { error: { message: 'Track not found.' } })
    if (step === 'list') return answer(200, { tracks: tracks.map((t) => ({ track: t })) })
    if (step === 'upload') return answer(200, { versionCode: CODE, sha256: 'x' })
    if (step === 'track') return answer(200, JSON.parse(call.body))
    if (step === 'commit') {
      commits++
      if (hold && !call.query.changesNotSentForReview) return answer(400, { error: { message: 'Changes cannot be sent for review automatically. Please set the query parameter changesNotSentForReview to true.' } })
      /* Google with something of the app's in its review: it says no only when asked to (its default is to cancel that review). */
      if (reviewing && call.query.changesInReviewBehavior === 'ERROR_IF_IN_REVIEW') return answer(400, IN_REVIEW)
      if (reviewing) cancelled.push(call.query.changesInReviewBehavior ?? 'Google’s default')
      return answer(200, { id: 'edit-1' })
    }
    if (step === 'delete') return answer(204, '')
    return answer(500, 'not pretended')
  }
  return { fetch, calls, cancelled, steps: () => calls.filter((c) => !c.url.includes('oauth2')).map((c) => `${c.method} ${decodeURIComponent(c.path.replace(APP, '').replace(/^\/upload/, ''))}`), commits: () => commits }
}

const lines = () => {
  const out = []
  const log = (s) => out.push(String(s))
  log.out = out
  return log
}

/* The bundle is not read from disk in the tests: `read` hands it over. */
const BUNDLE = Buffer.from('PK pretend bundle')
const go = async (over = {}) => {
  const { run } = await import(RELEASE)
  return run({ aab: 'app-release.aab', code: CODE, notes: '', env: { GOOGLE_PLAY_KEY: keyFile() }, read: () => BUNDLE, log: lines(), now: 1_800_000_000_000, ...over })
}
const refusal = async (fn) => {
  try {
    await fn()
  } catch (err) {
    return err.message
  }
  return null
}

export function run(test) {
  test('wear release: the watch’s version code is the build’s own rule, worked out from wear/version.json', async () => {
    const { wearVersionCode, repoVersionCode } = await import(RELEASE)
    assert.equal(wearVersionCode({ version: '3.0.0' }, 35), 350_300_000)
    assert.equal(wearVersionCode({ version: '3.0.99', rebuild: 0 }, 35), 350_300_990)
    assert.equal(wearVersionCode({ version: '3.4.17', rebuild: 2 }, 35), 350_304_172)
    assert.equal(wearVersionCode({ version: '3.0.0' }, 36), 360_300_000, 'a newer target is always a higher code')
    assert.ok(wearVersionCode({ version: '99.99.99', rebuild: 9 }, 99) <= 2_100_000_000, 'past Play’s ceiling')
    for (const bad of ['3.0', '3.00.1', '03.0.0', '3.0.100', 'v3.0.0', '']) assert.throws(() => wearVersionCode({ version: bad }, 35), undefined, `"${bad}" was taken`)
    for (const rebuild of [10, -1, 1.5, '1']) assert.throws(() => wearVersionCode({ version: '3.0.0', rebuild }, 35), undefined, `rebuild ${rebuild} was taken`)
    const here = repoVersionCode()
    assert.equal(here.name, JSON.parse(read('wear/version.json')).version)
    /* The build works the same sum out in Kotlin; a change to one is a change to both. */
    const gradle = read('wear/app/build.gradle.kts')
    assert.match(gradle, /targetSdk\.toLong\(\) \* 10_000_000L \+ major \* 100_000L \+ minor \* 1_000L \+ patch \* 10L \+ rebuild/, 'wear/app/build.gradle.kts works the code out another way')
    /* Far above any code the phone has had: Expo's counter gives small numbers. */
    const phone = [...read('docs/expo-builds.md').matchAll(/version ?code\D{0,20}(\d{2,})/gi)].map((m) => Number(m[1]))
    assert.ok(phone.every((n) => n < here.code), 'a phone code reached the watch’s')
    assert.ok(here.code > 300_000_000)
  })

  test('wear release: only ever the Wear OS internal track, never production', async () => {
    const { TRACK, trackAllowed } = await import(RELEASE)
    assert.equal(TRACK, 'wear:internal')
    for (const t of ['production', 'wear:production', 'wear:beta', 'internal', 'qa', 'WEAR:QA']) assert.equal(trackAllowed(t), false, `${t} is allowed`)
    assert.equal(trackAllowed('wear:internal'), true)
    const src = read('scripts/wear-release.mjs')
    assert.ok(!/['"`](wear:)?production['"`]/.test(src), 'the script names production as a track')
    assert.ok(!/--track/.test(src), 'the script takes a track from its command line')
  })

  test('wear release: the whole edit, in Google’s order, with the bundle’s own bytes', async () => {
    const g = pretendGoogle()
    const records = []
    const masked = []
    const done = await go({ fetch: g.fetch, record: (r) => records.push(r), mask: (t) => masked.push(t), notes: '  Watch release one.  ' })
    assert.deepEqual(g.steps(), [
      'POST /edits',
      'GET /edits/edit-1/tracks/wear:internal',
      'POST /edits/edit-1/bundles',
      'PUT /edits/edit-1/tracks/wear:internal',
      'POST /edits/edit-1:commit'
    ])
    const [token, , , upload, put] = g.calls
    assert.equal(token.url, 'https://oauth2.googleapis.com/token')
    assert.ok(g.calls[2].url.includes('/tracks/wear%3Ainternal'), 'the track’s colon is sent as it is, where Google could read it as a method')
    assert.ok(upload.url.startsWith('https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/cloud.newbold.fractalremote/edits/edit-1/bundles'))
    assert.equal(upload.query.uploadType, 'media')
    assert.equal(upload.headers['Content-Type'], 'application/octet-stream')
    assert.equal(upload.body, BUNDLE, 'the bytes sent are not the bundle')
    assert.equal(upload.headers.Authorization, 'Bearer ya29.pretend-token')
    assert.deepEqual(JSON.parse(put.body), {
      track: 'wear:internal',
      releases: [{ name: `${VERSION} (${CODE})`, versionCodes: [String(CODE)], status: 'completed', releaseNotes: [{ language: 'en-US', text: 'Watch release one.' }] }]
    })
    assert.equal(done.held, false)
    assert.deepEqual(g.calls.at(-1).query, { changesInReviewBehavior: 'ERROR_IF_IN_REVIEW' }, 'a commit could cancel a review in progress (Google’s default does)')
    assert.deepEqual(records, [done])
    assert.equal(done.track, 'wear:internal')
    assert.ok(masked.includes('ya29.pretend-token'), 'the token is not masked')
    assert.ok(g.calls.every((c) => !/production/.test(c.url) && !/production/.test(String(c.body ?? ''))), 'production was named to Google')
  })

  test('wear release: a key, which one, and nothing of it in the log', async () => {
    const { releaseKey } = await import(RELEASE)
    assert.deepEqual(releaseKey({ WEAR_PLAY_KEY: 'a', GOOGLE_PLAY_KEY: 'b' }), { raw: 'a', secret: 'WEAR_PLAY_KEY' })
    assert.deepEqual(releaseKey({ GOOGLE_PLAY_KEY: 'b' }), { raw: 'b', secret: 'GOOGLE_PLAY_KEY' })
    assert.equal(releaseKey({}), null)
    /* The watch's own robot and the listing robot are both taken: which one sends is Justin's call in Play Console. */
    for (const env of [{ WEAR_PLAY_KEY: keyFile(WEAR_ROBOT) }, { GOOGLE_PLAY_KEY: keyFile(ROBOT) }]) {
      const g = pretendGoogle()
      const log = lines()
      await go({ fetch: g.fetch, env, log })
      const who = env.WEAR_PLAY_KEY ? WEAR_ROBOT : ROBOT
      assert.ok(log.out.some((l) => l.includes(who)), `${who} is not named`)
      assert.ok(!log.out.join('\n').includes('PRIVATE KEY') && !log.out.join('\n').includes('ya29'), 'the log carries the key or the token')
    }
    /* None, or a broken one: stopped before Google is asked anything, and the key's text never in the words. */
    const g = pretendGoogle()
    const none = await refusal(() => go({ fetch: g.fetch, env: {} }))
    assert.match(none, /neither WEAR_PLAY_KEY nor GOOGLE_PLAY_KEY/)
    assert.match(none, /wear-release-bundle/, 'no word of the bundle kept to upload by hand')
    const broken = await refusal(() => go({ fetch: g.fetch, env: { WEAR_PLAY_KEY: '{"SECRETBYTES' } }))
    assert.equal(broken, 'WEAR_PLAY_KEY is not a Google service-account key file')
    assert.equal(g.calls.length, 0, 'Google was asked something without a key')
  })

  test('wear release: a bundle whose code is not wear/version.json’s, or not above the track’s, goes nowhere', async () => {
    const g = pretendGoogle()
    const said = await refusal(() => go({ fetch: g.fetch, code: CODE + 10 }))
    assert.match(said, new RegExp(`version code is ${CODE + 10}, and wear/version\\.json makes ${CODE}`))
    assert.equal(g.calls.length, 0)
    for (const have of [CODE, CODE + 10]) {
      const g2 = pretendGoogle({ track: { track: 'wear:internal', releases: [{ versionCodes: [String(have)], status: 'completed' }] } })
      const why = await refusal(() => go({ fetch: g2.fetch }))
      assert.match(why, new RegExp(`already has version code ${have}`))
      assert.match(why, /Move wear\/version\.json on by one/)
      assert.ok(!g2.steps().some((s) => /bundles|:commit|PUT/.test(s)), 'something was sent after the code check')
      assert.equal(g2.steps().at(-1), 'DELETE /edits/edit-1', 'the draft was left open')
    }
    const g3 = pretendGoogle({ track: { track: 'wear:internal', releases: [{ versionCodes: ['350200000'] }] } })
    await go({ fetch: g3.fetch })
    assert.ok(g3.steps().includes('POST /edits/edit-1:commit'), 'a higher code was not sent')
  })

  test('wear release: no Wear OS track, and the tracks Play has are listed, and nothing is sent', async () => {
    const log = lines()
    const g = pretendGoogle({ track: null, tracks: ['production', 'beta', 'internal'] })
    const said = await refusal(() => go({ fetch: g.fetch, log }))
    assert.match(said, /Play has no track called wear:internal/)
    assert.match(said, /Form factors → Add form factor → Wear OS/)
    assert.ok(log.out.includes('The tracks Play has for Fractal Remote: production, beta, internal.'), 'the tracks are not listed')
    assert.deepEqual(g.steps(), ['POST /edits', 'GET /edits/edit-1/tracks/wear:internal', 'GET /edits/edit-1/tracks', 'DELETE /edits/edit-1'])
    /* A 400 that says the track is unknown is the same answer as a 404. */
    const g2 = pretendGoogle({ refuse: { read: () => answer(400, { error: { message: 'Invalid track: wear:internal does not exist' } }) } })
    assert.match(await refusal(() => go({ fetch: g2.fetch })), /Play has no track called wear:internal/)
  })

  test('wear release: refusals say in plain words which tick is missing, and where the bundle is', async () => {
    const denied = () => answer(403, { error: { code: 403, message: 'The caller does not have permission' } })
    for (const step of ['upload', 'track', 'commit', 'edit']) {
      const g = pretendGoogle({ refuse: { [step]: denied } })
      const said = await refusal(() => go({ fetch: g.fetch }))
      assert.match(said, /needs "Release apps to testing tracks" on Fractal Remote/, `${step}: ${said}`)
      assert.match(said, /Play Console → Users and permissions → fractal-remote-listing@fractal-remote\.iam\.gserviceaccount\.com → App permissions/)
      assert.match(said, /wear-release-bundle/)
      assert.match(said, /Internal testing, choose Wear OS only in the list at the top right/)
      assert.ok(!/reviewing something else/.test(said), `${step}: a missing permission is taken for a review in progress`)
      assert.ok(!g.steps().includes('POST /edits/edit-1:commit') || step === 'commit')
      if (step !== 'edit') assert.equal(g.steps().at(-1), 'DELETE /edits/edit-1', `${step}: the draft was left open`)
    }
    const g = pretendGoogle({ refuse: { read: denied } })
    assert.match(await refusal(() => go({ fetch: g.fetch })), /needs "View app information \(read-only\)"/)
    const off = pretendGoogle({ refuse: { edit: () => answer(403, { error: { message: 'Google Play Android Developer API has not been used in project 1 before or it is disabled. SERVICE_DISABLED' } }) } })
    assert.match(await refusal(() => go({ fetch: off.fetch })), /switched off .* Enable/)
    const wrongKey = pretendGoogle({ refuse: { upload: () => answer(400, { error: { message: 'The Android App Bundle was signed with the wrong key. Found: SHA1: 01, expected: SHA1: 02.' } }) } })
    const said = await refusal(() => go({ fetch: wrongKey.fetch }))
    assert.match(said, /not signed with the upload key Play holds/)
    assert.match(said, /App integrity → App signing/)
    const used = pretendGoogle({ refuse: { upload: () => answer(400, { error: { message: 'APK specifies a version code that has already been used.' } }) } })
    assert.match(await refusal(() => go({ fetch: used.fetch })), /Play already has this version code/)
  })

  test('wear release: where Google will not send it for review by itself, it is committed held and said so', async () => {
    const g = pretendGoogle({ hold: true })
    const log = lines()
    const done = await go({ fetch: g.fetch, log })
    assert.equal(done.held, true)
    assert.equal(g.commits(), 2)
    assert.equal(g.calls.at(-1).query.changesNotSentForReview, 'true')
    assert.equal(g.calls.at(-1).query.changesInReviewBehavior, 'ERROR_IF_IN_REVIEW', 'the held commit could cancel a review in progress')
    assert.ok(log.out.some((l) => /Publishing overview → Send changes for review/.test(l)))
    assert.ok(!g.steps().includes('DELETE /edits/edit-1'), 'a committed draft was thrown away')
  })

  test('wear release: while Google reviews something else, the watch is not sent and that review is not cancelled', async () => {
    /*
     * 12 December 2026: the Data safety form had just been sent to Google's
     * review, and the watch's first send was next. Google's default for a
     * commit while something is in review is to CANCEL that review and send
     * everything again (edits.commit, changesInReviewBehavior). On a
     * release day that would send an Android build back to the start of
     * Google's queue for the sake of a watch on a testers' track. So the
     * send asks Google to say no instead, says so in words, and has one
     * box for sending anyway.
     */
    const { reviewBehavior, inReview, explain, GoogleSaid } = await import(RELEASE)
    assert.equal(reviewBehavior(false), 'ERROR_IF_IN_REVIEW')
    assert.equal(reviewBehavior(undefined), 'ERROR_IF_IN_REVIEW')
    assert.equal(reviewBehavior(true), 'CANCEL_IN_REVIEW_AND_SUBMIT')

    const g = pretendGoogle({ reviewing: true })
    const said = await refusal(() => go({ fetch: g.fetch }))
    assert.match(said, /Google is reviewing something else for Fractal Remote right now/)
    assert.match(said, /The watch was not sent, and that review goes on as it was\. Run this again once it is over\./)
    assert.match(said, /"Send it even while Google is reviewing something else" ticked/)
    assert.ok(!/Release apps to testing tracks|upload by hand/.test(said), 'a review in progress is said as a missing tick, or sends him to upload by hand over it')
    assert.equal(g.commits(), 1, 'it tried the commit again another way')
    assert.deepEqual(g.cancelled, [], 'a review in progress was cancelled')
    assert.equal(g.steps().at(-1), 'DELETE /edits/edit-1', 'the draft Google would not take is left open')

    /* The box: asked for in so many words, and only then. Anything but true is no. */
    for (const not of [false, undefined, 'true', 1, 'yes']) {
      const g2 = pretendGoogle({ reviewing: true })
      assert.match(await refusal(() => go({ fetch: g2.fetch, overReview: not })), /reviewing something else/, `overReview ${JSON.stringify(not)} sent over a review`)
      assert.deepEqual(g2.cancelled, [])
    }
    const g3 = pretendGoogle({ reviewing: true })
    const log = lines()
    const done = await go({ fetch: g3.fetch, overReview: true, log })
    assert.equal(done.held, false)
    assert.deepEqual(g3.cancelled, ['CANCEL_IN_REVIEW_AND_SUBMIT'], 'the box did not say so to Google in so many words')
    assert.ok(log.out.some((l) => /Google cancels that review and sends it again with the watch/.test(l)), 'a send over a review says nothing of what it costs')
    assert.ok(!log.out.some((l) => /only on that click/.test(l)), 'a send that went by itself is said as one waiting for a click')
    /*
     * The held way keeps the same word, and says what it means there: with
     * the commit held nothing goes back to Google by itself, the cancelled
     * review included, until Send changes for review is pressed.
     */
    const g4 = pretendGoogle({ hold: true, reviewing: true })
    const log4 = lines()
    const held = await go({ fetch: g4.fetch, overReview: true, log: log4 })
    assert.equal(held.held, true)
    assert.deepEqual(g4.calls.at(-1).query, { changesInReviewBehavior: 'CANCEL_IN_REVIEW_AND_SUBMIT', changesNotSentForReview: 'true' })
    assert.ok(log4.out.some((l) => /Send changes for review\. If Google was reviewing something else, this send cancelled that review, and it goes back to Google with the watch only on that click\./.test(l)), 'held over a review, and nothing says the cancelled review waits for the click too')
    const g5 = pretendGoogle({ hold: true })
    const log5 = lines()
    await go({ fetch: g5.fetch, log: log5 })
    assert.ok(!log5.out.some((l) => /cancelled that review/.test(l)), 'a held send that cancelled nothing says it cancelled a review')

    /* What is and is not that answer: never the hold answer, never a missing permission, never another step's. */
    const at = (step, status, text) => new GoogleSaid({ method: 'POST', path: '/edits/e:commit', status, text, step })
    assert.equal(inReview(at('commit', 400, JSON.stringify(IN_REVIEW))), true)
    assert.equal(inReview(at('commit', 400, 'You already have changes in review.')), true, 'Google’s sentence alone, with no reason beside it')
    assert.equal(inReview(at('commit', 400, '{"error":{"status":"FAILED_PRECONDITION","details":[{"reason":"CHANGES_ALREADY_IN_REVIEW"}]}}')), true, 'Google’s reason alone')
    /* A refusal that only NAMES a review is another matter: waiting does not cure it, and neither does the box. */
    for (const other of [
      'The Data safety form must be completed before changes can be sent for review.',
      'Your app has issues that must be fixed before it can be sent for review.',
      'This release cannot be reviewed: the bundle targets an API level that is too low.'
    ]) {
      assert.equal(inReview(at('commit', 400, other)), false, `taken for a review in progress: ${other}`)
      const words = explain(at('commit', 400, other), { robot: ROBOT })
      assert.ok(!/reviewing something else|Send it even while/.test(words), `he is sent to wait, or to the box, for: ${other}`)
      assert.match(words, /Nothing was sent\./)
    }
    assert.equal(inReview(at('commit', 400, 'Changes cannot be sent for review automatically. Please set the query parameter changesNotSentForReview to true.')), false)
    assert.equal(inReview(at('commit', 403, 'The caller does not have permission to send changes for review')), false)
    assert.equal(inReview(at('upload', 400, 'This bundle is in review')), false)
    assert.equal(inReview(new Error('review')), false)
    assert.match(explain(at('commit', 403, 'The caller does not have permission to send changes for review'), { robot: ROBOT }), /needs "Release apps to testing tracks"/)

    /* main() hands the box over from the workflow's own word for it, and from nothing else. */
    const src = read('scripts/wear-release.mjs')
    assert.match(src, /overReview: process\.env\.WEAR_OVER_REVIEW === 'true',/)
    assert.equal(src.split('changesInReviewBehavior').length - 1 >= 2, true)
    assert.ok(!/:commit'\), \{ step: 'commit' \}/.test(src), 'a commit goes with no word on a review in progress')
    const yml = read('.github/workflows/wear.yml')
    assert.match(yml, /\n {6}over_review:\n {8}description: Send it even while Google is reviewing something else[^\n]+\n {8}type: boolean\n {8}default: false\n/)
    assert.match(yml, /\n {10}WEAR_OVER_REVIEW: \$\{\{ inputs\.over_review \}\}\n/)
    assert.equal(yml.split('inputs.over_review').length - 1, 1, 'the box is read somewhere else too')
  })

  test('wear release: the notes testers read', async () => {
    const { releaseNotes, NOTES_DEFAULT, NOTES_MOST } = await import(RELEASE)
    assert.equal(releaseNotes(''), NOTES_DEFAULT)
    assert.equal(releaseNotes('  a\r\nb '), 'a\nb')
    assert.throws(() => releaseNotes('x'.repeat(NOTES_MOST + 1)), /Play takes 500 at most/)
    assert.equal(releaseNotes('é'.repeat(NOTES_MOST)).length, NOTES_MOST)
    /* House words: no beta, no long dash, a Wear OS watch by that name. */
    assert.ok(!/beta|—|Android Wear\b/i.test(NOTES_DEFAULT))
    assert.match(NOTES_DEFAULT, /Wear OS/)
  })

  test('wear keystore: the request is eas-cli’s, and the default key is the one taken', async () => {
    const { QUERY, OPERATION, EXPO_GRAPHQL, fromExpo, projectFullName, PACKAGE, pickBuildCredentials, fingerprint } = await import(KEYSTORE)
    const app = JSON.parse(read('mobile/app.json')).expo
    assert.equal(projectFullName(), `@${app.owner}/${app.slug}`)
    assert.equal(PACKAGE, app.android.package)
    assert.equal(EXPO_GRAPHQL, 'https://api.expo.dev/graphql')
    assert.equal(OPERATION, 'CommonAndroidAppCredentialsWithBuildCredentialsByApplicationIdentifierQuery')
    for (const part of ['byFullName(fullName: $projectFullName)', 'androidAppCredentials(filter: { applicationIdentifier: $applicationIdentifier, legacyOnly: $legacyOnly })', 'androidAppBuildCredentialsList', 'androidKeystore', 'keystorePassword', 'keyAlias', 'keyPassword', 'sha256CertificateFingerprint', 'isDefault']) {
      assert.ok(QUERY.includes(part), `the request has no ${part}`)
    }
    assert.equal(pickBuildCredentials([{ name: 'b', androidKeystore: {} }, { name: 'a', androidKeystore: {} }]).name, 'a')
    assert.equal(pickBuildCredentials([{ name: 'a', androidKeystore: {} }, { name: 'z', isDefault: true, androidKeystore: {} }]).name, 'z')
    assert.equal(pickBuildCredentials([{ name: 'a' }]), null, 'credentials with no keystore were taken')
    assert.equal(fingerprint('ab'.repeat(32)), Array(32).fill('AB').join(':'))
    assert.equal(fingerprint('nope'), null)

    const calls = []
    const masked = []
    const keystoreB64 = Buffer.from('a keystore').toString('base64')
    const ks = (name, isDefault, pw) => ({ name, isDefault, isLegacy: false, androidKeystore: { type: 'JKS', keystore: keystoreB64, keystorePassword: pw, keyAlias: 'upload', keyPassword: null, sha256CertificateFingerprint: 'AB'.repeat(32) } })
    const expo = (lists) => async (url, init) => {
      const body = JSON.parse(init.body)
      calls.push({ url, headers: init.headers, body })
      const list = lists[body.variables.legacyOnly ? 1 : 0]
      return answer(200, { data: { app: { byFullName: { id: 'p', androidAppCredentials: list ? [{ id: 'c', androidAppBuildCredentialsList: list }] : [] } } } })
    }
    const got = await fromExpo({ token: 'expo-token', fetch: expo([[ks('other', false, 'pw-other'), ks('main', true, 'pw-main')]]), mask: (t) => masked.push(t) })
    assert.equal(calls.length, 1)
    assert.equal(calls[0].url, EXPO_GRAPHQL)
    assert.equal(calls[0].headers.authorization, 'Bearer expo-token')
    assert.equal(calls[0].body.operationName, OPERATION)
    assert.deepEqual(calls[0].body.variables, { projectFullName: projectFullName(), applicationIdentifier: PACKAGE, legacyOnly: false })
    assert.equal(got.storePassword, 'pw-main', 'not the default credentials')
    assert.equal(got.keyPassword, 'pw-main', 'no key password should read as the keystore’s, as Expo’s builds do')
    assert.equal(got.alias, 'upload')
    assert.equal(got.keystore.toString(), 'a keystore')
    assert.equal(got.recorded, fingerprint('AB'.repeat(32)))
    for (const secret of ['expo-token', 'pw-main', keystoreB64]) assert.ok(masked.includes(secret), `${secret.slice(0, 8)} is not masked`)
    /* No current credentials: the legacy ones are asked for, as an older app keeps them. */
    calls.length = 0
    const legacy = await fromExpo({ token: 't', fetch: expo([null, [ks('legacy', false, 'pw-l')]]) })
    assert.deepEqual(calls.map((c) => c.body.variables.legacyOnly), [false, true])
    assert.match(legacy.from, /legacy/)
    assert.match(await refusal(() => fromExpo({ token: 't', fetch: expo([null, null]) })), /Expo holds no Android signing key/)
    /* Expo saying no, or answering in a shape it no longer has, said in words with the way round it. */
    const no = await refusal(() => fromExpo({ token: 'SECRETTOKEN', fetch: async () => answer(200, { errors: [{ message: 'You are not authorized to access this resource', extensions: { errorCode: 'UNAUTHORIZED_ERROR' } }] }) }))
    assert.match(no, /would not hand over .* EXPO_SECRET/)
    assert.match(no, /four WEAR_KEYSTORE secrets/)
    assert.ok(!no.includes('SECRETTOKEN'))
    assert.match(await refusal(() => fromExpo({ token: 't', fetch: async () => answer(200, { errors: [{ message: 'Cannot query field "androidKeystore" on type "X".' }] }) })), /changed its interface/)
    assert.match(await refusal(() => fromExpo({ token: 't', fetch: async () => { throw new Error('ECONNRESET') } })), /could not be reached/)
  })

  test('wear keystore: the override secrets win, and half of them stops the run', async () => {
    const { fromSecrets, SECRET_NAMES } = await import(KEYSTORE)
    assert.deepEqual(SECRET_NAMES, ['WEAR_KEYSTORE_B64', 'WEAR_KEYSTORE_PASSWORD', 'WEAR_KEY_ALIAS', 'WEAR_KEY_PASSWORD'])
    assert.equal(fromSecrets({}), null)
    assert.match(await refusal(async () => fromSecrets({ WEAR_KEYSTORE_B64: 'YQ==' })), /WEAR_KEYSTORE_PASSWORD, WEAR_KEY_ALIAS are not set/)
    const masked = []
    const k = fromSecrets({ WEAR_KEYSTORE_B64: 'YQ==', WEAR_KEYSTORE_PASSWORD: 'pw', WEAR_KEY_ALIAS: 'upload' }, (t) => masked.push(t))
    assert.equal(k.keyPassword, 'pw')
    assert.equal(k.keystore.toString(), 'a')
    assert.deepEqual(masked, ['YQ==', 'pw', 'upload'])
  })

  test('wear keystore: written for the run only, opened before anything is built, and handed on masked', async () => {
    const { run, envLine } = await import(KEYSTORE)
    const dir = mkdtempSync(join(tmpdir(), 'wear-key-'))
    try {
      const ghEnv = join(dir, 'github_env')
      writeFileSync(ghEnv, '')
      const env = { RUNNER_TEMP: dir, GITHUB_ENV: ghEnv, WEAR_KEYSTORE_B64: Buffer.from('ks').toString('base64'), WEAR_KEYSTORE_PASSWORD: 'pw\nwith a line', WEAR_KEY_ALIAS: 'upload' }
      const masked = []
      const sha = 'AB:'.repeat(31) + 'AB'
      const got = await run({ env, fetch: async () => { throw new Error('Expo asked when the secrets were set') }, log: lines(), mask: (t) => masked.push(t), certificate: () => sha })
      assert.equal(got.file, join(dir, 'wear-key', 'upload.keystore'))
      assert.equal(readFileSync(got.file, 'utf8'), 'ks')
      /* Windows has no such modes (a file reads back 0666 whatever was asked), and the job that writes the key runs on Linux only. */
      if (process.platform !== 'win32') assert.equal(statSync(got.file).mode & 0o777, 0o600, 'the keystore can be read by others')
      const handed = readFileSync(ghEnv, 'utf8')
      for (const name of ['WEAR_KEYSTORE', 'WEAR_KEYSTORE_PASSWORD', 'WEAR_KEY_ALIAS', 'WEAR_KEY_PASSWORD', 'WEAR_UPLOAD_SHA256']) assert.match(handed, new RegExp(`^${name}<<WEAR_[0-9a-f]{24}$`, 'm'))
      assert.ok(handed.includes('pw\nwith a line'), 'a password with a line break did not survive')
      assert.ok(masked.includes('pw\nwith a line'))
      assert.equal(envLine('X', 'v').split('\n')[0].startsWith('X<<WEAR_'), true)
      /* A keystore that is not the one Expo recorded stops the run. */
      const env2 = { RUNNER_TEMP: dir, GITHUB_ENV: ghEnv, EXPO_TOKEN: 't' }
      const expoFetch = async () => answer(200, { data: { app: { byFullName: { androidAppCredentials: [{ androidAppBuildCredentialsList: [{ name: 'a', isDefault: true, androidKeystore: { keystore: 'a3M=', keystorePassword: 'p', keyAlias: 'k', sha256CertificateFingerprint: 'CD'.repeat(32) } }] }] } } } })
      assert.match(await refusal(() => run({ env: env2, fetch: expoFetch, log: lines(), certificate: () => sha })), /is not the one Expo recorded/)
      /* Nothing to sign with at all: said, and nothing written. */
      assert.match(await refusal(() => run({ env: { RUNNER_TEMP: dir, GITHUB_ENV: ghEnv }, log: lines() })), /no key to sign the watch with/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  test('wear keystore: keytool reads the certificate, with the password kept off its command line', async () => {
    const { certificateSha256 } = await import(KEYSTORE)
    let keytool = true
    try {
      execFileSync('keytool', ['-help'], { stdio: 'ignore' })
    } catch {
      keytool = false
    }
    /* What is handed to keytool, whatever machine this is. */
    const seen = []
    const sha = certificateSha256({ file: 'f', storePassword: 'SECRETPW', alias: 'upload', exec: (cmd, args, opts) => { seen.push({ cmd, args, env: opts.env }); return 'Certificate fingerprints:\n\t SHA1: 00\n\t SHA256: ' + 'ab:'.repeat(31) + 'ab\n' } })
    assert.equal(sha, 'AB:'.repeat(31) + 'AB')
    assert.ok(!seen[0].args.includes('SECRETPW'), 'the password is on keytool’s command line')
    assert.ok(seen[0].args.includes('-storepass:env'))
    assert.equal(seen[0].env.WEAR_STOREPASS, 'SECRETPW')
    assert.match(await refusal(async () => certificateSha256({ file: 'f', storePassword: 'x', alias: 'a', exec: () => { throw new Error('Keystore was tampered with, or password was incorrect') } })), /could not open the keystore/)
    if (!keytool) return
    /* And the real keytool, on a throwaway keystore: the same SHA-256 keytool itself prints. */
    const dir = mkdtempSync(join(tmpdir(), 'wear-kt-'))
    try {
      const file = join(dir, 'k.p12')
      execFileSync('keytool', ['-genkeypair', '-keystore', file, '-storetype', 'PKCS12', '-storepass', 'pass123', '-keypass', 'pass123', '-alias', 'upload', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '2', '-dname', 'CN=Throwaway'], { stdio: 'ignore' })
      const got = certificateSha256({ file, storePassword: 'pass123', alias: 'upload' })
      const own = execFileSync('keytool', ['-list', '-v', '-keystore', file, '-storepass', 'pass123'], { encoding: 'utf8' }).match(/SHA256:\s*([0-9A-F:]+)/)[1]
      assert.equal(got, own)
      assert.match(await refusal(async () => certificateSha256({ file, storePassword: 'wrong', alias: 'upload' })), /could not open the keystore/)
      assert.match(await refusal(async () => certificateSha256({ file, storePassword: 'pass123', alias: 'nobody' })), /no key called "nobody"/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  test('wear release: the Google sign-in is shared, and play-text keeps its own robot', async () => {
    const auth = await import('../scripts/play-auth.mjs')
    const text = await import('../scripts/play-text.mjs')
    assert.equal(text.accessToken, auth.accessToken)
    assert.equal(text.assertion, auth.assertion)
    assert.equal(text.TOKEN_URL, auth.TOKEN_URL)
    assert.throws(() => text.serviceAccount(keyFile(WEAR_ROBOT)), /belongs to fractal-remote-wear@.*not the listing robot/)
    assert.equal(auth.serviceAccount(keyFile(WEAR_ROBOT), { secret: 'WEAR_PLAY_KEY' }).email, WEAR_ROBOT)
    assert.throws(() => auth.serviceAccount('{"x', { secret: 'WEAR_PLAY_KEY' }), /^Error: WEAR_PLAY_KEY is not a Google service-account key file$/)
    /* The two scripts reach nothing on npm. */
    for (const f of ['scripts/play-auth.mjs', 'scripts/wear-release.mjs', 'scripts/wear-keystore.mjs']) {
      const from = [...read(f).matchAll(/^import\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)].map((m) => m[1])
      assert.deepEqual(from.filter((x) => !x.startsWith('node:') && !x.startsWith('./')), [], `${f} needs a package from npm`)
      assert.ok(!/\bimport\s*\(|\brequire\s*\(/.test(read(f)), `${f} loads something at run time that this cannot see`)
    }
  })

  test('wear.yml: what runs when, and the release’s rules', () => {
    const yml = read('.github/workflows/wear.yml')
    const job = (name) => {
      const m = yml.match(new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  [a-z]+:\\n|$)`))
      assert.ok(m, `wear.yml has no ${name} job`)
      return m[1]
    }
    /* Pull requests and main on the watch's files, and by hand. */
    for (const p of ["'wear/**'", "'shared/wear-link.mjs'", "'mobile/watch-ci/Tests/WatchModelTests/*.json'", "'.github/workflows/wear.yml'"]) {
      assert.equal(yml.split(`- ${p}`).length - 1, 2, `${p} does not start both a pull request's run and main's`)
    }
    for (const p of ["'scripts/wear-release.mjs'", "'scripts/wear-keystore.mjs'", "'scripts/play-auth.mjs'"]) assert.ok(yml.includes(`- ${p}`), `${p} starts no run`)
    assert.match(yml, /workflow_dispatch:\n {4}inputs:\n {6}send:\n {8}description: [^\n]+\n {8}type: boolean\n {8}default: false\n/)
    assert.match(yml, /\n {6}notes:\n {8}description: [^\n]+\n {8}type: string\n/)
    assert.match(yml, /\npermissions:\n {2}contents: read\n/)

    assert.match(job('model'), /\.\/gradlew :app:testDebugUnitTest/)
    assert.match(job('screens'), /\.\/gradlew :app:recordRoborazziDebug/)
    assert.match(job('screens'), /name: wear-screens\n {10}path: wear\/app\/build\/outputs\/roborazzi/)
    const bundle = job('bundle')
    assert.match(bundle, /\.\/gradlew :app:lintRelease/)
    assert.match(bundle, /\.\/gradlew :app:bundleRelease :app:assembleDebug/)
    for (const want of ['android\\.hardware\\.type\\.watch', 'required="false"', 'com\\.google\\.android\\.wearable\\.standalone" android:value="false"', 'link\\.PhoneListener', 'android:pathPrefix="/fractal/"', 'android_wear_capabilities', 'fractal_remote_watch', 'node scripts/wear-release.mjs --code', 'arm64-v8a', 'x86_64', '16384', 'jarsigner -verify']) {
      assert.ok(bundle.includes(want) || bundle.includes(want.replace(/\\/g, '')), `the bundle job does not check ${want}`)
    }
    assert.ok(bundle.includes("grep -q 'fractal_remote_watch'"), 'the bundle is not checked for the watch’s own capability')
    assert.ok(bundle.includes('dump manifest --bundle "$AAB" --xpath /manifest/@android:versionCode'), 'the version code is not read off the bundle itself')
    /* Google's bundle reader is a pinned release, checked before it runs. */
    const v = yml.match(/BUNDLETOOL_VERSION: '([\d.]+)'/)?.[1]
    assert.ok(v, 'bundletool is not pinned')
    assert.match(yml, /BUNDLETOOL_SHA256: '[0-9a-f]{64}'/)
    assert.equal(yml.split('sha256sum -c -').length - 1, yml.split('bundletool-all-${BUNDLETOOL_VERSION}.jar"').length - 1, 'a bundletool download goes unchecked')

    /* Only the emulator may fail and leave the run green, and it says why at the top. */
    assert.equal(yml.split('continue-on-error: true').length - 1, 1)
    const emu = job('emulator')
    assert.match(emu, /continue-on-error: true/)
    assert.match(emu, /reactivecircus\/android-emulator-runner@v2/)
    assert.match(emu, /target: android-wear\n/)
    assert.match(emu, /arch: x86_64\n/)
    assert.match(emu, /KERNEL=="kvm", GROUP="kvm", MODE="0666"/)
    assert.match(emu, /sudo udevadm trigger --name-match=kvm/)
    assert.match(emu, /--ez demo true/)
    assert.match(emu, /input swipe/)
    assert.match(emu, /name: wear-play-screens/)
    assert.match(emu, /w == h/, 'the Play pictures are not checked square')
    assert.match(yml.slice(0, yml.indexOf('\nname: wear')), /api-level 33/, 'the head does not record the fallback')

    const release = job('release')
    assert.match(release, /if: github\.event_name == 'workflow_dispatch' && inputs\.send\n/)
    assert.match(release, /needs: \[model, bundle\]/)
    assert.match(release, /- name: Only from main\n {8}if: github\.ref != 'refs\/heads\/main'\n {8}run: \|\n {10}echo "::error::[^\n]+"\n {10}exit 1\n/)
    assert.ok(release.indexOf('Only from main') < release.indexOf('actions/checkout'), 'something runs before the check that it is main')
    assert.match(release, /run: node scripts\/wear-keystore\.mjs\n/)
    assert.match(release, /run: node scripts\/wear-release\.mjs --aab wear\/app\/build\/outputs\/bundle\/release\/app-release\.aab --code "\$WEAR_CODE"/)
    assert.match(release, /\[ "\$GOT" = "\$WEAR_UPLOAD_SHA256" \]/, 'the bundle is not checked against the key fetched')
    /* The signed bundle is kept before it is sent, so a refusal still leaves it to upload by hand. */
    const kept = release.indexOf('name: wear-release-bundle')
    assert.ok(kept > 0 && kept < release.indexOf('wear-release.mjs --aab'), 'the bundle is not kept before it is sent')
    assert.match(release, /- name: The key is removed\n {8}if: always\(\)\n {8}run: rm -rf "\$RUNNER_TEMP\/wear-key"\n/)
    assert.ok(release.trimEnd().endsWith('rm -rf "$RUNNER_TEMP/wear-key"'), 'a step comes after the key is removed')
    assert.ok(!/production/.test(release), 'the release names production')
  })

  /*
   * A FILTER THAT NAMES NO TEST CLASS STOPS THE JOB. The first run of the
   * screens job on GitHub (11 December 2026) asked Gradle for
   * '*.ui.ScreensTest', which is the FILE's name: the classes in it are
   * SmallRoundScreensTest, LargeRoundScreensTest and SquareScreensTest, so
   * Gradle found nothing and failed. Every --tests pattern the workflow
   * hands Gradle has to match a class the watch's tests really declare.
   */
  test('wear.yml: every --tests filter names a test class the watch really has', () => {
    const yml = read('.github/workflows/wear.yml')
    const root = new URL('../wear/app/src/test/java/', import.meta.url)
    const classes = []
    const walk = (dir, pkg) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(new URL(`${e.name}/`, dir), pkg ? `${pkg}.${e.name}` : e.name)
        else if (e.name.endsWith('.kt')) {
          const text = readFileSync(new URL(e.name, dir), 'utf8')
          for (const m of text.matchAll(/^(?:(?:open|internal|public)\s+)*class\s+([A-Za-z0-9_]+)/gm)) classes.push(`${pkg}.${m[1]}`)
        }
      }
    }
    walk(root, '')
    assert.ok(classes.length > 5, 'the watch’s test classes were not found')
    const filters = [...yml.matchAll(/--tests\s+'([^']+)'/g)].map((m) => m[1])
    assert.ok(filters.length >= 1, 'wear.yml hands Gradle no --tests filter any more: this test has nothing to hold')
    for (const f of filters) {
      const re = new RegExp(`^${f.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`)
      const hit = classes.filter((c) => re.test(c))
      assert.ok(hit.length >= 1, `wear.yml asks Gradle for --tests '${f}', and no test class in wear/ is called that`)
    }
    /* The pictures' job takes all three watch shapes, not one. */
    const shots = filters.find((f) => /Screens/.test(f))
    assert.ok(shots, 'no filter for the screen pictures')
    const re = new RegExp(`^${shots.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`)
    assert.deepEqual(classes.filter((c) => re.test(c)).map((c) => c.split('.').pop()).sort(), ['LargeRoundScreensTest', 'SmallRoundScreensTest', 'SquareScreensTest'])
  })

  test('wear.yml: every secret is in one step’s environment, and never printed', () => {
    const yml = read('.github/workflows/wear.yml')
    const uses = [...yml.matchAll(/\$\{\{\s*secrets\.([A-Z0-9_]+)\s*\}\}/g)].map((m) => m[1])
    assert.deepEqual([...new Set(uses)].sort(), ['EXPO_SECRET', 'GOOGLE_PLAY_KEY', 'WEAR_KEYSTORE_B64', 'WEAR_KEYSTORE_PASSWORD', 'WEAR_KEY_ALIAS', 'WEAR_KEY_PASSWORD', 'WEAR_PLAY_KEY'])
    for (const name of uses) assert.equal(yml.split(`secrets.${name} }}`).length - 1, 1, `${name} is handed out more than once`)
    /* Every one as `NAME: ${{ secrets.X }}` under an env:, never inside a run line. */
    for (const line of yml.split('\n').filter((l) => l.includes('secrets.'))) {
      assert.match(line, /^ {10}[A-Z0-9_]+: \$\{\{ secrets\.[A-Z0-9_]+ \}\}$/, `a secret is used outside a step's env: ${line.trim()}`)
    }
    const keyStep = yml.slice(yml.indexOf('- name: The signing key'), yml.indexOf('- name: The release bundle, signed with it'))
    for (const n of ['EXPO_SECRET', 'WEAR_KEYSTORE_B64']) assert.ok(keyStep.includes(`secrets.${n}`), `${n} is not in the key's step`)
    const send = yml.slice(yml.indexOf('- name: To Google Play'))
    for (const n of ['WEAR_PLAY_KEY', 'GOOGLE_PLAY_KEY']) assert.ok(send.includes(`secrets.${n}`), `${n} is not in the sending step`)
    assert.ok(!/echo[^\n]*\$\{?(EXPO_TOKEN|WEAR_KEYSTORE_PASSWORD|WEAR_KEY_PASSWORD|WEAR_PLAY_KEY|GOOGLE_PLAY_KEY|WEAR_KEYSTORE_B64)/.test(yml), 'a secret is echoed')
    /* The key never reaches the pull request's jobs. */
    const prJobs = yml.slice(yml.indexOf('\n  model:'), yml.indexOf('\n  release:'))
    assert.ok(!prJobs.includes('secrets.'), 'a job a pull request runs is handed a secret')
    assert.ok(!prJobs.includes('wear-keystore'), 'a pull request fetches the key')
  })
}
