/**
 * SEND A VERSION TO APPLE'S REVIEW, TO RELEASE ITSELF ONCE APPROVED.
 *
 * "Also, can you submit the iOS to review so that will release automatically
 * once it's done being checked by Apple?" (Justin, 29 December 2026, of
 * 3.0.80.) Until that day Add for Review was always his to press. It is run
 * only for a version he has asked for by name, by .github/workflows/
 * store-submit.yml, never by the job that writes the texts.
 *
 * Unticked it only reads: what TestFlight says the build has run on, and
 * everything that would stop it. With --apply, and only with nothing in the
 * way, it sets the version to release itself after approval, makes the review
 * submission with that one version on it, and sends it. A submission Apple
 * already has, or an old one with something else on it, is left alone.
 *
 *   node scripts/store-submit.mjs 3.0.80            says what it would do
 *   node scripts/store-submit.mjs 3.0.80 --apply    sends it
 *
 * The repository's Actions logs are public: the review notes, the login and a
 * tester's name are never printed, nor asked for where they need not be.
 */
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { APPLE } from '../shared/stores.mjs'
import { placeholders } from './store-release.mjs'
import { token } from './store-text.mjs'

/** A version that can still be sent. */
const OPEN = /^(PREPARE_FOR_SUBMISSION|DEVELOPER_REJECTED|REJECTED|METADATA_REJECTED|INVALID_BINARY)$/
/** One Apple already has. */
const WITH_APPLE = /^(WAITING_FOR_REVIEW|IN_REVIEW|PENDING_APPLE_RELEASE|PROCESSING_FOR_(APP_STORE|DISTRIBUTION)|READY_FOR_(SALE|DISTRIBUTION)|ACCEPTED)$/

const stateOf = (v) => v?.attributes?.appVersionState ?? v?.attributes?.appStoreState ?? ''

/* Apple writes a device's build as "3.0.80 (36)" there, and as "36" elsewhere. */
const buildIn = (said) => String(said ?? '').match(/\((\d+)\)\s*$/)?.[1] ?? String(said ?? '')
/**
 * What TestFlight says this build is on: how many devices, by model and
 * system, with nobody's name. What the notes' Tested on line is written from.
 */
export function ranOn(testers, build) {
  const count = new Map()
  for (const t of testers ?? []) {
    for (const d of t.attributes?.appDevices ?? []) {
      if (buildIn(d.appBuildVersion) !== String(build)) continue
      const line = [d.model, [d.platform, d.osVersion].filter(Boolean).join(' ')].filter(Boolean).join(', ')
      count.set(line, (count.get(line) ?? 0) + 1)
    }
  }
  return [...count].map(([line, n]) => (n > 1 ? `${line} (${n})` : line)).sort()
}

/** The same as one sentence, and where none has it, which builds the devices TestFlight knows of do have: "none" is then an answer and not a silence. */
export function whereIs(testers, build) {
  const on = ranOn(testers, build)
  if (on.length) return `TestFlight has build ${build} on: ${on.join('; ')}`
  const count = new Map()
  for (const d of (testers ?? []).flatMap((t) => t.attributes?.appDevices ?? [])) count.set(d.appBuildVersion ?? '?', (count.get(d.appBuildVersion ?? '?') ?? 0) + 1)
  const others = [...count].sort((a, b) => Number(buildIn(b[0])) - Number(buildIn(a[0]))).map(([b, n]) => `${n} on ${b}`)
  return `TestFlight has build ${build} on no device yet (${others.length ? `the devices it knows of: ${others.join(', ')}` : 'it names no device at all'})`
}

/** Everything that would stop it, in words. An empty list is a version ready to go. */
export function inTheWay({ plan, version, mine, build, locales, notes }) {
  const out = placeholders(plan).map((p) => `a placeholder is still in the texts: ${p}`)
  if (!mine) return [...out, `App Store Connect has no version ${version} yet: write its texts first (store-text)`]
  if (!OPEN.test(stateOf(mine))) out.push(`version ${version} is ${stateOf(mine)}`)
  if (!build) out.push('no build is attached to it')
  else {
    if (String(build.attributes.version) !== String(plan.build)) out.push(`the build on it is ${build.attributes.version}, not ${plan.build}`)
    if (build.attributes.processingState !== 'VALID') out.push(`its build is ${build.attributes.processingState}`)
    if (build.attributes.expired) out.push('its build has expired')
    if (build.attributes.usesNonExemptEncryption == null) out.push('its build has no answer about encryption')
  }
  if (!locales?.length) out.push('it has no texts')
  for (const l of locales ?? []) if ((l.attributes.whatsNew ?? '') !== plan.whatsNew) out.push(`What's New (${l.attributes.locale}) is not the one in the file`)
  if (!notes.includes(plan.notesNew)) out.push('the review notes do not have the New since block')
  if (!notes.includes(plan.testedOn)) out.push('the review notes do not have the Tested on line')
  return out
}

