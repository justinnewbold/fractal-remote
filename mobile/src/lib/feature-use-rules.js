/**
 * WHAT GETS USED: WHICH SCREENS AND BUTTONS PEOPLE USE, COUNTED.
 *
 * "Is there a way we can tell what users are using the edit feature compared
 * to the setlist feature? and things like that, like how much time they spend
 * on each screen and what they're doing ... to see what is important to have
 * on the play screen and what isn't" (Justin, 31 December 2026).
 *
 * ONLY FROM SOMEBODY WHO SAID YES to "Help make Fractal Remote better?" in
 * words that name it (lib/gear-share-rules SHARE_USE_KEY). Apple asks for that
 * even of numbers that name nobody (guideline 5.1.1(ii)).
 *
 * NUMBERS, NEVER NAMES. A tap is counted as the KIND of button it was, from
 * the list below and nothing else: a scene is "scene", never what the player
 * called it. A press this file does not know is not counted at all, so a
 * preset's, a song's or a setlist's name has no way in. A choice in Settings
 * is one of the words listed for it, or left out.
 *
 * NOT THE ACCOUNT. A note carries `tag`, twelve letters and digits made up on
 * the device for this and thrown away at a No, so somebody who plays every
 * day is one person in a month's numbers and not thirty. Nothing joins it to
 * an account, a gear note, a problem note or a log, and nothing here may ever
 * be used to find whose it was.
 *
 * Imports nothing, so test/feature-use.mjs runs all of it; the phone's side is
 * lib/featureUse.js.
 */

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k)

/* ------------------------------------------------------------------------ */
/* What is counted                                                           */
/* ------------------------------------------------------------------------ */

/** The screens, in the order his page lists them. `screens` are App's own words for them. */
export const AREAS = Object.freeze([
  { key: 'play', name: 'Play', screens: ['stage'] },
  { key: 'edit', name: 'Edit', screens: ['edit'] },
  { key: 'presets', name: 'All presets', screens: ['presets', 'tiles'] },
  { key: 'setlists', name: 'Setlists', screens: ['setlists'] },
  { key: 'tuner', name: 'Tuner', screens: ['tuner'] },
  { key: 'stage-view', name: 'Stage view', screens: ['stageview'] },
  { key: 'notes', name: 'Song notes', screens: ['notes', 'gig'] },
  { key: 'side-knobs', name: 'A pedal’s knobs beside Play', screens: ['block'] },
  { key: 'settings', name: 'Settings', screens: ['settings'] },
  { key: 'help', name: 'Help, names, reports', screens: ['connect', 'gear', 'fixes', 'report', 'log'] },
  { key: 'waiting', name: 'Waiting to connect', screens: [] }
])
const AREA_OF = Object.fromEntries(AREAS.flatMap((a) => a.screens.map((s) => [s, a.key])))
const AREA_KEYS = AREAS.map((a) => a.key)

/**
 * Which screens are in front of the player, from what App knows: `screen`,
 * whether a tool is beside Play (`beside`) or filling the window over it
 * (`full`), the tool and a third side's; the big tuner drawn over whatever is
 * up; and the wait for a unit in Play's place.
 */
export function areasUp({ screen = 'stage', beside = false, full = false, tool = null, third = null, tuner = false, waiting = false } = {}) {
  if (waiting) return ['waiting']
  const up = (beside ? ['stage', tool, third] : [full ? tool : screen]).map((s) => AREA_OF[s]).filter(Boolean)
  if (tuner && !up.includes('tuner')) return ['tuner']
  return [...new Set(up)]
}

/** The groups his page shows the buttons in. */
export const GROUPS = Object.freeze({ play: 'Buttons on Play', edit: 'Editing', lists: 'Presets and setlists', pages: 'Settings pages' })

