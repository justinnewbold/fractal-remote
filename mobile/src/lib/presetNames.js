import { useEffect, useSyncExternalStore } from 'react'

import { presetName, storedNames, vp4Here } from './device'
import { cleanPresetName } from './presetName'
import { hydrate, sync } from './store'

/**
 * What every slot on the unit is called, learned a few at a time.
 *
 * WHY THIS IS A MODULE AND NOT A PIECE OF THE PICKER. Two screens need these
 * names now — the preset list, and the setlist sheet that shows tonight's
 * running order by name rather than by number — and asking the unit what slot
 * 412 is called is not cheap. `relay-rules` counts `/presets/{n}` among the
 * slow reads because the unit reads that preset off its own hardware to answer.
 * Two screens with their own caches would ask for the same name twice, down the
 * one serial port everything else is queued behind.
 *
 * ONE READ AT A TIME, for the same reason. Firing twenty at the relay does not
 * make the unit answer faster; it makes the queue longer and the tuner, the
 * scene change and the preset load wait behind them.
 *
 * AND ONLY WHILE SOMEBODY IS LOOKING. `useNames` counts the screens mounted,
 * and the queue drains only while that count is above zero. Without it, closing
 * the picker after a scroll would leave the unit reading presets for the next
 * half-minute while somebody is playing — work nobody can see the result of.
 * What has already been read is kept, and coming back to the list does not mean
 * waiting for it again. It does go stale, though: see "WHAT THE UNIT SAYS",
 * below.
 *
 * AND MOST OF THEM ARE NEVER READ FROM HERE AT ALL. "When selecting presets for
 * the first time, it scrolls through and has to load them all as you're
 * scrolling. Is there a way we can set this to load in the background when the
 * app is first opened so that they're all there?" There is, and it is not to
 * have the phone read five hundred presets over the relay in the background —
 * that is the same port everything else waits behind, and the browser at the
 * computer has been reading them quietly for weeks. It has the cable; it leaves
 * the port alone between slots; and it writes what it learns into the
 * computer's own store. So the phone takes THAT, in one request that never
 * touches the unit, the moment it connects — and keeps it on disk, so the list
 * is full from the first frame of the next launch, before the computer has
 * even answered. Whatever the computer has not learned yet still fills in on
 * screen the way it always has, and is kept too.
 */

/** number → name, where '' means the unit says the slot is empty. */
const names = new Map()
/** Slots already asked for, so a row scrolled past twice is not read twice. */
const asked = new Set()
const queue = []
let draining = false
let failed = false
/** The rows a screen last said were in front of somebody. Refresh re-reads these. */
let onScreen = []
/*
 * WHAT A REFRESH TOOK OFF THE SCREEN, until the unit answers again.
 *
 * Refresh blanks the rows in front of you and asks for them afresh, which is
 * right when the read comes back. When it does not — over Bluetooth that is
 * likely: a slow AM4 name, a gen-3 unit that cannot name other presets — the
 * row stayed blank, and the next name that did arrive wrote the whole list
 * to disk without it, so a name first learned through the computer was lost
 * for good. So the old name waits here: put back on a failed read, kept on
 * disk until then, dropped once the unit has answered.
 */
const blanked = new Map()

/*
 * WHAT THE UNIT SAYS WINS OVER WHAT WAS KEPT.
 *
 * "The preset list on the left side doesn't completely correspond to the
 * actual preset" (a customer's FM9 over Bluetooth, 31 December 2026: his
 * screen said "Texas/XTC" at the top and "Fried BE-100" for the same slot in
 * the list beside it). A name once kept here was never asked for again, so
 * presets moved or renamed on the unit or in Fractal's editor kept their old
 * names in every list, in Next and Previous and in a setlist, until Refresh.
 *
 * So the unit's own answers come in here from two places: which preset it is
 * on, with that preset's name (rig takePreset, `heardName`), and the rows on
 * show, asked again quietly (lib/nameCheck). `saidAt` is when the unit last
 * said a slot's name itself, and only that: a name off the disk or out of the
 * computer's list has none.
 */
const saidAt = new Map()
/*
 * And the computer's copy does not undo it. The computer keeps a name the
 * same way this phone did, so its list goes on saying the old one, and every
 * reconnect takes that list in with the computer winning. `hostSays` is what
 * its list last said for a slot (this run), `overruled` the word of its list
 * the unit has contradicted (kept on disk): the same word again is not news.
 * A different one is: a preset saved at the computer lands there first.
 */
const hostSays = new Map()
const overruled = new Map()

/** How many mounted screens are waiting on these. Zero stops the drain. */
let interest = 0

/** The unit these names belong to. Slot 45 on an FM3 is not slot 45 on an AM4. */
let owner = null
/** When the computer's list was last taken, for this unit. */
let tookHostAt = 0

