/**
 * SIGNING IN TO GOOGLE PLAY WITH A ROBOT'S KEY: the one piece the jobs that
 * talk to Play share.
 *
 * It was play-text.mjs's own until 11 December 2026, when the Wear OS watch
 * (scripts/wear-release.mjs) needed the same sign-in to send its bundle to
 * Play's Wear OS internal track. Moved here as it was, word for word: the
 * key read from one JSON file, each line of it masked the moment it is read,
 * a signed note traded at Google's token address for an hour's access, and
 * every refusal a fixed sentence that quotes nothing of the key.
 *
 * Which robot a job takes is the job's own rule, not this file's: play-text
 * takes the listing robot and no other (its `serviceAccount` says so, with
 * the sentence it always had), and wear-release takes whichever key it is
 * handed, since the robot that may send a watch build is Justin's to choose
 * in Play Console. So `robot` is asked for by name, never assumed.
 *
 * Node's own crypto and nothing from npm: the jobs install nothing.
 */
import { createPrivateKey, sign } from 'node:crypto'

export const TOKEN_URL = 'https://oauth2.googleapis.com/token'
export const SCOPES = {
  publisher: 'https://www.googleapis.com/auth/androidpublisher',
  reporting: 'https://www.googleapis.com/auth/playdeveloperreporting'
}

/*
 * THE KEY. A service-account file, JSON, read from the environment and
 * nowhere else. Every message about it is a fixed sentence: JSON.parse's own
 * error quotes the text it choked on, and the text is the key, in a log the
 * whole world can read (the repository is public). `secret` is the name of
 * the GitHub secret it came from, so the sentence says which one to look at.
 *
 * GitHub masks the secret as it is stored: one line of JSON, the key's line
 * breaks written as \n. Parsed, the key has real line breaks, and no mask
 * matches a line of it, so each line is masked the moment it exists (its
 * BEGIN and END lines are the same in every key, and are not secret).
 *
 * `robot`, when given, is the one robot's address the job takes; anything
 * else is refused before Google is asked anything.
 */
export function serviceAccount(raw, { mask = () => {}, secret = 'GOOGLE_PLAY_KEY', robot = null, robotName = 'the listing robot' } = {}) {
  const notAKey = `${secret} is not a Google service-account key file`
  let key
  try {
    key = JSON.parse(String(raw ?? ''))
  } catch {
    throw new Error(notAKey)
  }
  if (typeof key?.private_key === 'string') {
    for (const line of key.private_key.split(/\r?\n/)) {
      if (line.trim() && !/^-----(BEGIN|END) [A-Z ]+-----$/.test(line.trim())) mask(line.trim())
    }
  }
  if (!key || typeof key !== 'object' || key.type !== 'service_account') throw new Error(notAKey)
  for (const f of ['client_email', 'private_key', 'private_key_id']) {
    if (typeof key[f] !== 'string' || !key[f]) throw new Error(`${notAKey}: it has no ${f}`)
  }
  if (robot && key.client_email !== robot) {
    /* A robot's address is not secret; anything else in that box is not named. */
    throw new Error(`${secret} belongs to ${robotAddress(key.client_email)}, not ${robotName} (${robot}); this job takes that robot's key and no other`)
  }
  let type
  try {
    type = createPrivateKey(key.private_key).asymmetricKeyType
  } catch {
    throw new Error(`${notAKey}: its private_key is not a key`)
  }
  if (type !== 'rsa') throw new Error(`${notAKey}: its private_key is not an RSA key, and Google signs these with RSA`)
  return { email: key.client_email, privateKey: key.private_key, keyId: key.private_key_id }
}

/** A robot's address as it may be printed: the address when it is one, and words when the box held something else. */
export const robotAddress = (email) => (/^[\w.-]+@[\w.-]+\.iam\.gserviceaccount\.com$/.test(String(email ?? '')) ? email : 'another account')

/**
 * The signed note Google trades for an hour's access: RS256 (RSA with
 * SHA-256, which is what Node's sign gives for an RSA key), the key's id in
 * the header, the robot in the body, and an hour at most (Google refuses a
 * longer one).
 */
export function assertion({ email, privateKey, keyId, scope, now = Math.floor(Date.now() / 1000) }) {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const head = part({ alg: 'RS256', typ: 'JWT', kid: keyId })
  const body = part({ iss: email, scope, aud: TOKEN_URL, iat: now, exp: now + 3600 })
  const signature = sign('sha256', Buffer.from(`${head}.${body}`), createPrivateKey(privateKey))
  return `${head}.${body}.${signature.toString('base64url')}`
}

/** An access token for one scope. Neither the note nor the token is ever printed, and both are masked as soon as they exist. */
export async function accessToken({ key, scope, fetch, now, mask = () => {} }) {
  const note = assertion({ ...key, scope, now })
  mask(note)
  const form = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion: note
  })
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString()
  })
  let answer = {}
  try {
    answer = JSON.parse(await res.text())
  } catch {}
  if (!res.ok || typeof answer?.access_token !== 'string' || !answer.access_token) {
    const why = [answer?.error, answer?.error_description].filter((x) => typeof x === 'string').join(' ').slice(0, 300)
    throw new Error(`Google refused the sign-in (${res.status}): ${why || 'no reason given'}`)
  }
  mask(answer.access_token)
  return answer.access_token
}
