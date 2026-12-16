/**
 * THE WATCH TO GOOGLE PLAY'S WEAR OS INTERNAL TRACK, AND NOWHERE ELSE.
 *
 * The Wear OS watch is its own bundle in the phone app's own Play listing,
 * uploaded and updated apart from the phone's (Google: "Wear OS APKs are
 * separate from mobile APKs, and are uploaded and updated independently").
 * Expo's submit knows only the phone's four tracks, so the watch goes by
 * Google's Publisher API itself, from wear.yml's send job, run by hand from
 * main. Four calls, the way Play Console does it by hand:
 *
 *   1. edits.insert          a draft of the listing to work in
 *   2. edits.tracks.get      the Wear OS internal track, wear:internal
 *                            (Play's own name for it: run #69 listed
 *                            wear:beta, wear:internal, wear:production), and the codes already
 *                            on it, so a code that is not higher stops here
 *   3. edits.bundles.upload  the signed .aab
 *   4. edits.tracks.update   a release of that one code on wear:internal,
 *                            completed, with its notes
 *   5. edits.commit          sent, unless Google is reviewing something
 *                            else for the app (below)
 *
 * A draft that is not committed is thrown away, whatever stopped it.
 *
 * NEVER OVER A REVIEW IN PROGRESS, UNLESS ASKED. Google's default for a
 * commit while something of the app's is in review is to CANCEL that review
 * and send everything again (edits.commit, changesInReviewBehavior: "If this
 * value is not set, it defaults to CANCEL_IN_REVIEW_AND_SUBMIT"). A watch
 * for testers would then send an Android build in Google's review back to
 * the start of the queue. So every commit says ERROR_IF_IN_REVIEW, as
 * play-text.mjs does: Google says no, nothing is cancelled, and the run says
 * so in words. The workflow's "over_review" box (WEAR_OVER_REVIEW) is the
 * one way to send anyway, for a review worth restarting (a form, not a
 * build); it is said in the box's own words what that costs.
 *
 * NEVER PRODUCTION. The track is a constant, wear:internal, and nothing on the
 * command line or in the workflow can name another: the watch reaches
 * everyone only by Justin pressing Promote in Play Console, on Android 3.0's
 * live day (docs/wear/README.md). The watch says "update Fractal Remote on
 * your phone" to every phone older than 3.0, so a watch in production
 * before then would only ever say that.
 *
 * THE KEY. WEAR_PLAY_KEY when set (a robot made for this, if Justin ever
 * wants one); otherwise GOOGLE_PLAY_KEY, the listing robot
 * (fractal-remote-listing), which needs one more tick in Play Console for
 * this: "Release apps to testing tracks", on Fractal Remote only. Either way the
 * sign-in is play-auth.mjs's, and every line of the key is masked the
 * moment it is read. When Google refuses for want of a permission, the run
 * says which tick, where, and that the signed bundle is kept in the run's
 * artifacts to upload by hand meanwhile.
 *
 *   node scripts/wear-release.mjs --code                         the code version.json makes (for the build check)
 *   node scripts/wear-release.mjs --aab <file> --code <n>        send it (the code is the bundle's own, read by bundletool)
 *
 * The release notes come from WEAR_NOTES in the environment, never the
 * command line (a person types them into the workflow's box).
 *
 * Node's own modules and nothing from npm.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { SCOPES, accessToken, robotAddress, serviceAccount } from './play-auth.mjs'

const app = JSON.parse(readFileSync(new URL('../mobile/app.json', import.meta.url), 'utf8')).expo

export const PACKAGE = app.android.package
/** The Wear OS internal testing track, by Google's own name for it. The only track this ever writes. */
export const TRACK = 'wear:internal'
export const PUBLISHER = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}`
export const UPLOAD = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PACKAGE}`
/** Play's limit on one language's release notes, in characters. */
export const NOTES_MOST = 500
export const NOTES_DEFAULT = 'Fractal Remote on your Wear OS watch: scenes, pedals, presets, tempo and the tuner on your wrist, through Fractal Remote on your Android phone.'
/** The artifact the signed bundle is kept in, named in every refusal so it can be uploaded by hand. */
export const ARTIFACT = 'wear-release-bundle'