let revision = 0
const watchers = new Set()

/*
 * ONE RE-RENDER FOR A BURST OF NAMES, not one per name.
 *
 * Every screen watching this is a list of five hundred rows, and a name
 * arriving used to redraw the lot. Twenty names is twenty full passes over
 * five hundred rows, on the thread that also has to answer a finger — which on
 * a phone is not slowness, it is the watchdog deciding the app is wedged.
 *
 * The count still moves the instant a name lands, so nothing READS stale; only
 * the telling-everybody is held to one turn of the clock.
 */
let telling = false

const announce = () => {
  revision += 1
  if (telling) return
  telling = true
  setTimeout(() => {
    telling = false
    for (const fn of watchers) fn()
  }, 120)
}

const subscribe = (fn) => {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

async function drain() {
  if (draining) return
  draining = true
  try {
    while (queue.length && interest > 0) {
      const n = queue.shift()
      try {
        const got = await presetName(n)
        blanked.delete(n)
        /* Through a computer a unit that said nothing comes back as a blank too, so a blank is not the unit's word (saidAt), and is asked about again. */
        if (got.empty || got.name) unitSaid(n, got.empty ? '' : got.name)
        names.set(n, got.empty ? '' : got.name)
        persist()
        announce()
      } catch {
        if (blanked.has(n)) {
          names.set(n, blanked.get(n))
          blanked.delete(n)
          announce()
        }
        /*
         * One slot failing is one slot. A unit that has gone will fail every
         * one of them, and the screens say so once rather than per row — but
         * the list keeps working for the slots already named.
         */
        /*
         * A preset from 512 up that went unread (an original Axe-Fx III offered a
         * Mark II's 1,024 by mistake: lib/slots, refusing or saying nothing) is
         * that one preset, not the unit gone quiet: the presets it has say that.
         */
        const missing = n >= 512
        if (!failed && !missing) {
          failed = true
          announce()
        }
      }
    }
  } finally {
    draining = false
  }
}

/** Ask for a slot's name, if it has not been asked for already. */
export function want(n) {
  if (!Number.isInteger(n) || n < 0 || asked.has(n)) return
  asked.add(n)
  queue.push(n)
  drain()
}

/**
 * Ask for THESE slots and give up on anything else still waiting.
 *
 * THE BUG THIS EXISTS FOR made the app unusable and then killed it. Every row
 * that scrolled past was queued, and nothing ever took one back — so a flick
 * from slot 0 to slot 512 queued five hundred reads, each one of which makes
 * the unit dump that preset off its own hardware, down the one serial port
 * everything else waits behind. Ten to twenty minutes of solid reading, during
 * which the chain, the scene and the tuner are all behind it, for names of
 * slots nobody is looking at any more.
 *
 * The rule now: what is on screen is what is worth asking for. Scrolling past a
 * row is not a request, it is a row going by. Anything queued and no longer
 * visible is handed back — including its place in `asked`, so landing there
 * later asks properly rather than waiting on a read that was thrown away.
 *
 * The one already on the wire is left alone. It is paid for; dropping it would
 * not make it arrive any sooner.
 */
export function wantOnly(list) {
  onScreen = (list || []).filter((n) => Number.isInteger(n) && n >= 0)
  const wanted = []
  for (const n of onScreen) {
    if (names.has(n) || wanted.includes(n)) continue
    wanted.push(n)
  }
  for (const n of queue.splice(0)) asked.delete(n)
  for (const n of wanted) {
    if (asked.has(n)) continue
    asked.add(n)
    queue.push(n)
  }
  drain()
}

/** The name, or undefined when it has not been read yet. '' means empty. */
export const nameOf = (n) => names.get(n)

/**
 * A name this phone just wrote. Better evidence than any read, since it is
 * the write itself — and the read that follows a rename can come back with
 * the old name out of the computer's cache, which is how a renamed preset
 * "just goes right back to the original name".
 */
export function learn(n, name) {
  if (!Number.isInteger(n) || typeof name !== 'string') return
  names.set(n, cleanPresetName(name))
  persist()
  announce()
  unitSaid(n, cleanPresetName(name))
}

/* The unit's word for a slot, against the computer's: see WHAT THE UNIT SAYS. `was`: what was kept, which is the computer's word where its list has not been heard yet. */
function unitSaid(n, name, was) {
  saidAt.set(n, Date.now())
  const theirs = hostSays.has(n) ? hostSays.get(n) : overruled.has(n) ? overruled.get(n) : was
  if (theirs === undefined) return
  if (theirs === name) overruled.delete(n)
  else overruled.set(n, theirs)
}

/**
 * A slot's name as the unit has just said it itself: the preset it is on
 * (rig takePreset), or a row asked about again (lib/nameCheck). Taken over
 * whatever was kept. 'changed' where another name was kept, 'new' where none
 * was, false where nothing changed.
 *
 * `owner` is the unit it came from, and one that is not the unit these names
 * are for is dropped. A blank is no answer (through a computer a unit that
 * said nothing reads so) unless `empty` says the unit called the slot empty.
 */
export function heardName(from, n, name, { empty = false } = {}) {
  if (!from || from !== owner || !Number.isInteger(n) || n < 0 || typeof name !== 'string') return false
  const said = empty ? '' : cleanPresetName(name)
  if (!said && !empty) return false
  const was = names.has(n) ? names.get(n) : blanked.get(n)
  unitSaid(n, said, was)
  blanked.delete(n)
  if (names.get(n) === said) return false
  names.set(n, said)
  persist()
  announce()
  return was === undefined ? 'new' : 'changed'
}

/** When the unit itself last said this slot's name, on this run; never, for one off the disk or the computer's list. */
export const saidWhen = (n) => saidAt.get(n) ?? -Infinity

/** The unit these names are for, and the rows the preset list last said were in front of somebody (none while no list is up): what lib/nameCheck goes by. */
export const namesOwner = () => owner
export const rowsOnShow = () => (interest > 0 ? onScreen : [])
/** Whether a name is being read for the first time, or is waiting to be: those go before any row is asked about again. */
export const readingNames = () => draining || queue.length > 0

/** Whether the unit stopped answering while names were being read. */
export const readFailed = () => failed

/**
 * Every slot whose name is known, in the shape the setlist sheet wants.
 *
 * Only the named ones, deliberately: this feeds "add another song", and a slot
 * with no name read yet is a row saying nothing that you could add by mistake.
 */
export const namedSlots = () =>
  [...names.entries()]
    .filter(([, name]) => name)
    .map(([number, name]) => ({ number, name }))
    .sort((a, b) => a.number - b.number)

/** How many slots have an answer of any kind, empty ones included. */
export const knownCount = () => names.size

/**
 * The disk copy, all units together, under the browser's key and in its shape
 * so a person reading the log or the storage sees one thing and not two.
 */
const KEY = 'fractal.presetNames'

const readDisk = () => {
  try {
    const all = JSON.parse(sync.getItem(KEY) || '{}')
    return all && typeof all === 'object' ? all : {}
  } catch {
    return {}
  }
}

let saveTimer = null

/* What is known, and what a refresh has taken off the screen but not yet replaced. */
const onDisk = () => ({ ...Object.fromEntries(blanked), ...Object.fromEntries(names) })
/* One unit's part of the disk copy: `over` is the computer's words the unit has contradicted (overruled), left out where there are none. */
const keptNow = () => ({ at: tookHostAt, names: onDisk(), ...(overruled.size ? { over: Object.fromEntries(overruled) } : {}) })

/**
 * Write what is known to disk, coalesced: a scroll learns names one at a time
 * and this rewrites the unit's whole list.
 */
function persist() {
  if (!owner) return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    const all = readDisk()
    all[owner] = keptNow()
    sync.setItem(KEY, JSON.stringify(all))
  }, 500)
}

