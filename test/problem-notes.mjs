/*
 * WHAT WENT WRONG, COUNTED (lib/problem-rules, 22 December 2026): which log
 * lines are problems, what is kept of their words, and when a note goes.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const RULES = '../mobile/src/lib/problem-rules.js'
const line = (source, message, detail = '') => ({ source, message, detail })

function kept(start = {}) {
  const m = { ...start }
  return { m, getItem: async (k) => (k in m ? m[k] : null), setItem: async (k, v) => void (m[k] = v) }
}

export function run(test) {
  test('problem notes: each kind is heard from a line the app really writes, and ordinary lines are none', async () => {
    const { KINDS, problemOf } = await import(RULES)
    /* [the kind, a line as it is logged, the file, and the words in it that write that line]. */
    const REAL = [
      ['crash', line('crash', 'x is not a function', 'fatal\nTypeError'), 'debugLog.js', "logDebug('crash', e?.message || 'script error'"],
      ['fault-on-screen', line('error', 'The unit did not answer in time.'), 'rig.js', "logDebug('error', patch.error)"],
      ['save-failed', line('write', 'save to slot 5', 'failed — no'), '../components/SaveToSlot.js', 'res.ok ? \'saved\' : `failed — ${res.error}`'],
      ['tap-not-sent', line('write', 'scene 2', 'not sent — it would have landed late'), 'rig.js', "late ? 'not sent — it would have landed late'"],
      ['write-failed', line('write', 'scene 2', 'failed — midi port not open'), 'device.js', "logDebug('write', what, `failed — ${err?.message || err}`)"],
      ['setting-missed', line('set', 'Rate on block 78 did not take', 'asked 2'), 'device.js', "logDebug('set', `${who} did not take`"],
      ['tap-not-sent', line('ble', 'not sent, past its deadline: scene 3'), 'bleWire.js', 'say(`not sent, past its deadline: ${'],
      ['no-answer', line('ble', 'no answer to the blocks in 1500 ms: nothing came in meanwhile'), 'bleWire.js', 'say(`no answer to ${'],
      ['unit-refused', line('ble', 'the unit refused the scene: code 01'), 'bleWire.js', 'say(`the unit refused ${'],
      ['unit-went-quiet', line('ble', 'the FM9 has not answered 3 questions in a row: it may be off'), 'bleWire.js', 'has not answered ${misses} questions in a row'],
      ['adapter-lost', line('ble', 'the adapter went away (12 bytes came back on that connection)'), 'bleLink.js', 'the adapter went away'],
      ['request-failed', line('wire', 'GET /preset/blocks failed', 'midi port not open'), 'relay.js', "logDebug('wire', `${method} ${path} failed`"],
      ['tap-not-sent', line('wire', 'POST /scene not sent — the link could not carry it before its deadline'), 'relay.js', "'the link could not carry it before its deadline'"],
      ['join-failed', line('link', 'join failed after 25s', 'timed out'), 'link.js', "logDebug('link', `join failed after ${"],
      ['computer-struggled', line('computer', 'pedalboard: it struggled: weak Wi-Fi', ''), 'pulse-rules.js', '`it struggled: ${'],
      ['connection-broke', line('relay', 'socket closed after an error', '1006 (Connection reset)'), 'relay.js', "logDebug('relay', 'socket closed after an error'"],
      ['page-in-the-way', line('relay', 'a web page answered in place of the account service', '403, “Attention Required! | Cloudflare”, from cloudflare: /auth/v1/token'), 'accountFetch.js', "logDebug('relay', 'a web page answered in place of the account service'"],
      ['chain-unread', line('chain', 'the chain could not be read — buttons kept from the last read', 'late'), 'rig.js', "'the chain could not be read — buttons kept from the last read'"],
      ['chain-change-failed', line('chain', 'join row 3, column 1', 'failed — no'), 'chain-move.js', 'log(`join ${joinSaid(j)}`, `failed — ${failed}`)'],
      ['capture-not-sent', line('tone3000', 'capture 12 was not sent: no answer'), '../components/Tone3000Test.js', 'was not sent: ${err?.message || err}'],
      ['backup-failed', line('backup', 'the backup was not sent whole', 'no answer'), '../components/PhoneBackups.js', "'the backup was not sent whole'"],
      ['update-failed', line('updates: check failed (timed out)', ''), 'updates.js', 'logDebug(`updates: check failed (${message})`)'],
      ['purchase-failed', line('purchases: buy failed (store)', ''), 'purchases.js', 'logDebug(`purchases: buy failed (${']
    ]
    for (const [kind, entry, file, words] of REAL) {
      assert.equal(problemOf(entry)?.kind, kind, `${entry.source}: ${entry.message}`)
      assert.ok(read(`mobile/src/lib/${file}`).includes(words), `${file} no longer writes the line ${kind} is heard from: ${words}`)
    }
    assert.deepEqual([...new Set(REAL.map((r) => r[0]))].sort(), [...new Set(KINDS.map((k) => k.kind))].sort(), 'a kind with no real line beside it')
    for (const e of [
      line('tap', 'press Next'),
      line('write', 'save to slot 5', 'saved'),
      line('wire', 'GET /preset failed', 'unsupported'),
      line('ble', 'the AM4 answers'),
      line('purchases: buy failed (user cancelled)', '')
    ]) assert.equal(problemOf(e), null, e.message)
  })

  test('problem notes: a phone that went to sleep and lost its connection is not a problem; one that stays down is', async () => {
    const { WAKING_MS, createAway, problemOf } = await import(RULES)
    const at = (ms, ...e) => ({ at: ms, ...line(...e) })
    const broke = (ms) => at(ms, 'relay', 'socket closed after an error', '1006 (Software caused connection abort)')
    const joined = (ms) => at(ms, 'link', 'join failed after 11325.8s', 'Couldn’t connect (timed out).')
    const silent = (ms) => at(ms, 'wire', 'GET /healthz failed', 'Your computer didn’t answer.')
    const kinds = (entries) => {
      const away = createAway()
      return entries.map((e) => problemOf(e, [], away(e))?.kind ?? null)
    }
    const slept = at(1000, 'app', 'put to sleep (background)')
    const up = at(9000, 'app', 'back on screen')
    assert.deepEqual(kinds([broke(10), joined(20), silent(30)]), ['connection-broke', 'join-failed', 'request-failed'], 'awake, they no longer count')
    /* His own log: it all comes in as the phone wakes, some of it before the app says it is back. */
    assert.deepEqual(kinds([slept, broke(8900), silent(8950), up, broke(9000), joined(9100), silent(9000 + WAKING_MS - 1)]), [null, null, null, null, null, null, null])
    assert.deepEqual(kinds([slept, up, joined(9000 + WAKING_MS)]), [null, null, 'join-failed'], 'a connection that stays down is never counted')
    /* A hand on the control center is not sleep, and nothing else is let off. */
    assert.deepEqual(kinds([at(1000, 'app', 'put to sleep (inactive)'), broke(1100)]), [null, 'connection-broke'])
    assert.deepEqual(kinds([slept, at(1100, 'crash', 'x is not a function', 'fatal'), at(1200, 'write', 'save to slot 5', 'failed — no'), at(1300, 'wire', 'GET /preset failed', 'midi port not open')]), [null, 'crash', 'save-failed', 'request-failed'])
    /* A clock set back does not leave it deaf. */
    assert.deepEqual(kinds([slept, up, broke(500)]), [null, null, 'connection-broke'])
    /* The two lines it goes by are the ones the app writes, and both listeners go by it. */
    assert.ok(read('mobile/src/lib/bleLink.js').includes("logDebug('app', status === 'active' ? 'back on screen' : `put to sleep (${status})`)"))
    assert.ok(read('mobile/src/lib/relay.js').includes("new Error('Your computer didn’t answer.')"))
    for (const [f, call] of [['problemNotes', 'problemOf(entry, namesNow(), asleep)'], ['autoLog', 'problemOf(entry, [], asleep)']]) {
      const here = read(`mobile/src/lib/${f}.js`)
      assert.ok(here.includes('const asleep = away(entry)\n    if (!on || !entry || inDemo()) return'), `${f}: sleep is not followed from the first line`)
      assert.ok(here.includes(call), `${f} counts a phone that was asleep`)
    }
  })

  test('problem notes: nothing that could be somebody’s is left in the words', async () => {
    const { SAID_MOST, problemOf, scrub } = await import(RULES)
    const names = ['Heavenly Echo', 'Heavenly', 'Justins MacBook Pro', 'Dry']
    assert.equal(scrub('could not name the preset “My Song”: a@b.co said 12 at https://x.y/z?k=1', names), 'could not name the preset […]: [address] said # at [address]')
    assert.equal(scrub('Justins MacBook Pro didn’t answer for Heavenly Echo', names), '[name] didn’t answer for [name]')
    assert.equal(scrub("Unexpected token 'Funkdown' in JSON"), 'Unexpected token […] in JSON')
    assert.equal(scrub('no "Aimee solo" here'), 'no […] here')
    assert.equal(scrub("undefined is not an object (evaluating 'rows.map')"), "undefined is not an object (evaluating 'rows.map')", 'a crash loses the code it stopped on')
    assert.ok(scrub('word '.repeat(90)).length <= SAID_MOST)
    /* A request says which it was, never what came after it. */
    assert.equal(problemOf(line('wire', 'GET /store/config/scene-names-My-Song failed', 'gone')).said, 'GET /store/config: gone')
    const crash = problemOf(line('crash', "Cannot read property 'eid' of undefined", 'fatal\nTypeError: x\n    at Stage (address at index.bundle:1:22)\n    at anonymous (a:1:2)\n    at renderRow (a:1:2)'))
    assert.equal(crash.said, "fatal: Cannot read property 'eid' of undefined in Stage < renderRow")
  })

  test('problem notes: a note carries the listed fields, and the table takes them and keeps no time', async () => {
    const { PROBLEM_LIMITS, problemRow } = await import(RULES)
    const row = problemRow({ id: 'i', tag: 't', facts: { via: 'bluetooth', unit: 'FM3', email: 'a@b.co', account: 'x', phone_model: 'M'.repeat(200) }, problems: [{ kind: 'crash', said: null, n: 1, extra: 1 }] })
    assert.deepEqual(row.problems, [{ kind: 'crash', n: 1 }])
    assert.equal(row.phone_model.length, 80)
    const sql = read('supabase/migrations/20261222_problem_notes.sql')
    const grant = sql.match(/grant insert \(([^)]*)\)\s+on table public\.problem_notes/)[1].split(',').map((x) => x.trim())
    assert.deepEqual(grant.sort(), Object.keys(row).sort(), 'the note and the table have come apart')
    for (const [k, most] of Object.entries(PROBLEM_LIMITS)) assert.match(sql, new RegExp(`${k} text check \\(length\\(${k}\\) <= ${most}\\)`))
    assert.ok(!/created_at|timestamptz/.test(sql.match(/create table[\s\S]*?\);/)[0]), 'the table keeps when a note came in')
    assert.match(sql, /revoke all on table public\.problem_notes from anon, authenticated/)
    assert.ok(!/for select/.test(sql))
    assert.match(sql, /problem_notes where day < \(now\(\) at time zone 'utc'\)::date - 90/)
    const page = read('public/privacy.html').replace(/\s+/g, ' ')
    for (const want of ['the date and not the time', 'after 90 days', 'counts and sends none of this until you answer']) assert.ok(page.includes(want), want)
  })

  test('problem notes: once a day with nothing wrong, again when something is, the same note never twice, and a crash the next time the app opens', async () => {
    const { NOTE_RETRY_MS, PROBLEMS_MOST, TALLY_KEY, createTally } = await import(RULES)
    let t = Date.parse('2026-12-22T10:00:00Z')
    const sent = []
    let answer = () => ({ error: null })
    const make = (storage) => createTally({ storage, now: () => t, insert: async (row) => (sent.push(row), answer()) })
    const store = kept()
    const a = make(store)
    await a.load()
    assert.equal(await a.send({ unit: 'FM3', via: 'computer', app_version: '1' }), true)
    assert.deepEqual(sent[0].problems, [])
    assert.match(sent[0].tag, /^[0-9a-f]{12}$/)
    assert.match(sent[0].id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/)
    assert.equal(await a.send({}), false, 'a second empty note the same day')
    /* The unit it was on stands while nothing is connected. */
    await a.add({ kind: 'no-answer', said: 'x' }, { unit: null, via: 'computer', app_version: '1' })
    await a.add({ kind: 'no-answer', said: 'x' }, { unit: null, via: 'computer', app_version: '1' })
    assert.equal(await a.send({ unit: null }), true)
    assert.deepEqual([sent[1].unit, sent[1].problems, sent[1].tag], ['FM3', [{ kind: 'no-answer', said: 'x', n: 2 }], sent[0].tag])
    /* Refused: kept, not tried again for five minutes, then the same note under the same id. */
    answer = () => ({ error: { code: '500' } })
    await a.add({ kind: 'save-failed' }, {})
    assert.equal(await a.send({}), false)
    assert.equal(await a.send({}), false)
    assert.equal(sent.length, 3)
    t += NOTE_RETRY_MS
    answer = () => ({ error: { code: '23505' } })
    assert.equal(await a.send({}), true, 'a note that had landed is sent for ever')
    assert.equal(sent[3].id, sent[2].id)
    /* A crash: the run ends, and the next one sends it, on the version it happened on. */
    answer = () => ({ error: null })
    await a.add({ kind: 'crash', said: 'boom' }, { unit: 'FM3', via: 'computer', app_version: '1' })
    t += 24 * 60 * 60 * 1000
    const b = make(store)
    await b.load()
    await b.send({ unit: 'AM4', via: 'bluetooth', app_version: '2' })
    assert.deepEqual([sent[4].problems, sent[4].app_version, sent[4].unit], [[{ kind: 'crash', said: 'boom', n: 1 }], '1', 'FM3'])
    assert.notEqual(sent[4].tag, sent[0].tag, 'one tag joins two days')
    assert.equal(sent.length, 5)
    /* A flood is held, and a crash is never the one left out. */
    for (let i = 0; i < 60; i++) await b.add({ kind: 'request-failed', said: `r${i}` }, {})
    await b.add({ kind: 'crash', said: 'last' }, {})
    await b.send({})
    assert.equal(sent[5].problems.length, PROBLEMS_MOST)
    assert.equal(sent[5].problems.at(-1).kind, 'crash')
    /* Turned off: what was counted goes. */
    await b.add({ kind: 'crash' }, {})
    await b.clear()
    assert.deepEqual(JSON.parse(store.m[TALLY_KEY]).open.items, [])
  })

  test('problem notes: counted and sent only on a Yes that names problems, never in the demo', () => {
    const here = read('mobile/src/lib/problemNotes.js')
    assert.match(here, /if \(!on \|\| !entry \|\| inDemo\(\)\) return/)
    assert.match(here, /if \(on && !inDemo\(\)\) tally\.send/)
    assert.match(here, /const yes = await sharingProblems\(\)/)
    assert.match(here, /if \(!yes\) \{\s*on = false\s*await tally\.clear\(\)/)
    assert.ok(!/logDebug/.test(here), 'the listener writes to the log it listens to')
    assert.match(read('mobile/src/lib/gearShare.js'), /export const sharingProblems = \(\) => sharer\.problemsOn\(\)/)
    assert.match(read('mobile/App.js'), /startBluetoothSeen\(\)\n[^\n]*\n\s+startProblemNotes\(\)\n/)
  })
}
