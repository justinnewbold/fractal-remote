import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

import { ADMINS } from '../shared/admin.mjs'

/**
 * WHAT GETS USED (31 December 2026): the question that covers all of it, what
 * is counted, and that nothing else can go with it. mobile/src/lib/
 * feature-use-rules.js is run whole, against a pretend storage, clock and
 * database; the phone's own side is read.
 */
const root = new URL('../', import.meta.url)
const read = (f) => readFileSync(new URL(f, root), 'utf8')
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, '$1')
const RULES = '../mobile/src/lib/feature-use-rules.js'
const GEAR = '../mobile/src/lib/gear-share-rules.js'
const SQL = 'supabase/migrations/20261231_feature_use.sql'

const memory = (start = {}) => {
  const kept = { ...start }
  return { kept, getItem: async (k) => (k in kept ? kept[k] : null), setItem: async (k, v) => void (kept[k] = v) }
}
/* A clock the test turns, a database that keeps what it is given, and dice that never repeat. */
async function bench({ kept = memory(), refuse = () => null } = {}) {
  const r = await import(RULES)
  let t = Date.parse('2026-12-31T18:00:00Z')
  let n = 0
  const rows = []
  const tally = r.createUseTally({
    storage: kept,
    insert: async (row) => {
      const error = refuse(rows.length)
      if (!error) rows.push(row)
      return { error }
    },
    now: () => t,
    random: () => ((n += 1) * 0.61803398875) % 1
  })
  return { r, tally, rows, kept, wait: (ms) => (t += ms), at: () => t }
}
const MIN = 60 * 1000

/*
 * THE SERVER'S FUNCTION, RUN: gear-reports as it is, with Deno stood in for
 * and a project that holds 2,345 notes in each table and hands over a
 * thousand at most, as his does.
 */
let runs = 0
async function gearFn({ token, body }) {
  const was = { fetch: globalThis.fetch, Deno: globalThis.Deno, error: console.error }
  const answer = (status, value) => new Response(JSON.stringify(value), { status })
  const asked = []
  let handler = null
  globalThis.Deno = { serve: (h) => (handler = h), env: { get: (n) => ({ SUPABASE_URL: 'https://project.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service' })[n] } }
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(String(url))
    if (u.pathname === '/auth/v1/user') {
      const who = { 'Bearer his': ADMINS[0], 'Bearer somebody': '11111111-2222-4333-8444-555555555555' }[init.headers.Authorization]
      return who ? answer(200, { id: who }) : answer(401, {})
    }
    if (u.pathname === '/rest/v1/rpc/sweep_gear_reports') return answer(200, 0)
    assert.equal(init.headers.Authorization, 'Bearer service')
    asked.push(u.pathname + u.search)
    const [at, most] = [Number(u.searchParams.get('offset')), Math.min(1000, Number(u.searchParams.get('limit')))]
    return answer(200, Array.from({ length: Math.max(0, Math.min(most, 2345 - at)) }, (_, i) => ({ n: at + i })))
  }
  console.error = () => {}
  try {
    await import(`${new URL('supabase/functions/gear-reports/index.ts', root).href}?use=${++runs}`)
    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    const res = await handler(new Request('https://functions.test/gear-reports', { method: 'POST', headers, body: JSON.stringify(body) }))
    return { status: res.status, said: await res.json(), asked }
  } finally {
    Object.assign(globalThis, { fetch: was.fetch, Deno: was.Deno })
    console.error = was.error
  }
}
const facts = { plan: 'full', via: 'bluetooth', unit: 'FM9', phone_os: 'ios', phone_os_version: '27.4', phone_model: 'iPhone', app_version: '3.0.95', choices: { layout: 'top', theme: 'dark', next: 'setlist', setlists: '2-5' } }

/* Every source file of the phone app, comments out. */
function phoneSources() {
  const out = []
  const walk = (dir) => {
    for (const e of readdirSync(new URL(dir, root), { withFileTypes: true })) {
      if (e.isDirectory()) walk(`${dir}${e.name}/`)
      else if (/\.js$/.test(e.name)) out.push([`${dir}${e.name}`, bare(readFileSync(new URL(`${dir}${e.name}`, root), 'utf8'))])
    }
  }
  walk('mobile/src/')
  out.push(['mobile/App.js', bare(read('mobile/App.js'))])
  return out
}

