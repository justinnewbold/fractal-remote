/**
 * THE KEY THE WATCH IS SIGNED WITH, FETCHED FOR ONE RUN AND NEVER KEPT.
 *
 * The Wear OS watch has to be signed with the phone app's own upload key:
 * Google's Data Layer lets two apps talk only when their package and their
 * signature are the same, and Play takes a watch bundle into the phone's
 * listing only when it is signed with the key that listing knows. That key
 * lives on expo.dev, where every Android build has been signed with it, and
 * Justin is not to handle it ("the owner must not have to handle a keystore",
 * 11 December 2026). So wear.yml's send job fetches it from Expo for the run,
 * with the EXPO_SECRET token every other workflow already uses, and this file
 * is how.
 *
 * WHERE FROM, in this order:
 *
 *   1. The four WEAR_KEYSTORE_* secrets, when any of them is set: the
 *      keystore itself in base64 (WEAR_KEYSTORE_B64), its password, the key's
 *      name and the key's own password (the last left out means the same as
 *      the keystore's, as Expo's own builds read it). An override, for the
 *      day the key should come from somewhere other than Expo. Some set and
 *      some not is a mistake, never a fallback, and stops the run naming
 *      which.
 *   2. Expo, by EXPO_TOKEN. The request is eas-cli's own, the one it makes
 *      to show or download a project's Android credentials
 *      (packages/eas-cli/src/credentials/android/api/graphql/queries/
 *      AndroidAppCredentialsQuery.ts, read 11 December 2026 at main
 *      d78e2795): the project by its full name "@owner/slug", its Android
 *      credentials for the app's package, not the legacy ones, and in them
 *      the build credentials' keystore (AndroidKeystoreFragment: the keystore
 *      in base64, which eas-cli writes to a file with
 *      Buffer.from(…, 'base64'), its passwords, the key's name and the SHA-256
 *      of its certificate as Expo recorded it). Only the fields used are
 *      asked for. Which of several build credentials: the default, else the
 *      first by name, which is eas-cli's own sortBuildCredentials. With none
 *      that are not legacy, the legacy ones are asked for, as an app made
 *      before Expo's credentials moved would have them. This is Expo's
 *      private interface, not a published one: if Expo changes it, the run
 *      stops saying so, and the secrets above are the way round it.
 *   3. Neither: the run stops in words. Nothing is ever signed with another
 *      key for sending; a pull request's bundle is signed with Android's
 *      debug key by wear/app/build.gradle.kts and is never sent.
 *
 * WHAT IS DONE WITH IT: the keystore is written under RUNNER_TEMP, readable
 * by this user only, and its path and passwords are handed to the steps after
 * this one through GITHUB_ENV, each masked first (wear.yml's always() step
 * removes the file). Before that the keystore is opened with keytool, and the
 * SHA-256 of its certificate read: a keystore whose passwords do not open it
 * stops the run here, not half way through a build, and one whose
 * certificate is not the one Expo recorded for it stops it too. That
 * SHA-256 is public (Play Console shows it, as the upload certificate), so
 * it is printed, and the send job checks the signed bundle against it.
 *
 * WHAT IT CANNOT CHECK: that this is the key Google holds for the listing.
 * Google's Publisher API does not give the upload certificate out, so its
 * own check is the upload itself, which refuses a bundle signed with any
 * other key before anything is committed (wear-release.mjs says so in words
 * when it does). The phone's Android builds are signed by Expo with this very
 * key and Google has taken every one, which is as near as can be known from
 * here.
 *
 *   node scripts/wear-keystore.mjs     (in wear.yml's send job only)
 *
 * Node's own modules and nothing from npm.
 */
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { appendFileSync, chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const EXPO_GRAPHQL = 'https://api.expo.dev/graphql'

const app = JSON.parse(readFileSync(new URL('../mobile/app.json', import.meta.url), 'utf8')).expo

/** The project as eas-cli names it (formatProjectFullName: "@" + account + "/" + slug). */
export const projectFullName = (a = app) => `@${a.owner}/${a.slug}`
/** The package the keystore is kept under on Expo: the phone's own, which the watch shares. */
export const PACKAGE = app.android.package

/*
 * eas-cli's own query, with its operation name, cut to the fields this run
 * reads. A field asked for that Expo has since removed comes back as an
 * error, which the run then says in words.
 */
export const OPERATION = 'CommonAndroidAppCredentialsWithBuildCredentialsByApplicationIdentifierQuery'
export const QUERY = `query ${OPERATION}($projectFullName: String!, $applicationIdentifier: String, $legacyOnly: Boolean) {
  app {
    byFullName(fullName: $projectFullName) {
      id
      androidAppCredentials(filter: { applicationIdentifier: $applicationIdentifier, legacyOnly: $legacyOnly }) {
        id
        applicationIdentifier
        isLegacy
        androidAppBuildCredentialsList {
          id
          isDefault
          isLegacy
          name
          androidKeystore {
            id
            type
            keystore
            keystorePassword
            keyAlias
            keyPassword
            sha256CertificateFingerprint
          }
        }
      }
    }
  }
}`

/** The names of the override's four secrets, in the order a person reads them on GitHub's page. */
export const SECRET_NAMES = ['WEAR_KEYSTORE_B64', 'WEAR_KEYSTORE_PASSWORD', 'WEAR_KEY_ALIAS', 'WEAR_KEY_PASSWORD']

/** A certificate's SHA-256 as Play Console and keytool write it: upper case, in pairs, with colons. Null for anything that is not one. */
export function fingerprint(s) {
  const hex = String(s ?? '').replace(/[^0-9a-f]/gi, '').toUpperCase()
  return hex.length === 64 ? hex.match(/../g).join(':') : null
}

/** eas-cli's sortBuildCredentials: the default first, then by name. */
export function pickBuildCredentials(list) {
  return [...(list ?? [])].filter((c) => c?.androidKeystore).sort((a, b) => {
    if (a.isDefault) return -1
    if (b.isDefault) return 1
    return String(a.name ?? '').localeCompare(String(b.name ?? ''))
  })[0] ?? null
}

/**
 * The override, from the environment. Null when none of the four is set;
 * a stop naming the missing ones when only some are.
 */
export function fromSecrets(env, mask = () => {}) {
  const got = Object.fromEntries(SECRET_NAMES.map((n) => [n, env[n] ? String(env[n]) : '']))
  if (!SECRET_NAMES.some((n) => got[n])) return null
  for (const n of SECRET_NAMES) if (got[n]) mask(got[n])
  /* The key's own password may be left out: a PKCS12 keystore has only the one. */
  const missing = SECRET_NAMES.slice(0, 3).filter((n) => !got[n])
  if (missing.length) throw new Error(`The watch's signing key is only half given in the repository's secrets: ${missing.join(', ')} ${missing.length === 1 ? 'is' : 'are'} not set. Set ${missing.length === 1 ? 'it' : 'them'}, or remove all four to take the key from Expo.`)
  const keystore = Buffer.from(got.WEAR_KEYSTORE_B64.replace(/\s+/g, ''), 'base64')
  if (!keystore.length) throw new Error('WEAR_KEYSTORE_B64 is not a keystore in base64.')
  return {
    from: 'the repository’s WEAR_KEYSTORE secrets',
    keystore,
    storePassword: got.WEAR_KEYSTORE_PASSWORD,
    alias: got.WEAR_KEY_ALIAS,
    keyPassword: got.WEAR_KEY_PASSWORD || got.WEAR_KEYSTORE_PASSWORD,
    recorded: null
  }
}

/** One question to Expo's interface; its answer's data, or a stop in words. Nothing of the token is ever in a message. */
async function ask({ token, fetch, variables }) {
  let res
  try {
    res = await fetch(EXPO_GRAPHQL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ operationName: OPERATION, query: QUERY, variables })
    })
  } catch {
    throw new Error('Expo could not be reached to fetch the signing key. Run it again in a while.')
  }
  let answer = null
  try {
    answer = JSON.parse(await res.text())
  } catch {}
  const errors = Array.isArray(answer?.errors) ? answer.errors : []
  const said = errors.map((e) => (typeof e?.message === 'string' ? e.message : '')).filter(Boolean).join('; ').slice(0, 300)
  if (res.status === 401 || res.status === 403 || errors.some((e) => /UNAUTHORI[SZ]ED|UNAUTHENTICATED|FORBIDDEN/i.test(String(e?.extensions?.errorCode ?? '')) || /not authori[sz]ed|unauthori[sz]ed|permission|not logged in|log in/i.test(String(e?.message ?? '')))) {
    throw new Error(`Expo would not hand over the app's Android signing key to the EXPO_SECRET token (${res.status}${said ? `: ${said}` : ''}). The token has to belong to an Expo account that can see the project's credentials: make a new one on expo.dev (Account settings, Access tokens) as that account and put it in the EXPO_SECRET secret, or give the watch its key through the four WEAR_KEYSTORE secrets instead.`)
  }
  if (!res.ok || errors.length || !answer?.data) {
    throw new Error(`Expo did not answer the request for the signing key the way eas-cli expects (${res.status}${said ? `: ${said}` : ''}). Expo may have changed its interface: give the watch its key through the four WEAR_KEYSTORE secrets instead.`)
  }
  return answer.data
}

