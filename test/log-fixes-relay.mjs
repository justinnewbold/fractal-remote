/**
 * THREE SMALL FIXES FROM HIS LOG OF 9 DECEMBER 2026 (the relay and Which unit).
 *
 * A1. "did not say its unit, asked again for 4 s" three times, 1.76 s after
 *     "connected", with nothing asked: Which unit opened while the count of
 *     computers was still running. Now nothing is asked or logged until the
 *     count is done, and Which unit says it is asking meanwhile.
 * A2. A join made after the app slept past its sign-in token's life went with
 *     the old token and was refused once. Now the token is renewed and handed
 *     to the socket before the join; a renewal that cannot be made is not
 *     waited on for long, and the join goes as before.
 * A3. A tap in Which unit on the computer already driven proved it again (1.5 s)
 *     and read the unit again, for no change. Now only that tap, on that very
 *     computer, proved on this very connection with the same unit, is not
 *     proved again; anything else is proved as it always was.
 *
 * The benches are test/link-now.mjs's own, run as they are: its relay bench is
 * borrowed through a copy of the file written beside it for the moment it takes
 * to import, with the pretend realtime given a token (setAuth) and a join that
 * says which token it went with.
 */
import assert from 'node:assert/strict'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

async function benches() {
  const at = new URL('./link-now.mjs', import.meta.url)
  let src = readFileSync(at, 'utf8')
  const swaps = [
    ['export { linkOnABench, stackOnABench }', 'export { linkOnABench, stackOnABench, relayOnABench }'],
    /* The sign-in's token as the account service hands it: `bench.fresh`, or a renewal that never answers (`bench.sessionHang`). */
    [
      "getSession: async () => ({ data: { session: bench.uid ? { user: { id: bench.uid }, access_token: 't' } : null } }),\n        signOut",
      "getSession: async () => (bench.sessionHang ? new Promise(() => {}) : bench.joinSession === 'none' ? { data: { session: null } } : { data: { session: bench.uid ? { user: { id: bench.uid }, ...(bench.joinSession === 'no token' ? {} : { access_token: bench.fresh ?? 't' }) } : null } }),\n        signOut"
    ],
    /* The socket's token (realtime-js accessTokenValue), set by setAuth. */
    ['isConnected: () => bench.socket,', 'isConnected: () => bench.socket,\n        setAuth: async (tok) => { (bench.tokenSet = bench.tokenSet || []).push(tok); bench.token = tok },'],
    /* A join says the token it went with, as realtime-js puts accessTokenValue into the join. */
    ['subscribe(cb) {\n            bench.status = cb', 'subscribe(cb) {\n            (bench.joinedWith = bench.joinedWith || []).push(bench.token ?? null)\n            bench.status = cb']
  ]
  for (const [from, to] of swaps) {
    assert.ok(src.includes(from), `test/link-now.mjs no longer has ${from.slice(0, 60)}; this file's bench needs telling`)
    src = src.replace(from, to)
  }
  const copy = new URL(`./.log-fixes-relay-bench-${process.pid}-${Date.now()}.mjs`, import.meta.url)
  writeFileSync(copy, src)
  try {
    return await import(pathToFileURL(fileURLToPath(copy)).href)
  } finally {
    unlinkSync(copy)
  }
}

/* A computer as link-now's are: answers what is asked of nobody and what is asked of it by name. */
const computer = (name, model, lag = 40) => ({
  name,
  lag,
  reply: (p) => {
    if (p.path === '/store/config/host.name') return { data: { name, version: '2.7.15' } }
    if (p.path === '/healthz') return { ok: true, device: model }
    if (p.path === '/device') return { model }
    if (p.path === '/device/detect') return { connected: true, name: model, short: model }
    return { ok: true, from: name }
  }
})
const asked = (bench, path) => bench.sent.filter((s) => s.msg.payload.path === path).map((s) => s.msg.payload.host ?? '')