/** The whole job, over whatever answers for App Store Connect: `asc(path, init, { missingIsNone })`. */
export async function submit({ asc, plan, version, apply, say = console.log, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const { data: versions } = await asc(`/v1/apps/${APPLE.id}/appStoreVersions?filter[platform]=IOS&limit=20`)
  const mine = versions.find((v) => v.attributes.versionString === version)
  const { data: testers } = await asc(`/v1/betaTesters?filter[apps]=${APPLE.id}&fields[betaTesters]=appDevices&limit=200`)
  say(whereIs(testers, plan.build))
  if (mine && WITH_APPLE.test(stateOf(mine))) {
    say(`${version} is with Apple already (${stateOf(mine)}): nothing to send.`)
    return 'already'
  }

  const build = mine ? (await asc(`/v1/appStoreVersions/${mine.id}/build`, {}, { missingIsNone: true }))?.data ?? null : null
  const locales = mine ? (await asc(`/v1/appStoreVersions/${mine.id}/appStoreVersionLocalizations`)).data : []
  /* The notes alone, never the review account or the contact; and never printed. */
  const review = mine ? await asc(`/v1/appStoreVersions/${mine.id}/appStoreReviewDetail?fields[appStoreReviewDetails]=notes`, {}, { missingIsNone: true }) : null
  const stops = inTheWay({ plan, version, mine, build, locales, notes: review?.data?.attributes?.notes ?? '' })

  /* One submission at a time: Apple's own, and any left open from before. */
  const { data: open } = await asc(`/v1/reviewSubmissions?filter[app]=${APPLE.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW,WAITING_FOR_REVIEW,IN_REVIEW,UNRESOLVED_ISSUES`)
  const sent = open.filter((s) => s.attributes.state !== 'READY_FOR_REVIEW')
  if (sent.length) stops.push(`Apple already has a submission for this app (${sent.map((s) => s.attributes.state).join(', ')})`)
  let draft = open.find((s) => s.attributes.state === 'READY_FOR_REVIEW') ?? null
  let onIt = false
  if (draft) {
    const { data: items } = await asc(`/v1/reviewSubmissions/${draft.id}/items?include=appStoreVersion`)
    onIt = items.some((i) => i.relationships?.appStoreVersion?.data?.id === mine?.id)
    if (items.some((i) => i.relationships?.appStoreVersion?.data?.id !== mine?.id)) stops.push('a submission not sent yet has something else on it')
    else say(`a submission not sent yet is there, ${onIt ? 'with this version on it' : 'empty'}: that one is used`)
  }

  if (mine) say(`release: ${mine.attributes.releaseType ?? 'not said'}${mine.attributes.releaseType === 'AFTER_APPROVAL' ? ' (by itself once approved)' : ', changed to AFTER_APPROVAL (by itself once approved)'}`)
  if (stops.length) {
    for (const s of stops) say(`in the way: ${s}`)
    if (apply) throw new Error(`not sent: ${stops.length} in the way`)
    return 'stopped'
  }
  if (!apply) {
    say(`Nothing is in the way. ${version} was NOT sent: run with "Send it" ticked to send it.`)
    return 'ready'
  }

  const send = (path, method, data) => asc(path, { method, body: JSON.stringify({ data }) }, { full: true })
  if (mine.attributes.releaseType !== 'AFTER_APPROVAL') {
    await send(`/v1/appStoreVersions/${mine.id}`, 'PATCH', { type: 'appStoreVersions', id: mine.id, attributes: { releaseType: 'AFTER_APPROVAL' } })
    say('set: it releases by itself once approved')
  }
  if (!draft) {
    draft = (await send('/v1/reviewSubmissions', 'POST', { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APPLE.id } } } })).data
  }
  if (!onIt) {
    await send('/v1/reviewSubmissionItems', 'POST', {
      type: 'reviewSubmissionItems',
      relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: draft.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: mine.id } } }
    })
  }
  await send(`/v1/reviewSubmissions/${draft.id}`, 'PATCH', { type: 'reviewSubmissions', id: draft.id, attributes: { submitted: true } })

  /* Read back: only what Apple says of it now is said. */
  for (let i = 0; i < 6; i++) {
    const { data: after } = await asc(`/v1/appStoreVersions/${mine.id}`)
    if (WITH_APPLE.test(stateOf(after))) {
      if (after.attributes.releaseType !== 'AFTER_APPROVAL') throw new Error(`sent, but its release is ${after.attributes.releaseType}`)
      say(`SENT: ${version} is ${stateOf(after)}, and releases by itself once approved.`)
      return 'sent'
    }
    await wait(5000)
  }
  throw new Error('sent, but App Store Connect does not say so yet: look again with "Send it" unticked before sending anything')
}

async function main() {
  const version = process.argv[2]
  if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error('which version? e.g. 3.0.80')
  const plan = JSON.parse(readFileSync(new URL(`../store/app-store/${version}.json`, import.meta.url), 'utf8'))
  const { ASC_KEY_ID: keyId, ASC_ISSUER_ID: issuerId, ASC_KEY_PATH: keyPath } = process.env
  if (!keyId || !issuerId || !keyPath) throw new Error('ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_PATH are all needed')
  const jwt = token({ keyId, issuerId, p8: readFileSync(keyPath, 'utf8') })
  const asc = async (path, init = {}, { missingIsNone = false, full = false } = {}) => {
    const res = await fetch(`https://api.appstoreconnect.apple.com${path}`, { ...init, headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' } })
    if (missingIsNone && res.status === 404) return null
    const body = await res.text()
    if (res.ok) return body ? JSON.parse(body) : null
    /* What the sending requests carry is ids and nothing else, so Apple's whole reason is printed for those; its code and title for the rest. */
    let why = ''
    try {
      const errors = JSON.parse(body).errors ?? []
      const more = errors.flatMap((e) => Object.values(e.meta?.associatedErrors ?? {}).flat())
      why = [...errors, ...more].map((e) => [e.code, e.title, full ? e.detail : null].filter(Boolean).join(': ')).join('; ')
    } catch {}
    throw new Error(`${init.method ?? 'GET'} ${path.split('?')[0]} answered ${res.status} ${why}`)
  }
  await submit({ asc, plan, version, apply: process.argv.includes('--apply') })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((e) => {
    console.error(`::error::${e.message}`)
    process.exit(1)
  })
}
