/**
 * TONE3000, FIRST PIECE (mobile/src/lib/sha256.js, tone3000.js,
 * tone3000Here.js, nam-file.js, components/Tone3000Test.js).
 *
 * "Next I want to add TONE3000 so users can search, preview and download
 * tones for the NAM block directly in the app." (Justin, 13 November 2026.)
 * Signing in and picking on TONE3000's own page, the tone and its captures,
 * and a capture fetched and counted. His account's, on the Developer pages.
 * Nothing here sends anything to a unit.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const flat = (s) => s.replace(/\s+/g, ' ')
const code = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')

const sha = () => import('../mobile/src/lib/sha256.js')
const lib = () => import('../mobile/src/lib/tone3000.js')
const nam = () => import('../mobile/src/lib/nam-file.js')

/** A pretend TONE3000 and a pretend device: what was asked, in order, and what is kept. */
function world({ expires = 3600 } = {}) {
  const kept = new Map()
  const asked = []
  const opened = []
  let clock = 1_000_000
  let serial = 0
  const state = { tokenStatus: 200, apiStatus: null, refreshes: 0, validAccess: new Set() }
  const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) })
  const fetch = async (url, init = {}) => {
    asked.push({ url, method: init.method || 'GET', body: init.body || null, auth: init.headers?.Authorization || null })
    if (url === 'https://www.tone3000.com/api/v1/oauth/token') {
      if (state.tokenStatus !== 200) return json(state.tokenStatus, { error: 'invalid_grant' })
      const form = Object.fromEntries(String(init.body).split('&').map((p) => p.split('=').map(decodeURIComponent)))
      if (form.grant_type === 'refresh_token') state.refreshes++
      const access = `access-${++serial}`
      state.validAccess = new Set([access])
      return json(200, { access_token: access, refresh_token: `refresh-${serial}`, expires_in: expires })
    }
    if (state.apiStatus) return json(state.apiStatus, {})
    if (!state.validAccess.has(String(init.headers?.Authorization || '').replace('Bearer ', ''))) return json(401, {})
    if (url.startsWith('https://www.tone3000.com/api/v1/tones/42')) return json(200, { id: 42, title: 'Plexi Crunch', license: 'cc-by', user: { username: 'ampguy' } })
    if (url.startsWith('https://www.tone3000.com/api/v1/models?')) {
      return json(200, { data: [{ id: 7, name: 'Crunch', size: 'standard', architecture_version: '2', model_url: 'https://www.tone3000.com/api/v1/models/7/file' }, { id: 8, name: 'No address' }] })
    }
    if (url === 'https://www.tone3000.com/api/v1/models/7/file') return json(200, '{"architecture":"WaveNet","weights":[1,2,3]}')
    return json(404, {})
  }
  const store = { get: async (k) => kept.get(k) ?? null, set: async (k, v) => void kept.set(k, v), remove: async (k) => void kept.delete(k) }
  let n = 0
  const random = (count) => Array.from({ length: count }, () => (n++ * 37 + 11) & 0xff)
  return { kept, asked, opened, state, fetch, store, random, open: async (u) => void opened.push(u), now: () => clock, tick: (ms) => (clock += ms) }
}

const queryOfUrl = (u) => Object.fromEntries(u.slice(u.indexOf('?') + 1).split('&').map((p) => p.split('=').map(decodeURIComponent)))

