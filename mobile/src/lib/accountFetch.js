/**
 * A WEB PAGE IS NOT THE ACCOUNT SERVICE'S ANSWER.
 *
 * A customer, 31 December 2026: "Your latest update has broken login on the
 * app ... there is a JSON error with a character in my password", under a
 * sign-in screen that said "JSON Parse error: Unexpected character: <". It
 * was not the password, and the account service never heard from that phone:
 * something on the way answered with a web page, and "<" is how one starts. A
 * VPN, an ad blocker, a network's own filter, or the guard in front of the
 * account service can each do that.
 *
 * Read as the account service's own words, such a page does two things:
 *
 *   - IT SIGNS THE PLAYER OUT. supabase-js renews the sign-in hourly, and
 *     to it a renewal refused in anything that is not JSON is the account
 *     service turning the sign-in away, so it takes it off the phone (run in
 *     test/kept-session.mjs). One page, one second, and somebody who has
 *     paid is at the sign-in screen, Bluetooth and all.
 *   - And the sign-in screen shows the parser's complaint.
 *
 * So a page is NO answer, the same as no signal: the request fails here, the
 * sign-in stays (lib/relay keptSession), supabase-js asks again by itself, and
 * what is said is in words. The log says who answered.
 *
 * The phone's alone: a browser refuses a page from another address by itself,
 * so there it was no answer already.
 */
import { logDebug } from './debugLog'
import { notForever } from './notForever'
import { tidy } from './socketWatch'

/**
 * Whether an answer is somebody else's. The account service hands this app
 * nothing that is text/html, and its sign-in address answers in JSON, a
 * refusal too: one there in anything else is a guard's line of text ("error
 * code: 1015"). An answer that does not say what it is stays theirs, as before.
 */
export function notTheirs({ path = '', ok = false, type = '' } = {}) {
  const t = String(type || '').toLowerCase()
  if (t.includes('text/html')) return true
  return !ok && path.startsWith('/auth/v1/') && t !== '' && !t.includes('json')
}

/** What the person is told. `signingIn`: at the sign-in screen, where the password is what anybody would think of first. */
export const pageWords = ({ signingIn = false } = {}) =>
  `A web page answered in place of the account service${signingIn ? ', so your password wasn’t checked' : ''}. A VPN, an ad blocker or the Wi-Fi’s own filter can cause that. Turn it off or use another network, then try again.`

/* Whether the last answer was such a page: the waiting screen says so in place of advice about a computer nobody can reach. */
let there = false
const watchers = new Set()
const setThere = (on) => {
  if (on === there) return
  there = on
  for (const fn of [...watchers]) fn()
}
export const pageInTheWay = () => there
export const onPageInTheWay = (fn) => {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

/** The path alone: never the address or what was asked. By hand, since React Native's own URL is only half of one. */
const pathOf = (url) => String(url).replace(/^[a-z]+:\/\/[^/]+/i, '').split(/[?#]/)[0]

/** Who answered, as the log says it: `403, “Attention Required! | Cloudflare”, from cloudflare`. */
export function whoAnswered({ status, page = '', server = '' }) {
  const title = /<title[^>]*>([\s\S]{0,300}?)<\/title/i.exec(String(page))?.[1] ?? (/^\s*</.test(page) ? '' : page)
  /* A block page can name the visitor's own address. */
  const said = tidy(String(title), 80).replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b|\b(?:[0-9a-f]{0,4}:){3,}[0-9a-f]{0,4}\b/gi, '[address]')
  const by = tidy(String(server), 40)
  return [status, said ? `“${said}”` : 'no title', ...(by ? [`from ${by}`] : [])].join(', ')
}

const SAY_AGAIN_MS = 60 * 1000
const PAGE_WAIT_MS = 1500
let last = { words: '', at: 0 }
/* Not waited for: the request has failed by the time the page is read. A renewal is asked eight times in half a minute, so the same answer is said once a minute. */
async function sayWho(res, path) {
  let page = ''
  let late
  try {
    page = await Promise.race([res.text(), new Promise((go) => (late = setTimeout(() => go(''), PAGE_WAIT_MS)))])
  } catch {
    /* A page that will not be read still has its number and its server. */
  } finally {
    clearTimeout(late)
  }
  const words = whoAnswered({ status: res.status, page, server: res.headers.get('server') || '' })
  const now = Date.now()
  if (words === last.words && now - last.at < SAY_AGAIN_MS) return
  last = { words, at: now }
  /* Three steps of the path say what was asked; a photo's fourth is whose it is. */
  logDebug('relay', 'a web page answered in place of the account service', `${words}: ${path.split('/').slice(0, 4).join('/')}`)
}

/** The fetch the account's client is built with (lib/relay): notForever's, and a page is no answer. */
export async function accountFetch(url, options) {
  let res
  try {
    res = await notForever(url, options)
  } catch (err) {
    /* No answer at all: nothing is known of a page any more. */
    setThere(false)
    throw err
  }
  const path = pathOf(url)
  if (!notTheirs({ path, ok: res.ok, type: res.headers?.get?.('content-type') })) {
    setThere(false)
    return res
  }
  sayWho(res, path)
  /* The account service's own gateway, with nobody behind it: said as that (shared/relay-rules explainAuth), not as something in the way. */
  setThere(res.status < 500)
  throw new Error(res.status < 500 ? pageWords() : `server error ${res.status}`)
}