/**
 * The things a tap can be. Most are named where the button is made (the `use`
 * of a Press or a Tile, or `countUse` in lib/countUse), because what is written on
 * them is the player's own; the ones with `lines` are told by the button's
 * own fixed words, as lib/tapped writes them in the log, and `starts` by how
 * those begin where a name follows (which goes no further than this line).
 * test/feature-use.mjs holds every one to a button that really says it.
 */
export const USES = Object.freeze([
  { key: 'scene', group: 'play', name: 'Scenes' },
  { key: 'pedal', group: 'play', name: 'Pedals on and off' },
  { key: 'pedal-hold', group: 'play', name: 'Hold a pedal (quick edit)' },
  { key: 'next', group: 'play', name: 'Next', lines: ['press Next'], starts: 'press Next: ' },
  { key: 'previous', group: 'play', name: 'Previous', lines: ['press Previous'] },
  { key: 'preset-name', group: 'play', name: 'The preset’s name' },
  { key: 'preset-tile', group: 'play', name: 'Preset buttons and the list at the side' },
  { key: 'setlists-button', group: 'play', name: 'Setlists', starts: 'press Setlists ' },
  { key: 'edit-button', group: 'play', name: 'Edit', lines: ['press Edit'] },
  { key: 'tuner-button', group: 'play', name: 'Tuner', lines: ['press Tuner'] },
  { key: 'tuner-hold', group: 'play', name: 'Hold Tuner (show it in the app)', lines: ['hold Tuner', 'hold Stop tuner'] },
  { key: 'tap', group: 'play', name: 'Tap', lines: ['press Tap'] },
  { key: 'type-tempo', group: 'play', name: 'Hold Tap (type a tempo)', lines: ['hold Tap'] },
  { key: 'volume', group: 'play', name: 'Volume', lines: ['press Volume'] },
  { key: 'metronome', group: 'play', name: 'Metronome', lines: ['press Metronome on', 'press Metronome off'] },
  { key: 'looper', group: 'play', name: 'Looper' },
  { key: 'unit-name', group: 'play', name: 'The unit’s name (Which unit)', starts: 'press the unit (' },
  { key: 'chain-heading', group: 'play', name: 'The word Chain (Edit chain)', lines: ['press Edit chain, from Play’s Chain heading'] },
  { key: 'pull-down', group: 'play', name: 'Pull down to read again', lines: ['pull down on Play'] },
  { key: 'scene-hold', group: 'play', name: 'Hold a scene' },
  { key: 'preset-name-hold', group: 'play', name: 'Hold the preset’s name' },

  { key: 'knob', group: 'edit', name: 'Knobs turned' },
  { key: 'number', group: 'edit', name: 'Numbers typed under a knob' },
  { key: 'list-setting', group: 'edit', name: 'Settings that are a list' },
  { key: 'model', group: 'edit', name: 'Models changed' },
  { key: 'gear-story', group: 'edit', name: 'The real amp or pedal read about' },
  { key: 'channel', group: 'edit', name: 'Channels, A to D', lines: ['press A', 'press B', 'press C', 'press D'] },
  { key: 'block-switch', group: 'edit', name: 'A block on or off, in Edit', lines: ['press On', 'press Off', 'press Turn it off', 'press Engaged', 'press Bypassed'] },
  { key: 'save', group: 'edit', name: 'Saves', lines: ['press Confirm changes'] },
  { key: 'chain-editor', group: 'edit', name: 'Edit chain opened', lines: ['press Edit chain'] },
  { key: 'chain-change', group: 'edit', name: 'Blocks added, moved or removed' },
  { key: 'quick-build', group: 'edit', name: 'Quick build', lines: ['press Quick build'] },
  { key: 'swap', group: 'edit', name: 'Swap for another pedal or NAM', lines: ['press Swap for another pedal', 'press Swap for a NAM block', 'press Swap pedal', 'press Swap for NAM'] },
  { key: 'capture', group: 'edit', name: 'NAM captures picked' },
  { key: 'tone3000', group: 'edit', name: 'TONE3000 from a pedal', lines: ['press TONE3000'] },
  { key: 'rename', group: 'edit', name: 'Rename preset and scenes', lines: ['press Rename preset and scenes'] },
  { key: 'modifiers', group: 'edit', name: 'Modifiers', lines: ['press Modifiers'] },
  { key: 'restore', group: 'edit', name: 'Restore preset', lines: ['press Restore preset'] },

  { key: 'preset-row', group: 'lists', name: 'A preset picked in All presets' },
  { key: 'preset-search', group: 'lists', name: 'Presets searched' },
  { key: 'star', group: 'lists', name: 'A preset starred' },
  { key: 'song', group: 'lists', name: 'A song picked in Setlists' },
  { key: 'new-setlist', group: 'lists', name: 'New setlist', lines: ['press + New setlist'] }
])
const LINE_USE = Object.fromEntries(USES.flatMap((u) => (u.lines || []).map((l) => [l, u.key])))
const USE_KEYS = USES.map((u) => u.key)