/* A track that is not the internal one is refused before anything is asked: the rule, held by a test. */
export const trackAllowed = (track) => track === TRACK
if (!trackAllowed(TRACK) || /production/i.test(TRACK)) throw new Error('wear-release.mjs only ever writes the Wear OS internal track')

/*
 * THE WATCH'S VERSION CODE, worked out as wear/app/build.gradle.kts works it
 * out (its comment says why the rule is this one):
 *
 *   targetSdk x 10,000,000 + major x 100,000 + minor x 1,000 + patch x 10 + rebuild
 *
 * Here so the send job can check the bundle it built made that code, and a
 * test can hold the two to each other.
 */
export function wearVersionCode(version, targetSdk) {
  const name = version?.version
  const m = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(String(name ?? ''))
  if (!m) throw new Error(`wear/version.json's version "${name}" is not three numbers with no leading nought, such as "3.0.0".`)
  const [major, minor, patch] = m.slice(1).map(Number)
  if (major > 99 || minor > 99 || patch > 99) throw new Error(`wear/version.json's version "${name}" has a place past 99.`)
  const rebuild = version.rebuild ?? 0
  if (!Number.isInteger(rebuild) || rebuild < 0 || rebuild > 9) throw new Error(`wear/version.json's rebuild is ${JSON.stringify(rebuild)}; it is a whole number from 0 to 9.`)
  if (!Number.isInteger(targetSdk) || targetSdk < 30 || targetSdk > 99) throw new Error(`The watch's targetSdk ${targetSdk} is not one this rule has room for.`)
  return targetSdk * 10_000_000 + major * 100_000 + minor * 1_000 + patch * 10 + rebuild
}

/** The code this checkout's wear/version.json and wear/gradle/libs.versions.toml make. */
export function repoVersionCode(root = new URL('../', import.meta.url)) {
  const version = JSON.parse(readFileSync(new URL('wear/version.json', root), 'utf8'))
  const toml = readFileSync(new URL('wear/gradle/libs.versions.toml', root), 'utf8')
  const target = /^\s*targetSdk\s*=\s*"(\d+)"/m.exec(toml)
  if (!target) throw new Error('wear/gradle/libs.versions.toml has no targetSdk.')
  return { name: version.version, code: wearVersionCode(version, Number(target[1])) }
}

/** Which key: the watch's own robot when there is one, else the listing robot's. */
export function releaseKey(env) {
  if (env.WEAR_PLAY_KEY) return { raw: env.WEAR_PLAY_KEY, secret: 'WEAR_PLAY_KEY' }
  if (env.GOOGLE_PLAY_KEY) return { raw: env.GOOGLE_PLAY_KEY, secret: 'GOOGLE_PLAY_KEY' }
  return null
}

/** The notes as Play takes them: trimmed, something said, and inside Play's limit. */
export function releaseNotes(text) {
  const notes = String(text ?? '').replace(/\r\n?/g, '\n').trim() || NOTES_DEFAULT
  if ([...notes].length > NOTES_MOST) throw new Error(`The release notes are ${[...notes].length} characters; Play takes ${NOTES_MOST} at most.`)
  return notes
}

/** What Google answered, when it was not yes: its words kept, cut short, never a header. */
export class GoogleSaid extends Error {
  constructor({ method, path, status, text, step }) {
    super(`${method} ${path} answered ${status}: ${text}`)
    Object.assign(this, { method, path, status, text, step })
  }
}

/** A stop that has already said everything in words. */
export class Stop extends Error {}

const byHand = `The signed bundle is kept in this run's artifacts (${ARTIFACT}) to upload by hand meanwhile: Play Console → Test and release → Testing → Internal testing, choose Wear OS only in the list at the top right, Create new release, and drop the .aab in.`

/** Which of Play Console's ticks a refused call needed. */
export function tickFor(err) {
  if (err.step === 'read' || err.step === 'list') return 'View app information (read-only)'
  return 'Release apps to testing tracks'
}

