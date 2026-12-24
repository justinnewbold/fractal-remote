/*
 * WHICH UNIT AND ADAPTER A FREE TRIAL IS BEING TRIED WITH, AND WHOSE IT IS,
 * on Justin's Trials page (24 December 2026). Unlike the gear and problem
 * notes this is linked to an account, so what is held here is mostly what
 * must NOT be sent: anything outside a running trial, the demo, a unit that
 * is not the one picked, an owner's name, and more than the three things the
 * privacy page names.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const RULE = '../mobile/src/lib/trial-gear-rule.js'
const SQL = 'supabase/migrations/20261224_trial_gear.sql'
const sqlOf = (p) => read(p).replace(/--[^\n]*/g, ' ').replace(/\s+/g, ' ')

export function run(test) {
  test('trial gear: the unit, how it is connected and the adapter, and only while a trial runs on a real unit that answers', async () => {
    const { trialGearOf } = await import(RULE)
    const bt = { trial: true, via: 'bluetooth', rig: { unit: 'present', deviceName: 'FM9' }, bluetooth: { phase: 'connected', unit: 'FM9', adapter: 'WIDI Master Bluetooth', answeredAs: null } }
    assert.deepEqual(trialGearOf(bt), { unit: 'FM9', via: 'bluetooth', adapter: 'WIDI Master Bluetooth' })
    assert.deepEqual(trialGearOf({ ...bt, via: 'usb', bluetooth: { ...bt.bluetooth, adapter: 'U2MIDI Pro' } }), { unit: 'FM9', via: 'usb', adapter: 'U2MIDI Pro' })
    assert.deepEqual(trialGearOf({ trial: true, via: 'computer', rig: bt.rig, link: { link: 'connected', macName: 'Sam’s Mac' } }), { unit: 'FM9', via: 'computer', adapter: '' }, 'a computer’s name is somebody’s')
    /* An owner's name comes off the adapter's, as in the gear notes. */
    assert.equal(trialGearOf({ ...bt, bluetooth: { ...bt.bluetooth, adapter: 'Sam’s WIDI' } }).adapter, 'WIDI')
    assert.equal(trialGearOf({ ...bt, bluetooth: { ...bt.bluetooth, adapter: null } }).adapter, '')
    const never = {
      'no trial': { ...bt, trial: false },
      'a trial nobody knows of': { ...bt, trial: undefined },
      'the demo': { ...bt, via: 'demo' },
      'a simulated unit': { ...bt, rig: { ...bt.rig, simulated: true } },
      'a unit that is not answering': { ...bt, rig: { ...bt.rig, unit: 'silent' } },
      'an adapter that is not connected': { ...bt, bluetooth: { ...bt.bluetooth, phase: 'waiting' } },
      'another unit than the one picked': { ...bt, bluetooth: { ...bt.bluetooth, answeredAs: 'AM4' } },
      'a computer that is not linked': { trial: true, via: 'computer', rig: bt.rig, link: { link: 'waiting' } },
      'a unit with no name': { trial: true, via: 'computer', rig: { unit: 'present' }, link: { link: 'connected' } },
      nothing: undefined
    }
    for (const [what, facts] of Object.entries(never)) assert.equal(trialGearOf(facts), null, `said with ${what}`)
    for (const facts of [bt, { ...bt, via: 'usb' }]) assert.deepEqual(Object.keys(trialGearOf(facts)), ['unit', 'via', 'adapter'], 'more goes than the privacy page names')
  })

  test('trial gear, on the phone: said once it has held, once a day, for the account signed in, and tried again when the server could not be asked', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'trial-gear-'))
    const put = (name, text) => writeFileSync(join(dir, name), text)
    const at = (f) => pathToFileURL(join(dir, f)).href
    put('package.json', '{"type":"module"}')
    put('trial-gear-rule.js', read('mobile/src/lib/trial-gear-rule.js').replace("'./gear-share-rules.js'", JSON.stringify(new URL('../mobile/src/lib/gear-share-rules.js', import.meta.url).href)).replace('SETTLE_MS = 5 * 1000', 'SETTLE_MS = 20').replace('RETRY_MS = 10 * 60 * 1000', 'RETRY_MS = 40'))
    put('unlock-rule.js', read('mobile/src/lib/unlock-rule.js'))
    put('bench.js', "export const b = { m: {}, on: [], sent: [], answer: true, account: { id: 'a1' }, via: 'bluetooth', cable: false, rig: { unit: 'present', deviceName: 'FM9' }, link: {}, phase: 'connected', saved: { unit: 'fm9', adapter: { id: '1', name: 'WIDI Master' } }, answeredAs: null, bought: { unlocked: false, trialEndsAt: Date.now() + 1e6 }, log: [] }\nexport const change = () => b.on.forEach((f) => f())")
    put('stubs.js', [
      "import { b } from './bench.js'",
      'const on = (f) => void b.on.push(f)',
      'export default { getItem: async (k) => b.m[k] ?? null, setItem: async (k, v) => void (b.m[k] = v) }',
      'export const adapterName = (a) => a.name\nexport const bluetoothFacts = () => ({ answeredAs: b.answeredAs })\nexport const bluetoothPhase = () => b.phase\nexport const bluetoothSettings = () => b.saved\nexport const cableNow = () => b.cable\nexport const subscribeBluetooth = on\nexport const unitName = (k) => ({ fm9: "FM9", fm3: "FM3" })[k]',
      'export const logDebug = (...a) => void b.log.push(a.join(" "))\nexport const linkState = () => b.link\nexport const linkVia = () => b.via\nexport const subscribeLink = on\nexport const purchaseState = () => b.bought\nexport const subscribePurchase = on\nexport const noteTrialGear = async (g) => (b.sent.push(g), b.answer)\nexport const sessionAccount = async () => b.account\nexport const getState = () => b.rig\nexport const subscribeRig = on'
    ].join('\n'))
    put('trialGear.js', read('mobile/src/lib/trialGear.js').replace(/from '(@react-native-async-storage\/async-storage|\.\/(bluetooth|debugLog|link|purchases|relay|rig))'/g, "from './stubs.js'").replace(/from '\.\/(trial-gear-rule|unlock-rule)'/g, "from './$1.js'"))
    const { b, change } = await import(at('bench.js'))
    const { startTrialGear } = await import(at('trialGear.js'))
    const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms))
    startTrialGear()
    startTrialGear()
    assert.equal(b.on.length, 4, 'it does not hear the unit, the link, Bluetooth and the purchase, or listens twice')
    /* Changes that change nothing never start the wait again, or a tuner's readings would hold it off for good. */
    for (let i = 0; i < 4; i++) { change(); await wait(8) }
    await wait()
    assert.deepEqual(b.sent, [{ unit: 'FM9', via: 'bluetooth', adapter: 'WIDI Master' }])
    change(); b.rig = { unit: 'silent' }; change(); b.rig = { unit: 'present', deviceName: 'FM9' }; change(); await wait()
    assert.equal(b.sent.length, 1, 'said twice in a day')
    /* Gone before it has held: never said. */
    b.saved = { unit: 'fm3', adapter: { id: '2', name: 'WIDI Uhost' } }; change(); await wait(5); b.rig = { unit: 'missing' }; change(); await wait()
    assert.equal(b.sent.length, 1, 'gear on its way out was said')
    /* The server could not be asked: again, by itself, until it answers. */
    b.answer = null; b.rig = { unit: 'present', deviceName: 'FM3' }; change(); await wait(90)
    const tries = b.sent.length
    assert.ok(tries >= 3, `asked ${tries - 1} times`)
    b.answer = true; await wait(80)
    const done = b.sent.length
    await wait(80)
    assert.equal(b.sent.length, done, 'it goes on asking once it has been kept')
    /* A no from the server (no trial there) is an answer. */
    b.answer = false; b.cable = true; change(); await wait(120)
    assert.equal(b.sent.length, done + 1)
    assert.equal(b.sent.at(-1).via, 'usb', 'a cable is said to be Bluetooth')
    /* Bought, or the trial over: silence, whatever is plugged in. */
    for (const bought of [{ unlocked: true, trialEndsAt: Date.now() + 1e6 }, { unlocked: false, trialEndsAt: Date.now() - 1 }, { unlocked: false, trialEndsAt: null }]) {
      b.bought = bought; b.saved = { unit: 'fm3', adapter: { id: '3', name: `Another ${JSON.stringify(bought).length}` } }; change(); await wait()
      assert.equal(b.sent.length, done + 1, `sent with ${JSON.stringify(bought)}`)
    }
    /* The trial runs out while the gear is being held: the last look, just before it would go, stops it. */
    b.bought = { unlocked: false, trialEndsAt: Date.now() + 1e6 }; b.saved = { unit: 'fm3', adapter: { id: '4', name: 'The last one' } }; change(); b.bought = { unlocked: false, trialEndsAt: Date.now() - 1 }; await wait()
    assert.equal(b.sent.length, done + 1, 'said after the trial ended')
    /* Nobody signed in: nothing goes. */
    b.bought = { unlocked: false, trialEndsAt: Date.now() + 1e6 }; b.account = null; change(); await wait()
    assert.equal(b.sent.length, done + 1, 'sent with nobody signed in')
    b.via = 'demo'; change()
    assert.match(read('mobile/App.js'), /startReviews\(\)\n[^\n]*\n\s+startTrialGear\(\)\n/, 'the app never starts it')
    assert.match(read('mobile/src/lib/relay.js'), /rpc\('note_trial_gear', \{ unit_name: unit, how: via, adapter_name: adapter \|\| null \}\)\n\s+return error \|\| typeof data !== 'boolean' \? null : data/)
  })

  test('trial gear: the page puts the name and each unit over a trial, and an older server’s rows read as they did', async () => {
    const { trialWho, trialNotes, trialsPageSections } = await import('../shared/admin.mjs')
    const g = (unit, via, adapter = '') => ({ unit, via, adapter })
    assert.equal(trialWho({ name: 'Ann Lee', gear: [g('FM9', 'bluetooth', 'WIDI Master Bluetooth')] }), 'Ann Lee\nFM9 over Bluetooth, WIDI Master\n')
    /* An iPhone's name for an adapter and an Android phone's are one line. */
    assert.equal(trialWho({ gear: [g('FM9', 'bluetooth', 'WIDI Master Bluetooth'), g('FM9', 'bluetooth', 'WIDI Master')] }), 'FM9 over Bluetooth, WIDI Master\n')
    assert.equal(trialWho({ gear: [g('FM3', 'computer'), g('AM4', 'usb', 'AM4'), g('VP4', 'bluetooth')] }), 'FM3 through a computer\nAM4 on a USB cable\nVP4 over Bluetooth\n')
    assert.equal(trialWho({ gear: ['A', 'B', 'C', 'D', 'E'].map((n) => g('FM9', 'bluetooth', n)) }), 'FM9 over Bluetooth, A\nFM9 over Bluetooth, B\nFM9 over Bluetooth, C\nand 2 more\n')
    for (const none of [{}, null, { name: '', gear: [] }, { name: '  ', gear: null }, { gear: [null, {}, { unit: 'FM9', via: 'smoke' }] }]) assert.equal(trialWho(none), '', JSON.stringify(none))
    /* "Connected a unit" is only said where which one is not. */
    assert.equal(trialNotes({ connected: true, gear: [g('FM9', 'computer')] }), '')
    assert.equal(trialNotes({ connected: true, gear: [] }), ' Connected a unit.')
    const now = Date.now()
    const base = { email: 'ann@x.y', platform: 'ios', started_at: new Date(now - 864e5).toISOString(), ends_at: new Date(now + 5 * 864e5).toISOString(), connected: true }
    const row = (t) => trialsPageSections({ ok: true, trials: [t] }, now)[1].rows[0]
    assert.match(row({ ...base, name: 'Ann Lee', gear: [g('FM9', 'bluetooth', 'WIDI Master')] }).value, /^Ann Lee\nFM9 over Bluetooth, WIDI Master\niPhone or iPad, started /)
    assert.equal(row({ ...base, name: 'Ann Lee', gear: [] }).label, 'ann@x.y')
    assert.match(row(base).value, /^iPhone or iPad, started .* Connected a unit\.$/)
  })

  test('trial gear: the database writes only for the caller, only while a trial runs, and shows it to nobody but the server', () => {
    const sql = sqlOf(SQL)
    assert.match(sql, /account_id uuid not null references auth\.users \(id\) on delete cascade/, 'Delete account leaves it behind')
    assert.ok(sql.includes('alter table public.trial_gear enable row level security;'))
    assert.ok(sql.includes('revoke all on table public.trial_gear from public, anon, authenticated;'))
    assert.ok(!/create policy/.test(sql))
    assert.ok(sql.includes('uid uuid := auth.uid();'), 'an account can be named by the caller')
    assert.match(sql, /if not exists \(select 1 from public\.trials t where t\.account_id = uid and t\.ends_at > now\(\)\) or exists \(select 1 from public\.entitlements e where e\.account_id = uid and e\.active\) then return false;/)
    assert.equal((sql.match(/security definer set search_path = ''/g) || []).length, 2)
    assert.ok(sql.includes('revoke all on function public.note_trial_gear(text, text, text) from public, anon;'))
    assert.ok(sql.includes('grant execute on function public.note_trial_gear(text, text, text) to authenticated;'))
    assert.ok(sql.includes('revoke all on function public.owner_trials() from public, anon, authenticated;'))
    assert.ok(!/gear_reports|problem_notes/.test(sql), 'it reaches the notes that name nobody')
    /* owner_trials is the one before it and two fields more, nothing lost. */
    const list = (s) => s.slice(s.indexOf('function public.owner_trials()'), s.indexOf('return answer;'))
    const was = list(sqlOf('supabase/migrations/20261211_trial_follow.sql'))
    const now = list(sql)
    for (const [, field] of was.matchAll(/'(\w+)',/g)) assert.ok(now.includes(`'${field}',`), `owner_trials lost ${field}`)
    assert.ok(now.includes("'name', ") && now.includes("'gear', "))
    assert.ok(!/device_key/.test(now))
  })

  test('trial gear: the privacy page says it, says it is linked, and keeps it apart from the notes that are not', () => {
    const page = read('public/privacy.html').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&rsquo;/g, '’').replace(/\s+/g, ' ')
    const trial = page.slice(page.indexOf('The free trial — only if you start one'), page.indexOf('News about the app — only if you turn it on'))
    assert.match(trial, /While your trial is running and you are signed in, the phone app tells the server which Fractal unit it is connected to, whether that is over Bluetooth, on a USB cable or through a computer, and the name of the Bluetooth adapter or the cable/)
    assert.match(trial, /It is kept with your account/)
    assert.match(trial, /It stops when the trial ends or you get the full version, and what was kept is deleted with your account/)
    assert.match(trial, /never put beside them to find whose they were/)
    assert.match(page, /each trial: the account's email address and name, which unit and Bluetooth adapter or cable it has been tried with/)
    /* The page still promises one date and no more to an account not on a trial. */
    assert.match(page, /that date alone, not the unit, the adapter or anything else about it, sent once by the app\. \(While a free trial is running, the app also says which unit and adapter: see The free trial \.\)/)
  })
}