/** Settings' own pages, by the words its rows say. The Developer pages are not anybody's to count. */
export const PAGES = Object.freeze({
  account: 'Your account',
  appearance: 'Appearance',
  layout: 'Layout',
  setup: 'Tiles & scenes',
  colours: 'Colors',
  link: 'Phone & computer',
  bluetooth: 'Bluetooth',
  footswitches: 'Footswitches',
  metronome: 'Metronome',
  backups: 'Backups',
  starters: 'Starter chains',
  tone3000: 'TONE3000',
  offline: 'Offline',
  siri: 'Siri',
  watch: 'Watch',
  vp4: 'VP4',
  pi: 'Raspberry Pi or Orange Pi',
  trouble: 'Troubleshooting',
  updating: 'Updating the computer app',
  about: 'About'
})

/**
 * One tap as the key it is counted under, or null for one that is not
 * counted: a key as it is, a Settings page as `page:<its word>`, or a
 * button's fixed words from the log line.
 */
export function useOf(what) {
  const s = String(what ?? '')
  if (USE_KEYS.includes(s)) return s
  if (s.startsWith('page ')) return has(PAGES, s.slice(5)) ? `page:${s.slice(5)}` : null
  if (has(LINE_USE, s)) return LINE_USE[s]
  return USES.find((u) => u.starts && s.startsWith(u.starts))?.key ?? null
}

/** The choices sent as they are set, each one of the words here or not at all. */
export const CHOICES = Object.freeze([
  {
    key: 'layout',
    name: 'Layout on Play',
    says: {
      rig: 'Scenes & pedals',
      top: 'Presets on top',
      both: 'Presets & scenes',
      presets: 'Presets only',
      scenes: 'Scenes only',
      stomps: 'Stomps only',
      setlist: 'Setlist',
      switches: 'Like the unit’s switches',
      beside: 'Presets beside scenes',
      list: 'Preset list at the side',
      three: 'All three'
    }
  },
  { key: 'fit', name: 'Tiles', says: { on: 'Fit to screen', off: 'A size of their own' } },
  { key: 'theme', name: 'Theme', says: { auto: 'Like the phone', light: 'Light', dark: 'Dark' } },
  { key: 'next', name: 'Next and Previous go by', says: { all: 'Every preset', starred: 'Starred', setlist: 'A setlist' } },
  { key: 'setlists', name: 'Setlists made', says: { 0: 'None', 1: 'One', '2-5': '2 to 5', '6+': '6 or more' } },
  { key: 'starred', name: 'Presets starred', says: { 0: 'None', 1: 'One', '2-5': '2 to 5', '6+': '6 or more' } },
  { key: 'tuner', name: 'Tuner shows on', says: { both: 'App and unit', unit: 'Unit only' } },
  { key: 'metronome', name: 'Metronome', says: { off: 'Off', on: 'On' } },
  { key: 'watch', name: 'Watch', says: { yes: 'Used with one', no: 'None' } }
])

