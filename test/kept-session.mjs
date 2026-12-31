/**
 * A SIGN-IN THAT RAN OUT WITH NO SIGNAL IS STILL A SIGN-IN, AT THE DOOR.
 *
 * "A customer at a gig with no phone signal can be locked out of the whole
 * app, Bluetooth included." The audit of 25 October 2026 found it, and it was
 * true: the sign-in kept on the phone proves who you are for an hour by the
 * account service's default, and past that hour supabase-js asks the account
 * service to renew it. With no signal there is no answer, supabase-js says
 * there is no session, and App.js drew the sign-in screen, in front of
 * somebody who had paid, driving an AM4 over Bluetooth with no computer and
 * no internet to sign in over.
 *
 * What these hold, on the phone's relay.js run against supabase-js itself:
 *
 *   - a renewal that got no answer (no signal, the twelve-second cap, the
 *     account service down) leaves the phone signed in, as the account it
 *     was, and supabase-js renews it by itself once the signal is back;
 *   - a renewal the account service turned away (the sign-in ended
 *     somewhere else, the account deleted) is nobody, the sign-in screen, as
 *     it always was;
 *   - nothing on the phone is nobody, and so is a sign-out somebody asked
 *     for, even one made with no signal, which supabase-js on its own leaves
 *     behind on the phone;
 *   - that sign-out is over in seconds of real time, whatever supabase-js is
 *     still waiting on, and a sign-in made straight after it is not undone
 *     by supabase-js's sign-out finishing late;
 *   - Settings is told whose sign-in the phone still holds (keptAccount),
 *     with the email, when the account service says nobody;
 *   - the relay itself is exactly as before: nothing that talks to the
 *     account service or the computer is let through on a sign-in that could
 *     not be renewed;
 *   - the door does not wait out supabase-js's own twenty-five seconds of
 *     retries to say so;
 *   - and App.js's launch, lifted out of the file and run, opens on the app
 *     or on the sign-in screen by that answer.
 *
 * SUPABASE-JS AS THE ROOT INSTALLS IT, which is the browser's copy (2.112.4
 * when this was written), because CI installs nothing under mobile/. The
 * phone ships its own (mobile/package-lock.json), and the four functions all
 * of this rests on — getSession's __loadSession, _callRefreshToken,
 * _recoverAndRefresh and _signOut in auth-js's GoTrueClient — were read in
 * both and are the same. The last test holds both installs to the versions
 * they were read in, so a move asks for them to be read again.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

/* The real thing, by the address the root's install gives it. */
const SUPABASE = import.meta.resolve('@supabase/supabase-js')

const CUSTOMER = '0b6c7a51-8f1e-4c2a-9d3b-5e7f9a1c2d4e'

/* Where supabase-js keeps the sign-in, worked out the way it works it out: from the project's address. */
const PROJECT_URL = read('mobile/src/lib/project.js').match(/url: '([^']+)'/)[1]
const KEY = `sb-${new URL(PROJECT_URL).hostname.split('.')[0]}-auth-token`

/* A token that reads as one: realtime-js looks inside the ones it is handed. */
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const jwt = (sub, exp) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, exp, role: 'authenticated' })}.bench`
const nowSec = () => Math.floor(Date.now() / 1000)

/* The sign-in as supabase-js writes it to the phone: `ago` seconds past its hour, or still inside it when negative. */
const keptSignIn = ({ id = CUSTOMER, ago = 600, refresh = 'refresh-1' } = {}) =>
  JSON.stringify({
    access_token: jwt(id, nowSec() - ago),
    refresh_token: refresh,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: nowSec() - ago,
    user: { id, email: 'player@example.com', aud: 'authenticated' }
  })

/*
 * The account service, and the signal between it and the phone, as the
 * phone's fetch sees them (notForever is the fetch relay.js builds the client
 * with). `net.mode`:
 *
 *   'offline'  — fetch throws, as a phone's does with no signal;
 *   'timeout'  — notForever's own twelve-second cap, said the way it says it;
 *   'down'     — a 502 page from in front of the account service;
 *   'captive'  — the question is taken and never answered (wifi with nothing
 *                behind it, before notForever's cap): it never settles, until
 *                `net.release()` fails every one still held as no signal
 *                would, by then with the signal back (whatever mode is set);
 *   'refused'  — the account service answers, and turns the renewal away with
 *                `net.code`;
 *   'page'     — somebody else answers in its place, with `net.page` (its
 *                status, its type, its words and what it calls its server);
 *   'ok'       — it answers, and renews.
 *
 * A password sign-in (the token grant that is not a renewal) is counted in
 * `net.passwords`, and answered as a new sign-in for the same customer.
 *
 * Every request is written down, by method and path. And every one that gets
 * no answer costs ten seconds of the bench's clock (net.tick, see benchClock):
 * supabase-js retries a renewal for up to thirty seconds by Date.now, sleeping
 * longer between each, so it still makes its whole round of tries and the
 * runner waits well under a second for them.
 */
const NET = `
  export const PAGE = { status: 403, type: 'text/html; charset=UTF-8', server: 'cloudflare', text: '<!DOCTYPE html><html><head><title>Attention Required! | Cloudflare</title></head><body>Your IP: 203.0.113.9</body></html>' }
  export const net = { mode: 'offline', code: 'refresh_token_not_found', page: PAGE, asked: [], renewals: 0, passwords: 0, held: [], tick: () => {} }
  net.release = () => {
    for (const fail of net.held.splice(0)) fail(new TypeError('Network request failed'))
  }
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const jwt = (sub, exp) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub, exp, role: 'authenticated' }) + '.bench'
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' } })
  export async function notForever(url, options = {}) {
    const at = new URL(String(url))
    net.asked.push((options.method || 'GET') + ' ' + at.pathname)
    if (net.mode === 'captive') return new Promise((_, fail) => net.held.push(fail))
    if (['offline', 'timeout', 'down', 'page'].includes(net.mode)) net.tick()
    if (net.mode === 'offline') throw new TypeError('Network request failed')
    if (net.mode === 'timeout') throw new Error('The account service timed out.')
    if (net.mode === 'down') return new Response('<html>502 Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' })
    if (net.mode === 'page') return new Response(net.page.text, { status: net.page.status, headers: { 'content-type': net.page.type, ...(net.page.server ? { server: net.page.server } : {}) } })
    if (at.pathname === '/auth/v1/token' && at.searchParams.get('grant_type') === 'password') {
      net.passwords += 1
      const exp = Math.floor(Date.now() / 1000) + 3600
      return json(200, { access_token: jwt('${CUSTOMER}', exp), refresh_token: 'password-' + net.passwords, token_type: 'bearer', expires_in: 3600, expires_at: exp, user: { id: '${CUSTOMER}', email: 'player@example.com', aud: 'authenticated' } })
    }
    if (at.pathname === '/auth/v1/token') {
      if (net.mode === 'refused') return json(400, { code: net.code, message: 'Invalid Refresh Token: ' + net.code })
      net.renewals += 1
      const exp = Math.floor(Date.now() / 1000) + 3600
      const sub = JSON.parse(options.body).refresh_token.startsWith('refresh-') ? '${CUSTOMER}' : 'nobody'
      return json(200, { access_token: jwt(sub, exp), refresh_token: 'refresh-' + (net.renewals + 1), token_type: 'bearer', expires_in: 3600, expires_at: exp, user: { id: sub, email: 'player@example.com', aud: 'authenticated' } })
    }
    if (at.pathname === '/auth/v1/logout') return new Response(null, { status: 204 })
    return json(404, { message: 'not on the bench' })
  }
