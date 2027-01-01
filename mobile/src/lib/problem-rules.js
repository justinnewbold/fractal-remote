/**
 * WHAT WENT WRONG, COUNTED: the rules of the problem notes.
 *
 * "if you can check logs of their usage and logs of different things they've
 * been doing to see if there's any background errors that they might not
 * notice specifically, but would be an issue" (Justin, 22 December 2026).
 *
 * NOT THE LOG. The log stays on the device until somebody presses Send. The
 * app reads its own log lines as they are written, counts the ones that mean
 * something went wrong, and a device whose owner said Yes to "Help make
 * Fractal Remote better?" in words that name problems sends the counts: a
 * kind from KINDS, the app's own words for it with everything that could be
 * somebody's taken out (scrub), and how many times. Once a day it goes even
 * with nothing in it, so "no trouble" can be told from "not heard from".
 *
 * WHOSE IT WAS CANNOT BE TOLD: no account, no install number, a tag made up
 * for one day and thrown away, and a table that keeps the date and never the
 * time (supabase/migrations/20261222_problem_notes.sql).
 *
 * Imports nothing, so test/problem-notes.mjs runs all of it; the phone's
 * side is lib/problemNotes.js.
 */

const has = (re) => (e) => re.test(e.message)
/* A line whose failure is in its detail ("save to slot 5" — "failed — …"). */
const failedIn = (re) => (e) => re.test(e.message) && /^(failed|the unit did not|not put back)/.test(e.detail)

/**
 * The kinds, the first that fits wins. `source` is the log line's own; `is`
 * says whether the line is one; `said` is what is kept of it (none: the kind
 * says it all). test/problem-notes.mjs holds each to a line the app really
 * writes, so a reworded log line fails there rather than going uncounted.
 */
export const KINDS = [
  { kind: 'crash', source: 'crash', is: () => true, said: (e) => crashWords(e) },
  { kind: 'fault-on-screen', source: 'error', is: () => true, said: (e) => e.message },
  { kind: 'save-failed', source: 'write', is: failedIn(/^save to slot /), said: (e) => e.detail },
  { kind: 'tap-not-sent', source: 'write', is: (e) => /^not sent — /.test(e.detail), said: (e) => e.detail },
  { kind: 'write-failed', source: 'write', is: (e) => /^failed — /.test(e.detail), said: (e) => e.detail },
  { kind: 'setting-missed', source: 'set', is: has(/ did not take$/), said: (e) => e.message },
  { kind: 'tap-not-sent', source: 'ble', is: has(/^not sent, (past its deadline|its turn came after its deadline|still waiting for the line at its deadline)/), said: () => 'too late for the line' },
  { kind: 'no-answer', source: 'ble', is: has(/^no answer to /), said: (e) => e.message.replace(/ in \d+ ms.*$/, '') },
  { kind: 'unit-refused', source: 'ble', is: has(/^the unit refused /), said: (e) => e.message },
  { kind: 'unit-went-quiet', source: 'ble', is: has(/ has not answered \d+ questions in a row/) },
  { kind: 'adapter-lost', source: 'ble', is: has(/^the adapter went away/) },
  { kind: 'request-failed', source: 'wire', is: (e) => / failed$/.test(e.message) && !/^unsupported$/i.test(e.detail), said: (e) => `${route(e.message)}: ${e.detail}` },
  { kind: 'tap-not-sent', source: 'wire', is: has(/ not sent(?: again)? — the link could not carry it before its deadline$/), said: () => 'the link could not carry it in time' },
  { kind: 'join-failed', source: 'link', is: has(/^join failed after /), said: (e) => e.detail },
  { kind: 'computer-struggled', source: 'computer', is: has(/: it struggled: /), said: (e) => e.message.replace(/^.*?: it struggled: /, '') },
  { kind: 'connection-broke', source: 'relay', is: has(/^socket closed after an error/), said: (e) => e.detail },
  { kind: 'page-in-the-way', source: 'relay', is: has(/^a web page answered in place of the account service/), said: (e) => e.detail },
  { kind: 'chain-unread', source: 'chain', is: has(/^the chain could not be read/), said: (e) => e.detail },
  { kind: 'chain-change-failed', source: 'chain', is: failedIn(/^(join|move)/), said: (e) => e.detail },
  { kind: 'capture-not-sent', source: 'tone3000', is: has(/^capture \S+ was not sent: /), said: (e) => e.message.replace(/^capture \S+ was not sent: /, '') },
  { kind: 'backup-failed', source: 'backup', is: has(/could not be read for a backup$|^the backup was not sent whole$/), said: (e) => e.detail },
  { kind: 'closed-by-itself', source: 'app', is: has(/^the run before ended while it was on the screen$/) },
  { kind: 'update-failed', is: (e) => /^updates: (check|reload) failed/.test(e.source), said: (e) => e.source },
  { kind: 'purchase-failed', is: (e) => /^purchases: (buy|restore|start) failed/.test(e.source) && !/cancel/i.test(e.source), said: (e) => e.source }
]