/** A count as one of the four words above, so nobody's exact number goes. */
export const bin = (n) => (!(n > 0) ? '0' : n === 1 ? '1' : n <= 5 ? '2-5' : '6+')

/* ------------------------------------------------------------------------ */
/* One note                                                                  */
/* ------------------------------------------------------------------------ */

export const PLANS = Object.freeze(['full', 'trial', 'none', 'owner'])
export const VIAS = Object.freeze(['computer', 'bluetooth', 'usb'])
/** The longest each text field may be; the table checks the same (supabase/migrations/20261231_feature_use.sql). */
export const USE_LIMITS = Object.freeze({ unit: 40, phone_os: 16, phone_os_version: 24, phone_model: 80, app_version: 24 })
/** The most one number may say: a day of seconds, and as many taps as the table takes. */
export const SECS_MOST = 86400
export const TAPS_MOST = 9999

const clip = (v, most) => {
  const s = String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  return s ? s.slice(0, most) : null
}
const whole = (n, most) => (Number.isFinite(n) && n > 0 ? Math.min(most, Math.round(n)) : 0)

/** One note, field by field, so nothing else can ride along. */
export function useRow({ id, tag, facts = {}, open = {} } = {}) {
  const screens = {}
  for (const key of AREA_KEYS) {
    const [opens, ms] = open.screens?.[key] || []
    const pair = [whole(opens, TAPS_MOST), whole((ms || 0) / 1000, SECS_MOST)]
    if (pair[0] || pair[1]) screens[key] = pair
  }
  const uses = {}
  for (const key of [...USE_KEYS, ...Object.keys(PAGES).map((p) => `page:${p}`)]) {
    const n = whole(open.uses?.[key], TAPS_MOST)
    if (n) uses[key] = n
  }
  const choices = {}
  for (const c of CHOICES) {
    const said = String(facts.choices?.[c.key] ?? '')
    if (has(c.says, said)) choices[c.key] = said
  }
  const row = {
    id,
    tag,
    plan: PLANS.includes(facts.plan) ? facts.plan : null,
    via: VIAS.includes(facts.via) ? facts.via : null,
    runs: whole(open.runs, TAPS_MOST),
    secs: whole((open.ms || 0) / 1000, SECS_MOST),
    screens,
    uses,
    choices
  }
  for (const [k, most] of Object.entries(USE_LIMITS)) row[k] = clip(facts[k], most)
  return row
}

/* ------------------------------------------------------------------------ */
/* Counting and sending                                                      */
/* ------------------------------------------------------------------------ */

export const USE_TALLY_KEY = 'fractal.use.v1'
/** A note waits for this much time in the app to talk about; less is kept for the next one. */
export const NOTE_LEAST_MS = 60 * 1000
/** A note the server did not take is tried again no sooner than this. */
export const NOTE_RETRY_MS = 5 * 60 * 1000
/** One stretch on one screen is counted to this and no further: a phone left on its stand overnight is not a night on Play. */
export const STRETCH_MOST_MS = 4 * 60 * 60 * 1000

const hex = (n, random) => Array.from({ length: n }, () => Math.floor(random() * 16).toString(16)).join('')
const uuid = (random) => `${hex(8, random)}-${hex(4, random)}-4${hex(3, random)}-8${hex(3, random)}-${hex(12, random)}`
const empty = () => ({ runs: 0, ms: 0, screens: {}, uses: {} })

/**
 * The counting and the sending, with the storage and the database handed in
 * (lib/problem-rules createTally is the pattern). Kept on the device as it is
 * counted, so a run the system ends is still in the next note.
 *
 *   load()          what the run before left
 *   used(what)      one tap
 *   show(areas)     the screens in front of the player now
 *   awake(on)       whether the app is on the screen: the clock stands still while it is not
 *   send(facts)     a note, when there is a minute to talk about; true when one went
 *   keep()          write down what is counted
 *   clear()         sharing was turned off: everything goes, the tag with it
 */
