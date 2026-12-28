/*
 * THE APP'S LOG, SENT BY ITSELF WHEN SOMETHING WENT WRONG (lib/auto-log-rules,
 * lib/autoLog, 27 December 2026): only after a Yes to words that say so, only
 * when something did go wrong, and never often.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const RULES = '../mobile/src/lib/auto-log-rules.js'
const plain = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '')

export function run(test) {
  test('auto log: a couple of minutes after a problem or as the app leaves, once an hour, six a day, never for nothing', async () => {
    const { AFTER_MS, APART_MS, AUTO_LOG_KEY, A_DAY, TRY_AGAIN_MS, createAutoLog } = await import(RULES)
    let t = Date.parse('2026-12-28T08:00:00Z')
    const kept = {}
    const storage = { getItem: async (k) => kept[k] ?? null, setItem: async (k, v) => void (kept[k] = v) }
    const sent = []
    let answer = true
    const make = () => createAutoLog({ storage, now: () => t, send: async (kinds) => (sent.push(kinds), answer) })
    const a = make()
    await a.load()
    assert.equal(await a.look({ leaving: true }), false, 'a log goes when nothing went wrong')
    await a.add('no-answer')
    await a.add('no-answer')
    assert.equal(await a.look(), false, 'it does not wait for what comes after')
    t += AFTER_MS
    assert.equal(await a.look(), true)
    assert.deepEqual(sent, [{ 'no-answer': 2 }])
    assert.equal(await a.look({ leaving: true }), false, 'the same trouble is sent twice')
    /* Within the hour: owed, not sent. */
    await a.add('crash')
    assert.equal(await a.look({ leaving: true }), false)
    /* The app closed: the next run sends what the last one owed. */
    t += APART_MS
    const b = make()
    await b.load()
    assert.equal(await b.look(), true)
    assert.deepEqual(sent[1], { crash: 1 })
    /* No answer: kept whole, with what came meanwhile, and not tried again at once. */
    t += APART_MS
    answer = null
    await b.add('save-failed')
    assert.equal(await b.look({ leaving: true }), false)
    await b.add('save-failed')
    assert.equal(await b.look({ leaving: true }), false)
    assert.equal(sent.length, 3)
    assert.deepEqual(JSON.parse(kept[AUTO_LOG_KEY]).kinds, { 'save-failed': 2 })
    t += TRY_AGAIN_MS
    /* The server's own no is an answer: not asked again for the same. */
    answer = false
    assert.equal(await b.look({ leaving: true }), false)
    assert.equal(sent.length, 4)
    assert.equal(b.due(true), false)
    answer = true
    let went = 3
    for (let i = 0; i < 12; i++) {
      t += APART_MS
      if (new Date(t).toISOString().slice(0, 10) !== '2026-12-28') break
      await b.add('crash')
      if (await b.look({ leaving: true })) went++
    }
    assert.equal(went, A_DAY, 'more in a day than the page says')
    t = Date.parse('2026-12-29T08:00:00Z')
    assert.equal(b.due(true), true, 'the next day is held by the last one')
    await b.clear()
    assert.equal(b.due(true), false, 'turned off, it is still owed')
  })

  test('auto log: only on a Yes that says the log goes, only signed in, never in the demo', async () => {
    const here = plain(read('mobile/src/lib/autoLog.js'))
    assert.match(here, /const yes = await sharingLogs\(\)/)
    assert.match(here, /if \(!yes\) \{\s*on = false\s*await auto\.clear\(\)/)
    assert.match(here, /if \(!on \|\| !entry \|\| inDemo\(\)\) return/)
    assert.match(here, /if \(on && !inDemo\(\)\) auto\.look/)
    assert.match(read('mobile/src/lib/gearShare.js'), /export const sharingLogs = \(\) => sharer\.logsOn\(\)/)
    assert.match(read('mobile/src/lib/relay.js'), /export async function noteLog\([\s\S]{0,60}\n  try \{\n    if \(!\(await sessionAccount\(\)\)\) return null/)
    assert.match(read('mobile/App.js'), /\n    startAutoLog\(\)\n/)
    /* The line it writes about itself is no problem, or it would send itself for ever. */
    const { problemOf } = await import('../mobile/src/lib/problem-rules.js')
    const own = here.match(/logDebug\('app', '([^']+)'\)/)[1]
    assert.equal(problemOf({ source: 'app', message: own, detail: '' }), null)

    const r = await import('../mobile/src/lib/gear-share-rules.js').catch(() => null)
    const rules = read('mobile/src/lib/gear-share-rules.js')
    assert.match(rules, /if \(!sharing\(await getAnswer\(\)\)\) return false\n    if \(logs === undefined\) logs = answerFrom\(await read\(SHARE_LOGS_KEY\)\)\n    return logs === 'yes'/)
    if (r) assert.equal(r.SHARE_LOGS_KEY, 'fractal.gearShare.logs')
  })

  test('auto log: the table is the account’s, unreadable, small and short-lived, and the page says the same', async () => {
    const { A_DAY } = await import(RULES)
    const sql = read('supabase/migrations/20261228_auto_logs.sql')
    assert.match(sql, /account_id uuid not null references auth\.users \(id\) on delete cascade/)
    assert.match(sql, /revoke all on table public\.auto_logs from public, anon, authenticated/)
    assert.ok(!/create policy/.test(sql), 'somebody can reach a log through the API')
    assert.match(sql, /grant execute on function public\.note_log\(text, jsonb, jsonb\) to authenticated;/)
    assert.match(sql, /revoke all on function public\.note_log\(text, jsonb, jsonb\) from public, anon;/)
    assert.match(sql, /auto_logs where created_at < now\(\) - interval '30 days'/)
    assert.match(sql, /limit 20\)/)
    assert.equal(A_DAY, 6)
    const page = read('public/privacy.html').replace(/<[^>]+>/g, '').replace(/&rsquo;/g, '’').replace(/\s+/g, ' ')
    for (const want of ['it is linked to your account', 'At most once an hour and six times a day', 'It is kept 30 days, at most the last 20 for an account, and deleted with your account', 'sends no log by itself until you answer']) assert.ok(page.includes(want), want)
    assert.ok(!page.includes('It is never the log itself'), 'the page still says the log never goes')
  })
}