export function run(test) {
  /* ---------------------------------------------------------------- A1 */
  test('log fixes: Which unit opened while the count is running asks nothing and logs nothing until it is done, and says it is asking', async () => {
    const { linkOnABench } = await benches()
    const t = await linkOnABench()
    const { UNIT_ASK_MS } = await import('../shared/relay-rules.mjs')
    t.bench.unitsAsked = 0
    t.bench.unitsAskedWith = []
    t.bench.logged = []
    t.bench.hosts = ['raspberry pi 5', 'MacBook Pro SG 566', 'raspberry pi 3']
    t.bench.unitsNow = {}
    t.bench.countPending = true
    const asking = t.link.askUnknownUnits()
    await t.clock.advance(2000)
    assert.equal(t.bench.unitsAsked, 0, 'a computer was asked its unit again while the count was still reading the units')
    assert.deepEqual(t.bench.logged.filter((l) => /did not say its unit|said its unit/.test(l)), [], 'the log said a computer did not say its unit, with nothing asked')
    assert.equal(t.link.linkState().unitsAsking, true, 'Which unit does not say it is asking while the count runs')
    /* The count done, with the Pi 3 not said: asked then, alone, with longer, as afterCount asks. */
    t.bench.unitsNow = { 'raspberry pi 5': { model: 'Axe-Fx III', plugged: true }, 'MacBook Pro SG 566': { model: 'FM3', plugged: true } }
    t.bench.countPending = false
    await t.clock.advance(300)
    assert.equal(t.bench.unitsAsked, 1)
    assert.deepEqual(t.bench.unitsAskedWith[0], { windowMs: UNIT_ASK_MS, only: ['raspberry pi 3'] })
    await asking
    assert.deepEqual(t.bench.logged.filter((l) => /did not say its unit/.test(l)), [`link raspberry pi 3 did not say its unit, asked again for ${UNIT_ASK_MS / 1000} s`])
    assert.equal(t.link.linkState().unitsAsking, false)
    /* Every unit said once the count is done: nothing asked, and Which unit stops saying it is asking. */
    t.bench.unitsAsked = 0
    t.bench.countPending = true
    const quiet = t.link.askUnknownUnits()
    t.bench.unitsNow = { ...t.bench.unitsNow, 'raspberry pi 3': { model: 'AM4', plugged: true } }
    t.bench.countPending = false
    await t.clock.advance(300)
    await quiet
    assert.equal(t.bench.unitsAsked, 0)
    assert.equal(t.link.linkState().unitsAsking, false, 'Which unit was left saying it is asking')
    /* A count that never ends: left, unasked and unlogged, and Which unit stops saying it is asking. */
    t.bench.logged = []
    t.bench.unitsNow = {}
    t.bench.countPending = true
    const never = t.link.askUnknownUnits()
    await t.clock.advance(16000)
    await never
    assert.equal(t.bench.unitsAsked, 0)
    assert.deepEqual(t.bench.logged.filter((l) => /said its unit/.test(l)), [])
    assert.equal(t.link.linkState().unitsAsking, false)
  })

  /* ---------------------------------------------------------------- A2 */
  test('log fixes: a join goes with a token renewed first, not the one the socket last held; a renewal that cannot be made does not hold the join long', async () => {
    const { relayOnABench } = await benches()
    const t = await relayOnABench('phone')
    const { bench, clock, relay, watch } = t
    /* The socket still holds the token from before the app slept; the account service gives a new one. */
    bench.token = 'old'
    bench.fresh = 'new'
    bench.joinedWith = []
    await relay.remoteDisconnect()
    const joined = watch(relay.remoteConnect())
    await clock.advance(100)
    assert.equal(joined.done && !joined.error, true, joined.error?.message)
    assert.deepEqual(bench.joinedWith, ['new'], 'the join went with the token that had run out')
    /* A good token: the same one, nothing else asked of the socket. */
    bench.joinedWith = []
    await relay.remoteDisconnect()
    const again = watch(relay.remoteConnect())
    await clock.advance(100)
    assert.equal(again.done && !again.error, true)
    assert.deepEqual(bench.joinedWith, ['new'])
    /* No signal: the renewal never answers. The join goes with what there is, within the wait, and nobody is signed out. */
    bench.sessionHang = true
    bench.joinedWith = []
    await relay.remoteDisconnect()
    const offline = watch(relay.remoteConnect())
    await clock.advance(3000)
    assert.deepEqual(bench.joinedWith, [], 'the join did not wait for the renewal at all')
    await clock.advance(1500)
    assert.equal(offline.done && !offline.error, true, offline.error?.message || 'a renewal with no answer held the join')
    assert.deepEqual(bench.joinedWith, ['new'])
    bench.sessionHang = false
    /* A renewal that answers with no token, or no session at all: the socket is handed nothing (setAuth() with nothing falls back to the anon key), and the join goes with what it held. */
    for (const kind of ['no token', 'none']) {
      bench.joinSession = kind
      bench.token = 'held'
      bench.tokenSet = []
      bench.joinedWith = []
      await relay.remoteDisconnect()
      const noToken = watch(relay.remoteConnect())
      await clock.advance(5000)
      assert.deepEqual(bench.tokenSet, [], `${kind}: the socket was handed a token that is not there`)
      assert.deepEqual(bench.joinedWith, ['held'], `${kind}: the join went without the token the socket held`)
      assert.equal(noToken.done && !noToken.error, true, noToken.error?.message)
    }
    bench.joinSession = null
  })

  /* ---------------------------------------------------------------- A3 */
  test('log fixes: a tap on the computer already driven and proved on this connection is not proved again; another computer, or one not proved on this connection, is', async () => {
    const { relayOnABench } = await benches()
    const t = await relayOnABench('phone', { picked: 'raspberry pi 3', many: true })
    const { bench, clock, relay, watch } = t
    const sleep = (ms) => new Promise((go) => clock.setTimeout(go, ms))
    bench.computers = [computer('raspberry pi 5', 'Axe-Fx III'), computer('raspberry pi 3', 'AM4', 300)]
    const census = watch(relay.censusHosts({ windowMs: 1500, sleep }))
    await clock.advance(8000)
    assert.equal(census.done, true)
    assert.equal(relay.remoteChosenHost(), 'raspberry pi 3')
    /* Tapped again: answered at once, nothing asked. */
    bench.sent.length = 0
    const same = watch(relay.pickHost('raspberry pi 3', { windowMs: 1500, sleep }))
    await clock.advance(0)
    assert.equal(same.done, true, 'the computer already driven was proved again')
    assert.equal(same.value, relay.PICK_ALREADY)
    assert.deepEqual(asked(bench, '/store/config/host.name'), [], 'a proof went out for a tap that changed nothing')
    /* Another computer: proved, as always. */
    const other = watch(relay.pickHost('raspberry pi 5', { windowMs: 1500, sleep }))
    await clock.advance(2000)
    assert.equal(other.done && other.value, true)
    assert.deepEqual(asked(bench, '/store/config/host.name'), ['raspberry pi 5'])
    /* And that one tapped again, proved just now on this connection: not asked again. */
    const otherAgain = watch(relay.pickHost('raspberry pi 5', { windowMs: 1500, sleep }))
    await clock.advance(0)
    assert.equal(otherAgain.done && otherAgain.value, relay.PICK_ALREADY)
    assert.deepEqual(asked(bench, '/store/config/host.name'), ['raspberry pi 5'])
    /* A drop since the proof: proved again, though the same computer. */
    t.service.drop()
    await clock.advance(50)
    t.service.back()
    await clock.advance(50)
    const afterDrop = watch(relay.pickHost('raspberry pi 5', { windowMs: 1500, sleep }))
    await clock.advance(0)
    assert.notEqual(afterDrop.done && afterDrop.value, relay.PICK_ALREADY, 'a proof made before a drop was taken for this connection’s')
    await clock.advance(10000)
  })

  /* A3, its guards one at a time: the real stillProved, its free names handed in. */
  test('log fixes: stillProved skips the proof only for the remembered pick, proved on this connection, with nothing changed since; each guard alone sends it to the proof', async () => {
    const { onceNames } = await import('../shared/relay-rules.mjs')
    const src = readFileSync(new URL('../mobile/src/lib/relay.js', import.meta.url), 'utf8')
    const at = src.indexOf('function stillProved(name) {')
    assert.ok(at >= 0, 'relay.js has no stillProved')
    const end = src.indexOf('\n}\n', at)
    const body = src.slice(at, end + 2)
    const names = ['provedOn', 'chosen', 'chosenWhy', 'missingPick', 'targeted', 'hosts', 'onceNames', 'counting', 'recountOwed', 'session', 'drops', 'channel', 'isJoined', 'units']
    // eslint-disable-next-line no-new-func
    const make = new Function(...names, `${body}\nreturn stillProved`)
    const unit = { model: 'AM4', plugged: true }
    const base = () => ({
      provedOn: { name: 'pi 3', session: 's1', drops: 2, unit: JSON.stringify(unit) },
      chosen: 'pi 3',
      chosenWhy: 'pick',
      missingPick: null,
      targeted: true,
      hosts: ['pi 5', 'pi 3'],
      onceNames,
      counting: null,
      recountOwed: false,
      session: 's1',
      drops: 2,
      channel: { joined: true },
      isJoined: (c) => c.joined,
      units: { 'pi 3': unit }
    })
    const ask = (over = {}, name = 'pi 3') => {
      const st = { ...base(), ...over }
      return make(...names.map((n) => st[n]))(name)
    }
    assert.equal(ask(), true, 'the remembered pick, proved on this connection, was proved again')
    const each = {
      'another computer tapped': [{}, 'pi 5'],
      'a proof of another computer': [{ provedOn: { ...base().provedOn, name: 'pi 5' } }],
      'driven first, never picked': [{ chosenWhy: 'first' }],
      'driven in place of a pick that does not answer': [{ missingPick: 'MacBook' }],
      'a proof that heard two answers': [{ targeted: false }],
      'one computer heard': [{ hosts: ['pi 3'] }],
      'a name no longer heard': [{ hosts: ['pi 5', 'pi 4'] }],
      'a name two computers answer to': [{ hosts: ['pi 5', 'pi 3', 'pi 3'] }],
      'a proof of a computer no longer driven, tapped': [{ provedOn: { ...base().provedOn, name: 'pi 5' }, units: { 'pi 5': unit } }, 'pi 5'],
      'no session, proved with none': [{ session: null, provedOn: { ...base().provedOn, session: null } }],
      'a count running': [{ counting: Promise.resolve() }],
      'a recount owed': [{ recountOwed: true }],
      'no session': [{ session: null }],
      'a new session, drops equal': [{ session: 's2' }],
      'a drop since the proof': [{ drops: 3 }],
      'no channel': [{ channel: null }],
      'a channel not joined': [{ channel: { joined: false } }],
      'the unit changed since the proof': [{ units: { 'pi 3': { model: 'FM3', plugged: true } } }],
      'nothing proved': [{ provedOn: null }]
    }
    for (const [why, [over, name]] of Object.entries(each)) assert.equal(ask(over, name), false, `${why}: the proof was skipped`)
  })

  /* A3 on the bench: a tap on the computer driven in a missing pick's place, or driven first with nothing picked, makes it the pick. */
  test('log fixes: a tap on the computer driven in place of a pick that does not answer, or driven first with nothing picked, is proved and made the pick', async () => {
    const { relayOnABench } = await benches()
    for (const picked of ['fractalpi', null]) {
      const t = await relayOnABench('phone', picked ? { picked, many: true } : { many: true })
      const { bench, clock, relay, watch, store } = t
      const sleep = (ms) => new Promise((go) => clock.setTimeout(go, ms))
      const gone = computer('fractalpi', 'Axe-Fx III')
      gone.reply = () => 'silent'
      bench.computers = [gone, computer('MacBook Pro SG 566', 'FM3', 60), computer('raspberry pi 3', 'AM4')]
      const census = watch(relay.censusHosts({ windowMs: 1500, sleep }))
      await clock.advance(9000)
      assert.equal(census.done, true)
      const driven = relay.remoteChosenHost()
      assert.ok(driven, `${picked}: nothing driven`)
      if (picked) assert.equal(relay.remoteMissingPick(), picked)
      bench.sent.length = 0
      const tap = watch(relay.pickHost(driven, { windowMs: 1500, sleep }))
      await clock.advance(0)
      assert.notEqual(tap.done && tap.value, relay.PICK_ALREADY, `${picked}: a tap that should make ${driven} the pick was skipped`)
      await clock.advance(3000)
      assert.equal(tap.done && tap.value, true, `${picked}: the tap did not prove ${driven}`)
      assert.deepEqual(asked(bench, '/store/config/host.name'), [driven])
      assert.equal(relay.remoteMissingPick(), null, `${picked}: the missing pick stayed after the tap`)
      const kept = JSON.parse(store.kept['fractal.remote.host'] ?? 'null')
      assert.equal(kept?.accounts?.u1?.name, driven, `${picked}: the tap was not remembered as the pick`)
      /* And tapped again now that it is the pick: not proved again. */
      const again = watch(relay.pickHost(driven, { windowMs: 1500, sleep }))
      await clock.advance(0)
      assert.equal(again.done && again.value, relay.PICK_ALREADY)
      await clock.advance(10000)
    }
  })

  test('log fixes: chooseHost on the computer already proved switches nothing and reads nothing again', async () => {
    const { linkOnABench } = await benches()
    const t = await linkOnABench()
    t.bench.logged = []
    t.bench.order.length = 0
    t.bench.pick = () => 'already'
    t.bench.hosts = ['raspberry pi 5', 'raspberry pi 3']
    t.bench.chosen = 'raspberry pi 3'
    const ok = await t.link.chooseHost('raspberry pi 3')
    await t.clock.advance(0)
    assert.equal(ok, true)
    assert.ok(!t.bench.order.includes('refreshAll'), `the unit was read again for a tap that changed nothing: ${t.bench.order.join(', ')}`)
    assert.ok(!t.bench.order.includes('startClean'))
    assert.ok(t.bench.logged.some((l) => /raspberry pi 3 is the computer driven already/.test(l)))
    /* A real pick still reads the unit again. */
    t.bench.pick = () => true
    await t.link.chooseHost('raspberry pi 3')
    await t.clock.advance(0)
    assert.ok(t.bench.order.includes('refreshAll'), 'a pick that was proved no longer reads the unit')
  })
}