export function createUseTally({ storage, insert, now = Date.now, random = Math.random }) {
  let s = { tag: null, open: empty(), sending: null }
  let up = []
  let since = null
  let on = true
  let triedAt = null
  let busy = null

  const keep = async () => {
    try {
      await storage.setItem(USE_TALLY_KEY, JSON.stringify(s))
    } catch {
      /* Counted in memory still. */
    }
  }
  /* The time since it was last asked, given to every screen that was up. */
  const settle = () => {
    const at = now()
    const ms = since === null || !on ? 0 : Math.min(STRETCH_MOST_MS, Math.max(0, at - since))
    since = at
    if (!ms || !up.length) return
    s.open.ms += ms
    for (const a of up) (s.open.screens[a] ||= [0, 0])[1] += ms
  }

  async function load() {
    let kept = null
    try {
      kept = JSON.parse(await storage.getItem(USE_TALLY_KEY))
    } catch {
      /* Nothing kept, or nothing readable. */
    }
    if (typeof kept?.tag !== 'string') kept = null
    /* From what was kept alone: the screens already up are counted once, below. */
    s = { tag: kept?.tag || hex(12, random), open: { ...empty(), ...kept?.open }, sending: kept?.sending || null }
    s.open.runs += 1
    since = now()
    for (const a of up) (s.open.screens[a] ||= [0, 0])[0] += 1
    await keep()
  }

  function used(what) {
    const key = useOf(what)
    if (key) s.open.uses[key] = Math.min(TAPS_MOST, (s.open.uses[key] || 0) + 1)
    return key
  }

  function show(areas = []) {
    settle()
    for (const a of areas) if (AREA_KEYS.includes(a) && !up.includes(a)) (s.open.screens[a] ||= [0, 0])[0] += 1
    up = areas.filter((a) => AREA_KEYS.includes(a))
  }

  function awake(yes) {
    settle()
    on = yes === true
  }

  async function sendOnce(facts) {
    settle()
    let went = false
    /* At most the one left over, then what has been counted since. */
    for (let i = 0; i < 2; i++) {
      if (!s.sending) {
        if (s.open.ms < NOTE_LEAST_MS) break
        s.sending = useRow({ id: uuid(random), tag: s.tag, facts, open: s.open })
        s.open = empty()
        await keep()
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
      await keep()
    }
    return went
  }

  return {
    load,
    used,
    show,
    awake,
    keep: () => {
      settle()
      return keep()
    },
    /* One at a time. */
    send: (facts) => (busy ||= sendOnce(facts).finally(() => (busy = null))),
    clear: () => {
      s = { tag: null, open: empty(), sending: null }
      return keep()
    }
  }
}

/* ------------------------------------------------------------------------ */
/* His page                                                                  */
/* ------------------------------------------------------------------------ */

/** How far back the page looks, on the buttons over it. */
export const USE_SPANS = Object.freeze([
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' }
])

const DAY_MS = 24 * 60 * 60 * 1000
const middle = (values) => {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b)
  if (!v.length) return 0
  const mid = v.length >> 1
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2
}
const minutes = (secs) => (secs < 60 ? 'under a minute' : secs < 5400 ? `${Math.round(secs / 60)} min` : `${(secs / 3600).toFixed(1)} hours`)
const often = (n) => (n < 0.75 ? 'less than once a day' : n < 1.5 ? 'about once a day' : `about ${Math.round(n)} times a day`)
const of = (n, all) => (n === 0 ? 'Nobody yet' : `${n} of ${all}`)

/**
 * The notes added up, as the page's sections: how many phones and tablets
 * (somebody with both is two), then every screen, every button and every
 * choice with how many of them use it. A thing nobody uses is listed too:
 * that is the half of the answer he asked for.
 *
 *   rows   the notes, as the server gives them
 *   days   how far back
 *   mine   whether his own devices are counted (their plan says 'owner')
 */