/**
 * The keystore Expo holds for the app's Android builds. `mask` is called on
 * every secret part the moment it is read, before anything else is done.
 */
export async function fromExpo({ token, fetch, fullName = projectFullName(), applicationIdentifier = PACKAGE, mask = () => {} }) {
  mask(token)
  let chosen = null
  let legacy = false
  for (const legacyOnly of [false, true]) {
    const data = await ask({ token, fetch, variables: { projectFullName: fullName, applicationIdentifier, legacyOnly } })
    const project = data?.app?.byFullName
    if (!project) throw new Error(`Expo has no project called ${fullName} that the EXPO_SECRET token can see.`)
    const creds = Array.isArray(project.androidAppCredentials) ? project.androidAppCredentials[0] : null
    chosen = pickBuildCredentials(creds?.androidAppBuildCredentialsList)
    if (chosen) {
      legacy = legacyOnly
      break
    }
  }
  if (!chosen) throw new Error(`Expo holds no Android signing key for ${applicationIdentifier} in ${fullName}. The phone's Android builds are signed with the key Expo holds, so there should be one: check the project on expo.dev (Credentials, Android).`)
  const k = chosen.androidKeystore
  for (const part of [k.keystorePassword, k.keyPassword, k.keystore]) if (typeof part === 'string' && part) mask(part)
  if (typeof k.keystore !== 'string' || !k.keystore || typeof k.keystorePassword !== 'string' || !k.keystorePassword || typeof k.keyAlias !== 'string' || !k.keyAlias) {
    throw new Error('Expo answered with a signing key that is missing its keystore, its password or its name.')
  }
  const keystore = Buffer.from(k.keystore, 'base64')
  if (!keystore.length) throw new Error('Expo answered with a signing key that is not a keystore.')
  return {
    from: `Expo (${fullName}, ${legacy ? 'the legacy credentials' : `build credentials "${chosen.name}"${chosen.isDefault ? ', the default' : ''}`})`,
    keystore,
    storePassword: k.keystorePassword,
    alias: k.keyAlias,
    /* As Expo's own builds read it (android/app/eas-build.gradle): no key password means the keystore's. */
    keyPassword: k.keyPassword || k.keystorePassword,
    recorded: fingerprint(k.sha256CertificateFingerprint)
  }
}