export function run(test) {
  test('tone3000: SHA-256 and web-address base64 are the standards’ own, to the letter', async () => {
    const s = await sha()
    /* FIPS 180-2's examples. */
    assert.equal(s.sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    assert.equal(s.sha256Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    assert.equal(s.sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'), '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
    /* And against the machine's own, over every length that crosses a block's edge, and text that is not plain ASCII. */
    for (let len = 0; len <= 130; len++) {
      const text = 'x'.repeat(len)
      assert.equal(s.sha256Hex(text), createHash('sha256').update(text).digest('hex'), `length ${len}`)
    }
    for (const text of ['Justin’s AX3 — “TONE3000”', 'ñandú 🎸 amp', '\u0000\u007f\u0080߿ࠀ￿']) {
      assert.equal(s.sha256Hex(text), createHash('sha256').update(text, 'utf8').digest('hex'), text)
    }
    /* RFC 4648's examples, in the web-address alphabet and with no padding. */
    const b = (t) => s.base64url([...Buffer.from(t)])
    assert.deepEqual(['', 'f', 'fo', 'foo', 'foob', 'fooba', 'foobar'].map(b), ['', 'Zg', 'Zm8', 'Zm9v', 'Zm9vYg', 'Zm9vYmE', 'Zm9vYmFy'])
    assert.equal(s.base64url([0xfb, 0xff, 0xfe]), '-__-')
    for (let len = 0; len < 40; len++) {
      const bytes = Array.from({ length: len }, (_, i) => (i * 73 + len) & 0xff)
      assert.equal(s.base64url(bytes), Buffer.from(bytes).toString('base64url'), `length ${len}`)
    }
    /* It imports nothing: it is forty lines of arithmetic. */
    assert.ok(!/\bimport\b|\brequire\(/.test(code(read('mobile/src/lib/sha256.js'))))
  })

  test('tone3000: the address that opens TONE3000’s page, and the proof it carries, are as TONE3000’s own client makes them', async () => {
    const t = await lib()
    /* RFC 7636, appendix B: the one-time word and its proof. */
    assert.equal(t.challengeOf('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
    const url = t.authorizeUrl({ challenge: 'CHALLENGE', state: 'STATE' })
    assert.ok(url.startsWith('https://www.tone3000.com/api/v1/oauth/authorize?'))
    assert.deepEqual(queryOfUrl(url), {
      client_id: t.T3K_KEY,
      redirect_uri: 'fractalremote://tone3000',
      response_type: 'code',
      code_challenge: 'CHALLENGE',
      code_challenge_method: 'S256',
      state: 'STATE',
      /* The pick-a-tone page, NAM captures of the A2 kind (the Axe-Fx III's NAM block plays no other), its audition players, its own close button. */
      prompt: 'select_tone',
      format: 'nam',
      architecture: '2',
      preview: 'true',
      menubar: 'true'
    })
    /* The link is the app's own scheme, which the app is registered for; and the Siri links, the same scheme, take no notice of it. */
    assert.match(read('mobile/app.json'), /"scheme": "fractalremote"/)
    const { parseLink } = await import('../mobile/src/lib/siri-rule.js')
    assert.equal(parseLink('fractalremote://tone3000?code=abc&state=def&tone_id=42'), null)
    /* The key in the app is the publishable one, and the secret kind is nowhere in the repository's app code. */
    assert.match(t.T3K_KEY, /^t3k_pub_[A-Za-z0-9]+$/)
    for (const p of ['mobile/src/lib/tone3000.js', 'mobile/src/lib/tone3000Here.js', 'mobile/src/components/Tone3000Test.js']) {
      assert.ok(!/t3k_cs_[A-Za-z0-9]/.test(read(p)), `${p} holds a secret key`)
    }
    assert.equal(t.T3K_POWERED, 'Powered by TONE3000')
  })

  test('tone3000: what comes back is read out of the link, and only TONE3000’s own return is taken for one', async () => {
    const { readCallback } = await lib()
    assert.deepEqual(readCallback('fractalremote://tone3000?code=abc%2F1&state=s-1&tone_id=42'), { code: 'abc/1', state: 's-1', error: null, toneId: '42', canceled: false })
    assert.deepEqual(readCallback('fractalremote://tone3000?canceled=true&state=s'), { code: null, state: 's', error: null, toneId: null, canceled: true })
    assert.deepEqual(readCallback('fractalremote://tone3000?error=access_denied&state=s'), { code: null, state: 's', error: 'access_denied', toneId: null, canceled: false })
    assert.deepEqual(readCallback('fractalremote://tone3000'), { code: null, state: null, error: null, toneId: null, canceled: false })
    for (const other of ['fractalremote://next', 'fractalremote://tuner/off', 'fractalremote://tone3000x?code=1', 'https://www.tone3000.com/?code=1', '', null]) {
      assert.equal(readCallback(other), null, String(other))
    }
  })

  test('tone3000: a sign-in from start to a tone and its captures, with the pass going to TONE3000 and nowhere else', async () => {
    const t = await lib()
    const w = world()
    const c = t.tone3000(w)
    assert.equal(await c.signedIn(), false)
    const url = await c.start()
    assert.deepEqual(w.opened, [url])
    const q = queryOfUrl(url)
    const pending = JSON.parse(w.kept.get(t.T3K_PENDING_KEY))
    assert.equal(q.state, pending.state)
    assert.equal(q.code_challenge, t.challengeOf(pending.verifier), 'the proof sent is not of the word kept')
    assert.ok(pending.verifier.length >= 43, 'the one-time word is shorter than the standard’s least')

    const done = await c.finish(`fractalremote://tone3000?code=THE-CODE&state=${encodeURIComponent(q.state)}&tone_id=42`)
    assert.deepEqual(done, { ok: true, toneId: '42', canceled: false })
    const swap = w.asked[0]
    assert.equal(swap.url, 'https://www.tone3000.com/api/v1/oauth/token')
    assert.equal(swap.method, 'POST')
    assert.deepEqual(Object.fromEntries(swap.body.split('&').map((p) => p.split('=').map(decodeURIComponent))), {
      grant_type: 'authorization_code',
      code: 'THE-CODE',
      code_verifier: pending.verifier,
      redirect_uri: 'fractalremote://tone3000',
      client_id: t.T3K_KEY
    })
    assert.equal(await c.signedIn(), true)
    /* The one-time word is gone, so the same return a second time is nobody's. */
    assert.equal(w.kept.has(t.T3K_PENDING_KEY), false)
    assert.equal(await c.finish(`fractalremote://tone3000?code=THE-CODE&state=${encodeURIComponent(q.state)}&tone_id=42`), null)

    const tone = await c.tone(42)
    assert.equal(tone.title, 'Plexi Crunch')
    assert.equal(t.toneCredit(tone), 'by ampguy · CC BY')
    assert.equal(t.toneCredit({}), 'by an unnamed creator · Licence not stated')
    /* A2 asked for by name on both (left out, TONE3000 answers with the older kind), and a capture with no address is not offered. */
    const models = await c.models(42)
    assert.deepEqual(models.map((m) => m.id), [7])
    assert.ok(w.asked.some((a) => a.url === 'https://www.tone3000.com/api/v1/tones/42?architecture=2'))
    assert.ok(w.asked.some((a) => a.url === 'https://www.tone3000.com/api/v1/models?tone_id=42&architecture=2&page_size=100'))
    assert.equal(await c.modelText(models[0]), '{"architecture":"WaveNet","weights":[1,2,3]}')
    /* Every request after the swap carried the pass, and every one went to TONE3000's own site. */
    for (const a of w.asked.slice(1)) {
      assert.equal(a.auth, 'Bearer access-1')
      assert.ok(a.url.startsWith('https://www.tone3000.com/'), a.url)
    }
    /* A capture whose address names another host is asked of TONE3000's site by its path, so the pass never leaves it. */
    const before = w.asked.length
    await c.modelText({ model_url: 'https://elsewhere.example/api/v1/models/7/file' })
    assert.equal(w.asked[before].url, 'https://www.tone3000.com/api/v1/models/7/file')
  })

  test('tone3000: a return that does not match, is late, was closed or was refused never becomes a sign-in', async () => {
    const t = await lib()
    const fresh = async () => {
      const w = world()
      const c = t.tone3000(w)
      const q = queryOfUrl(await c.start())
      return { w, c, state: q.state }
    }
    /* Somebody else's state: refused, and nothing asked of TONE3000. */
    let x = await fresh()
    let done = await x.c.finish('fractalremote://tone3000?code=C&state=not-this-one&tone_id=1')
    assert.equal(done.ok, false)
    assert.match(done.why, /doesn’t match the sign-in this device started/)
    assert.equal(x.w.asked.length, 0)
    assert.equal(await x.c.signedIn(), false)
    /* Closed before signing in. */
    x = await fresh()
    done = await x.c.finish(`fractalremote://tone3000?canceled=true&state=${x.state}`)
    assert.deepEqual(done, { ok: false, why: 'Closed without signing in.', canceled: true })
    /* Signed in, then closed without a pick: the sign-in is kept. */
    x = await fresh()
    done = await x.c.finish(`fractalremote://tone3000?canceled=true&code=C&state=${x.state}`)
    assert.deepEqual(done, { ok: true, toneId: null, canceled: true })
    assert.equal(await x.c.signedIn(), true)
    /* TONE3000's own error. */
    x = await fresh()
    done = await x.c.finish(`fractalremote://tone3000?error=access_denied&state=${x.state}`)
    assert.equal(done.why, 'TONE3000 said: access_denied.')
    /* Half an hour on. */
    x = await fresh()
    x.w.tick(t.T3K_PENDING_MS + 1)
    done = await x.c.finish(`fractalremote://tone3000?code=C&state=${x.state}`)
    assert.match(done.why, /started too long ago/)
    assert.equal(x.w.asked.length, 0)
    /* The code refused at the swap. */
    x = await fresh()
    x.w.state.tokenStatus = 400
    done = await x.c.finish(`fractalremote://tone3000?code=C&state=${x.state}`)
    assert.equal(done.ok, false)
    assert.match(done.why, /refused the sign-in \(invalid_grant\)/)
    assert.equal(await x.c.signedIn(), false)
    /* A link that is not TONE3000's, or one with no sign-in waiting, is nobody's. */
    x = await fresh()
    assert.equal(await x.c.finish('fractalremote://next'), null)
    const w = world()
    assert.equal(await t.tone3000(w).finish('fractalremote://tone3000?code=C&state=S'), null)
  })

  test('tone3000: the pass is renewed a minute early, once at a time, once more on a 401, and a refused renewal signs out', async () => {
    const t = await lib()
    const w = world({ expires: 600 })
    const c = t.tone3000(w)
    const q = queryOfUrl(await c.start())
    await c.finish(`fractalremote://tone3000?code=C&state=${q.state}&tone_id=42`)
    await c.tone(42)
    assert.equal(w.state.refreshes, 0)
    /* Inside the last minute: renewed before the request, and two requests at once share one renewal. */
    w.tick(600_000 - t.T3K_EARLY_MS + 1)
    await Promise.all([c.tone(42), c.models(42)])
    assert.equal(w.state.refreshes, 1)
    assert.ok(w.asked.slice(-2).every((a) => a.auth === 'Bearer access-2'))
    /* A 401 with time left on the pass: renewed and asked once more. */
    w.state.validAccess = new Set()
    const asks = w.asked.length
    w.state.validAccess = new Set(['access-3'])
    await c.tone(42)
    assert.equal(w.state.refreshes, 2)
    assert.deepEqual(w.asked.slice(asks).map((a) => a.auth), ['Bearer access-2', null, 'Bearer access-3'])
    /* The renewal itself refused: the sign-in is over, and the device forgets it. */
    w.tick(600_000)
    w.state.tokenStatus = 400
    await assert.rejects(c.tone(42), /run out\. Sign in again/)
    assert.equal(await c.signedIn(), false)
    /* TONE3000 down is not the end of a sign-in. */
    const w2 = world({ expires: 600 })
    const c2 = t.tone3000(w2)
    const q2 = queryOfUrl(await c2.start())
    await c2.finish(`fractalremote://tone3000?code=C&state=${q2.state}`)
    w2.tick(600_000)
    w2.state.tokenStatus = 503
    await assert.rejects(c2.tone(42), /couldn’t renew the sign-in just now/)
    assert.equal(await c2.signedIn(), true)
    /* Too many requests, and a tone that has gone, are said in plain words. */
    const w3 = world()
    const c3 = t.tone3000(w3)
    const q3 = queryOfUrl(await c3.start())
    await c3.finish(`fractalremote://tone3000?code=C&state=${q3.state}`)
    w3.state.apiStatus = 429
    await assert.rejects(c3.tone(42), /too many requests/)
    w3.state.apiStatus = 404
    await assert.rejects(c3.tone(42), /isn’t on TONE3000 any more/)
    /* Sign out forgets both what is kept. */
    await c3.signOut()
    assert.equal(w3.kept.size, 0)
  })

  /*
   * A STALLED REQUEST IS GIVEN UP ON (1.90.61). Nothing ended one before: a
   * capture's file that stopped half-way left the card on "Fetching" for
   * good, and a renewal that stalled held every request after it (one
   * renewal is shared) until the app was closed. The request and the
   * reading of its answer are under one limit now, said in words.
   */
  test('tone3000: a request that stalls, or an answer that stops half-way, is given up on in words, and nothing after it is held', async () => {
    const t = await lib()
    /** The world's clockwork, by hand: every limit set, and whether it was taken down. */
    const clockwork = () => {
      const set = []
      return { set, timer: { set: (f, ms) => set.push({ f, ms, cleared: false }) - 1, clear: (id) => { if (set[id]) set[id].cleared = true } } }
    }
    const signedIn = async (extra = {}) => {
      const w = world({ expires: 600 })
      const k = clockwork()
      const c = t.tone3000({ ...w, timer: k.timer, ...extra(w) })
      const q = queryOfUrl(await c.start())
      await c.finish(`fractalremote://tone3000?code=C&state=${q.state}&tone_id=42`)
      return { w, k, c }
    }
    const file = { model_url: 'https://www.tone3000.com/api/v1/models/7/file' }

    /* An ordinary request: under a limit, the limit taken down when the answer has been read, the file given longer. */
    const plain = await signedIn(() => ({}))
    await plain.c.tone(42)
    assert.equal(await plain.c.modelText(file), '{"architecture":"WaveNet","weights":[1,2,3]}')
    assert.ok(plain.k.set.length >= 3 && plain.k.set.every((x) => x.cleared), 'a limit was left running after its answer came')
    assert.deepEqual(plain.k.set.slice(-2).map((x) => x.ms), [t.T3K_WAIT_MS, t.T3K_FILE_WAIT_MS])
    assert.ok(t.T3K_FILE_WAIT_MS > t.T3K_WAIT_MS && t.T3K_WAIT_MS >= 15000)

    /* The file never answers: given up on when the limit runs out, the request let go of. */
    const signals = []
    const stalled = await signedIn((w) => ({
      fetch: (url, init = {}) => {
        if (url === file.model_url) {
          signals.push(init.signal)
          return new Promise(() => {})
        }
        return w.fetch(url, init)
      }
    }))
    const waiting = stalled.c.modelText(file)
    const settled = waiting.then(() => 'came', (e) => e)
    await new Promise((r) => setImmediate(r))
    const limit = stalled.k.set[stalled.k.set.length - 1]
    assert.equal(limit.ms, t.T3K_FILE_WAIT_MS)
    assert.equal(limit.cleared, false, 'the limit was taken down while the file was still awaited')
    limit.f()
    const err = await settled
    assert.equal(err.message, 'That capture took too long to come from TONE3000. Check the internet and try again.')
    assert.equal(err.status, 408)
    assert.equal(signals.length, 1)
    assert.equal(signals[0]?.aborted, true, 'the stalled request was not let go of')

    /* The headers came and the body stopped: the same, since the reading is inside the limit. */
    const half = await signedIn((w) => ({
      fetch: async (url, init = {}) => (url === file.model_url ? { ok: true, status: 200, json: () => new Promise(() => {}), text: () => new Promise(() => {}) } : w.fetch(url, init))
    }))
    const halfSettled = half.c.modelText(file).then(() => 'came', (e) => e)
    await new Promise((r) => setImmediate(r))
    half.k.set[half.k.set.length - 1].f()
    assert.match((await halfSettled).message, /^That capture took too long to come from TONE3000\./)

    /* A renewal that stalls is given up on too, and the next request renews afresh: nothing is held behind it. */
    let stall = true
    const renew = await signedIn((w) => ({
      fetch: (url, init = {}) => (stall && url === 'https://www.tone3000.com/api/v1/oauth/token' && String(init.body).includes('grant_type=refresh_token') ? new Promise(() => {}) : w.fetch(url, init))
    }))
    renew.w.tick(600_000)
    const both = Promise.all([renew.c.tone(42).then(() => 'came', (e) => e), renew.c.models(42).then(() => 'came', (e) => e)])
    await new Promise((r) => setImmediate(r))
    const open = renew.k.set.filter((x) => !x.cleared)
    assert.equal(open.length, 1, 'two requests at once did not share one renewal')
    open[0].f()
    const [one, two] = await both
    assert.equal(one.message, 'TONE3000 took too long to answer. Check the internet and try again.')
    assert.equal(two.message, one.message)
    assert.equal(await renew.c.signedIn(), true, 'a renewal that took too long ended the sign-in')
    stall = false
    assert.equal((await renew.c.tone(42)).title, 'Plexi Crunch')

    /* Finishing a sign-in that stalls: said as the sign-in's own failure, not left waiting. */
    const w4 = world()
    const k4 = clockwork()
    const c4 = t.tone3000({ ...w4, timer: k4.timer, fetch: () => new Promise(() => {}) })
    const q4 = queryOfUrl(await c4.start())
    const fin = c4.finish(`fractalremote://tone3000?code=C&state=${q4.state}`)
    await new Promise((r) => setImmediate(r))
    k4.set[k4.set.length - 1].f()
    assert.deepEqual(await fin, { ok: false, why: 'TONE3000 couldn’t be reached to finish signing in. Check the internet and start again.' })

    /* And nothing in the client asks TONE3000 anything outside the limit. */
    const src = readFileSync(new URL('../mobile/src/lib/tone3000.js', import.meta.url), 'utf8')
    assert.equal((src.match(/\bfetch\(/g) || []).length, 1, 'a request is made outside exchange()')
    assert.match(src, /const res = await fetch\(address, stop \? \{ \.\.\.init, signal: stop\.signal \} : init\)\s+return \{ ok: res\.ok, status: res\.status, body: read \? await read\(res\) : null \}/)
  })

  test('tone3000: a .nam file is read and counted, an A2 capture is told from the older kind, and the sizes are an estimate that says so', async () => {
    const n = await nam()
    const a2 = JSON.stringify({
      version: '0.7.0',
      architecture: 'SlimmableContainer',
      sample_rate: 48000,
      metadata: { name: ' Plexi ' },
      config: {
        submodels: [
          { max_value: 0.5, model: { architecture: 'WaveNet', config: {}, weights: Array.from({ length: 1871 }, (_, i) => i / 1871) } },
          { max_value: 1.0, model: { architecture: 'WaveNet', config: {}, weights: Array.from({ length: 12146 }, (_, i) => -i / 12146) } }
        ]
      },
      weights: []
    })
    const got = n.readNam(a2)
    assert.deepEqual(got, { ok: true, architecture: 'SlimmableContainer', version: '0.7.0', a2: true, numbers: 14017, networks: [{ numbers: 1871, share: 0.5 }, { numbers: 12146, share: 1 }], sampleRate: 48000, name: 'Plexi' })
    /* The open NAM engine's own A2 example measures the same: 14,017 numbers, 56,068 bytes at four a number, about 64 KB as MIDI. */
    assert.deepEqual(n.sendEstimate(14017), { bytes: 56068, midiBytes: 64078, dinSeconds: 21 })
    assert.equal(n.DIN_BYTES_A_SECOND, 3125)
    assert.equal(
      n.namSaid(got),
      'An A2 capture: 14,017 numbers (1,871 and 12,146). About 81 KB to send: about half a minute over a Bluetooth adapter, a second or two by USB.'
    )
    /* What it says a send takes is the record as it really goes (lib/nam-install: 130 messages), not the guess made before the packing was known. */
    const inst = await import('../mobile/src/lib/nam-install.js')
    const sent = inst.namUploadFrames(0x10, 0, new Array(inst.NAM_RECORD_WORDS).fill(0)).reduce((n, f) => n + f.length, 0)
    assert.equal(sent, 83227)
    assert.deepEqual(n.RECORD_SEND, { midiBytes: sent, dinSeconds: 27 })
    /* The older kind is read, and said to be what the NAM block does not play. */
    const a1 = n.readNam(JSON.stringify({ version: '0.5.0', architecture: 'WaveNet', config: { layers: [] }, weights: [0.1, 0.2, 0.3] }))
    assert.equal(a1.ok, true)
    assert.equal(a1.a2, false)
    assert.equal(a1.numbers, 3)
    assert.match(n.namSaid(a1), /older kind of capture \(WaveNet\)\. The Axe-Fx III’s NAM block plays A2 captures only\./)
    /* What is not a capture says so, and never throws. */
    for (const bad of ['', 'not json', '[]', '{"weights":[1]}', '{"architecture":"WaveNet","weights":[]}', '{"architecture":"WaveNet","weights":["a"]}']) {
      const r = n.readNam(bad)
      assert.equal(r.ok, false, bad)
      assert.ok(r.why.length > 10)
      assert.equal(n.namSaid(r), r.why)
    }
    /* Nothing in it builds a message for a unit: how a capture is packed is lib/nam-install's (test/nam-install.mjs), and the file says so. */
    const src = read('mobile/src/lib/nam-file.js')
    assert.ok(!/\bimport\b|\brequire\(/.test(code(src)))
    assert.match(flat(src).replace(/ \* /g, ' '), /How Axe-Edit packs those numbers for the unit is in lib\/nam-install\.js, from a recording of it/)
    assert.ok(!/0xf0|0xF0|sysex|buildFrame|frame\(/i.test(code(src)))
  })

  test('tone3000: the card is on a Developer page of its own only, reaches a unit only through the captures’ three calls and a NAM block’s switch-on, and says whose page and whose tone it is', async () => {
    const card = read('mobile/src/components/Tone3000Test.js')
    const here = read('mobile/src/lib/tone3000Here.js')
    const settings = flat(read('mobile/src/screens/Settings.js'))
    /* Drawn once, on a page of its own. */
    assert.equal(settings.match(/<Tone3000Test \/>/g).length, 1)
    assert.match(settings, /\{page === 'tone3000' \? \( <> \{head\('TONE3000', 'back'\)\} <Tone3000Test \/> <\/> \) : null\}/, 'the TONE3000 page is not drawn once, for every account')
    assert.equal((settings.match(/setPage\(\s*['"`]tone3000['"`]\s*\)/g) || []).length, 1)
    /* Opened from the front of Settings, a card of its own under Amp & pedal names, for every account (9 December 2026: "take the tone 3000 card out of my developer list and put that in the main settings menu ... live for all customers"), and not from his Developer rows. */
    const rows = settings.slice(settings.indexOf('<Group title="Developer" hint={DEVELOPER_HINT}>'), settings.indexOf('<Group title="Appearance"'))
    assert.ok(!rows.includes("setPage('tone3000')"), 'the TONE3000 page is still one of his Developer rows')
    const front = settings.slice(settings.indexOf('<SetupRow title="Amp & pedal names"'), settings.indexOf('<Group title="My rig"'))
    assert.match(front, /<GlassCard clip bare> <SetupRow title=\{T3K_FRONT_TITLE\} status=\{T3K_FRONT_LINE\} onPress=\{\(\) => setPage\('tone3000'\)\} \/> <\/GlassCard>/, 'the TONE3000 page is not opened from the front of Settings')
    assert.ok(settings.lastIndexOf('{isAdmin(account?.id) ? (', settings.indexOf('<Group title="Developer" hint={DEVELOPER_HINT}>')) > settings.indexOf('<Group title="Help"'), 'the Developer rows are not behind his account')
    for (const p of ['mobile/App.js', 'mobile/src/screens/Edit.js', 'mobile/src/screens/Stage.js', 'mobile/src/screens/Bluetooth.js']) {
      let src = ''
      try {
        src = read(p)
      } catch {
        continue
      }
      /*
       * Play's own file holds one way in and nothing of TONE3000's: the door
       * in a held NAM block's pop-up (components/Tone3000Quick, test/
       * tone3000-quick.mjs), by its three names. No client, no card, no word
       * of its own.
       */
      if (p === 'mobile/src/screens/Stage.js') src = src.replace(/\b(Tone3000Door|Tone3000InPop|useTone3000Door)\b|'\.\.\/components\/Tone3000Quick'/g, '')
      /*
       * App's one word of TONE3000's (17 November 2026): every sign-out
       * somebody asked for ends the TONE3000 sign-in kept on the device
       * (test/tone3000-page.mjs holds where). Nothing else of it: no client,
       * no card, no list.
       */
      if (p === 'mobile/App.js') {
        assert.equal((src.match(/\bforgetTone3000\b/g) || []).length, 6, 'App.js names forgetTone3000 somewhere other than its import and the five sign-outs')
        src = src.replace(/import \{ forgetTone3000 \} from '\.\/src\/lib\/tone3000Here'|\bforgetTone3000\(\)/g, '')
      }
      assert.ok(!/tone3000|t3k/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), `${p} reaches TONE3000`)
    }
    /* Nothing of the unit's in the client or its bindings: no wire, no device, no Bluetooth. */
    for (const src of [here, read('mobile/src/lib/tone3000.js')]) {
      assert.ok(!/from '\.\.?\/(lib\/)?(device|bleWire|bluetooth|rig|link)'/.test(src), 'the TONE3000 piece imports the unit’s code')
    }
    /* The card reaches a unit by the captures' three calls and nothing else of the unit's (test/nam-install.mjs, test/bluetooth.mjs hold what they send). */
    assert.deepEqual(card.match(/from '\.\.\/lib\/(device|bleWire|bluetooth|rig|link)(\.m?js)?'/g), ["from '../lib/device'"])
    assert.match(card, /import \{ namEmptySlotHere, namInstallHere, namPickHere \} from '\.\.\/lib\/device'/)
    /*
     * And, since 17 November 2026, by one thing more: a NAM block that is off
     * is switched on so a capture played in it is heard (lib/namOnHere,
     * test/nam-playing.mjs). By the rig's own switch, the one Edit's block
     * page uses, and nothing of the wire's. ON ONLY: that file has one way to
     * the unit, and it cannot switch a block off.
     */
    assert.match(card, /import \{ namOffHere, namOnHere \} from '\.\.\/lib\/namOnHere'/)
    const onHere = read('mobile/src/lib/namOnHere.js').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.deepEqual(onHere.match(/^import .*$/gm), ["import { blockIsOff, writeBlockBypass } from './rig'"])
    assert.deepEqual(onHere.match(/\b(writeBlockBypass|blockIsOff)\([^)]*\)/g), ['blockIsOff(block)', 'writeBlockBypass(block, false)'])
    assert.deepEqual(onHere.match(/^export const \w+/gm), ['export const namOffHere', 'export const namOnHere'])
    /* Every file of lib/ the card draws on that could reach a unit is one of those above, or reads only. */
    const libs = [...card.matchAll(/from '\.\.\/lib\/([\w-]+)'/g)].map((m) => m[1])
    /* Hyphens in a name and all (device-word, nam-file, nam-install), and an import written with its ending. */
    for (const name of ['device-word', 'nam-file', 'nam-install', 'namOnHere']) assert.ok(libs.includes(name), `${name} is not among the card's libraries as this check reads them`)
    const reach = libs.filter((name) => /\bfrom ['"]\.\/(rig|device|bleWire|bluetooth|link)(\.m?js)?['"]/.test(read(`mobile/src/lib/${name}.js`).replace(/\/\*[\s\S]*?\*\//g, '')))
    assert.deepEqual(reach.sort(), ['captureComputerHere', 'gearShare', 'namOnHere', 'namPlayingHere'])
    /* lib/gearShare (the anonymous capture note, since 13 December 2026) reads the rig, the link and Bluetooth to say which unit it was, and writes only to the database: nothing of theirs that sends to a unit. */
    const shareSrc = read('mobile/src/lib/gearShare.js').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.deepEqual(shareSrc.match(/^import \{[^}]*\} from '\.\/(rig|link|bluetooth)'$/gm), [
      "import { getState as rigState, subscribeRig, unitReadSince } from './rig'",
      "import { adapterName, bluetoothAdmin, bluetoothFacts, bluetoothPhase, bluetoothSettings, cableNow, subscribeBluetooth, unitName, useBluetoothAdmin } from './bluetooth'",
      "import { linkState, linkVia, subscribeLink } from './link'"
    ])
    /* What it reads of the computer, to say one is too old for a capture to be kept (lib/captureComputerHere), it reads off the link and the device's one yes-or-no: nothing sent, nothing asked of the unit. */
    const computerHere = read('mobile/src/lib/captureComputerHere.js').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.deepEqual(computerHere.match(/^import .*$/gm), ["import { capturesThroughComputer } from './device'", "import { linkState, subscribeLink } from './link'", "import { getState } from './rig'", "import { computerTooOld, oldAfterSend } from './captureComputer'"])
    /* The rig is only READ there, for the unit's name (an FM9's captures need a newer computer app than an Axe-Fx III's): nothing of the rig's that reaches a unit. */
    assert.deepEqual(computerHere.match(/getState\(\)\.\w+/g), ['getState().deviceName'])
    /* Where the unit is, for the tick on Play it in NAM 1 (lib/namPlayingHere), it reads off the rig's store and the link: nothing sent, nothing asked of the unit. */
    const playingHere = read('mobile/src/lib/namPlayingHere.js').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.deepEqual(playingHere.match(/^import .*$/gm), ["import { getState, useRig } from './rig'", "import { linkState, subscribeLink } from './link'"])
    /* A capture's text is kept for as long as the card is up and no longer: never in storage. */
    assert.ok(!/AsyncStorage|setItem|writeAsString/.test(card), 'the card writes a capture down')
    assert.match(card, /texts\.current = \{\}/)
    /* TONE3000's terms: its name on it, the creator and licence with the tone, a capture fetched only on its own tap. */
    assert.match(card, /\{T3K_POWERED\}/)
    assert.match(card, /\{toneCredit\(tone\)\}/)
    assert.equal(code(card).match(/t3k\.modelText\(/g).length, 1)
    assert.match(flat(code(card)), /const check = async \(m\) => \{ if \(busy\) return setBusy\(m\.id\) setFault\(''\) setSend\(\(was\) => \(was\?\.id === m\.id \? null : was\)\) try \{ const text = await t3k\.modelText\(m\)/)
    /* The pass and the one-time word are never written to the log. */
    for (const line of code(card).match(/logDebug\([^\n]*\)/g) || []) assert.ok(!/access|refresh|verifier|token|code\b/i.test(line), line)
    /*
     * The phone's bindings: its storage, its browser, its network, and both
     * ways a link can arrive. The browser is still what opens TONE3000's
     * page on a copy without the web view, and is listened for on every
     * copy (test/tone3000-page.mjs has the page inside the app, and which
     * native packages the app may list and when).
     */
    assert.match(flat(code(here)), /const open = \(url\) => \{ if \(WebView && host && !outside\) \{ host\(url\) return undefined \} return Linking\.openURL\(url\) \}/)
    assert.match(here, /Linking\.addEventListener\('url'/)
    assert.match(here, /Linking\.getInitialURL\(\)/)
    /* Never the phone's sign-in sheet or its in-app browser: TONE3000's own examples use a web view instead, and say why. */
    const pkg = JSON.parse(read('mobile/package.json'))
    for (const name of ['expo-web-browser', 'expo-auth-session']) {
      assert.equal(pkg.dependencies[name], undefined, `${name} is not how TONE3000’s page is shown`)
    }
  })
  test('tone3000: what the sign-in says when it fails is plain words for a player, never the developer’s “pass” or “token”', () => {
    /* Open to every account since 17 November 2026 (TONE3000_QUICK_FOR_EVERYONE), so a customer can read these (an independent read). */
    const src = read('mobile/src/lib/tone3000.js')
    const said = [...src.matchAll(/(?:failure\(|why: err\?\.message \|\| )(['`])(.*?)\1/g)].map((m) => m[2])
    assert.ok(said.length >= 8, 'the sentences were not found')
    for (const t of said) assert.doesNotMatch(t, /\bpass\b|\btokens?\b|access_token/i, t)
  })
}