export function usedSections(rows, { days = 30, mine = false, now = Date.now() } = {}) {
  const from = new Date(now - (days - 1) * DAY_MS).toISOString().slice(0, 10)
  const people = new Map()
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r?.tag || String(r.day) < from || (r.plan === 'owner' && !mine)) continue
    if (!people.has(r.tag)) people.set(r.tag, { days: new Set(), secs: 0, screens: {}, uses: {}, last: r })
    const p = people.get(r.tag)
    p.days.add(r.day)
    p.secs += Number(r.secs) || 0
    if (String(r.day) >= String(p.last.day)) p.last = r
    for (const [key, pair] of Object.entries(r.screens || {})) {
      const at = (p.screens[key] ||= { days: new Set(), secs: 0 })
      at.days.add(r.day)
      at.secs += Number(pair?.[1]) || 0
    }
    for (const [key, n] of Object.entries(r.uses || {})) p.uses[key] = (p.uses[key] || 0) + (Number(n) || 0)
  }
  const all = [...people.values()]
  if (!all.length) return [{ title: 'What gets used', rows: [{ label: '', value: 'Nothing has come in yet.' }] }]

  const screens = AREAS.map((a) => {
    const who = all.filter((p) => p.screens[a.key])
    const secs = middle(who.map((p) => p.screens[a.key].secs / p.screens[a.key].days.size))
    return { n: who.length, by: secs, label: a.name, value: who.length ? `${of(who.length, all.length)} · ${minutes(secs)} on a day they open it` : of(0) }
  })
  const things = (list) =>
    list.map(({ key, name }) => {
      const who = all.filter((p) => p.uses[key])
      const each = middle(who.map((p) => p.uses[key] / p.days.size))
      return { n: who.length, by: each, label: name, value: who.length ? `${of(who.length, all.length)} · ${often(each)}` : of(0) }
    })
  const most = (list) => list.sort((a, b) => b.n - a.n || b.by - a.by).map(({ label, value }) => ({ label, value }))
  const split = (values, says = {}) => {
    const n = new Map()
    for (const v of values) if (v) n.set(v, (n.get(v) || 0) + 1)
    return [...n].sort((a, b) => b[1] - a[1]).map(([v, c]) => `${says[v] || v}: ${c}`).join('\n')
  }
  const plans = split(all.map((p) => p.last.plan), { full: 'Full version', trial: 'On a trial', none: 'Neither', owner: 'You' })
  const picked = CHOICES.map((c) => ({ label: c.name, value: split(all.map((p) => p.last.choices?.[c.key]), c.says) })).filter((r) => r.value)

  return [
    {
      title: `The last ${days} days`,
      rows: [
        { label: 'Phones and tablets', value: `${all.length}` },
        { label: 'Time in the app', value: `${minutes(middle(all.map((p) => p.secs / p.days.size)))} on a day they use it` },
        { label: 'They have', value: plans }
      ].filter((r) => r.value)
    },
    { title: 'Screens', rows: most(screens) },
    ...['play', 'edit', 'lists'].map((g) => ({ title: GROUPS[g], rows: most(things(USES.filter((u) => u.group === g))) })),
    { title: GROUPS.pages, rows: most(things(Object.entries(PAGES).map(([k, name]) => ({ key: `page:${k}`, name })))) },
    ...(picked.length ? [{ title: 'What they picked', rows: picked }] : []),
    {
      title: 'What they play through',
      rows: [
        { label: 'Units', value: split(all.map((p) => p.last.unit)) },
        { label: 'Connected by', value: split(all.map((p) => p.last.via), { computer: 'A computer', bluetooth: 'Bluetooth', usb: 'A USB cable' }) },
        { label: 'Devices', value: split(all.map((p) => p.last.phone_model)) }
      ].filter((r) => r.value)
    }
  ]
}