/**
 * The SHA-256 of the key's certificate, read with keytool. The password goes
 * to keytool through its environment (-storepass:env), never on its command
 * line, where any process on the machine could read it.
 */
export function certificateSha256({ file, storePassword, alias, keytool = 'keytool', exec = execFileSync }) {
  let out
  try {
    out = exec(keytool, ['-list', '-v', '-keystore', file, '-storepass:env', 'WEAR_STOREPASS', '-alias', alias], {
      env: { ...process.env, WEAR_STOREPASS: storePassword },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    })
  } catch {
    throw new Error(`keytool could not open the keystore with its password, or it holds no key called "${alias}". Nothing was built or sent.`)
  }
  const m = String(out).match(/SHA256:\s*([0-9A-F:]{95})/i)
  if (!m) throw new Error('keytool opened the keystore but did not say its certificate’s SHA-256.')
  return fingerprint(m[1])
}

/** A value for GITHUB_ENV, in the many-lines form, with a fence that cannot be in the value. */
export function envLine(name, value) {
  let fence
  do fence = `WEAR_${randomBytes(12).toString('hex')}`
  while (String(value).includes(fence))
  return `${name}<<${fence}\n${value}\n${fence}\n`
}

export async function run({
  env = process.env,
  fetch = globalThis.fetch,
  log = console.log,
  mask = () => {},
  summary = () => {},
  certificate = certificateSha256,
  write = writeFileSync,
  append = appendFileSync
} = {}) {
  const key = fromSecrets(env, mask) ?? (env.EXPO_TOKEN ? await fromExpo({ token: env.EXPO_TOKEN, fetch, mask }) : null)
  if (!key) {
    throw new Error('There is no key to sign the watch with: the EXPO_SECRET secret is not set (the watch takes the phone app’s own key from Expo with it), and neither are the four WEAR_KEYSTORE secrets. Nothing was built or sent.')
  }
  mask(key.storePassword)
  mask(key.keyPassword)
  const dir = join(env.RUNNER_TEMP || tmpdir(), 'wear-key')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = join(dir, 'upload.keystore')
  write(file, key.keystore, { mode: 0o600 })
  chmodSync(file, 0o600)
  const sha256 = certificate({ file, storePassword: key.storePassword, alias: key.alias })
  if (key.recorded && key.recorded !== sha256) {
    throw new Error(`The keystore from ${key.from} is not the one Expo recorded: its certificate is ${sha256}, and Expo has ${key.recorded} on record. Nothing was built or sent.`)
  }
  if (!env.GITHUB_ENV) throw new Error('GITHUB_ENV is not set: this runs in wear.yml’s send job, which hands the key to the build through it.')
  append(
    env.GITHUB_ENV,
    envLine('WEAR_KEYSTORE', file) +
      envLine('WEAR_KEYSTORE_PASSWORD', key.storePassword) +
      envLine('WEAR_KEY_ALIAS', key.alias) +
      envLine('WEAR_KEY_PASSWORD', key.keyPassword) +
      envLine('WEAR_UPLOAD_SHA256', sha256)
  )
  log(`The watch is signed with the key from ${key.from}.`)
  log(`Its certificate's SHA-256 is ${sha256}${key.recorded ? ', the one Expo has on record' : ''}.`)
  log('::notice::Google does not give the upload certificate out through its interface, so whether this is the key Play holds for Fractal Remote is checked by the upload itself: a bundle signed with any other key is refused before anything is sent to testers. To check by eye, Play Console → Test and release → App integrity → App signing shows the "Upload key certificate" SHA-256.')
  summary(`### The watch's signing key\n\nFrom ${key.from}. Certificate SHA-256: \`${sha256}\`.\n\n`)
  return { file, sha256, from: key.from }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const env = { ...process.env }
  /* Out of this process's own environment at once: nothing started from here needs them. */
  for (const n of ['EXPO_TOKEN', ...SECRET_NAMES]) delete process.env[n]
  const summaryFile = env.GITHUB_STEP_SUMMARY
  run({
    env,
    mask: env.GITHUB_ACTIONS === 'true' ? (t) => { for (const line of String(t).split(/\r?\n/)) if (line.trim()) console.log(`::add-mask::${line}`) } : () => {},
    summary: summaryFile ? (md) => appendFileSync(summaryFile, md) : () => {}
  }).catch((err) => {
    console.error(`::error::${err.message}`)
    process.exit(1)
  })
}