/** For tests: nothing left waiting to be written. */
export const flushPersist = () => {
  if (!saveTimer) return
  clearTimeout(saveTimer)
  saveTimer = null
  const all = readDisk()
  all[owner] = keptNow()
  sync.setItem(KEY, JSON.stringify(all))
}

/**
 * Take the computer's list. Host wins where the two disagree about a NAME: it
 * has the cable, and a rename at the computer lands there first.
 *
 * But the computer's "empty" never wipes out a name. "I'll refresh the names
 * and they'll show up for the presets. And then when I scroll up or down and
 * scroll back, they show empty again." Refresh read slots 479-489 off the FM3
 * itself and got their names; the computer's copy, taken before those presets
 * were saved, still said those slots were empty — and every reconnect took
 * that copy in again, over names the unit had just given. Only the unit can
 * say a slot is empty: a read of the slot does that, and still does.
 *
 * NOR DOES THE COMPUTER'S OLD WORD WIPE OUT THE UNIT'S NEWER ONE (`host`: the
 * computer's list, not the disk): the word the unit has contradicted already
 * (overruled) is not news, and nor is the first list heard on this run where
 * the unit has said the name itself meanwhile.
 */
function takeIn(doc, { host = false } = {}) {
  let changed = 0
  for (const [key, raw] of Object.entries(doc || {})) {
    const n = Number(key)
    if (!Number.isInteger(n) || n < 0 || typeof raw !== 'string') continue
    const name = cleanPresetName(raw)
    /*
     * NOT A VP4'S "EMPTY". No read names a VP4 preset it is not on, and a
     * browser page from before this knew it took the 501 a VP4 answers for a
     * preset's summary as "known empty" and wrote '' for every slot into the
     * computer's store — 104 rows of "Empty" here over presets that are not,
     * on a unit with no Refresh to clear them. On a VP4 an empty name is "not
     * known": the row shows its place (A1). From the disk too, which took the
     * computer's copy before. The browser does the same (lib/forgefx.js).
     */
    if (!name && vp4Here()) continue
    if (host) {
      const first = !hostSays.has(n)
      hostSays.set(n, name)
      if (names.get(n) === name) overruled.delete(n)
      else if (overruled.get(n) === name) continue
      else if (first && saidAt.has(n)) {
        overruled.set(n, name)
        continue
      } else overruled.delete(n)
    }
    if (names.get(n) === name) continue
    if (!name && names.get(n)) continue
    names.set(n, name)
    changed++
  }
  return changed
}