/** The longest `said` kept, the most different problems in one note, and the most one is counted to. */
export const SAID_MOST = 140
export const PROBLEMS_MOST = 25
export const COUNT_MOST = 9999

/* "GET /preset/blocks/58/params failed" → "GET /preset/blocks": the first two steps say which request it was; what follows can be a name somebody chose. */
function route(message) {
  const m = /^([A-Z]+) (\/[^\s?]*)/.exec(message)
  if (!m) return 'a request'
  return `${m[1]} /${m[2].split('/').filter(Boolean).slice(0, 2).join('/')}`
}

/* A script error's words, and the names of the app's own functions it was in: code, never what was on screen. */
function crashWords(e) {
  const where = [...String(e.detail).matchAll(/^\s*at ([A-Za-z_$][\w$.]*) \(/gm)].map((m) => m[1]).filter((n) => n !== 'anonymous')
  return `${/^fatal/.test(e.detail) ? 'fatal: ' : ''}${e.message}${where.length ? ` in ${where.slice(0, 4).join(' < ')}` : ''}`
}

/* A script error quotes the code it stopped on; anything else in quotes may be a name. */
const QUOTES_CODE = /evaluating|is not a function|Cannot read|doesn't exist|is not defined|of (undefined|null)/
const CODE = /^[A-Za-z_$][\w$.[\]()]*$/

/**
 * Words with everything that could be somebody's taken out: what is in
 * quotes, addresses, numbers, and each of `names` (the preset, the scenes,
 * the computers and the adapter as the app knows them at that moment).
 */
export function scrub(text, names = []) {
  let s = String(text ?? '').replace(/\s+/g, ' ').trim()
  /* The longest first, so a name inside another is not left half standing. */
  const known = [...new Set(names.map((n) => String(n ?? '').trim()).filter((n) => n.length > 1))].sort((a, b) => b.length - a.length)
  for (const n of known) s = s.split(n).join('[name]')
  const code = QUOTES_CODE.test(s)
  s = s.replace(/“[^”]*”|"[^"]*"|(^|[\s(:])['‘][^'’]*['’](?=[\s).,;:]|$)/g, (whole, lead = '') => {
    const inside = whole.slice(lead.length + 1, -1)
    return code && CODE.test(inside) ? whole : `${lead}[…]`
  })
  s = s
    .replace(/\S+@\S+/g, '[address]')
    .replace(/\b(?:https?|wss?|file):\/\/\S+/gi, '[address]')
    .replace(/\d+/g, '#')
  return s.length > SAID_MOST ? `${s.slice(0, SAID_MOST - 1)}…` : s
}

/**
 * A PHONE PUT IN A POCKET IS NOT A PROBLEM. iOS and Android cut the app's
 * connection while it is off the screen, and the first thing it hears as it
 * comes back is that: the socket broke, a request had no answer, a join that
 * was hours old failed. Every one of those was counted, so a device that did
 * nothing but sleep was one "with trouble", and its log was sent (29 December
 * 2026). So the connection's own kinds do not count from the app going off
 * the screen until WAKING_MS after it is back. One that is really down goes
 * on failing, and counts then. Everything else counts asleep or awake.
 *
 * Off the log itself (lib/bleLink writes both lines, on every connection), so
 * a run's earlier lines read back in order come out the same. Not "inactive",
 * which is a hand on the control center.
 */
export const WAKING_MS = 15 * 1000
export function createAway() {
  let off = false
  let back = null
  return (entry) => {
    const { source, message, at = 0 } = entry || {}
    if (source === 'app' && message === 'put to sleep (background)') off = true
    else if (source === 'app' && message === 'back on screen') {
      off = false
      back = at
    }
    return off || (back !== null && at >= back && at - back < WAKING_MS)
  }
}
/**
 * NOR IS A UNIT PUT AWAY. Somebody with no computer plays off a USB cable or
 * an adapter, and when that goes the app looks for a computer again: every
 * look is "your computer didn't answer", of a computer there has never been.
 * On 31 December 2026 that was two of the three devices "with trouble", and
 * four of the five logs sent by themselves. So there the same kinds do not
 * count for the first minute of looking. After it somebody may be sitting in
 * front of a cable the app does not see, which is how a real fault was found
 * the day before, and then they count.
 */
export const LOOKING_MS = 60 * 1000
export const putAway = ({ connected = false, computer = null, lookingMs = 0 } = {}) => connected === true && computer === false && lookingMs < LOOKING_MS

const SLEEPS = (e, kind) => kind === 'connection-broke' || kind === 'join-failed' || (kind === 'request-failed' && /^Your computer didn’t answer\.$/.test(e.detail))

/** A log line as a problem, `{ kind, said }`, or null for one that is not. `away`: createAway's answer for it, or putAway's. */
export function problemOf(entry, names = [], away = false) {
  if (!entry) return null
  const e = { source: String(entry.source || ''), message: String(entry.message || ''), detail: String(entry.detail || '') }
  const k = KINDS.find((x) => (!x.source || x.source === e.source) && x.is(e))
  if (k && away && SLEEPS(e, k.kind)) return null
  return k ? { kind: k.kind, said: k.said ? scrub(k.said(e), names) || null : null } : null
}