`

/*
 * THE BENCH'S CLOCK: the runner's, plus however long the phones on the bench
 * have spent waiting on a signal (NET's tick) or been moved on by a test
 * (`bench.pass`). It is Date.now itself, because the code it has to reach is
 * supabase-js's, read from node_modules, which no swap can get into; it is
 * the runner's again the moment the last bench is put away.
 */
const realNow = Date.now
const benchClock = { ahead: 0, live: 0 }
/*
 * And while a bench is out, the one thing supabase-js says to the console of
 * its own accord here — a renewal at start-up that got no answer, which it
 * warns about rather than throws — is not said into the runner's log, where
 * it would read as a failure. Anything else it says still is.
 */
const realWarn = console.warn
const quietWarn = (...said) => {
  if (said.length === 1 && said[0]?.name === 'AuthRetryableFetchError') return
  realWarn(...said)
}
function clockOn() {
  if (benchClock.live++ > 0) return
  Date.now = () => realNow() + benchClock.ahead
  console.warn = quietWarn
}
function clockOff() {
  if (--benchClock.live > 0) return
  Date.now = realNow
  console.warn = realWarn
  benchClock.ahead = 0
}

/**
 * The phone's relay.js on a bench: the file itself, its own imports copied in
 * or stood in for, supabase-js the real one, the phone's storage a Map, and
 * the network NET above. `disk` is what is on the phone when it starts, key
 * by key; `mode` the network it starts on. Starting the bench is a launch:
 * supabase-js, built on the first question, reads the phone and tries the
 * renewal there and then, as it does on the phone.
 */
async function relayOnABench({ disk = {}, mode = 'offline', page = null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'kept-session-'))
  const files = {
    'package.json': '{ "type": "module" }',
    'net.mjs': NET,
    'storage.mjs':
      `export const disk = new Map(Object.entries(${JSON.stringify(disk)}))\n` +
      'export default { getItem: async (k) => (disk.has(k) ? disk.get(k) : null), setItem: async (k, v) => { disk.set(k, String(v)) }, removeItem: async (k) => { disk.delete(k) } }\n',
    'nothing.mjs': 'export const lines = []\nexport const logDebug = (...a) => { lines.push(a.filter((x) => x !== undefined).join(" | ")) }\nexport const decode = async (p) => p.body\nexport const withRetry = (fn) => fn()\n',
    /* The phone's own way of asking the account service, as it is, over the bench's network. */
    'accountFetch.mjs': read('mobile/src/lib/accountFetch.js')
      .replace("from './debugLog'", "from './nothing.mjs'")
      .replace("from './notForever'", "from './net.mjs'")
      .replace("from './socketWatch'", "from './socketWatch.mjs'"),
    'relay-rules.mjs': read('shared/relay-rules.mjs'),
    'confirm-code.mjs': read('shared/confirm-code.mjs'),
    'account-name.mjs': read('shared/account-name.mjs'),
    'device-word.mjs': read('shared/device-word.mjs'),
    'socketWatch.mjs': read('mobile/src/lib/socketWatch.js'),
    'project.mjs': read('mobile/src/lib/project.js')
  }
  const swaps = [
    ["from '@react-native-async-storage/async-storage'", "from './storage.mjs'"],
    ["from '@supabase/supabase-js'", `from '${SUPABASE}'`],
    ["from './debugLog'", "from './nothing.mjs'"],
    ["from './project'", "from './project.mjs'"],
    ["from './decode'", "from './nothing.mjs'"],
    ["from './retry'", "from './nothing.mjs'"],
    ["from './accountFetch'", "from './accountFetch.mjs'"],
    ["from './socketWatch'", "from './socketWatch.mjs'"],
    ["from './relay-rules'", "from './relay-rules.mjs'"],
    ["from './confirm-code'", "from './confirm-code.mjs'"],
    ["from './account-name'", "from './account-name.mjs'"],
    ["from './device-word'", "from './device-word.mjs'"]
  ]
  let src = read('mobile/src/lib/relay.js')
  for (const [from, to] of swaps) {
    assert.ok(src.includes(from), `relay.js no longer has ${from}; the bench needs telling`)
    src = src.replaceAll(from, to)
  }
  const left = [...src.matchAll(/^\s*(?:import|export)\b[^'\n]*from '([^']+)'|import\('([^']+)'\)/gm)]
    .map((m) => m[1] ?? m[2])
    .filter((p) => p !== SUPABASE && !(p.startsWith('./') && p.slice(2) in files))
  assert.deepEqual(left, [], 'relay.js imports something new; the bench does not cover it')
  files['relay.mjs'] = src
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text)
  const at = (f) => pathToFileURL(join(dir, f)).href
  const { net } = await import(at('net.mjs'))
  net.mode = mode
  if (page) net.page = { ...net.page, ...page }
  net.tick = () => {
    benchClock.ahead += 10_000
  }
  clockOn()
  const relay = await import(at('relay.mjs'))
  const store = (await import(at('storage.mjs'))).disk
  return {
    relay,
    net,
    /* The page's own words and whether one was the last answer (lib/accountFetch), and the log. */
    fetch: await import(at('accountFetch.mjs')),
    lines: (await import(at('nothing.mjs'))).lines,
    disk: store,
    /* Whose sign-in the phone holds, and with which renewal token: what supabase-js wrote, read back. */
    kept: () => {
      const raw = store.get(KEY)
      if (!raw) return null
      const s = JSON.parse(raw)
      return { id: s.user?.id ?? null, refresh: s.refresh_token }
    },
    /* The phone as this launch leaves it, for the next. */
    left: () => Object.fromEntries(store),
    /* Time going by on the phone, by the bench's clock. */
    pass: (ms) => {
      benchClock.ahead += ms
    },
    done: async () => {
      /* supabase-js's own renewal ticker, stopped: it would go on asking the bench's network every thirty seconds. */
      try {
        await relay.supabaseClient().auth.stopAutoRefresh()
      } finally {
        clockOff()
        rmSync(dir, { recursive: true, force: true })
      }
    }
  }
}

/*
 * App.js's launch, the effect that sets the door, lifted out of the file and
 * run with what it calls stood in for: `haveSession` is the bench's, as
 * lib/link.js hands it over. Resolves with what the door was set to, and
 * whose phone lib/bluetooth was told it is.
 */
async function launchGate({ haveSession, demo = false }) {
  const app = read('mobile/App.js')
  const at = app.indexOf('restoreDemo()\n      .then((on) => (on ? true : haveSession()))')
  assert.ok(at > 0, 'the launch moved; this test reads it')
  const start = app.lastIndexOf('useEffect(() => {', at)
  const end = app.indexOf('}, [])', at) + '}, [])'.length
  const effect = app.slice(start, end)
  assert.match(effect, /^useEffect\(\(\) => \{\s*let alive = true\s*restoreDemo\(\)/, 'the launch is not one effect of its own any more; this test reads it')
  const module = `export default (stand) => new Promise((settled) => {
    const { restoreDemo, haveSession, allowBluetooth } = stand
    const setAuth = (auth) => settled({ auth, told: stand.told })
    const useEffect = (fn) => fn()
    ${effect}
  })`
  const run = (await import(`data:text/javascript,${encodeURIComponent(module)}`)).default
  const stand = {
    told: [],
    restoreDemo: async () => demo,
    haveSession,
    allowBluetooth: (id) => stand.told.push(id)
  }
  return run(stand)
}

/* What timed() hands back when the stopwatch ran out first. */
const LATE = Symbol('still waiting')

/* How long `p` took by the runner's own clock, raced against a stopwatch of the test's, so a wait for ever fails here rather than hanging the run. */
async function timed(p, limit) {
  const began = realNow()
  let stop
  const late = new Promise((go) => (stop = setTimeout(() => go(LATE), limit)))
  const value = await Promise.race([p, late]).finally(() => clearTimeout(stop))
  return { value, took: realNow() - began }
}

/* Whether `ok()` came true within `limit` ms of the runner's clock, looked at every few milliseconds. */
async function until(ok, limit) {
  const began = realNow()
  while (!ok()) {
    if (realNow() - began > limit) return false
    await new Promise((go) => setTimeout(go, 10))
  }
  return true
}

export function run(test) {
  test('a sign-in that ran out with no signal lets the phone in, as that account, and renews itself when the signal is back', async () => {
    const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'offline' })
    try {
      assert.equal(await bench.relay.keptSession(), CUSTOMER, 'a paid customer at a gig with no signal is put in front of the sign-in screen')
      /* supabase-js's whole round of retries, every one of them unanswered, before it said so: an answer, not the door's wait. */
      assert.ok(bench.net.asked.filter((a) => a === 'POST /auth/v1/token').length >= 2, 'supabase-js did not try the renewal again on its own, so this proved nothing')
      assert.deepEqual(bench.kept(), { id: CUSTOMER, refresh: 'refresh-1' }, 'no signal took the sign-in off the phone')

      /* The relay is as it was: a sign-in that could not be renewed reaches no computer and asks the account service nothing on its say-so. */
      assert.equal(await bench.relay.restoreSession(), null, 'the relay takes a sign-in it could not renew for a good one')
      assert.equal(bench.relay.remoteUserId(), null, 'the door let the relay join as an account it could not renew')
      await assert.rejects(bench.relay.remoteConnect(), { message: 'Sign in first.' }, 'the relay joined on a sign-in it could not renew')

      /*
       * The signal back. supabase-js waits a minute after a renewal that
       * failed before it tries that token again (REFRESH_FAILURE_COOLDOWN_MS),
       * so the clock is moved past it; the next question the relay asks — the
       * link's next join, or supabase-js's own ticker — is then renewed, by
       * supabase-js and nothing else.
       */
      bench.net.mode = 'ok'
      assert.equal(await bench.relay.restoreSession(), null, 'tried again inside the minute supabase-js waits')
      bench.pass(61_000)
      assert.equal(await bench.relay.restoreSession(), CUSTOMER, 'the sign-in was not renewed once the signal was back')
      assert.equal(bench.relay.remoteUserId(), CUSTOMER, 'the relay was not given the renewed sign-in to join on')
      assert.equal(bench.net.renewals, 1)
      assert.deepEqual(bench.kept(), { id: CUSTOMER, refresh: 'refresh-2' }, 'the renewal was not written to the phone')
      assert.equal(await bench.relay.keptSession(), CUSTOMER)
    } finally {
      await bench.done()
    }

    /* The same for every way a renewal can go unanswered: the twelve seconds of notForever, and the account service down behind a gateway. */
    for (const mode of ['timeout', 'down']) {
      const again = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode })
      try {
        assert.equal(await again.relay.keptSession(), CUSTOMER, `${mode}: a renewal with no answer put a paid customer at the sign-in screen`)
        assert.ok(again.net.asked.includes('POST /auth/v1/token'), `${mode}: the renewal was never asked for`)
        assert.deepEqual(again.kept(), { id: CUSTOMER, refresh: 'refresh-1' }, `${mode}: the sign-in was taken off the phone`)
        assert.equal(await again.relay.restoreSession(), null)
      } finally {
        await again.done()
      }
    }

    /*
     * A question taken and never answered: supabase-js would wait on it, and
     * on its retries after, for as long as it takes. The door waits
     * KEPT_WAIT_MS and goes in on what is on the phone, and gives the relay
     * nothing it did not wait for.
     */
    const captive = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'captive' })
    try {
      const began = realNow()
      /* Raced against a stopwatch of the test's own, so a door that waits for ever fails here rather than hanging the run. */
      let stopwatch
      const late = new Promise((go) => (stopwatch = setTimeout(() => go('still waiting'), captive.relay.KEPT_WAIT_MS + 5000)))
      const id = await Promise.race([captive.relay.keptSession(), late]).finally(() => clearTimeout(stopwatch))
      assert.equal(id, CUSTOMER, 'a network that never answers keeps a paid customer at the spinner')
      const took = realNow() - began
      assert.ok(took >= captive.relay.KEPT_WAIT_MS - 50 && took < captive.relay.KEPT_WAIT_MS + 1500, `the door took ${took} ms to go in on the sign-in on the phone`)
      assert.equal(captive.relay.remoteUserId(), null, 'the door gave the relay an answer it did not wait for')
      assert.deepEqual(captive.kept(), { id: CUSTOMER, refresh: 'refresh-1' })
    } finally {
      await captive.done()
    }
    /* And the wait is the door's, not the twenty-five seconds the phone's supabase-js takes to give up. */
    assert.ok(read('mobile/src/lib/relay.js').includes('export const KEPT_WAIT_MS = 3000'), 'the door waits some other time for the renewal; say why in keptSession')

    /* And one still inside its hour needs no signal at all, as before. */
    const fresh = await relayOnABench({ disk: { [KEY]: keptSignIn({ ago: -1800 }) }, mode: 'offline' })
    try {
      assert.equal(await fresh.relay.keptSession(), CUSTOMER)
      assert.equal(await fresh.relay.restoreSession(), CUSTOMER)
      assert.ok(!fresh.net.asked.includes('POST /auth/v1/token'), 'a sign-in inside its hour was sent to be renewed')
    } finally {
      await fresh.done()
    }
  })

  test('a sign-in the account service turned away, or nothing on the phone at all, is nobody, as before', async () => {
    /*
     * Turned away: the sign-in ended somewhere else (session_not_found), the
     * account was deleted, which takes its renewal tokens with it
     * (refresh_token_not_found), or the renewal token was used twice
     * (refresh_token_already_used). supabase-js takes it off the phone, and
     * the door finds nobody, with or without a signal at the next launch.
     */
    for (const code of ['refresh_token_not_found', 'session_not_found', 'refresh_token_already_used']) {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'refused' })
      bench.net.code = code
      let after
      try {
        assert.equal(await bench.relay.keptSession(), null, `${code}: a sign-in the account service turned away still opens the app`)
        assert.ok(bench.net.asked.includes('POST /auth/v1/token'), `${code}: the renewal was never asked for`)
        assert.equal(bench.kept(), null, `${code}: a sign-in the account service turned away was left on the phone`)
        assert.equal(await bench.relay.restoreSession(), null)
        after = bench.left()
      } finally {
        await bench.done()
      }
      const next = await relayOnABench({ disk: after, mode: 'offline' })
      try {
        assert.equal(await next.relay.keptSession(), null, `${code}: the launch after, with no signal, opened the app on a sign-in that was turned away`)
      } finally {
        await next.done()
      }
    }

    /* Nothing on the phone: nobody, signal or none, and nothing asked of the account service. */
    for (const mode of ['offline', 'ok']) {
      const bench = await relayOnABench({ mode })
      try {
        assert.equal(await bench.relay.keptSession(), null, `${mode}: a phone that was never signed in opens the app`)
        assert.ok(!bench.net.asked.includes('POST /auth/v1/token'))
      } finally {
        await bench.done()
      }
    }

    /*
     * And what is on the phone under that key, but is not a sign-in
     * supabase-js would keep, is nobody too: it can only fail closed. Held
     * to supabase-js's own test (_isValidSession: an access token, a renewal
     * token, and when the first runs out) and an account id beside them.
     */
    const good = JSON.parse(keptSignIn())
    const odds = [
      'not json',
      JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: nowSec() - 600 }),
      JSON.stringify({ ...good, user: { id: 7 } }),
      JSON.stringify({ ...good, refresh_token: undefined }),
      JSON.stringify({ ...good, expires_at: undefined }),
      JSON.stringify({ ...good, access_token: undefined }),
      JSON.stringify({ ...good, user: undefined })
    ]
    for (const odd of odds) {
      const bench = await relayOnABench({ disk: { [KEY]: odd }, mode: 'offline' })
      try {
        assert.equal(await bench.relay.keptSession(), null, `something that is not a sign-in let the phone in: ${odd.slice(0, 60)}`)
      } finally {
        await bench.done()
      }
    }
    /*
     * The same shapes read straight off the phone, after supabase-js's
     * start-up has had its look (which throws some of them away on its
     * own): the door's reading past its wait, and Settings', refuse them
     * too, and take a sign-in supabase-js would keep.
     */
    const bench = await relayOnABench({ mode: 'offline' })
    try {
      assert.equal(await bench.relay.keptSession(), null)
      for (const odd of odds) {
        bench.disk.set(KEY, odd)
        assert.equal(await bench.relay.keptAccount(), null, `read off the phone, something that is not a sign-in counted as one: ${odd.slice(0, 60)}`)
      }
      bench.disk.set(KEY, keptSignIn())
      assert.deepEqual(await bench.relay.keptAccount(), { id: CUSTOMER, email: 'player@example.com' }, 'a sign-in supabase-js would keep was refused')
    } finally {
      await bench.done()
    }
  })

  test('a web page in place of the account service’s answer signs nobody out: the phone goes in as that account, and renews itself once the page is gone', async () => {
    /*
     * A customer, 31 December 2026: a page answered the renewal, supabase-js
     * read a refusal that was not JSON as the account service's no and took
     * the sign-in off the phone, and the sign-in screen that came up said
     * "JSON Parse error: Unexpected character: <". The guards that answer so:
     * a block page, a rate limit's page and its one line of text, a page that
     * says it is fine, and one for a path that is not there.
     */
    const pages = [{}, { status: 429 }, { status: 429, type: 'text/plain; charset=UTF-8', text: 'error code: 1015' }, { status: 200 }, { status: 404, server: '' }]
    for (const page of pages) {
      const which = `${page.status || 403} ${page.type || 'text/html'}`
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'page', page })
      try {
        assert.equal(await bench.relay.keptSession(), CUSTOMER, `${which}: a page in the way put a paid customer at the sign-in screen`)
        assert.ok(bench.net.asked.includes('POST /auth/v1/token'), `${which}: the renewal was never asked for`)
        assert.deepEqual(bench.kept(), { id: CUSTOMER, refresh: 'refresh-1' }, `${which}: a page took the sign-in off the phone`)
        assert.equal(await bench.relay.restoreSession(), null, 'the relay takes a sign-in it could not renew for a good one')
        assert.equal(bench.fetch.pageInTheWay(), true, `${which}: the waiting screen is not told`)

        bench.net.mode = 'ok'
        bench.pass(61_000)
        assert.equal(await bench.relay.restoreSession(), CUSTOMER, `${which}: the sign-in was not renewed once the page was gone`)
        assert.equal(bench.net.renewals, 1)
        assert.equal(bench.fetch.pageInTheWay(), false, 'the waiting screen still blames a page that has gone')
      } finally {
        await bench.done()
      }
    }
  })

  test('a web page at the sign-in screen is said in words, the password is not blamed, and the account service’s own no is said as before', async () => {
    const bench = await relayOnABench({ mode: 'page' })
    const { relay, net, fetch: page } = bench
    const email = 'player@example.com'
    const saidBy = async (going) => going.then(() => 'nothing', (err) => err)
    try {
      const refused = await saidBy(relay.signIn({ email, password: 'pass<word1' }))
      assert.equal(refused.message, 'A web page answered in place of the account service, so your password wasn’t checked. A VPN, an ad blocker or the Wi-Fi’s own filter can cause that. Turn it off or use another network, then try again.')
      assert.equal(refused.noMatch, false, 'the paywall takes a page for "no such account"')
      assert.equal(refused.notConfirmed, false)
      const plain = 'A web page answered in place of the account service. A VPN, an ad blocker or the Wi-Fi’s own filter can cause that. Turn it off or use another network, then try again.'
      assert.equal(page.pageWords(), plain)
      const others = {
        signUp: () => relay.signUp({ email, password: 'password1' }),
        sendPasswordReset: () => relay.sendPasswordReset(email),
        resendConfirmation: () => relay.resendConfirmation(email),
        confirmWithCode: () => relay.confirmWithCode({ email, code: '123456' })
      }
      for (const [name, ask] of Object.entries(others)) assert.equal((await saidBy(ask())).message, plain, `${name} shows something else for a page`)

      /* The account service's own gateway with nobody behind it: its trouble, and nothing of a VPN. */
      net.page = { ...net.page, status: 522 }
      assert.match((await saidBy(relay.signIn({ email, password: 'password1' }))).message, /^The account service is having trouble at its end\./)
      assert.equal(page.pageInTheWay(), false, 'an outage is blamed on the player’s network')

      /* Its own no, in JSON, is its own no. */
      net.page = { status: 400, type: 'application/json', text: JSON.stringify({ code: 'invalid_credentials', message: 'Invalid login credentials' }) }
      const wrong = await saidBy(relay.signIn({ email, password: 'password1' }))
      assert.equal(wrong.message, 'Email or password didn’t match.')
      assert.equal(wrong.noMatch, true)
      /* And one that does not say what it is stays its own, as it always was. */
      assert.equal(page.notTheirs({ path: '/auth/v1/token', ok: false, type: null }), false)
      /* Plain text anywhere but the sign-in's address is somebody's file, not a guard; a page is a page everywhere. */
      assert.equal(page.notTheirs({ path: '/storage/v1/object/x.txt', ok: false, type: 'text/plain' }), false)
      assert.equal(page.notTheirs({ path: '/auth/v1/token', ok: true, type: 'text/plain' }), false)
      assert.equal(page.notTheirs({ path: '/rest/v1/rpc/note_log', ok: true, type: 'Text/HTML' }), true)

      net.mode = 'ok'
      assert.equal(await relay.signIn({ email, password: 'password1' }), CUSTOMER, 'a good sign-in is refused')
    } finally {
      await bench.done()
    }
  })

  test('the log says who answered in the account service’s place, once a minute, and nothing of the player', async () => {
    const bench = await relayOnABench({ mode: 'page' })
    const { relay, net, lines, fetch: page } = bench
    const about = () => lines.filter((l) => l.includes('a web page answered'))
    const ask = async () => {
      await assert.rejects(relay.signIn({ email: 'player@example.com', password: 'secret<1' }))
      await new Promise((go) => setTimeout(go, 20))
    }
    try {
      const told = []
      const stop = page.onPageInTheWay(() => told.push(page.pageInTheWay()))
      await ask()
      assert.deepEqual(about(), ['relay | a web page answered in place of the account service | 403, “Attention Required! | Cloudflare”, from cloudflare: /auth/v1/token'])
      await ask()
      assert.equal(about().length, 1, 'eight tries at a renewal are eight lines')
      bench.pass(61_000)
      await ask()
      assert.equal(about().length, 2, 'said once and never again')
      net.page = { ...net.page, status: 200, server: '', text: '<html><body>Sign in to use this Wi-Fi</body></html>' }
      await ask()
      assert.match(about()[2], /\| 200, no title: \/auth\/v1\/token$/, 'a different page inside the minute is not said')
      assert.ok(!/player|secret|203\.0\.113/.test(lines.join('\n')), 'the sign-in, or the address a block page shows, is in the log')

      /* Told once for each change, and no more once it has stopped listening. */
      net.mode = 'ok'
      await relay.signIn({ email: 'player@example.com', password: 'password1' })
      assert.deepEqual(told, [true, false])
      stop()
      net.mode = 'page'
      await ask()
      assert.equal(told.length, 2)
      /* No signal at all says nothing of a page. */
      net.mode = 'offline'
      await assert.rejects(relay.signIn({ email: 'player@example.com', password: 'password1' }))
      assert.equal(page.pageInTheWay(), false, 'a page seen at home is still blamed at a gig with no signal')

      assert.equal(page.whoAnswered({ status: 403, page: '<title>Blocked 203.0.113.9 and 2001:db8:0:1::9\u202e</title>', server: 'filter\r\nx' }), '403, “Blocked [address] and [address]”, from filter x')
      assert.equal(page.whoAnswered({ status: 429, page: 'error code: 1015', server: 'cloudflare' }), '429, “error code: 1015”, from cloudflare')
      assert.ok(page.whoAnswered({ status: 403, page: `<title>${'x'.repeat(250)}</title>` }).length < 100, 'a page can fill the log')
      /* Whose photo it was is never in it. */
      net.mode = 'page'
      bench.pass(61_000)
      await assert.rejects(page.accountFetch('https://x.supabase.co/storage/v1/object/profile-photos/0b6c7a51/photo.jpg?t=1'))
      await new Promise((go) => setTimeout(go, 20))
      assert.match(about().at(-1), /: \/storage\/v1\/object$/)
    } finally {
      await bench.done()
    }
  })

  test('where a page is in the way, no screen gives advice about a computer nobody can reach', async () => {
    /* The one component the three places wrap that advice in (test/no-computer.mjs holds them to it), run with what it asks stood in for. */
    const src = read('mobile/src/components/UnlessPage.js')
      .replace("import { useSyncExternalStore } from 'react'", 'const useSyncExternalStore = (watch, now) => { watch(() => {}); return now() }')
      .replace("import { onPageInTheWay, pageInTheWay, pageWords } from '../lib/accountFetch'", "const page = globalThis.__page\nconst onPageInTheWay = () => {}\nconst pageInTheWay = () => page.there\nconst pageWords = () => 'the page’s words'")
    assert.ok(!/from '/.test(src), 'it asks something new; this test reads it')
    globalThis.__page = { there: false }
    try {
      const { default: UnlessPage } = await import(`data:text/javascript,${encodeURIComponent(src)}`)
      assert.equal(UnlessPage({ children: 'the advice' }), 'the advice')
      globalThis.__page.there = true
      assert.equal(UnlessPage({ children: 'the advice' }), 'the page’s words')
    } finally {
      delete globalThis.__page
    }
    for (const file of ['mobile/App.js', 'mobile/src/screens/Stage.js', 'mobile/src/screens/Settings.js']) {
      assert.equal(read(file).split('<UnlessPage>').length, 2, `${file} gives the advice whatever is in the way`)
    }
    /* And the account's one client asks that way, nothing else. */
    assert.match(read('mobile/src/lib/relay.js'), /createClient\(DEFAULT_PROJECT\.url, DEFAULT_PROJECT\.anonKey, \{\s*global: \{ fetch: accountFetch \}/)
  })

  test('Sign out leaves no sign-in on the phone, even made with no signal on one that had run out', async () => {
    /*
     * With a signal: supabase-js signs out and takes it off the phone, and
     * the next launch is the sign-in screen.
     */
    {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn({ ago: -1800 }) }, mode: 'ok' })
      let after
      try {
        assert.equal(await bench.relay.keptSession(), CUSTOMER)
        await bench.relay.signOut()
        assert.equal(bench.kept(), null, 'Sign out left the sign-in on the phone')
        assert.equal(await bench.relay.keptSession(), null)
        after = bench.left()
      } finally {
        await bench.done()
      }
      const next = await relayOnABench({ disk: after, mode: 'offline' })
      try {
        assert.equal(await next.relay.keptSession(), null, 'the launch after Sign out opened the app')
      } finally {
        await next.done()
      }
    }

    /*
     * With none, on a sign-in past its hour: supabase-js's signOut tries the
     * renewal first, gets no answer, and gives up with the sign-in still on
     * the phone. relay.signOut takes it off, so the sign-out somebody asked
     * for holds at the next launch, with no signal and with one.
     */
    for (const nextMode of ['offline', 'ok']) {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'offline' })
      let after
      try {
        assert.equal(await bench.relay.keptSession(), CUSTOMER)
        await bench.relay.signOut()
        assert.equal(bench.kept(), null, 'Sign out with no signal left the sign-in on the phone, for the next launch to open the app on')
        assert.equal(bench.disk.has(`${KEY}-user`), false)
        assert.equal(await bench.relay.keptSession(), null, 'signed out, and still let in')
        after = bench.left()
      } finally {
        await bench.done()
      }
      const next = await relayOnABench({ disk: after, mode: nextMode })
      try {
        assert.equal(await next.relay.keptSession(), null, `the launch after Sign out (${nextMode === 'ok' ? 'with a signal, which renewed it' : 'with no signal'}) opened the app`)
        assert.equal(next.net.renewals, 0, 'a sign-out was renewed back in')
      } finally {
        await next.done()
      }
    }
  })

  test('Sign out with no signal is over in seconds of real time, and a sign-in straight after it is not undone by supabase-js finishing late', async () => {
    /*
     * The bench's clock jumps ten seconds for every request that gets no
     * answer, so supabase-js's own twenty-five seconds of retries go by in
     * milliseconds in the tests above, and a sign-out that waited for all
     * of them looked instant there. On the phone it was 25.4 seconds with
     * airplane mode on, about thirty-seven with no bars, at any time
     * offline, with the Sign out button showing nothing and the sign-in
     * still on the phone until the end: closed in the middle, the next
     * launch with no signal opened as the account somebody had asked to
     * leave. Here the clock does not jump: the network takes the question
     * and holds it ('captive'), as no bars does until notForever's twelve
     * seconds are up, and the runner's own clock says how long it took.
     */
    const SIGN_OUT_WAIT_MS = Number(read('mobile/src/lib/relay.js').match(/export const SIGN_OUT_WAIT_MS = (\d+)/)?.[1])
    assert.ok(SIGN_OUT_WAIT_MS > 0 && SIGN_OUT_WAIT_MS <= 3000, 'Sign out waits on supabase-js for longer than a tap can, or for no time at all; say why in signOut')

    /*
     * A minute into a gig with no signal: the launch let the customer in,
     * supabase-js's wait after that failed renewal has passed, and its
     * sign-out starts a renewal of its own, which the network holds.
     */
    {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'offline' })
      try {
        assert.equal(await bench.relay.keptSession(), CUSTOMER)
        bench.pass(61_000)
        bench.net.mode = 'captive'
        const { value, took } = await timed(bench.relay.signOut(), SIGN_OUT_WAIT_MS + 5000)
        assert.notEqual(value, LATE, 'Sign out waited for supabase-js’s renewal, which with no signal is twenty-five seconds and more')
        assert.ok(took < SIGN_OUT_WAIT_MS + 1500, `Sign out took ${took} ms of real time with no signal`)
        assert.ok(bench.net.held.length > 0, 'supabase-js’s sign-out asked nothing of the network, so this proved nothing')
        assert.equal(bench.kept(), null, 'Sign out with no signal left the sign-in on the phone')
        assert.equal(bench.disk.has(`${KEY}-user`), false)
        assert.equal(await bench.relay.keptAccount(), null)
        assert.equal(await bench.relay.keptSession(), null, 'signed out, and still let in')

        /* The renewal supabase-js still had going, answered once the signal is back: thrown away by supabase-js, not written back to the phone. */
        bench.net.mode = 'ok'
        bench.net.release()
        assert.ok(await until(() => bench.net.renewals > 0, 5000), 'supabase-js never finished the renewal it had going, so this proved nothing')
        await new Promise((go) => setTimeout(go, 200))
        assert.equal(bench.kept(), null, 'a renewal that finished after Sign out put the sign-in back on the phone')
        assert.equal(await bench.relay.keptSession(), null)
      } finally {
        await bench.done()
      }
    }

    /*
     * Straight from launch, with supabase-js's start-up still held: its
     * sign-out waits behind the start-up, and the door went in past its own
     * wait. Sign out is still over in seconds. And a sign-in made as soon as
     * the signal is back waits for supabase-js's sign-out to finish, because
     * supabase-js's sign-in does not wait for its start-up: gone ahead, the
     * sign-out would have found the new sign-in when it went on, signed it
     * out on the account service and taken it off the phone.
     */
    {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'captive' })
      try {
        assert.equal(await bench.relay.keptSession(), CUSTOMER)
        const { value, took } = await timed(bench.relay.signOut(), SIGN_OUT_WAIT_MS + 5000)
        assert.notEqual(value, LATE, 'Sign out waited for supabase-js’s start-up, which a network that never answers never finishes')
        assert.ok(took < SIGN_OUT_WAIT_MS + 1500, `Sign out took ${took} ms of real time with supabase-js still starting up`)
        assert.equal(bench.kept(), null)
        assert.equal(await bench.relay.keptAccount(), null)

        bench.net.mode = 'ok'
        const signingIn = bench.relay.signIn({ email: 'player@example.com', password: 'a password' })
        await new Promise((go) => setTimeout(go, 300))
        assert.equal(bench.net.passwords, 0, 'a sign-in went ahead of the sign-out still finishing, which takes it off the phone when it goes on')
        bench.net.release()
        const { value: id } = await timed(signingIn, 10_000)
        assert.equal(id, CUSTOMER, 'the sign-in after a sign-out with no signal never finished')
        assert.equal(bench.net.passwords, 1)
        assert.deepEqual(bench.kept(), { id: CUSTOMER, refresh: 'password-1' })
        await new Promise((go) => setTimeout(go, 500))
        assert.deepEqual(bench.kept(), { id: CUSTOMER, refresh: 'password-1' }, 'the sign-out still finishing took the new sign-in off the phone')
        assert.ok(!bench.net.asked.includes('POST /auth/v1/logout'), 'the sign-out still finishing signed the new sign-in out on the account service')
        assert.equal(await bench.relay.keptSession(), CUSTOMER)
      } finally {
        await bench.done()
      }
    }

    /* And every way to a new sign-in waits for it: the password, a new account, and the code from its email. */
    const relay = read('mobile/src/lib/relay.js').replace(/\s+/g, ' ')
    for (const call of ['signInWithPassword', 'signUp', 'verifyOtp']) {
      assert.match(relay, new RegExp(`await afterSignOut\\(\\)(?: const \\{ data, error \\} =)? await supabase\\(\\)\\.auth\\.${call}\\(`), `${call} does not wait for a sign-out still finishing`)
    }
  })

  test('Settings is told whose sign-in the phone still holds, with no signal, rather than "Not signed in"', async () => {
    /*
     * The door lets a customer in with no signal; Settings asked the account
     * service who was signed in (currentAccount), which with no signal says
     * nobody, and so it said "Not signed in" beside "Full version", and
     * offered a sign-in form that cannot work offline. keptAccount reads the
     * sign-in off the phone, with the email, past its hour and inside it.
     */
    for (const ago of [600, -1800]) {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn({ ago }) }, mode: 'offline' })
      try {
        assert.deepEqual(await bench.relay.keptAccount(), { id: CUSTOMER, email: 'player@example.com' }, `${ago > 0 ? 'past its hour' : 'inside its hour'}: Settings is not told whose sign-in the phone holds`)
        assert.equal(await bench.relay.currentAccount(), null, 'the account service answered with no signal, so this proved nothing')
        assert.deepEqual(await bench.relay.keptAccount(), { id: CUSTOMER, email: 'player@example.com' }, 'asking the account service took the sign-in off the phone')
        assert.equal(await bench.relay.keptSession(), CUSTOMER)
      } finally {
        await bench.done()
      }
    }

    /* Signed out with no signal, and turned away by the account service: nobody, for Settings too. */
    {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'offline' })
      try {
        await bench.relay.signOut()
        assert.equal(await bench.relay.keptAccount(), null, 'Settings still names the account signed out of')
      } finally {
        await bench.done()
      }
    }
    {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'refused' })
      try {
        assert.equal(await bench.relay.keptSession(), null)
        assert.equal(await bench.relay.keptAccount(), null, 'Settings still names a sign-in the account service turned away')
      } finally {
        await bench.done()
      }
    }

    /*
     * And Settings waits on both before it says nobody: "Not signed in", the
     * card's and the Account page's, and the Sign in button, come only when
     * the account service has said nobody AND nothing is kept on the phone.
     * What needs the account service (Delete account, the password sheet)
     * still goes by its answer alone.
     */
    const settings = read('mobile/src/screens/Settings.js')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\s+/g, ' ')
    assert.match(settings, /import \{[^}]*\bkeptAccount\b[^}]*\} from '\.\.\/lib\/relay'/, 'Settings does not ask the phone whose sign-in it holds')
    assert.match(settings, /keptAccount\(\) \.then\(\(k\) => alive && !reread && setKept\(k\)\)/, 'Settings does not read the kept sign-in while the account service is asked')
    assert.match(settings, /currentAccount\(\) \.then\(async \(a\) => \{ if \(!alive\) return setAccount\(a\) if \(a\) return reread = true const k = await keptAccount\(\)\.catch\(\(\) => null\) if \(alive\) setKept\(k\) \}\) \.catch\(\(\) => \{\}\) \.finally\(\(\) => alive && setAsked\(true\)\)/, 'Settings says nobody before it has read the phone again after the account service said nobody')
    assert.match(settings, /const keptHere = account \? null : kept const keptEmail = keptHere\?\.email && !isPairAccount\(keptHere\.email\) \? keptHere\.email : null/)
    assert.match(settings, /<AccountCard asked=\{asked\} email=\{signedInAs \|\| keptEmail\} offline=\{Boolean\(keptEmail\)\}/, 'the card says "Not signed in" over a sign-in kept on the phone')
    const account = settings.slice(settings.indexOf("{page === 'account' ? ("), settings.indexOf("{page === 'developer'"))
    assert.match(account, /\{signedInAs \? \( <TipCard [^>]*onPress=[\s\S]*?\/> \) : keptEmail \? \( <TipCard icon=\{mailIcon\} label="SIGNED IN" body=\{`\$\{keptEmail\}\\n\$\{asked \? KEPT_OFFLINE : 'Checking…'\}`\} \/> \) : \( <> <Text[^>]*> \{!asked \? 'Checking…' : isPairAccount\(\(account \|\| kept\)\?\.email\)/, 'the Account page says "Not signed in on this device." over a sign-in kept on the phone')
    assert.match(account, /\{asked && onSignIn && !keptHere \? <Press label="Sign in with an email and password" onPress=\{onSignIn\} \/> : null\}/, 'the Account page offers a sign-in form, which needs the internet, over a sign-in kept on the phone')
    assert.match(account, /\{asked && !account\?\.email && !keptHere && purchase\.onlyHere && onMakeAccount \?/, 'the Account page offers to make an account to somebody signed in')
    assert.match(account, /\{signedInAs \? \( <Press label="Delete account"/, 'Delete account is offered on a sign-in the account service has not vouched for')
    assert.match(settings, /const signedInAs = account\?\.email && !isPairAccount\(account\.email\) \? account\.email : null/, 'the account service’s answer is mixed with the phone’s')
    assert.match(settings, /const KEPT_OFFLINE = 'Can’t reach your account now\. Password and account options come back when it can\.'/)
    /* Never "no internet": the account service says nobody with a signal too, in an outage or just after the signal is back. */
    assert.ok(!/No internet/i.test(settings.match(/const KEPT_OFFLINE = '([^']*)'/)?.[1] ?? 'No internet'), 'a customer on working wifi is told they have no internet')
  })

  test('the purchase asks whether anybody is signed in the door’s way: a customer let in at a gig is somebody to Buy, and quickly', async () => {
    /*
     * signedInOnPhone decides whose account a sale lands on: Buy, Restore,
     * the link to a new account, the stuck line and the paywall's "Sign in
     * instead" all ask it. Every purchase bench in test/mobile.mjs stands in
     * for it, so this runs the real one, on the real supabase-js. Read as
     * restoreSession alone, a customer let in on a sign-in that ran out was
     * nobody to Buy, the store was taken off the account before selling, and
     * the sale landed on the phone's nameless id: the 8 October shape.
     */
    for (const ago of [600, -1800]) {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn({ ago }) }, mode: 'offline' })
      try {
        assert.equal(await bench.relay.signedInOnPhone(), CUSTOMER, `${ago > 0 ? 'past its hour' : 'inside its hour'}, with no signal: a customer the door lets in is nobody to Buy`)
        if (ago > 0) {
          assert.equal(await bench.relay.restoreSession(), null, 'the account service vouched for the sign-in with no signal, so this proved nothing')
          assert.equal(bench.relay.remoteUserId(), null, 'asking for the purchase let the relay join on a sign-in it could not renew')
        }
      } finally {
        await bench.done()
      }
    }
    /* Turned away by the account service, signed out with no signal, and nothing on the phone: nobody, so the sale is never put on an account that is not there. */
    {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'refused' })
      try {
        assert.equal(await bench.relay.signedInOnPhone(), null, 'a sign-in the account service turned away is somebody to Buy')
      } finally {
        await bench.done()
      }
    }
    {
      const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'offline' })
      try {
        assert.equal(await bench.relay.keptSession(), CUSTOMER)
        await bench.relay.signOut()
        assert.equal(await bench.relay.signedInOnPhone(), null, 'the account signed out of is still somebody to Buy')
      } finally {
        await bench.done()
      }
    }
    {
      const bench = await relayOnABench({ mode: 'offline' })
      try {
        assert.equal(await bench.relay.signedInOnPhone(), null, 'a phone nobody ever signed in on is somebody to Buy')
      } finally {
        await bench.done()
      }
    }
    /* And a question the account service never answers keeps Buy busy for the door's wait, not supabase-js's half a minute: the sign-in on the phone answers past it. */
    const captive = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'captive' })
    try {
      const { value, took } = await timed(captive.relay.signedInOnPhone(), captive.relay.KEPT_WAIT_MS + 5000)
      assert.equal(value, CUSTOMER, 'a network that never answers keeps Buy waiting, or makes a customer nobody')
      assert.ok(took >= captive.relay.KEPT_WAIT_MS - 50 && took < captive.relay.KEPT_WAIT_MS + 1500, `the purchase took ${took} ms to go on with the sign-in on the phone`)
      assert.equal(captive.relay.remoteUserId(), null, 'the purchase gave the relay an answer supabase-js never gave')
    } finally {
      await captive.done()
    }
  })

  test('the launch opens on the app or on the sign-in screen by that answer, and tells Bluetooth whose phone it is first', async () => {
    const door = async ({ disk, mode }) => {
      const bench = await relayOnABench({ disk, mode })
      try {
        return await launchGate({ haveSession: () => bench.relay.keptSession() })
      } finally {
        await bench.done()
      }
    }
    /* The haveSession App.js is handed is this one. */
    const link = read('mobile/src/lib/link.js').replace(/\s+/g, ' ')
    assert.match(link, /export const haveSession = \(\) => keptSession\(\)/, 'the launch asks something other than keptSession whose phone this is')
    assert.match(read('mobile/App.js'), /import \{ haveSession, [^}]*\} from '\.\/src\/lib\/link'/)

    assert.deepEqual(await door({ disk: { [KEY]: keptSignIn() }, mode: 'offline' }), { auth: 'in', told: [CUSTOMER] }, 'run out with no signal: the sign-in screen, for a paid customer at a gig')
    assert.deepEqual(await door({ disk: { [KEY]: keptSignIn() }, mode: 'ok' }), { auth: 'in', told: [CUSTOMER] })
    assert.deepEqual(await door({ disk: { [KEY]: keptSignIn() }, mode: 'refused' }), { auth: 'out', told: [null] }, 'turned away by the account service: the app opens anyway')
    assert.deepEqual(await door({ disk: {}, mode: 'offline' }), { auth: 'out', told: [null] }, 'nobody signed in: the app opens anyway')

    /* Signed out with no signal, then launched with none: the sign-in screen. */
    const bench = await relayOnABench({ disk: { [KEY]: keptSignIn() }, mode: 'offline' })
    let after
    try {
      await bench.relay.signOut()
      after = bench.left()
    } finally {
      await bench.done()
    }
    assert.deepEqual(await door({ disk: after, mode: 'offline' }), { auth: 'out', told: [null] }, 'signed out on purpose: the next launch opens the app')

    /* The demo is let in with no sign-in at all, and says nothing to Bluetooth here, as before. */
    assert.deepEqual(await launchGate({ haveSession: async () => assert.fail('the demo asked for a sign-in'), demo: true }), { auth: 'in', told: [] })
  })

  test('the phone’s supabase-js is the one whose renewal and sign-out were read', () => {
    /*
     * Everything above rests on four functions in auth-js's GoTrueClient,
     * and runs them in the root's install, which is the browser's. The
     * phone's is its own install, and CI has none: this holds it to the
     * version they were read in, 25 October 2026, side by side with the
     * root's. A move is a reason to read them again in the new one, then to
     * move this:
     *
     *   - __loadSession: a renewal that fails hands back no session, and the
     *     error it failed with;
     *   - _callRefreshToken: an AuthRetryableFetchError (fetch threw, or a
     *     5xx) leaves the sign-in where it is; any other error, once the
     *     hour is up, takes it off (_removeSession). Failures are kept a
     *     minute (REFRESH_FAILURE_COOLDOWN_MS) before the same token is tried
     *     again;
     *   - _recoverAndRefresh: the renewal at start-up, by the same rules;
     *   - _signOut: a renewal that failed, on the way to signing out, returns
     *     before anything is removed (what relay.signOut makes up for).
     */
    const lock = JSON.parse(read('mobile/package-lock.json'))
    assert.equal(lock.packages['node_modules/@supabase/auth-js']?.version, '2.115.0', 'the phone’s auth-js moved: read the four functions named here again, then move this')
    const root = JSON.parse(read('package-lock.json'))
    assert.equal(root.packages['node_modules/@supabase/auth-js']?.version, '2.112.4', 'the root’s auth-js, which the tests above run, moved: read the four functions named here again, then move this')

    /* And the phone's relay builds its client the way the bench's does: the phone's storage, kept, renewed by supabase-js itself. */
    const relay = read('mobile/src/lib/relay.js').replace(/\s+/g, ' ')
    assert.match(relay, /auth: \{ storage: AsyncStorage, persistSession: true, autoRefreshToken: true,/, 'the client no longer keeps the sign-in on the phone, or no longer renews it by itself')
    assert.match(relay, /import \{ createClient, isAuthRetryableFetchError \} from '@supabase\/supabase-js'/, 'no answer is told from a no some other way than supabase-js’s own')
  })
}