/**
 * This unit's names: off the disk now, and the computer's copy when it answers.
 *
 * Called by the rig as soon as it knows which unit is on the other end. Safe to
 * call again — reconnecting takes the computer's list again, which is one small
 * request and the only way a name saved at the computer reaches this phone.
 * Nothing here waits on the unit, and nothing here fails: a computer with no
 * list, an older app, the demo, a dropped link — each of those is "what the
 * phone already knows", which is the list it had a second ago.
 */
export async function adopt(slug) {
  if (!slug) return 0
  await hydrate()
  if (owner !== slug) {
    owner = slug
    names.clear()
    blanked.clear()
    asked.clear()
    queue.length = 0
    failed = false
    forgetSaid()
    const kept = readDisk()[slug]
    tookHostAt = Number(kept?.at) || 0
    if (kept?.names) takeIn(kept.names)
    for (const [n, word] of Object.entries(kept?.over || {})) if (typeof word === 'string') overruled.set(Number(n), word)
    announce()
  }
  return pullHost()
}

/* What was said, and by whom, belongs to one unit. */
function forgetSaid() {
  saidAt.clear()
  hostSays.clear()
  overruled.clear()
}

/** The computer's copy, taken in. How many names changed here. */
async function pullHost() {
  const slug = owner
  let doc = null
  try {
    doc = await storedNames(slug)
  } catch {
    return 0
  }
  if (!doc || owner !== slug) return 0
  tookHostAt = Date.now()
  const changed = takeIn(doc, { host: true })
  if (changed) announce()
  persist()
  return changed
}

/**
 * The Refresh button: the computer's list again, and the rows in front of you
 * read again from the unit.
 *
 * Two different questions. The computer's copy is where a name saved at the
 * computer lands, and it is free to ask for. The unit is where a name changed
 * on the unit itself lands, and every slot of that costs a preset dump — so
 * only what is on screen is asked, the same rule as scrolling.
 */
export async function refresh() {
  const changed = await pullHost()
  const again = onScreen.slice()
  for (const n of again) {
    if (names.has(n)) blanked.set(n, names.get(n))
    names.delete(n)
    asked.delete(n)
  }
  if (again.length) {
    announce()
    wantOnly(again)
  }
  return changed
}

/**
 * Re-render while names arrive, and keep the queue running while mounted.
 *
 * The effect is the whole point: a screen that only read `revision` would get
 * the names some other screen happened to be asking for, and its own would sit
 * in the queue with nothing draining them.
 */
export function useNames() {
  useEffect(() => {
    interest += 1
    drain()
    return () => {
      interest -= 1
      /* Nobody is looking, so nothing is worth asking the unit for. What has
         been read stays; what was merely queued is dropped, and `asked` gives
         it up too so the next screen that wants it can ask again. */
      if (interest === 0) {
        for (const n of queue.splice(0)) asked.delete(n)
      }
    }
  }, [])
  return useSyncExternalStore(subscribe, () => revision, () => revision)
}

/**
 * Re-render as names arrive, and ask the unit for nothing.
 *
 * For Play, which shows the name of the preset Next and Previous will load
 * ("Next: song name", see setlists nextWords and previousWords) and must
 * never be the reason a preset is
 * dumped down the serial port mid-song. So: no `interest`, which would keep
 * the queue draining while Play is up, and no `want`. What Play shows is what
 * the preset list already holds (the computer's copy, and whatever the list
 * itself has read), and a name that arrives while Play is up is drawn when it
 * lands. The one thing Play does have asked is what it already shows, one
 * small question at a time on a line nobody is using: lib/nameCheck.
 */
export const useNamesHeard = () => useSyncExternalStore(subscribe, () => revision, () => revision)

/**
 * Forget everything — a different unit is on the other end.
 *
 * Slot 45 on an FM3 and slot 45 on an AM4 are different presets, and showing
 * one unit's names over another's slots is worse than showing no names at all.
 */
export function forget() {
  names.clear()
  blanked.clear()
  asked.clear()
  queue.length = 0
  failed = false
  forgetSaid()
  owner = null
  tookHostAt = 0
  announce()
}