export const PROBLEM_LIMITS = { unit: 40, adapter: 80, phone_os: 16, phone_os_version: 24, phone_model: 80, app_version: 24, computer_version: 24 }
const VIAS = ['computer', 'bluetooth', 'usb']
const cut = (v, most) => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim()
  return s ? s.slice(0, most) : null
}

/** One note, field by field, so nothing else can ride along. */
export function problemRow({ id, tag, facts = {}, problems = [] }) {
  const row = { id, tag, via: VIAS.includes(facts.via) ? facts.via : null }
  for (const [k, most] of Object.entries(PROBLEM_LIMITS)) row[k] = cut(facts[k], most)
  row.problems = problems.slice(0, PROBLEMS_MOST).map(({ kind, said, n }) => (said ? { kind, said, n } : { kind, n }))
  return row
}

export const TALLY_KEY = 'fractal.problems.v1'
/** A note the server did not take is tried again no sooner than this. */
export const NOTE_RETRY_MS = 5 * 60 * 1000

const hex = (n, random) => Array.from({ length: n }, () => Math.floor(random() * 16).toString(16)).join('')
const uuid = (random) => `${hex(8, random)}-${hex(4, random)}-4${hex(3, random)}-8${hex(3, random)}-${hex(12, random)}`
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10)

/**
 * The counting and the sending, with the storage and the database handed in.
 * What is counted is kept on the device as it is counted, so a run that ends
 * in a crash sends its crash the next time the app is opened.
 *
 *   load()           what the run before left, before anything else
 *   add(problem, facts)
 *   send(facts)      a note, if there is anything to say or none has gone
 *                    today; true when one went
 *   clear()          sharing was turned off: everything uncounted and unsent goes
 */
export function createTally({ storage, insert, now = Date.now, random = Math.random }) {
  /* open: counted since the last note. sending: a note made and not yet known to have landed, sent again whole under the same id. */
  let s = { day: null, tag: null, open: { facts: {}, items: [] }, sending: null }
  let triedAt = null
  let busy = null

  const save = async () => {
    try {
      await storage.setItem(TALLY_KEY, JSON.stringify(s))
    } catch {
      /* Counted in memory still. */
    }
  }
  /* The unit it was last on stands while nothing is connected, which is when much of what goes wrong does. */
  const merge = (facts) => {
    const was = s.open.facts
    s.open.facts = facts?.unit ? facts : { ...facts, unit: was.unit, via: was.via, adapter: was.adapter, computer_version: was.computer_version }
  }

  async function load() {
    try {
      const kept = JSON.parse(await storage.getItem(TALLY_KEY))
      if (kept && Array.isArray(kept.open?.items)) s = { ...s, ...kept, open: { facts: kept.open.facts || {}, items: kept.open.items } }
    } catch {
      /* Nothing kept, or nothing readable. */
    }
    /* What the last run counted is a note of its own, on the version and unit it happened on. */
    if (s.open.items.length && !s.sending) freeze()
    await save()
  }

  function freeze() {
    const today = dayOf(now())
    if (s.day !== today) {
      s.day = today
      s.tag = hex(12, random)
    }
    s.sending = problemRow({ id: uuid(random), tag: s.tag, facts: s.open.facts, problems: s.open.items })
    s.open = { facts: { ...s.open.facts }, items: [] }
  }

  function add(problem, facts) {
    if (!problem) return Promise.resolve()
    merge(facts)
    const same = s.open.items.find((x) => x.kind === problem.kind && x.said === problem.said)
    if (same) same.n = Math.min(COUNT_MOST, same.n + 1)
    else if (s.open.items.length < PROBLEMS_MOST) s.open.items.push({ kind: problem.kind, said: problem.said ?? null, n: 1 })
    else if (problem.kind === 'crash') s.open.items[PROBLEMS_MOST - 1] = { kind: 'crash', said: problem.said ?? null, n: 1 }
    return save()
  }

  async function sendOnce(facts) {
    let went = false
    /* At most the one left over, then what has been counted since. */
    for (let i = 0; i < 2; i++) {
      if (!s.sending) {
        merge(facts)
        if (!s.open.items.length && s.day === dayOf(now())) break
        freeze()
        await save()
      } else if (triedAt !== null && now() >= triedAt && now() - triedAt < NOTE_RETRY_MS) break
      const id = s.sending.id
      let error = null
      try {
        error = (await insert(s.sending))?.error || null
      } catch (err) {
        error = err || {}
      }
      /* The same id again means the first one landed and its answer was lost. */
      if (error && error.code !== '23505') {
        triedAt = now()
        break
      }
      triedAt = null
      if (s.sending?.id === id) s.sending = null
      went = true
      await save()
    }
    return went
  }

  return {
    load,
    add,
    /* One at a time. */
    send: (facts) => (busy ||= sendOnce(facts).finally(() => (busy = null))),
    clear: () => {
      s = { day: null, tag: null, open: { facts: {}, items: [] }, sending: null }
      return save()
    }
  }
}