/** What a commit tells Google to do when something of the app's is already in its review. */
export const reviewBehavior = (overReview) => (overReview ? 'CANCEL_IN_REVIEW_AND_SUBMIT' : 'ERROR_IF_IN_REVIEW')

/*
 * Google's own no to a commit while it reviews something else, BY ITS OWN
 * MARKS and no looser: its reference for edits.commit gives the answer to
 * ERROR_IF_IN_REVIEW as a 400, FAILED_PRECONDITION, "You already have
 * changes in review. Cancel this review or wait for it to complete before
 * you try again.", with the reason CHANGES_ALREADY_IN_REVIEW. Plenty of
 * other refusals at a commit name a review (a form to finish "before
 * changes can be sent for review", the hold answer), and none of those is
 * cured by waiting or by the box. Never a missing permission either.
 */
export const inReview = (err) =>
  err instanceof GoogleSaid && err.step === 'commit' && err.status !== 401 && err.status !== 403 && /CHANGES_ALREADY_IN_REVIEW|already have changes in review/i.test(err.text)

/** Google's refusal in words that say what to do. */
export function explain(err, { robot = 'the robot' } = {}) {
  if (!(err instanceof GoogleSaid)) return err.message
  const google = ` (Google: ${err.text})`
  if (err.status === 403 && /SERVICE_DISABLED|has not been used in project|it is disabled/i.test(err.text)) {
    return 'The Google Play Android Developer API is switched off in the Google Cloud project the robot belongs to: Google Cloud → its project → APIs & Services → Library → Google Play Android Developer API → Enable. Nothing was sent. ' + byHand + google
  }
  if (err.step === 'upload' && /wrong key|signed with|signing key|upload key|certificate|signature/i.test(err.text)) {
    return 'Google would not take the bundle: it is not signed with the upload key Play holds for Fractal Remote. Nothing was sent. The key came from Expo, which signs the phone\'s Android builds with it, so check Play Console → Test and release → App integrity → App signing: its "Upload key certificate" SHA-256 has to be the one this run printed.' + google
  }
  if (/version ?code/i.test(err.text) && /already|used|higher|greater/i.test(err.text)) {
    return 'Play already has this version code. Nothing was sent. Move wear/version.json on by one (the last number, or "rebuild" for the same version sent again) and run it again.' + google
  }
  if (inReview(err)) {
    return (
      'Google is reviewing something else for Fractal Remote right now (Play Console → Publishing overview lists it under "Changes in review"). The watch was not sent, and that review goes on as it was. Run this again once it is over. Or, if what is in review is not a build (a form such as Data safety, say), run it again with "Send it even while Google is reviewing something else" ticked: Google then cancels that review and sends it again together with the watch.' +
      google
    )
  }
  if (err.status === 401 || err.status === 403) {
    return (
      `Google refused: ${robot} needs "${tickFor(err)}" on Fractal Remote for this. Play Console → Users and permissions → ${robot} → App permissions → Fractal Remote → tick "${tickFor(err)}" → Apply. A permission given in the last day may not have reached Google's interface yet. Nothing was sent. ` +
      byHand +
      google
    )
  }
  return `${err.message}. Nothing was sent. ${byHand}`
}

/** The track was not there: Play has no Wear OS track of that name yet. */
const trackMissing = (err) => err instanceof GoogleSaid && (err.status === 404 || (err.status === 400 && /track/i.test(err.text) && /not found|invalid|unknown|does not exist|not exist/i.test(err.text)))

const HOLD_NEEDED = /changesNotSentForReview\W+to\s+true/i