export function run(test) {
  test('what gets used: one question covers all of it, short, and says what goes, what never does and that it can go with the account', async () => {
    const g = await import(GEAR)
    const [what, never, change] = g.shareAllWords()
    for (const want of ['how you use the app', 'your gear', 'the screens and buttons you use and for how long', 'the settings you pick', 'what goes wrong', 'the app’s log', 'It can go with your account']) {
      assert.ok(what.includes(want), `the question does not say: ${want}`)
    }
    for (const want of ['password', 'any sound', 'where you are', 'Never sold']) assert.ok(never.includes(want), `the question does not say: ${want}`)
    assert.match(change, /^Off unless you tap Yes, share\. Change it any time in Settings → Troubleshooting\.$/)
    /* As short as the one before it, which had to fit a phone with both buttons (Justin, 6 November 2026). */
    assert.ok([what, never, change].join(' ').length <= 360, 'the question has grown long')
    for (const want of ['how you use the app', 'its log when something goes wrong', 'nothing new is sent']) assert.ok(g.SHARE_AGAIN_ALL.includes(want), `asked again, it does not say: ${want}`)
    for (const text of [what, never, change, g.SHARE_AGAIN_ALL, g.SHARE_ROW_ALL, g.shareRowAllLine(true), g.shareRowAllLine(false)]) {
      assert.ok(!/anything|everything we|beta|official|endorsed|Fractal Audio/i.test(text), `the words promise or claim too much: ${text}`)
    }
    /* On, the row says that only the log carries the account, which is what the code does. */
    assert.match(g.shareRowAllLine(true), /Those don’t say who you are\. When something goes wrong, the app’s log is sent too, with your account/)
  })

  test('what gets used: a Yes to the older words is no Yes to being counted, and the wide question is owed once where it is offered', async () => {
    const g = await import(GEAR)
    const older = { 'fractal.gearShare.v2': 'yes', 'fractal.gearShare.captures': 'yes', 'fractal.gearShare.problems': 'yes', 'fractal.gearShare.logs': 'yes' }
    const of = (start) => {
      const m = memory(start)
      return { m, s: g.createGearSharer({ storage: m, insert: async () => ({}) }) }
    }
    const a = of(older)
    assert.equal(await a.s.owed(), false, 'somebody not offered the wide question is asked again')
    assert.equal(await a.s.owed(true), 'again')
    assert.equal(await a.s.useOn(), false, 'a Yes to the older words switches the counting on')
    await a.s.setAnswer(true, true)
    assert.deepEqual([await a.s.owed(true), await a.s.useOn(), a.m.kept['fractal.gearShare.use']], [false, true, 'yes'])
    /* The next launch reads it back. */
    assert.equal(await of(a.m.kept).s.useOn(), true)
    /* A Yes tapped under the older words says nothing of it, and a No is a No to all of it. */
    const b = of({})
    await b.s.setAnswer(true)
    assert.deepEqual([await b.s.useOn(), await b.s.owed(), await b.s.owed(true)], [false, false, 'again'])
    const c = of(a.m.kept)
    await c.s.setAnswer(false, true)
    assert.deepEqual([await c.s.useOn(), await c.s.owed(true), await of(c.m.kept).s.useOn()], [false, false, false])
    /* A No given before is never asked again. */
    assert.equal(await of({ 'fractal.gearShare.v2': 'no' }).s.owed(true), false)
    assert.equal(await of({}).s.owed(true), 'first')
  })

  test('what gets used: a tap is counted as its kind from the list, and a name somebody chose has no way in', async () => {
    const r = await import(RULES)
    assert.equal(r.useOf('scene'), 'scene')
    assert.equal(r.useOf('press Next'), 'next')
    assert.equal(r.useOf('press Next: Crazy Train'), 'next')
    assert.equal(r.useOf('press Setlists Friday at Kilby'), 'setlists-button')
    assert.equal(r.useOf('press the unit (Live, FM9, over Bluetooth)'), 'unit-name')
    assert.equal(r.useOf('press C'), 'channel')
    assert.equal(r.useOf('page layout'), 'page:layout')
    for (const s of ['press Crazy Train', 'press Aimee’s song', 'hold Clean 1', 'page customers', 'page health', 'page Crazy Train', 'constructor', 'page constructor', 'press', '', null, undefined, 7]) {
      assert.equal(r.useOf(s), null, `${s} is counted`)
    }
    /* No two kinds share a key or a line, and each is in a group the page draws. */
    assert.equal(new Set(r.USES.map((u) => u.key)).size, r.USES.length)
    const lines = r.USES.flatMap((u) => u.lines || [])
    assert.equal(new Set(lines).size, lines.length)
    for (const u of r.USES) assert.ok(r.GROUPS[u.group], `${u.key} is in no group`)
  })

  test('what gets used: every kind is said by something in the app, by its own mark or by words a button really has', async () => {
    const r = await import(RULES)
    const files = phoneSources().filter(([f]) => !/feature-use-rules/.test(f))
    const all = files.map(([, s]) => s).join('\n')
    const marks = new Set([...all.matchAll(/\buse="([a-z0-9-]+)"/g), ...all.matchAll(/countUse\('([a-z0-9-]+)'\)/g)].map((m) => m[1]))
    marks.add('previous').add('next')
    for (const m of marks) assert.equal(r.useOf(m), m, `"${m}" is marked in the app and not on the list`)
    /* The words on a button: a plain label, one kept in a constant, or one of two in a condition. */
    const says = (w) => {
      const q = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      return new RegExp(`(label|caption)="${q}"|[?:=(] '${q}'|\\b[A-Z][A-Z0-9_]* = '${q}'|label: '${q}'`).test(all)
    }
    for (const u of r.USES) {
      if (!u.lines && !u.starts) {
        assert.ok(marks.has(u.key) || (u.key.endsWith('-hold') && marks.has(u.key.slice(0, -5))), `nothing in the app says "${u.key}"`)
        continue
      }
      for (const line of u.lines || []) {
        const w = line.replace(/^(press|hold) /, '')
        const letter = /^[A-D]$/.test(w)
        const heading = line.endsWith('from Play’s Chain heading')
        assert.ok(letter || heading || says(w) || all.includes(`fire('${line}'`), `no button says "${w}"`)
      }
    }
    assert.match(all, /press \$\{MORE_ROWS\.chain\.label\}, from Play’s Chain heading/)
    assert.match(all, /fire\(`press the unit \(/)
    assert.match(all, /label=\{`Next: \$\{ahead\.shown\}`\}/)
    /* The two buttons every screen is made of hand their mark on, and a hold is its own kind. */
    for (const f of ['Press', 'Tile']) {
      const s = read(`mobile/src/components/${f}.js`)
      assert.match(s, /fire\(`press [^\n]*, onPress, use\)/, `${f} does not hand its mark on`)
      assert.match(s, /fire\(`hold [^\n]*, onLongPress, use \? `\$\{use\}-hold` : undefined\)/, `${f}’s hold is counted as a press`)
    }
    assert.match(bare(read('mobile/src/lib/tapped.js')), /const done = logTap\(what\)\n {2}countUse\(use \|\| what\)/)
    /* "Off" is a pedal in Edit, and also the metronome's sound: that one says which it is. */
    assert.match(bare(read('mobile/src/components/MetronomeSwitch.js')), /label=\{c\.label\}[^]*?use="metronome"\n\s*\/>/)
  })

  test('what gets used: Settings’ own pages are all on the list but the Developer’s, and each opens', async () => {
    const r = await import(RULES)
    const s = bare(read('mobile/src/screens/Settings.js'))
    const pages = new Set([...s.matchAll(/setPage\('([a-z0-9A-Z]+)'\)/g)].map((m) => m[1]))
    const his = ['customers', 'health', 'messages', 'testing']
    assert.deepEqual([...pages].filter((p) => !his.includes(p)).sort(), Object.keys(r.PAGES).sort(), 'a page of Settings came or went without the list')
    for (const p of his) assert.equal(r.useOf(`page ${p}`), null, `his own ${p} page is counted`)
    assert.match(s, /useEffect\(\(\) => \{\n {4}if \(page\) countUse\(`page \$\{page\}`\)\n {2}\}, \[page\]\)/)
  })

  test('what gets used: a note carries its own fields, each a word from a list or a number in range, and fits the table', async () => {
    const r = await import(RULES)
    const row = r.useRow({
      id: 'x',
      tag: 'abcdefabcdef',
      facts: { ...facts, plan: 'friend', via: 'pigeon', unit: ` ${'F'.repeat(60)}\n`, email: 'somebody@example.com', preset: 'Crazy Train', choices: { layout: 'My layout', theme: 'dark', starred: '1234', note: 'Crazy Train' } },
      open: { runs: 2.4, ms: 90 * 24 * 60 * MIN, preset: 'Crazy Train', screens: { play: [3, 61500], 'Crazy Train': [1, 1000], edit: [-1, NaN] }, uses: { scene: 12, next: 1e9, 'Crazy Train': 4, 'page:layout': 1, 'page:customers': 9 } }
    })
    assert.ok(!/Crazy|somebody|friend|pigeon|1234|My layout|customers/.test(JSON.stringify(row)), JSON.stringify(row))
    assert.deepEqual(row.screens, { play: [3, 62] })
    assert.deepEqual(row.uses, { scene: 12, next: 9999, 'page:layout': 1 })
    assert.deepEqual(row.choices, { theme: 'dark' })
    assert.deepEqual([row.plan, row.via, row.secs, row.runs, row.unit.length], [null, null, 86400, 2, 40])
    const sql = read(SQL)
    const table = sql.slice(sql.indexOf('create table if not exists public.feature_use'), sql.indexOf('create index'))
    const cols = [...table.matchAll(/^ {2}([a-z_]+) (?:uuid|date|text|integer|jsonb)/gm)].map((m) => m[1])
    assert.deepEqual(cols.filter((c) => c !== 'day').sort(), Object.keys(row).sort(), 'the note and the table do not have the same fields')
    const granted = sql.match(/grant insert \(([^)]+)\)/)[1].split(',').map((c) => c.trim())
    assert.deepEqual(granted.sort(), Object.keys(row).sort(), 'the phone may not write every field it sends, or may write one it does not')
    for (const [k, most] of Object.entries(r.USE_LIMITS)) assert.ok(table.includes(`${k} text check (length(${k}) <= ${most})`), `the table and the phone disagree about ${k}`)
    assert.ok(table.includes(`check (plan in (${r.PLANS.map((p) => `'${p}'`).join(', ')}))`))
    assert.ok(table.includes(`check (via in (${r.VIAS.map((p) => `'${p}'`).join(', ')}))`))
    assert.ok(table.includes(`secs between 0 and ${r.SECS_MOST}`) && table.includes(`runs between 0 and ${r.TAPS_MOST}`))
    /* The fullest note there can be is still taken. */
    const full = r.useRow({
      id: 'x',
      tag: 'abcdefabcdef',
      facts: { choices: Object.fromEntries(r.CHOICES.map((c) => [c.key, Object.keys(c.says).sort((x, y) => y.length - x.length)[0]])) },
      open: { ms: 1e12, screens: Object.fromEntries(r.AREAS.map((a) => [a.key, [9e9, 9e12]])), uses: Object.fromEntries([...r.USES.map((u) => u.key), ...Object.keys(r.PAGES).map((p) => `page:${p}`)].map((k) => [k, 9e9])) }
    })
    for (const [k, most] of [['screens', 2000], ['uses', 3000], ['choices', 1000]]) {
      assert.ok(table.includes(`length(${k}::text) <= ${most}`), `the table’s own limit on ${k} moved`)
      /* The database writes a space after every colon and comma. */
      assert.ok(JSON.stringify(full[k]).replace(/[:,]/g, '$& ').length <= most, `the fullest ${k} would be refused`)
    }
  })

  test('what gets used: nobody can read, change or tell whose a note is, and it goes after a year', () => {
    const sql = read(SQL).replace(/--.*$/gm, '')
    assert.match(sql, /alter table public\.feature_use enable row level security/)
    assert.match(sql, /revoke all on table public\.feature_use from public, anon, authenticated/)
    assert.ok(!/for select|for update|for delete|for all|grant select|grant update|grant delete/i.test(sql), 'somebody can read, change or delete a note through the API')
    assert.ok(!/user_id|account_id|auth\.users|email|device_id|timestamptz/i.test(sql.slice(0, sql.indexOf('comment on table'))), 'the table has a column that could say whose note it was, or when it came')
    const sweep = (f) => read(f).slice(read(f).indexOf('create or replace function public.sweep_gear_reports()'))
    assert.match(sweep(SQL), /delete from public\.feature_use where day < \(now\(\) at time zone 'utc'\)::date - 365/)
    /* The sweep keeps doing all it did. */
    for (const line of sweep('supabase/migrations/20261228_auto_logs.sql').match(/delete from public\.[^;]+;/g)) assert.ok(sweep(SQL).includes(line), `the sweep lost: ${line}`)
    /* The phone sends it signed out, through the gear notes' client, and never beside the account. */
    const glue = bare(read('mobile/src/lib/featureUse.js'))
    assert.match(glue, /insert: async \(row\) => \(await shareDb\(\)\)\.from\('feature_use'\)\.insert\(row\)/)
    assert.ok(!/supabaseClient|getSession|sessionAccount|currentAccount|haveSession|noteLog/.test(glue), 'the note is sent alongside the account')
    assert.ok(!/preset\b.*name|sceneNames|deviceName/.test(glue), 'a name can reach a note')
  })

  test('what gets used, run: time goes to the screens in front, stands still in a pocket, and a note waits for a minute of it', async () => {
    const b = await bench()
    b.tally.show(['play'])
    await b.tally.load()
    b.tally.used('scene')
    b.wait(30 * 1000)
    assert.equal(await b.tally.send(facts), false, 'half a minute is a note')
    b.wait(60 * 1000)
    /* Edit beside Play: both are in front. */
    b.tally.show(['play', 'edit'])
    b.wait(2 * MIN)
    b.tally.used('knob')
    b.tally.used('press Crazy Train')
    /* In a pocket, then back. */
    b.tally.awake(false)
    b.wait(3 * 60 * MIN)
    b.tally.awake(true)
    b.wait(MIN)
    assert.equal(await b.tally.send(facts), true)
    assert.equal(b.rows.length, 1)
    const [row] = b.rows
    assert.deepEqual(row.screens, { play: [1, 270], edit: [1, 180] })
    assert.deepEqual([row.secs, row.runs, row.uses], [270, 1, { scene: 1, knob: 1 }])
    assert.deepEqual([row.plan, row.via, row.unit, row.choices], ['full', 'bluetooth', 'FM9', facts.choices])
    assert.match(row.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/)
    assert.match(row.tag, /^[0-9a-f]{12}$/)
    /* Counted once: the next note starts from nought, under the same tag. */
    b.wait(5 * MIN)
    assert.equal(await b.tally.send(facts), true)
    assert.deepEqual([b.rows[1].screens, b.rows[1].uses, b.rows[1].runs, b.rows[1].tag === row.tag], [{ play: [0, 300], edit: [0, 300] }, {}, 0, true])
    /* A phone left on its stand overnight is not a night on Play; nor does a clock put back count backwards. */
    b.tally.show(['play'])
    b.wait(14 * 60 * MIN)
    await b.tally.send(facts)
    assert.equal(b.rows[2].secs, 4 * 60 * 60)
    b.wait(-60 * MIN)
    b.tally.show(['play'])
    b.wait(2 * MIN)
    await b.tally.send(facts)
    assert.equal(b.rows[3].secs, 120)
  })

  test('what gets used, run: a run that is cut off is in the next note, a refused note goes again whole, and a No forgets the tag', async () => {
    const kept = memory()
    const one = await bench({ kept })
    one.tally.show(['play'])
    await one.tally.load()
    one.tally.used('next')
    one.wait(3 * MIN)
    await one.tally.keep()
    /* The system ends the app; the next run finds it. */
    let no = { code: '500' }
    const two = await bench({ kept, refuse: () => no })
    await two.tally.load()
    two.tally.show(['setlists'])
    two.wait(MIN)
    assert.equal(await two.tally.send(facts), false)
    assert.equal(two.rows.length, 0)
    no = null
    two.wait(MIN)
    assert.equal(await two.tally.send(facts), false, 'a refused note is tried again at once')
    two.wait(5 * MIN)
    assert.equal(await two.tally.send(facts), true)
    assert.equal(two.rows.length, 2, 'the note that was refused, then what came since')
    assert.deepEqual([two.rows[0].uses, two.rows[0].runs, two.rows[0].screens], [{ next: 1 }, 2, { play: [1, 180], setlists: [1, 60] }])
    /* A note that landed and whose answer was lost is refused by its id, and that is it gone. */
    const three = await bench({ refuse: () => ({ code: '23505' }) })
    await three.tally.load()
    three.tally.show(['play'])
    three.wait(2 * MIN)
    assert.equal(await three.tally.send(facts), true)
    /* Sharing turned off, then on again another day: nothing says it is the same device. */
    const tag = two.rows[0].tag
    await two.tally.clear()
    assert.equal(JSON.parse(kept.kept['fractal.use.v1']).tag, null)
    await two.tally.load()
    two.tally.show(['play'])
    two.wait(2 * MIN)
    await two.tally.send(facts)
    assert.notEqual(two.rows.at(-1).tag, tag, 'the tag outlives a No')
  })

  test('what gets used: which screens are in front, one or two sides, the tuner over them, and the wait for a unit', async () => {
    const { areasUp, AREAS } = await import(RULES)
    assert.deepEqual(areasUp({ screen: 'stage' }), ['play'])
    assert.deepEqual(areasUp({ screen: 'setlists' }), ['setlists'])
    assert.deepEqual(areasUp({ screen: 'edit', beside: true, tool: 'edit' }), ['play', 'edit'])
    assert.deepEqual(areasUp({ screen: 'edit', beside: true, tool: 'edit', third: 'presets' }), ['play', 'edit', 'presets'])
    assert.deepEqual(areasUp({ screen: 'edit', full: true, tool: 'edit' }), ['edit'], 'Play kept out of sight is counted')
    assert.deepEqual(areasUp({ screen: 'stage', tuner: true }), ['tuner'], 'Play under the big tuner is counted')
    assert.deepEqual(areasUp({ screen: 'tuner', beside: true, tool: 'tuner' }), ['play', 'tuner'])
    assert.deepEqual(areasUp({ screen: 'stage', waiting: true }), ['waiting'])
    assert.deepEqual(areasUp({ screen: 'somewhere new' }), [])
    /* Every screen App can be on is one of them. */
    const app = bare(read('mobile/App.js'))
    const known = AREAS.flatMap((a) => a.screens)
    for (const m of app.matchAll(/setScreen\('([a-z]+)'\)|screen === '([a-z]+)'/g)) assert.ok(known.includes(m[1] || m[2]), `App’s "${m[1] || m[2]}" screen is counted nowhere`)
    /* None while the walkthrough, the sign-in, the purchase page or a question stands in front of the app. */
    assert.match(app, /const inFront = turnsInApp\s*\? areasUp\(\{ screen, beside: playBeside, full: playHidden, tool: sideTool, third: thirdUp \? third : null, tuner: tunerHere && !tunerBeside, waiting: settling && screen === 'stage' \}\)\.join\(' '\)\s*: ''/)
    assert.match(app, /useEffect\(\(\) => showing\(inFront \? inFront\.split\(' '\) : \[\]\), \[inFront\]\)/)
  })

  test('what gets used: counted only after a Yes to words that name it, on an account they are shown to, and never in the demo', async () => {
    const { USE_NOTES_FOR_EVERYONE } = await import('../mobile/src/lib/features.js')
    const share = bare(read('mobile/src/lib/gearShare.js'))
    assert.match(share, /const useOffered = \(\) => USE_NOTES_FOR_EVERYONE \|\| bluetoothAdmin\(\)/)
    assert.match(share, /answer = await sharer\.setAnswer\(yes, useOffered\(\)\)/, 'a Yes is kept as a Yes to words that were not shown')
    assert.match(share, /export const sharingUse = async \(\) => useOffered\(\) && \(await sharer\.useOn\(\)\)/)
    const glue = bare(read('mobile/src/lib/featureUse.js'))
    assert.match(glue, /onCountUse\(\(what\) => \{\n {4}if \(on && !inDemo\(\)\) tally\.used\(what\)/)
    assert.match(glue, /const show = \(\) => tally\.show\(on && !inDemo\(\) \? front : \[\]\)/)
    assert.match(glue, /const send = async \(\) => \{\n {2}try \{\n {4}if \(on && !inDemo\(\)\) await tally\.send\(useFacts\(\)\)\n {2}\} catch \{/)
    assert.match(glue, /const yes = await sharingUse\(\)/)
    /* The card and Settings show the words the answer is kept for. */
    const app = bare(read('mobile/App.js'))
    assert.match(app, /const shareCoversUse = useUseOffered\(\)\n {2}useEffect\(\(\) => \{\n {4}if \(shareCoversUse\) shareQuestionDue\(\)\.then\(setShareDue\)\n {2}\}, \[shareCoversUse\]\)/)
    assert.match(app, /all=\{shareCoversUse\}/)
    assert.match(read('mobile/src/components/GearShareSwitch.js'), /const all = useUseOffered\(\)/)
    /* Open to customers, the privacy page says it (it says so already) and What's new tells them. */
    const page = read('public/privacy.html').replace(/<[^>]+>/g, ' ').replace(/&rsquo;/g, '’').replace(/\s+/g, ' ')
    for (const want of ['which of the app’s screens you open, how many times and for how long', 'which kinds of button you press', 'never the name of a preset, a scene, a song or a setlist', 'whether you have the full version or a free trial', 'deleted after a year', 'random tag the app makes up on your device for this alone', 'today only the log does', 'unless you say yes to sharing how you use the app']) {
      assert.ok(page.includes(want), `the privacy page does not say: ${want}`)
    }
    if (USE_NOTES_FOR_EVERYONE) assert.match(read('shared/whats-new.json'), /how you use the app/i, 'it is open to customers and What’s new says nothing of it')
  })

  test('what gets used: his page adds the notes up by people, lists what nobody uses, and leaves his own devices out', async () => {
    const r = await import(RULES)
    const now = Date.parse('2026-12-31T20:00:00Z')
    const row = (tag, day, more) => ({ tag, day, plan: 'full', via: 'computer', unit: 'FM3', secs: 600, screens: {}, uses: {}, choices: {}, phone_model: 'iPhone', ...more })
    const rows = [
      row('aaaaaaaaaaaa', '2026-12-31', { screens: { play: [2, 1200], edit: [1, 240] }, uses: { scene: 40, 'edit-button': 1 }, choices: { layout: 'rig' } }),
      row('aaaaaaaaaaaa', '2026-12-31', { screens: { play: [1, 600] }, uses: { scene: 20 }, choices: { layout: 'top' } }),
      row('aaaaaaaaaaaa', '2026-12-30', { screens: { play: [1, 600] }, uses: { scene: 20 }, choices: { layout: 'rig' } }),
      row('bbbbbbbbbbbb', '2026-12-29', { plan: 'trial', screens: { play: [1, 1800] }, uses: { scene: 6 } }),
      row('cccccccccccc', '2026-12-31', { plan: 'owner', screens: { setlists: [9, 9000] }, uses: { song: 99 } }),
      row('dddddddddddd', '2026-11-01', { screens: { setlists: [1, 60] } })
    ]
    const at = (sections, title, label) => sections.find((s) => s.title === title)?.rows.find((x) => x.label === label)?.value
    const month = r.usedSections(rows, { days: 30, now })
    assert.equal(at(month, 'The last 30 days', 'Phones and tablets'), '2')
    assert.equal(at(month, 'The last 30 days', 'They have'), 'Full version: 1\nOn a trial: 1')
    /* Twenty minutes and ten more on one day, ten on the other: twenty on a day they open it; thirty for the second person. The middle is 25. */
    assert.equal(at(month, 'Screens', 'Play'), '2 of 2 · 25 min on a day they open it')
    assert.equal(at(month, 'Screens', 'Edit'), '1 of 2 · 4 min on a day they open it')
    assert.equal(at(month, 'Screens', 'Setlists'), 'Nobody yet')
    assert.equal(at(month, 'Buttons on Play', 'Scenes'), '2 of 2 · about 23 times a day')
    assert.equal(at(month, 'Buttons on Play', 'Setlists'), 'Nobody yet')
    /* The newest note of the day is what somebody has set now. */
    assert.equal(at(month, 'What they picked', 'Layout on Play'), 'Presets on top: 1')
    assert.deepEqual(month.find((s) => s.title === 'Screens').rows.slice(0, 2).map((x) => x.label), ['Play', 'Edit'], 'the most used is not first')
    /* Every button on the list has its row, used or not. */
    assert.equal(month.find((s) => s.title === 'Buttons on Play').rows.length, r.USES.filter((u) => u.group === 'play').length)
    assert.equal(at(r.usedSections(rows, { days: 30, mine: true, now }), 'The last 30 days', 'Phones and tablets'), '3')
    assert.equal(at(r.usedSections(rows, { days: 90, now }), 'Screens', 'Setlists'), '1 of 3 · 1 min on a day they open it')
    assert.equal(at(r.usedSections(rows, { days: 7, now }), 'The last 7 days', 'Phones and tablets'), '2')
    for (const none of [[], null, undefined, [{}]]) assert.equal(r.usedSections(none, { now })[0].rows[0].value, 'Nothing has come in yet.')
  })

  test('what gets used: his page is on the Customers page for his account alone, and the server checks before it reads', async () => {
    const settings = bare(read('mobile/src/screens/Settings.js'))
    assert.match(settings, /\{ key: 'used', label: 'What gets used' \}/)
    const page = settings.slice(settings.indexOf("{page === 'customers' && isAdmin(account?.id) ? ("), settings.indexOf("{page === 'health' && isAdmin(account?.id) ? ("))
    assert.match(page, /\{devTab\.customers === 'used' \? <WhatGetsUsedTool \/> : null\}/)
    assert.match(bare(read('mobile/src/components/WhatGetsUsedTool.js')), /gearAction\(\{ [^}]*action: 'use' \}\)/)
    const fn = bare(read('supabase/functions/gear-reports/index.ts'))
    assert.ok(fn.indexOf('!ADMINS.includes(me.id)') < fn.indexOf("action === 'use'"), 'the notes are read before the caller is checked')
    assert.match(fn, /rows\('feature_use', `day=gte\.\$\{from\}&\$\{USE\}`\)/)
    /* As far back as the page's longest look, and every field it adds up. */
    const r = await import(RULES)
    assert.equal(Number(fn.match(/const USE_DAYS = (\d+)/)[1]), Math.max(...r.USE_SPANS.map((s) => s.days)))
    const asked = fn.match(/const USE = 'select=([^&]+)&/)[1].split(',')
    for (const f of ['day', 'tag', 'plan', 'via', 'unit', 'secs', 'screens', 'uses', 'choices', 'phone_model']) assert.ok(asked.includes(f), `the page is not given ${f}`)
  })

  test('what gets used: the server, run: every note comes back though the project gives a thousand at a time, and nobody else gets one', async () => {
    const his = await gearFn({ token: 'his', body: { action: 'use' } })
    assert.equal(his.status, 200)
    assert.equal(his.said.use.length, 2345)
    assert.equal(new Set(his.said.use.map((r) => r.n)).size, 2345, 'a note came twice, and one not at all')
    assert.ok(his.asked.every((u) => u.startsWith('/rest/v1/feature_use?day=gte.')), 'another table is read for it')
    assert.equal(his.asked[0].match(/day=gte\.(\d{4}-\d\d-\d\d)&/)[1], new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10))
    /* The gear notes the same way, and an older app that names no action still gets them. */
    for (const body of [{ action: 'list' }, {}]) {
      const gear = await gearFn({ token: 'his', body })
      assert.equal(gear.said.reports.length, 2345)
      assert.ok(gear.asked.every((u) => u.startsWith('/rest/v1/gear_reports?select=')))
    }
    for (const token of ['somebody', null]) {
      const no = await gearFn({ token, body: { action: 'use' } })
      assert.deepEqual([no.status, no.said.ok, no.asked], [403, false, []], 'somebody else is answered, or a note is read before that is known')
    }
    assert.equal((await gearFn({ token: 'his', body: { action: 'delete' } })).status, 400)
  })
}
