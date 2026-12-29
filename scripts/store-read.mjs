/**
 * READ WHAT THE APP STORE SAYS NOW, AND CHANGE NOTHING.
 *
 * "Also, can you read what's there on your own? I changed it last time and
 * it was fine." (Justin, 9 November 2026, of the review notes, which he had
 * edited by hand for 1.89.3.) Run by .github/workflows/store-text.yml with
 * "Show the texts" ticked: for the newest iOS versions it prints the
 * description, keywords, What's New and promotional text, the subtitle,
 * and the Notes for App Review, so the next version's texts start from his.
 *
 * Only GETs, never a write: test/limits.mjs holds that. The repository is
 * public and so are its Actions logs, so the review details print the notes
 * alone, never the demo account, its password or the contact, and the notes
 * pass through `redact` first in case a login was typed into them.
 *
 *   node scripts/store-read.mjs
 */
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { APPLE } from '../shared/stores.mjs'
import { ranOn } from './store-submit.mjs'
import { token } from './store-text.mjs'

/** The newest this many iOS versions are shown, newest first. */
export const SHOWN = 3

/** The one field of a version's review details this asks Apple for. */
export const REVIEW_FIELDS = 'fields[appStoreReviewDetails]=notes'

/*
 * What never reaches a public log, in case a login was typed into the notes:
 * every line that names a password, passcode or PIN however it is written
 * (with a colon or not), every line that pairs a sign-in word with a colon,
 * equals sign or slash ("Log in: name / secret"), the line under a label that
 * ends in a colon on such a line, and every email address.
 *
 * AND EVERY WEB LINK, since 17 November 2026. The notes end with the links
 * to the private review videos (a real unit on film: "never made public",
 * CLAUDE.md), and three runs of 9 and 10 November printed all four of them
 * in logs anybody can open. A link is not a login, so the rule above let
 * them through. Every link in the notes is now printed as "[a link]",
 * whoever's it is: the log is read for the notes' words, and the notes'
 * real size, as Apple holds them, is printed on a line of its own.
 */
const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+|(?<![\w@.-])(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<>"')\]]*/gi
const SECRET_WORD = /pass\s*(word|code|phrase)?|\bpw\b|\bpin\b|credential/i
const LOGIN_WORD = /\blog\s*-?\s*in\b|\bsign\s*-?\s*in\b|\buser\s*-?\s*(name|id)\b/i
export function redact(text) {
  const lines = String(text ?? '').split('\n')
  const out = []
  let hideNext = false
  for (const line of lines) {
    const secret = SECRET_WORD.test(line) || (LOGIN_WORD.test(line) && /[:=/]/.test(line))
    if (secret || hideNext) {
      out.push('[a line with a login in it, left out]')
      hideNext = secret && /:\s*$/.test(line)
      continue
    }
    hideNext = false
    out.push(line)
  }
  return out.join('\n').replace(LINK, '[a link]').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[an email address]')
}

/** A field, as it would be pasted, with its length. */
export function field(name, value, unit = 'characters') {
  const text = String(value ?? '')
  const size = unit === 'bytes' ? Buffer.byteLength(text) : [...text].length
  return `--- ${name} (${size} ${unit}) ---\n${text || '(empty)'}\n`
}

async function main() {
  const { ASC_KEY_ID: keyId, ASC_ISSUER_ID: issuerId, ASC_KEY_PATH: keyPath } = process.env
  if (!keyId || !issuerId || !keyPath) throw new Error('ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_PATH are all needed')
  const jwt = token({ keyId, issuerId, p8: readFileSync(keyPath, 'utf8') })
  /* A 404 is an answer only where Apple uses it for "none yet" (a version with no review details); anywhere else it names the request. */
  const get = async (path, { missingIsNone = false } = {}) => {
    const res = await fetch(`https://api.appstoreconnect.apple.com${path}`, { headers: { Authorization: `Bearer ${jwt}` } })
    const body = await res.text()
    if (res.status === 404 && missingIsNone) return null
    if (!res.ok) throw new Error(`GET ${path} answered ${res.status}: ${body.slice(0, 600)}`)
    return body ? JSON.parse(body) : null
  }

  /* What TestFlight has the newest build on, by model and system and nobody's name: the notes' Tested on line is written from it. */
  const { data: builds } = await get(`/v1/builds?filter[app]=${APPLE.id}&sort=-uploadedDate&limit=1`)
  const newest = builds?.[0]?.attributes?.version
  if (newest) {
    const { data: testers } = await get(`/v1/betaTesters?filter[apps]=${APPLE.id}&fields[betaTesters]=appDevices&limit=200`)
    console.log(`TestFlight: build ${newest} is on ${ranOn(testers, newest).join('; ') || 'no device it knows of'}\n`)
  }

  const { data: infos } = await get(`/v1/apps/${APPLE.id}/appInfos`)
  for (const info of infos ?? []) {
    const { data: locales } = await get(`/v1/appInfos/${info.id}/appInfoLocalizations`)
    for (const l of locales ?? []) {
      console.log(`App information (${info.attributes?.appStoreState ?? info.attributes?.state ?? '?'}), ${l.attributes.locale}`)
      console.log(field('Name', l.attributes.name))
      console.log(field('Subtitle', l.attributes.subtitle))
    }
  }

  const { data: versions } = await get(`/v1/apps/${APPLE.id}/appStoreVersions?filter[platform]=IOS&limit=${SHOWN}`)
  for (const v of versions ?? []) {
    const { versionString, appStoreState, appVersionState } = v.attributes
    console.log(`\n=========== ${versionString} (${appVersionState ?? appStoreState}) ===========`)
    const { data: locales } = await get(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)
    for (const l of locales ?? []) {
      const a = l.attributes
      console.log(`Locale ${a.locale}`)
      console.log(field('Promotional text', a.promotionalText))
      console.log(field("What's New", a.whatsNew))
      console.log(field('Keywords', a.keywords))
      console.log(field('Description', a.description))
    }
    /* The notes alone: the review account, its password and the contact are never even fetched. */
    const review = await get(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail?${REVIEW_FIELDS}`, { missingIsNone: true })
    const notes = String(review?.data?.attributes?.notes ?? '')
    console.log(field('Notes for App Review', redact(notes), 'bytes'))
    /* The size above is of what is printed. Apple's limit is counted on the notes as it holds them, links and all. */
    console.log(`(as App Store Connect holds them: ${Buffer.byteLength(notes)} bytes; links, logins and email addresses are not printed here)\n`)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((err) => {
    console.error(`::error::${err.message}`)
    process.exit(1)
  })
}