/** Calls to the Publisher API with the token. A body that is a Buffer goes as the bundle's own bytes. */
export function client({ token, fetch }) {
  return async function call(method, path, { body, query, upload = false, step } = {}) {
    const qs = query ? `?${new URLSearchParams(query).toString()}` : ''
    const bytes = Buffer.isBuffer(body)
    const res = await fetch(`${upload ? UPLOAD : PUBLISHER}${path}${qs}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': bytes ? 'application/octet-stream' : 'application/json' })
      },
      ...(body === undefined ? {} : { body: bytes ? body : JSON.stringify(body) })
    })
    const text = await res.text()
    if (!res.ok) throw new GoogleSaid({ method, path: `${path}${qs}`, status: res.status, text: text.slice(0, 800), step })
    return text ? JSON.parse(text) : {}
  }
}

/** Every version code a track's releases carry, as numbers. */
export const codesOn = (track) => (track?.releases ?? []).flatMap((r) => r?.versionCodes ?? []).map(Number).filter(Number.isFinite)

export async function run({
  aab,
  code,
  notes,
  env = {},
  fetch,
  log = console.log,
  mask = () => {},
  summary = () => {},
  record = () => {},
  read = readFileSync,
  now = Date.now(),
  expect = repoVersionCode,
  overReview = false
} = {}) {
  const want = expect()
  if (!Number.isInteger(code) || code !== want.code) {
    throw new Stop(`The bundle's version code is ${code}, and wear/version.json makes ${want.code}. Nothing was sent.`)
  }
  const text = releaseNotes(notes)
  const chosen = releaseKey(env)
  if (!chosen) {
    throw new Stop(`There is no Google key to send the watch with: neither WEAR_PLAY_KEY nor GOOGLE_PLAY_KEY is set in the repository's secrets. Nothing was sent. ${byHand}`)
  }
  const key = serviceAccount(chosen.raw, { mask, secret: chosen.secret })
  const robot = robotAddress(key.email)
  log(`Sending as ${robot} (the ${chosen.secret} secret).`)
  const bundle = read(aab)
  const token = await accessToken({ key, scope: SCOPES.publisher, fetch, now: Math.floor(now / 1000), mask })
  const call = client({ token, fetch })
  const where = `/edits/{edit}/tracks/${encodeURIComponent(TRACK)}`

  let edit
  try {
    edit = await call('POST', '/edits', { body: {}, step: 'edit' })
  } catch (err) {
    throw new Stop(explain(err, { robot }))
  }
  const path = (p) => p.replace('{edit}', edit.id)
  let committed = false
  try {
    let track
    try {
      track = await call('GET', path(where), { step: 'read' })
    } catch (err) {
      if (!trackMissing(err)) throw err
      await sayTracks({ call, edit, log })
      throw new Stop(`Play has no track called ${TRACK} for Fractal Remote, so nothing was sent. The tracks it has are listed above. If none starts with "wear:", the Wear OS form factor is not added yet: Play Console → Test and release → Advanced settings → Form factors → Add form factor → Wear OS. It applies at once, and Wear OS gets tracks of its own by itself (docs/wear/README.md, step by step). If one does and it is not ${TRACK}, Google has named it otherwise and this script needs telling. ${byHand}`)
    }
    const before = codesOn(track)
    const highest = before.length ? Math.max(...before) : null
    if (highest !== null && code <= highest) {
      throw new Stop(`${TRACK} already has version code ${highest}, and this bundle is ${code}. Nothing was sent. Move wear/version.json on by one (the last number, or "rebuild" for the same version sent again) and run it again.`)
    }
    log(`${TRACK} has ${highest === null ? 'no release yet' : `version code ${highest}`}; this bundle is ${code} (${want.name}).`)

    const sent = await call('POST', path('/edits/{edit}/bundles'), { body: bundle, query: { uploadType: 'media' }, upload: true, step: 'upload' })
    if (Number(sent?.versionCode) !== code) {
      throw new Stop(`Google took a bundle whose version code is ${sent?.versionCode}, not ${code}. Nothing was sent to testers.`)
    }
    log(`Google took the bundle (version code ${code}).`)

    await call('PUT', path(where), {
      body: { track: TRACK, releases: [{ name: `${want.name} (${code})`, versionCodes: [String(code)], status: 'completed', releaseNotes: [{ language: 'en-US', text }] }] },
      step: 'track'
    })

    /* Never over a review in progress unless the box says so (the head of this file). */
    const review = { changesInReviewBehavior: reviewBehavior(overReview === true) }
    if (overReview === true) log('Sending even if Google is reviewing something else for the app: Google cancels that review and sends it again with the watch.')
    let held = false
    try {
      await call('POST', path('/edits/{edit}:commit'), { query: review, step: 'commit' })
    } catch (err) {
      if (!(err instanceof GoogleSaid) || !HOLD_NEEDED.test(err.text)) throw err
      /* Google will not send this app's changes to review by itself: commit it held, to be sent by a click. */
      await call('POST', path('/edits/{edit}:commit'), { query: { ...review, changesNotSentForReview: 'true' }, step: 'commit' })
      held = true
    }
    committed = true
    /* Held and over a review: the review Google cancelled goes back only with that click, and the run says so. */
    const said = held
      ? `The watch ${want.name} (version code ${code}) is on ${TRACK}, waiting to be sent: Play Console → Publishing overview → Send changes for review.${overReview === true ? ' If Google was reviewing something else, this send cancelled that review, and it goes back to Google with the watch only on that click.' : ''}`
      : `The watch ${want.name} (version code ${code}) is on ${TRACK}, Wear OS internal testing. Testers see it once Google has made it ready, which can take a few hours.`
    log(held ? `::notice::${said}` : said)
    summary(`### The watch on Google Play\n\n${said}\n\n`)
    const done = { version: want.name, versionCode: code, track: TRACK, held, at: new Date(now).toISOString() }
    record(done)
    return done
  } catch (err) {
    if (err instanceof Stop) throw err
    throw new Stop(explain(err, { robot }))
  } finally {
    if (!committed) {
      try {
        await call('DELETE', path('/edits/{edit}'), { step: 'edit' })
      } catch {
        /* Never louder than what went wrong first: an unused draft expires by itself. */
        log('::warning::The draft opened in Play Console for this was not thrown away. Nothing in it was sent, and Google throws it away by itself.')
      }
    }
  }
}

/** The tracks the draft has, by name, in the log: what to read when wear:internal is not among them. */
async function sayTracks({ call, edit, log }) {
  try {
    const got = await call('GET', `/edits/${edit.id}/tracks`, { step: 'list' })
    const names = (got?.tracks ?? []).map((t) => t?.track).filter((t) => typeof t === 'string')
    log(`The tracks Play has for Fractal Remote: ${names.length ? names.join(', ') : 'none'}.`)
  } catch (err) {
    log(`The tracks could not be listed (${err.status ?? err.message}).`)
  }
}

async function main() {
  const args = process.argv.slice(2)
  const value = (flag) => {
    const at = args.indexOf(flag)
    return at >= 0 ? args[at + 1] : undefined
  }
  if (args.length === 1 && args[0] === '--code') {
    console.log(repoVersionCode().code)
    return
  }
  const aab = value('--aab')
  const code = Number(value('--code'))
  const out = value('--record')
  const known = new Set(['--aab', '--code', '--record', aab, value('--code'), out])
  const stray = args.filter((a) => !known.has(a))
  if (stray.length || !aab) throw new Error(`not understood: ${stray.join(' ') || 'no --aab'}`)
  const env = { WEAR_PLAY_KEY: process.env.WEAR_PLAY_KEY, GOOGLE_PLAY_KEY: process.env.GOOGLE_PLAY_KEY }
  delete process.env.WEAR_PLAY_KEY
  delete process.env.GOOGLE_PLAY_KEY
  const summaryFile = process.env.GITHUB_STEP_SUMMARY
  await run({
    aab,
    code,
    notes: process.env.WEAR_NOTES,
    overReview: process.env.WEAR_OVER_REVIEW === 'true',
    env,
    fetch: globalThis.fetch,
    summary: summaryFile ? (md) => appendFileSync(summaryFile, md) : () => {},
    record: out ? (done) => writeFileSync(out, `${JSON.stringify({ ...done, runId: process.env.GITHUB_RUN_ID ?? null }, null, 2)}\n`) : () => {},
    mask: process.env.GITHUB_ACTIONS === 'true' ? (t) => console.log(`::add-mask::${t}`) : () => {}
  })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((err) => {
    console.error(`::error::${err.message}`)
    process.exit(1)
  })
}
