/*
 * WHAT WENT WRONG, COUNTED (lib/problem-rules, 22 December 2026): which log
 * lines are problems, what is kept of their words, and when a note goes.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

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
      ['closed-by-itself', line('app', 'the run before ended while it was on the screen', 'a crash, or the phone closed it'), 'logKeep.js', "logDebug('app', 'the run before ended while it was on the screen'"],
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
      line('app', 'kept from the run before', '31 lines, last written 7:42:41 AM'),
      line('purchases: buy failed (user cancelled)', '')
    ]) assert.equal(problemOf(e), null, e.message)
  })

  /*
   * A CABLE PULLED AT THE END OF THE NIGHT IS NOT TROUBLE. Two customers with
   * no computer, 31 December 2026: unplugged, the app looked for a computer
   * there has never been, and each look was counted and their logs sent.
   */
  test('problem notes: no computer answering is not a problem in the first minute after a cable or an adapter goes, where there has never been a computer', async () => {
    const { LOOKING_MS, problemOf, putAway } = await import(RULES)
    assert.equal(putAway({ connected: true, computer: false, lookingMs: 0 }), true)
    assert.equal(putAway({ connected: true, computer: false, lookingMs: LOOKING_MS - 1 }), true)
    /* Still looking after a minute: somebody may be in front of a cable that is not seen. */
    assert.equal(putAway({ connected: true, computer: false, lookingMs: LOOKING_MS }), false)
    /* A computer here before, or nobody has read whether there was; and nothing ever connected, which is somebody who cannot get started. */
    for (const computer of [true, null, undefined]) assert.equal(putAway({ connected: true, computer, lookingMs: 0 }), false, String(computer))
    assert.equal(putAway({ connected: false, computer: false, lookingMs: 0 }), false)
    assert.equal(putAway(), false)
    const silent = line('wire', 'GET /healthz failed', 'Your computer didn’t answer.')
    assert.equal(problemOf(silent, [], putAway({ connected: true, computer: false })), null)
    assert.equal(problemOf(silent, [], false)?.kind, 'request-failed')
    /* Only what is about a computer: a crash, a tap that did not go or a save that failed counts whatever is plugged in. */
    for (const e of [line('crash', 'x is not a function', 'fatal'), line('write', 'save to slot 5', 'failed — no'), line('ble', 'no answer to the scene in 1500 ms: nothing came in meanwhile')]) assert.ok(problemOf(e, [], true), e.message)
    const notes = read('mobile/src/lib/problemNotes.js')
    assert.match(notes, /export const nobodyThere = \(\) => putAway\(\{ connected: everConnected\(\), computer: remoteEverCounted\(\), lookingMs: linkLostAt\(\) \? Date\.now\(\) - linkLostAt\(\) : 0 \}\)/)
    assert.match(read('mobile/src/lib/relay.js'), /export const remoteEverCounted = \(\) => \{\s*const record = pickOf\(\)\s*return record \? record\.many !== null \|\| Boolean\(record\.name\) : null\s*\}/)
    assert.match(read('mobile/src/lib/howConnect.js'), /export const everConnected = \(\) => connectedKept\n/)
    assert.match(read('mobile/src/lib/link.js'), /export const linkLostAt = \(\) => lostAt\n/)
  })

  /*
   * A RUN THAT ENDED IN FRONT OF SOMEBODY. A crash in the built-in part of the
   * app is heard by no JavaScript, and two customers' runs of 30 and 31
   * December ended with nothing said: put away, or gone? On Android no timer
   * runs once the app is off the screen, so the line that said it was put
   * away was never in the run that was kept. The real lib/logKeep, one launch
   * after another over the same disk, its two seconds made shorter.
   */
  test('the log kept: a run put away is on the disk at once, and the next launch says of a run that ended on the screen', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'logkeep-end-'))
    try {
      const src = read('mobile/src/lib/logKeep.js')
        .replace(/'@react-native-async-storage\/async-storage'/, "'./storage.mjs'")
        .replace(/'\.\/debugLog'/, "'./debugLog.mjs'")
        .replace(/const EVERY_MS = \d+/, 'const EVERY_MS = 150')
      assert.match(src, /const EVERY_MS = 150/)
      writeFileSync(join(dir, 'logKeep.mjs'), src)
      writeFileSync(
        join(dir, 'storage.mjs'),
        'export const disk = {}\nexport default { getItem: async (k) => disk[k] ?? null, setItem: async (k, v) => void (disk[k] = v), removeItem: async (k) => void delete disk[k] }\n'
      )
      writeFileSync(
        join(dir, 'debugLog.mjs'),
        `let lines = []
        const watchers = new Set()
        export const getDebugLog = () => lines
        export const formatLine = (e) => '[' + e.source + '] ' + e.message
        export const onDebugLog = (fn) => { watchers.add(fn); return () => watchers.delete(fn) }
        export const logDebug = (source, message = '', detail = '') => { const e = { source, message, detail }; lines.push(e); for (const fn of watchers) fn(e) }
        export const fresh = () => { lines = [] }`
      )
      const at = (f) => pathToFileURL(join(dir, f)).href
      const { disk } = await import(at('storage.mjs'))
      const log = await import(at('debugLog.mjs'))
      const rest = (ms) => new Promise((r) => setTimeout(r, ms))
      const TIMER = 220
      let n = 0
      /*
       * One launch, and what became of it: each step is a line for the log, a
       * state the phone puts the app in, the restart's own write, or a wait.
       * Answers whether it said the run before ended on the screen.
       */
      const launch = async (state, steps, { link = true } = {}) => {
        log.fresh()
        const heard = []
        const app = { currentState: state, addEventListener: (_, fn) => (heard.push(fn), { remove: () => heard.splice(heard.indexOf(fn), 1) }) }
        const keep = await import(`${at('logKeep.mjs')}?${n++}`)
        const stop = keep.keepLog(app)
        /* lib/link's own line, where there is a link: it hears the phone after the log's keeper does. */
        if (link) heard.push((s) => log.logDebug('app', s === 'active' ? 'back on screen' : `put to sleep (${s})`))
        await rest(5)
        const told = log.getDebugLog().some((e) => e.message === 'the run before ended while it was on the screen')
        for (const step of steps) {
          if (typeof step === 'number') await rest(step)
          else if (step === 'restart') await keep.writeLogNow()
          else if (Array.isArray(step)) log.logDebug(...step)
          else {
            app.currentState = step
            for (const fn of [...heard]) fn(step)
            await rest(5)
          }
        }
        await rest(5)
        stop()
        assert.equal(heard.length, link ? 1 : 0, 'the phone is still listened to after the keeper stopped')
        return told
      }
      const keptNow = () => JSON.parse(disk['fractal.log.lastrun']).runs[0].lines
      const tap = ['tap', 'press AMP On']

      assert.equal(await launch('active', [tap, 'background']), false)
      assert.deepEqual(keptNow().slice(-2), ['[tap] press AMP On', '[app] put to sleep (background)'], 'the end of a run put away is not on the disk')
      /* Put away. Then tapped, and gone with nothing said. */
      assert.equal(await launch('active', [tap, TIMER]), false, 'a run that was put away was said to have ended on the screen')
      /* Back on the screen and gone: known at once, before anything else is logged. */
      assert.equal(await launch('active', [tap, 'background', 'active']), true, 'a run that ended in front of somebody was not noticed')
      /* Flicked away from the app switcher, where an iPhone calls it inactive. */
      assert.equal(await launch('active', [tap, TIMER, 'inactive']), true)
      /* The sign-in page and the demo, where nobody writes "put to sleep". */
      assert.equal(await launch('active', [tap, TIMER, 'background'], { link: false }), false)
      /* The app restarting itself, and lines still coming as it goes. */
      assert.equal(await launch('active', [tap, 'restart', ['ble', 'let go'], TIMER]), false, 'a run put away off the sign-in page was said to have ended on the screen')
      /* A crash its own line has said already. */
      assert.equal(await launch('active', [tap, TIMER, ['crash', 'x is not a function', 'fatal']]), false, 'the app restarting itself was called the phone closing it')
      /* And an error the app lived through, which says nothing of how it ended later. */
      assert.equal(await launch('active', [['crash', 'x is not a function', 'unhandled promise'], tap, TIMER]), false, 'a crash was counted twice')
      /* Woken by the watch, with nobody looking at it. */
      assert.equal(await launch('background', [['watch', 'hello'], TIMER]), true)
      assert.equal(await launch('active', [tap, TIMER]), false, 'a run nobody saw was said to have ended on the screen')
      /* A run kept by a version that never said. */
      disk['fractal.log.lastrun'] = JSON.stringify({ runs: [{ at: 1, lines: ['[tap] press AMP On'] }] })
      assert.equal(await launch('active', []), false, 'a run an older version kept was guessed at')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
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
    for (const [f, call] of [['problemNotes', 'problemOf(entry, namesNow(), asleep || nobodyThere())'], ['autoLog', 'problemOf(entry, [], asleep || nobodyThere())']]) {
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
