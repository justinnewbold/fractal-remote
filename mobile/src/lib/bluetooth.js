import { useSyncExternalStore } from 'react'
import { AppState, Linking, Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { requireOptionalNativeModule } from 'expo'

import { BLE_UNITS, CHECK_STEPS, WAYS, createBleWire, settleMethods } from './bleWire'
import { createJoiner } from './fractal-sysex.mjs'
import { catalogFor } from './gen3Catalog'
import { setSwitch } from './bleSwitch'
import { BLUETOOTH_DRIVER, cablesFirst, cablesFor, isAdapter, isCable, isNetworkSession, onMidiJacks, otherAdapterHere, pickAdapter, pairScreenCrashes, pairScreenShutWords, switchPlan, whyNotPicked } from './bleAdapters'
import { logDebug } from './debugLog'
import { isAdmin } from './admin'
import { accountId } from './owner-unlock'
import { installedStoreVersion } from './storeVersion'
import { EDIT_UNITS, bluetoothOpen, editOffered, unitOffered } from './ble-rule'
import { deviceNoun } from './device-word'
import { RESET_TITLES, notAnAdapter, unitForReport } from './bluetooth-gear'
import { AM4_NAM_ADD_FOR_EVERYONE, AM4_NAM_EDIT_FOR_EVERYONE, AM4_NAM_FOR_EVERYONE, AM4_VOLUME_FOR_EVERYONE, BACKUPS_OVER_BLUETOOTH_FOR_EVERYONE, BLOCK_ORDER_FROM_GRID_FOR_EVERYONE, CAB_PICKER_OVER_BLUETOOTH_FOR_EVERYONE, CHAIN_EDITOR_OVER_BLUETOOTH_FOR_EVERYONE, CHAIN_OVER_BLUETOOTH_FOR_EVERYONE, EDIT_TOOLS_OVER_BLUETOOTH_FOR_EVERYONE, FOOTSWITCHES_OVER_BLUETOOTH_FOR_EVERYONE, LIVE_KNOBS_FOR_EVERYONE, LOOPER_OVER_BLUETOOTH_FOR_EVERYONE, MODIFIERS_OVER_BLUETOOTH_FOR_EVERYONE, NAM_KNOBS_FOR_EVERYONE, NAM_PICKER_FOR_EVERYONE, OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE, OWN_KNOBS_FOR_EVERYONE, SAVE_OVER_BLUETOOTH_FOR_EVERYONE, TONE3000_QUICK_FOR_EVERYONE, TUNER_ASKS_FOR_EVERYONE, UNIT_CLICK_OVER_BLUETOOTH_FOR_EVERYONE, VP4_LIKE_AM4_FOR_EVERYONE } from './features'

/**
 * BLUETOOTH (BETA): WHAT THE PLAYER CHOSE, THE ADAPTER, AND THE ONE DOOR TO
 * THE NATIVE CODE.
 *
 * Three jobs, kept in one file so that each has exactly one owner:
 *
 *   - the settings, kept on the phone: on or off, which unit, which adapter,
 *     and which way of sending each command turned out to work;
 *   - the native module, FractalBleMidi, which only carries bytes. This is
 *     the ONLY file that asks for it, and it asks inside a try: in Expo Go, in
 *     the store builds made before the module went into one, or in any build
 *     the module failed to load in, the answer is null, and every function
 *     here then does nothing. That is what keeps Bluetooth invisible to
 *     anybody whose app cannot do it. And who sees it at all, wherever it
 *     can work, is Justin's account on every copy, and everybody else only
 *     on a copy whose BUILT-IN store version opens it (allowBluetooth,
 *     below, and the rule in ble-rule.js; the row and the page are gated in
 *     Settings.js);
 *   - the wire: the bytes coming in are put back into whole messages here
 *     (createJoiner) and handed to the wire from bleWire.js, which does all
 *     the thinking about what they mean.
 *
 * Keeping the link up — connecting, reconnecting, the footswitch watch —
 * is bleLink.js. The page is screens/Bluetooth.js.
 *
 * OFF UNLESS SOMEBODY TURNS IT ON. With it off nothing here touches the
 * native module at all, and the switch in bleSwitch.js answers the way that
 * leaves every request going to the computer exactly as before.
 */

const KEY = 'fractal.bluetooth'

/*
 * What is kept on the phone, as it starts. Off, and NO UNIT CHOSEN: the wrong
 * unit's model byte must never be sent to anything (the AM4 has frozen on
 * messages it did not expect), so the page will not connect until the player
 * has said which unit is on the other end of the adapter.
 *
 * `methods` is per unit: what auto learned about an FM3 says nothing about
 * an Axe-Fx III. `pcChannel` is the MIDI number Program Change goes out on.
 */
const SAVED = { on: false, unit: null, adapter: null, pcChannel: 1, methods: {} }

/* What is happening right now. Never kept: none of it is true after a restart. */
const NOW = {
  /* 'off' | 'idle' | 'no-unit' | 'no-adapter' | 'locked' | 'connecting' | 'connected' | 'held' */
  phase: 'off',
  /* null | 'bluetooth-off' | 'permission' | 'restricted' (iPhone only) — what stands between the phone and the adapter. */
  trouble: null,
  /* A sentence for the page when finding the adapter went wrong some other way. */
  said: null,
  /* The adapters the page can offer, newly found first. */
  devices: [],
  /* Android is scanning. */
  looking: false,
  /* A Connect's search is under way and has not said what it found yet: from the tap, before the scan has even started (findAdapters). */
  finding: false,
  /* The name the adapter gave when it connected. */
  connectedTo: null,
  /* The unit that answered instead of the one picked, by its bare name (an FM9 on an FM3's connection: 'FM9'), or null. */
  answeredAs: null,
  /* The adapter kept did not connect on the link's last try, and nothing has connected since (bleLink): the page offers another it can see (otherAdapterNow). */
  notThere: false,
  /* Android: the app is asking, once a second, whether Bluetooth has come on (waitForBluetoothOn). */
  waitingOn: false,
  /*
   * NOTHING AT ALL IS COMING BACK (16 November 2026): the adapter connected,
   * and bleLink's own first questions on a connection brought back not one
   * byte, and the connection is past its first seconds. The page's reset
   * card is drawn while it is up (screens/Bluetooth ResetCard). Down when the
   * unit answers (unitAnswered), never on a byte that is no answer, and at a
   * new round of the link (bleLink); not at a drop, which the card's first
   * step makes happen.
   */
  nothingBack: false,
  /* Where the reset card is: { unit, adapter (its id), step, done (the steps before it), at }, or null. Kept on the phone too (RESET_KEY), so closing the app, one of the steps, picks up where it was. */
  reset: null,
  /* When the unit answered with the reset card up: the card says so for a moment (clearResetBack). */
  resetBack: null,
  /* An adapter kept for another unit, the only one here, at a Connect for a unit with none of its own: { id, name, driver?, transport?, unit }, offered for one tap (takeOffered), never taken by itself. */
  offer: null
}

const UNIT_KEYS = BLE_UNITS.map((u) => u.key)
const SCAN_SECONDS = 10

let saved = { ...SAVED }
/*
 * ON LAST TIME, AND WAITING TO KNOW WHOSE PHONE THIS IS. True while the disk
 * says Bluetooth was on but nobody has said yet that this is Justin's account
 * (allowBluetooth, below): it stays off in the meantime, and his id turns it
 * on. The disk keeps saying on until a real answer, so a launch that never
 * learned whose phone it was costs nothing.
 */
let pendingOn = false
let now = { ...NOW }
let snapshot = { ...saved, ...now }
/* This round's look started on Android, so the module's list is what it heard (otherAdapterNow); a new round (bleLink's notThere back to false) starts with none. */
let lookedThisRound = false
const watchers = new Set()

function announce() {
  snapshot = { ...saved, ...now }
  for (const fn of [...watchers]) {
    try {
      fn(snapshot)
    } catch {
      // One listener cannot stop the others hearing it.
    }
  }
}

function keep() {
  /* An on held for an answer that is not in yet stays on, on disk: only a real no, or Stop, writes it off. */
  const disk = pendingOn ? { ...saved, on: true } : saved
  AsyncStorage.setItem(KEY, JSON.stringify(disk)).catch(() => {
    /* Costs the next launch these choices, and nothing else. */
  })
}

/*
 * WHAT A USB CABLE TOOK OVER FROM, kept under its own key so the settings
 * above keep their shape on the disk.
 *
 * "When unplugging the USB cable, it should automatically reconnect to the
 * last connected device" and "I also got stuck where I couldn't reconnect a
 * Bluetooth device again after connecting the USB cable" (Justin, 6
 * November 2026, Android). A cable chosen took the adapter's place, and the
 * Bluetooth adapter kept before it was gone for good: unplugged, the link
 * waited for the cable for ever ("Finding AM4…"), and the page's Connect
 * went back to waiting for it too, so no Bluetooth adapter could be
 * connected again. So when a cable takes over, what it took over from is
 * noted here:
 *
 *   - `adapter` and `unit`: the Bluetooth adapter kept before it, and the
 *     unit it was for (never a cable, never Apple's network session);
 *   - `from`: how the app was connected the moment the cable came in,
 *     'adapter' (Bluetooth on through that adapter) or 'computer'.
 *
 * lib/cablePlugIn goes back to it when the cable stays unplugged
 * (leaveCable), and the page's Connect and "Use a Bluetooth adapter
 * instead" use the adapter (adapterInsteadOfCable). Forgotten the moment a
 * Bluetooth adapter is chosen: it is the one kept then.
 */
const CABLE_KEY = 'fractal.bluetooth.cable'
const NO_CABLE_MEMO = { adapter: null, unit: null, from: null }
let beforeCable = { ...NO_CABLE_MEMO }
function keepBeforeCable() {
  AsyncStorage.setItem(CABLE_KEY, JSON.stringify(beforeCable)).catch(() => {
    /* Costs the next launch the way back, and nothing else. */
  })
}
function settleBeforeCable(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}
  const ok = s.adapter && typeof s.adapter.id === 'string' && s.adapter.id && isAdapter(s.adapter) && !isCable(s.adapter)
  return {
    adapter: ok ? keptAdapter(s.adapter) : null,
    unit: ok && UNIT_KEYS.includes(s.unit) ? s.unit : null,
    from: s.from === 'adapter' || s.from === 'computer' ? s.from : null
  }
}

/*
 * WHICH ADAPTER GOES WITH WHICH UNIT, kept under its own key so the settings
 * above keep their shape on the disk, as the cable's note does.
 *
 * "The picked unit was FM3, but the connected adapter (WIDI Jack) sits on
 * his AM4" (Justin's reports of 7 November 2026, iPhone): one adapter was
 * kept whatever the unit, so picking the FM3 and tapping Connect connected
 * the AM4's WIDI Jack for it, and Play said "Not answering · FM3" with
 * "Connected over Bluetooth, through WIDI Jack". So each unit keeps its own
 * adapter: picking a unit picks up the adapter kept for it (setBluetoothUnit),
 * or none, and Connect then finds one for it, as the first time. One adapter
 * is on one unit at a time: chosen for one unit, it is let go of by any
 * other. `saved.adapter` stays the one in use, for the unit picked, and
 * this mirrors it.
 */
const ADAPTERS_KEY = 'fractal.bluetooth.adapters'
let byUnit = {}
function keepByUnit() {
  AsyncStorage.setItem(ADAPTERS_KEY, JSON.stringify(byUnit)).catch(() => {
    /* Costs the next launch which adapter is whose, and nothing else. */
  })
}
function settleByUnit(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}
  const out = {}
  for (const key of UNIT_KEYS) {
    const a = s[key]
    if (a && typeof a.id === 'string' && a.id && isAdapter(a)) out[key] = keptAdapter(a)
  }
  return out
}
/* This unit's adapter is now `adapter` (or none): kept for it, and let go of by any other unit it was kept for, which is noted as a move (noteMoved). */
function keepFor(unit, adapter) {
  if (!unit) return
  const next = { ...byUnit }
  let from = null
  if (adapter) {
    for (const key of Object.keys(next)) {
      if (key !== unit && next[key]?.id === adapter.id) {
        delete next[key]
        from = key
      }
    }
    next[unit] = keptAdapter(adapter)
  } else delete next[unit]
  if (from && !isCable(adapter)) noteMoved(unit, adapter, from)
  if (JSON.stringify(next) === JSON.stringify(byUnit)) return
  byUnit = next
  keepByUnit()
}
/* The ids of the adapters kept for the other units: never chosen for this one by themselves (bleAdapters pickAdapter `taken`). */
const takenIds = () => new Set(Object.entries(byUnit).filter(([key, a]) => key !== saved.unit && a?.id).map(([, a]) => a.id))

/*
 * WHICH ADAPTER HAS ANSWERED WHICH UNIT, AND WHICH WAS JUST MOVED (16
 * November 2026), under its own key, as the adapters kept per unit are.
 *
 * Nothing at all coming back through a connected adapter is a stuck link
 * (Justin's WIDI Uhost that day, cured by Forget This Device and a restart of
 * the adapter) as much as swapped plugs, which give exactly the same zero
 * bytes. What tells the two apart is whether this adapter has ever answered
 * this unit: the reset steps (shared/bluetooth-gear resetSteps) put the plugs
 * last where it has, first where it never has, and one plug line beside the
 * restart where it was just moved from another unit, its cables plugged in
 * again.
 *
 *   - `answered`: { unit: { adapter id: 'YYYY-MM-DD' } }, the day the unit
 *     last answered over it (unitAnswered, from bleLink), the newest few per
 *     unit. Per pair, not on the adapter kept: keptAdapter keeps an
 *     adapter's id, name, driver and transport and nothing else, and an
 *     adapter moved away and back again is still one that has answered here.
 *   - `moved`: { unit: { id, from } }, an adapter taken from another unit's
 *     keeping for this one (keepFor), until it answers here.
 *
 * Nothing is seeded: an adapter with no record is one not known to have
 * answered, and the card asks whether it is the first time with it there,
 * and to check its plugs first (it never says it has not answered: the app
 * only has no record of it).
 */
/*
 * WHETHER AN FM9 HAS SAID IT HAS A NAM BLOCK, on this device.
 *
 * FM9 firmware 13.00 (in beta from 10 December 2026) brought the NAM Player
 * the Axe-Fx III got in firmware 33: two NAM blocks a preset, captures in
 * slots. An FM9 on firmware 12 has none of it, and the app cannot read an
 * FM9's firmware. So nothing about NAM is OFFERED on an FM9 (NAM in the list
 * of blocks to add, Swap for a NAM block, the capture tools' questions)
 * until a preset on an FM9 has listed a NAM block here once, over Bluetooth
 * or through a computer: the unit itself saying it knows the block. From
 * then on it is kept. A NAM block that IS in the preset is named and
 * switched for everybody whatever this says: the unit listed it.
 *
 * So an FM9 on older firmware is shown nothing new and sent nothing new.
 * The cost: on firmware 13 the first NAM block is added on the unit or in
 * FM9-Edit, and the help page says so (lib/namHelp).
 */
const FM9_NAM_KEY = 'fractal.fm9.nam'
let fm9Nam = false
/** Whether an FM9 has listed a NAM block on this device. */
export const fm9NamSeen = () => fm9Nam
/** An FM9 has just listed a NAM block: kept from now on. True the first time. */
export function noteFm9Nam() {
  if (fm9Nam) return false
  fm9Nam = true
  AsyncStorage.setItem(FM9_NAM_KEY, '1').catch(() => {
    /* Kept for this run all the same; the next preset with a NAM block says it again. */
  })
  /* As every other change is told (announce): each listener is handed the snapshot, and one that throws stops nobody else hearing. A bare call handed bleLink's listener nothing, which threw and left every screen after it untold (an independent read, before it went out). */
  announce()
  return true
}
/** The same, for a screen: redrawn when it turns true. */
export const useFm9Nam = () => useSyncExternalStore(subscribeBluetooth, fm9NamSeen, fm9NamSeen)

const HEARD_KEY = 'fractal.bluetooth.heard'
const HEARD_MAX = 8
const NO_HEARD = { answered: {}, moved: {} }
let heard = { ...NO_HEARD }
function keepHeard() {
  AsyncStorage.setItem(HEARD_KEY, JSON.stringify(heard)).catch(() => {
    /* Costs the next launch what has answered where, and the plugs come first again: nothing worse. */
  })
}
const DAY = /^\d{4}-\d{2}-\d{2}$/
/* The newest `HEARD_MAX` of one unit's, so the record never grows past a handful of rows. */
const newest = (rows) => Object.fromEntries(Object.entries(rows).sort(([, a], [, b]) => (a < b ? 1 : a > b ? -1 : 0)).slice(0, HEARD_MAX))
function settleHeard(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}
  const answered = {}
  const moved = {}
  for (const key of UNIT_KEYS) {
    const a = s.answered?.[key]
    if (a && typeof a === 'object') {
      const rows = Object.fromEntries(Object.entries(a).filter(([id, day]) => id && typeof day === 'string' && DAY.test(day)))
      if (Object.keys(rows).length) answered[key] = newest(rows)
    }
    const m = s.moved?.[key]
    if (m && typeof m.id === 'string' && m.id && UNIT_KEYS.includes(m.from) && m.from !== key) moved[key] = { id: m.id, from: m.from }
  }
  return { answered, moved }
}
/* An adapter taken from another unit's keeping for this one: its plugs may have moved with it. */
function noteMoved(unit, adapter, from) {
  const moved = { ...heard.moved, [unit]: { id: adapter.id, from } }
  if (moved[from]?.id === adapter.id) delete moved[from]
  heard = { ...heard, moved }
  keepHeard()
  logDebug('ble', `${adapterName(adapter) || 'the adapter'} was the ${unitName(from)}’s and is the ${unitName(unit)}’s now: until it answers there, its plugs are checked first`)
}
/** What is known of this adapter on this unit: the day it last answered there, or null, and the unit it was just moved from, or null. */
export const adapterHeard = (unit, id) => ({
  answered: (unit && id && heard.answered[unit]?.[id]) || null,
  movedFrom: unit && id && heard.moved[unit]?.id === id ? heard.moved[unit].from : null
})
/* The same adapter under a new id (sameAdapterBack, from chooseAdapter): what it has answered goes with it, and so does the reset card's place. */
function carryHeard(was, id) {
  if (!was || !id || was === id) return
  if (now.reset?.adapter === was) keepReset({ ...now.reset, adapter: id })
  let changed = false
  const answered = { ...heard.answered }
  for (const [unit, rows] of Object.entries(answered)) {
    if (rows[was] && !rows[id]) {
      answered[unit] = newest({ ...rows, [id]: rows[was] })
      changed = true
    }
  }
  const moved = { ...heard.moved }
  for (const [unit, m] of Object.entries(moved)) {
    if (m.id === was) {
      moved[unit] = { ...m, id }
      changed = true
    }
  }
  if (!changed) return
  heard = { answered, moved }
  keepHeard()
}

/*
 * WHERE THE RESET CARD IS, kept on the phone too: one of its steps is
 * closing the app, and opening it again starts the card where it was, for
 * the same unit and adapter, within RESET_KEEP_MS. Gone when the unit
 * answers.
 */
const RESET_KEY = 'fractal.bluetooth.reset'
export const RESET_KEEP_MS = 30 * 60 * 1000
const RESET_STEPS = Object.keys(RESET_TITLES)
function keepReset(next) {
  now = { ...now, reset: next }
  AsyncStorage.setItem(RESET_KEY, JSON.stringify(next)).catch(() => {
    /* Costs a reopened app the card's place: it starts at its first step. */
  })
}
function settleReset(raw) {
  const r = raw && typeof raw === 'object' ? raw : null
  if (!r || !UNIT_KEYS.includes(r.unit) || typeof r.adapter !== 'string' || !r.adapter || !RESET_STEPS.includes(r.step) || !Number.isFinite(r.at)) return null
  return { unit: r.unit, adapter: r.adapter, step: r.step, done: Array.isArray(r.done) ? r.done.filter((k) => RESET_STEPS.includes(k)) : [], at: r.at }
}
/* The card's place, when it is this unit's and this adapter's and not long ago. */
const resetHere = () => {
  const r = now.reset
  return r && r.unit === saved.unit && r.adapter === saved.adapter?.id && Date.now() - r.at < RESET_KEEP_MS ? r : null
}
/**
 * The reset card's step now, of `keys` (its steps, in order): where it was
 * left; where that step is not one of these (the plugs, which a card shows
 * only for an adapter that has answered here, or Forget where Apple's screen
 * is kept shut), the first of them not done yet.
 */
export function resetStepNow(keys) {
  const list = Array.isArray(keys) ? keys : []
  const r = resetHere()
  if (!r) return list[0] ?? null
  if (list.includes(r.step)) return r.step
  /*
   * Else the first of the card's steps not done yet, so a place saved in
   * another order (an older copy of the app, before "Another device may have
   * it" came first) never walks the steps already done again, and never
   * skips one not done (an independent read, 2 December 2026); with every
   * one done, the last, the report.
   */
  return list.find((k) => !r.done.includes(k)) ?? list[list.length - 1] ?? null
}
/** The steps done before the one showing, in order: for the report's first line. */
export const resetDone = () => resetHere()?.done || []
/** Still nothing: the card's next step, and the log says which was done. The step the card is on stays the last. */
export function resetStillNothing(keys) {
  const list = Array.isArray(keys) ? keys : []
  if (!saved.unit || !saved.adapter || !list.length) return null
  const at = resetStepNow(list)
  const done = [...resetDone().filter((k) => k !== at), at]
  /* The first not done: in the card's own order that is the one after it; after a place saved in another order, never one done already. */
  const next = list.find((k) => !done.includes(k)) ?? list[list.length - 1]
  keepReset({ unit: saved.unit, adapter: saved.adapter.id, step: next, done, at: Date.now() })
  logDebug('ble', `reset steps: still nothing after “${RESET_TITLES[at]}”; next, “${RESET_TITLES[next]}”`)
  announce()
  return next
}
/*
 * THE CARD'S "ANSWERING AGAIN" IS UP FOR RESET_BACK_MS, and then goes by
 * itself, here, whichever screen is showing: the page's own timer ran only
 * while the page was open, so a unit that answered while the player was on
 * Play left it set, and the line came up on the next visit to the page,
 * perhaps an hour later.
 */
export const RESET_BACK_MS = 8000
let backTimer = null
/** The card's "answering again" has been seen, or its moment is over: it goes. */
export function clearResetBack() {
  if (backTimer) clearTimeout(backTimer)
  backTimer = null
  if (!now.resetBack) return
  now = { ...now, resetBack: null }
  announce()
}

/**
 * THE UNIT ANSWERED over the adapter in use, on this connection (bleLink:
 * its first questions answered, or the rig's word going to 'present'). The
 * record says this adapter has answered this unit, today, and it is no
 * longer one just moved here; nothing coming back is over, and a reset card
 * that was up says the unit is back, and the log says on which step. Never
 * for a unit on a USB cable, which has no plugs or pairing to remember.
 */
export function unitAnswered() {
  const unit = saved.unit
  const a = saved.adapter
  if (!unit || !a) return
  let changed = false
  if (!isCable(a)) {
    const day = new Date().toISOString().slice(0, 10)
    if (heard.answered[unit]?.[a.id] !== day) {
      heard = { ...heard, answered: { ...heard.answered, [unit]: newest({ ...(heard.answered[unit] || {}), [a.id]: day }) } }
      changed = true
    }
    if (heard.moved[unit]?.id === a.id) {
      const { [unit]: _gone, ...moved } = heard.moved
      heard = { ...heard, moved }
      changed = true
    }
    if (changed) keepHeard()
  }
  const was = resetHere()
  if (was) {
    const before = was.done.map((k) => `“${RESET_TITLES[k]}”`).join(', ')
    logDebug('ble', `the ${unitName(unit)} answers again, with the reset steps on “${RESET_TITLES[was.step]}”${before ? ` (done before it: ${before})` : ''}`)
    keepReset(null)
  }
  const up = now.nothingBack
  if (up) {
    logDebug('ble', `the ${unitName(unit)} answers: nothing coming back is over`)
    now = { ...now, nothingBack: false, resetBack: Date.now() }
    if (backTimer) clearTimeout(backTimer)
    backTimer = setTimeout(clearResetBack, RESET_BACK_MS)
  }
  if (changed || was || up) announce()
}

/*
 * THE ADAPTER AS IT IS KEPT: its id and name, on an iPhone the driver that
 * owns it, and on Android how it is reached (`transport`, 'usb' for a unit
 * on a USB cable, from the build that lists them), so the next launch
 * judges it as the list does (restoreBluetooth, bleAdapters
 * isNetworkSession and isCable). Without the driver, a port on Apple's
 * Bluetooth or USB driver whose name looks like the network session would
 * be kept by the list and forgotten at every launch, and a unit on a USB
 * cable would be called an adapter at every launch. The two driver names
 * are the real ones since Justin's logs of 27 to 29 October 2026
 * (bleAdapters USB_DRIVER and BLUETOOTH_DRIVER).
 *
 * An adapter kept before 1.89.27 has its id and name only (his AM4 on its
 * cable among them): refreshKeptAdapter, below, fills the rest in from the
 * list the moment it connects.
 */
const keptAdapter = (a) => ({
  id: a.id,
  name: typeof a.name === 'string' ? a.name : '',
  ...(typeof a.driver === 'string' && a.driver ? { driver: a.driver } : {}),
  ...(typeof a.transport === 'string' && a.transport ? { transport: a.transport } : {})
})

/** Whatever was on disk, made safe: storage can hold an older shape, or nonsense. */
function settle(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}
  const adapter = s.adapter && typeof s.adapter.id === 'string' && s.adapter.id ? keptAdapter(s.adapter) : null
  const methods = {}
  for (const key of UNIT_KEYS) {
    if (s.methods?.[key] && typeof s.methods[key] === 'object') methods[key] = perUnit(settleMethods(s.methods[key]))
  }
  const ch = Number(s.pcChannel)
  return {
    on: s.on === true,
    unit: UNIT_KEYS.includes(s.unit) ? s.unit : null,
    adapter,
    pcChannel: Number.isInteger(ch) && ch >= 1 && ch <= 16 ? ch : 1,
    methods
  }
}

/* The wire carries the MIDI number with the rest; on disk it is kept once, for the phone. */
const perUnit = (m) => {
  const { pcChannel: _drop, ...rest } = m || {}
  return rest
}

/* ------------------------------------------------------------------ */
/* The native module                                                   */
/* ------------------------------------------------------------------ */

let native
/** FractalBleMidi, or null in any build that does not carry it. Asked once. */
function ble() {
  if (native !== undefined) return native
  try {
    native = requireOptionalNativeModule('FractalBleMidi')
  } catch {
    native = null
  }
  return native
}

let supportedAnswer
/**
 * Whether this phone can do Bluetooth (beta) at all: the module is in the
 * build, and the phone has Bluetooth MIDI (not the simulator, not an Android
 * phone without MIDI or Bluetooth LE). False on any doubt, and the card and
 * the page are only shown when it is true.
 */
export function bluetoothSupported() {
  if (supportedAnswer !== undefined) return supportedAnswer
  try {
    supportedAnswer = ble()?.supported?.() === true
  } catch {
    supportedAnswer = false
  }
  return supportedAnswer
}

/* Who is listening to each of the module's events from here, so the list can be handed to them the moment it can first be read (midiReady, below). */
const hearers = new Map()
/** One listener on the module's events; a remover that is safe to call twice. */
export function onAdapter(event, fn) {
  const mod = ble()
  if (!mod?.addListener) return () => {}
  let sub = null
  try {
    sub = mod.addListener(event, fn)
  } catch {
    sub = null
  }
  if (!hearers.has(event)) hearers.set(event, new Set())
  hearers.get(event).add(fn)
  return () => {
    hearers.get(event)?.delete(fn)
    try {
      sub?.remove?.()
    } catch {
      // Removing twice is not a failure worth reporting.
    }
    sub = null
  }
}

/*
 * WHAT TO ALLOW, IN ANDROID'S OWN WORDS FOR THIS PHONE. Android 12 and newer
 * asks for "Nearby devices". Android 11 and older asks for Location instead
 * (the module asks for what the phone has: FractalBleMidiModule.kt), and
 * finds nothing at all while the phone's Location is switched off, without
 * saying why. Only ever telling an older phone about Nearby devices sent its
 * owner looking for a setting it does not have.
 *
 * AND AN IPHONE'S, now that it can tell (findAdapters, below). There it is
 * one switch, on Fractal Remote's own page in the iPhone's Settings, which
 * is the page the Open Settings button goes to. "The iPhone's Settings" and
 * not just "Settings": this app has a Settings screen of its own, and the
 * line is shown inside it.
 *
 * NO PATH THROUGH THE iPHONE'S MENUS, because iOS 18 moved it. Since then
 * every app's page is under Settings → Apps, and the main list no longer has
 * Fractal Remote in it at all; on iOS 16 and 17, which this app still
 * installs on, the page is in the main list and there is no Apps. The last
 * version of this line picked one path or the other by the version number
 * the phone reported, which is two sentences to keep right for one switch.
 * "Fractal Remote's page" is true on every version, and Open Settings opens
 * exactly that page on every version (Linking.openSettings), so the line
 * leans on the button — and the button is drawn wherever this line is: the
 * Bluetooth page and the waiting screen (App.js).
 *
 * NOT ALLOWED IS NOT BLOCKED. 'restricted' is iOS saying the choice is not
 * this phone's owner's to make here: Screen Time, or a profile from whoever
 * manages the phone (a school or a company). Fractal Remote's own page has
 * no switch that can undo that, so RESTRICTED_WORDS says where the block
 * lives instead, and promises nothing about the app's page — and no Open
 * Settings button is offered for it, because the page it opens cannot help.
 */
const OLD_ANDROID = Platform.OS === 'android' && Number(Platform.Version) < 31
export const ALLOW_WORDS =
  Platform.OS === 'ios'
    ? 'Bluetooth isn’t allowed for Fractal Remote. Tap Open Settings and switch Bluetooth on'
    : OLD_ANDROID
      ? 'Allow Location for Fractal Remote in Android’s settings, and turn Location on'
      : 'Allow Nearby devices for Fractal Remote in Android’s settings'
/*
 * THE DEVICE IN HAND, NOT "THIS iPHONE". An iPad with Bluetooth MIDI opens
 * the page too, now that it is not one man's iPhone, so the words name the
 * device (lib/device-word deviceNoun: phone or iPad here, set by
 * lib/thisDevice before this file loads), the same as the rest of the app.
 */
export const RESTRICTED_WORDS = `Bluetooth is blocked for Fractal Remote on this ${deviceNoun()}, by Screen Time or by whoever manages it, so Fractal Remote can’t turn it on. Look in the ${deviceNoun()}’s Settings → Screen Time → Content & Privacy Restrictions for Bluetooth Sharing, or ask whoever manages the ${deviceNoun()}`

/*
 * APPLE'S MIDI, FIRST TOUCHED ON THE MAIN THREAD (an iPhone or iPad).
 *
 * "I had to force close the app and was having trouble connecting with
 * Bluetooth, AGAIN" (Justin, 9 December 2026; and 22 November, 1 December).
 * Every copy that could not find its adapter had begun with the app's own
 * restart for a new version (the log's `began:`), and one opened from closed
 * found it in seconds. In the stuck copy Apple's screen connected the
 * adapter and the app's list never showed it, a new MIDI client changed
 * nothing, and neither did MIDIRestart (renewMidi, below).
 *
 * WHY, PROVEN ON TWO OF GITHUB'S MACS AND IN AN iOS 27 SIMULATOR
 * (mobile/midi-thread-check, macOS 15 and 26 and iOS 27.2, 9 December 2026). CoreMIDI keeps a PROCESS's list of devices up
 * to date through the run loop of the thread that first touched CoreMIDI in
 * that process (Apple's own header says its notifications come "on the run
 * loop which was current when MIDIClientCreate was first called"). The
 * module's devices() is a synchronous function, so it runs on React
 * Native's JavaScript thread, and it was the first thing to touch CoreMIDI
 * (lib/cablePlugIn reads the list as the app starts). A restart from inside
 * the app ends that JavaScript thread and starts another. From then on, in
 * that process, the list is frozen: in the check, a device published after
 * the first thread had ended was never seen, by the old client, a new one
 * on the main thread, a new one on a new thread, or after MIDIRestart. With
 * the first touch made on the main thread, whose run loop lasts as long as
 * the process, every device was seen whatever other threads came and went.
 *
 * SO THE FIRST TOUCH IS MADE ON THE MAIN THREAD. A build that can
 * (`renews`: 2.3.5 and later, every iPhone copy an update reaches) is asked
 * for renew(false), which the module runs on the main queue and which ends
 * by making its MIDI client there. Until it has answered, nothing else here
 * that reaches CoreMIDI off the main thread is called: devices() (the list
 * reads as empty for that moment, and the module sends the list itself
 * 0.3 s after, as after any change) and connect(). It is asked for by the
 * first of them to be called, so nothing is made for anybody who never
 * reaches the list (signed out, the demo): they are as they were, and so
 * are a build that cannot, and Android. The link's own first look waits for
 * it (lib/bleLink tryConnect), and so does Connect (findAdapters).
 *
 * WHAT IT DOES NOT MEND: the copy this update arrives in by a restart. That
 * process first touched CoreMIDI under the old code, on a thread the
 * restart has just ended, so it wants one close and open. The same once for
 * every install of a store build made before this (2.3.5): its built-in
 * copy runs first, reads the list on the JavaScript thread, and the first
 * Restart now in that run lands in a stuck copy, until an iPhone build
 * carries this inside it. A copy that takes its update when opened from
 * closed never meets either.
 *
 * NOT SEEN ON A PHONE, AND NOT SETTLED. The check ran on Macs and in a
 * simulated iPhone, with virtual ports. A skeptic's read of 35 reports
 * found every stuck copy it could classify began with a restart and none
 * opened from closed was ever stuck, and one run that does not fit: on 7
 * November 2026 a copy that began with a restart listed a new adapter
 * twenty minutes later. So this is the best explanation, not a known
 * cause, until a log shows it: "MIDI made on the main thread" in a run
 * opened from closed, then, in the run that began with a restart after it,
 * an adapter that was not connected at the restart listed and answering.
 * CLAUDE.md has the whole of it.
 */
const MIDI_READY_MS = 4000
let midiMade = Platform.OS !== 'ios'
let midiMaking = null
/* How the first asking ended, for whoever asks after it: true only where the module made its client on the main thread in time. */
let midiOnMain = false
/** Whether Apple's MIDI has been made on the main thread, or never will be here (Android, a build that cannot): the list may be read. */
export const midiIsReady = () => midiMade
/**
 * Make it so, once, and say when it is. Resolves true where the module made
 * its MIDI client on the main thread, false where it could not be asked,
 * failed, or did not answer in MIDI_READY_MS (then everything is as it was
 * before this: nothing is ever left waiting on it). Asked again later, it
 * answers how that first asking ended.
 */
export function midiReady() {
  if (midiMade) return Promise.resolve(midiOnMain)
  if (midiMaking) return midiMaking
  let mod = null
  let can = false
  try {
    mod = ble()
    can = mod?.renews?.() === true && typeof mod.renew === 'function'
  } catch {
    can = false
  }
  if (!can) {
    midiMade = true
    return Promise.resolve(false)
  }
  const asked = Date.now()
  let late = null
  let gaveUp = false
  /* `ran`: the module's renew answered at all, so its first act, letting go of whatever was connected, happened (whether or not it then made a client). */
  const done = (ok, what, ran = false) => {
    if (late) clearTimeout(late)
    late = null
    if (!midiMade) {
      midiMade = true
      midiOnMain = ok === true
      /* A build whose module makes its client on the main thread whoever asks (`mainFirst`, the 3.0 builds on): a first asking that failed here is no first touch off it. */
      let itself = false
      try {
        itself = mod?.mainFirst?.() === true
      } catch {
        itself = false
      }
      logDebug('ble', ok ? 'MIDI made on the main thread, before anything else asked for it' : itself ? 'MIDI was not made by the app’s first asking; this build makes it on the main thread itself' : 'MIDI was not made on the main thread first', `${what}; ${Date.now() - asked} ms`)
      listNow()
    } else if (ran && gaveUp) {
      ranLate(what, Date.now() - asked)
    }
    midiMaking = null
    return midiOnMain
  }
  midiMaking = new Promise((settle) => {
    late = setTimeout(() => {
      gaveUp = true
      settle(done(false, `no answer in ${MIDI_READY_MS} ms, so the list is read as it always was`))
    }, MIDI_READY_MS)
    let going = null
    try {
      going = mod.renew(false)
    } catch (err) {
      settle(done(false, String(err?.message || err)))
      return
    }
    /*
     * THE ANSWER IS JUDGED, not only that it came. The module's renew
     * resolves with what it did, and where it could not make a client it
     * says "NOT made": that is not MIDI made on the main thread, and the
     * log's line, the one read first in a stuck log, must not say it was
     * (an independent read, before it went out).
     */
    Promise.resolve(going).then(
      (said) => settle(done(!/NOT made/.test(String(said)), String(said), true)),
      (err) => settle(done(false, String(err?.message || err)))
    )
  })
  return midiMaking
}

/*
 * THE RENEW RAN AFTER IT HAD BEEN GIVEN UP ON. It was queued for the main
 * thread and the main thread did not get to it in MIDI_READY_MS (a stall at
 * launch); the app went on without it, and may have connected its adapter
 * since. The module's renew BEGINS by letting go of whatever is connected,
 * and says nothing when it does (its own disconnect, by design), so the
 * page would say connected with nothing connected under it, every tap
 * refused, and nobody looking again. So it is said here, as the drop it
 * is: in the log, to everything listening for the adapter's state (the
 * link looks again at once), and the list is handed round afresh. An
 * independent read found it, before it went out; rare, since it takes a
 * main thread that does not START a queued block for four seconds.
 */
function ranLate(what, ms) {
  const reason = 'MIDI was made afresh after the app had stopped waiting for it'
  logDebug('ble', reason, `${what}; ${ms} ms. Whatever was connected was let go of by it: looking again`)
  for (const fn of [...(hearers.get('onState') || [])]) {
    try {
      fn({ state: 'disconnected', reason })
    } catch {
      // One listener cannot stop the others hearing it.
    }
  }
  listNow()
}

/*
 * WHOEVER READ AN EMPTY LIST IN THAT MOMENT IS HANDED THE REAL ONE, the way
 * the module hands a list on: to everything listening for it here (the cable
 * watch, which reads the list once as it starts; the link; the Bluetooth
 * page) and to the page's own snapshot. On every outcome: the module sends
 * its own list 0.3 s after a renew that ran, and sends nothing at all when
 * the renew failed or never answered, which would have left a unit already
 * on a USB cable unseen until CoreMIDI next changed (an independent read,
 * before it went out).
 */
function listNow() {
  const devices = adapterDevices()
  for (const fn of [...(hearers.get('onDevices') || [])]) {
    try {
      fn({ devices })
    } catch {
      // One listener cannot stop the others hearing it.
    }
  }
  announce()
}

/** The adapters the module can see now. Empty on any trouble, and on an iPhone for the moment before its MIDI has been made on the main thread (midiReady). */
export function adapterDevices() {
  if (!midiMade) {
    midiReady()
    /* A build that cannot be asked is settled at once, and read as it always was. */
    if (!midiMade) return []
  }
  try {
    const list = ble()?.devices?.()
    return Array.isArray(list) ? list.filter(isAdapter) : []
  } catch {
    return []
  }
}


/** Connect to one adapter by its id. True when the module says it took. */
export async function connectAdapter(id) {
  const mod = ble()
  if (!mod?.connect) return false
  /* The module's connect runs off the main thread and makes the MIDI client if there is none: never ahead of midiReady. */
  if (!midiMade) await midiReady()
  return (await mod.connect(String(id))) === true
}

/** Let go of the adapter. The module says nothing back: this phone asked for it. */
export function releaseAdapter() {
  try {
    ble()?.disconnect?.()
  } catch {
    // Already gone is gone.
  }
}

/* ------------------------------------------------------------------ */
/* The settings                                                        */
/* ------------------------------------------------------------------ */

/** What is kept, as it is now. Read by bleLink; the page uses useBluetooth. */
export const bluetoothSettings = () => saved

/** Where the link to the adapter stands ('connected', 'connecting', …), for lib/updates.js, which reads it outside a screen. */
export const bluetoothPhase = () => now.phase

/** For bleLink, which owns the link: what is happening, told to the page. */
export function noteBluetooth(patch) {
  /* A new round of the link's tries, or none (bleLink): what the last look heard is not "here" in it (otherAdapterNow). */
  if (patch && 'notThere' in patch && !patch.notThere) lookedThisRound = false
  now = { ...now, ...patch }
  announce()
}

export function subscribeBluetooth(fn) {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

const read = () => snapshot
const readOn = () => snapshot.on
const readTrouble = () => snapshot.trouble
const readUnit = () => snapshot.unit ?? null
const readAnsweredAs = () => snapshot.answeredAs ?? null
const readWaitingOn = () => snapshot.waitingOn === true

/** The settings and what is happening now, redrawn whenever either changes. For the Bluetooth page. */
export const useBluetooth = () => useSyncExternalStore(subscribeBluetooth, read, read)

/*
 * ONLY WHETHER IT IS ON, for everything outside the page. The whole snapshot
 * is a new object at every change — each adapter the scan finds, each change
 * to an iPhone's list of MIDI ports once Find has been pressed — and a screen
 * reading it redraws for every one, even with Bluetooth off. A true or false
 * that has not changed redraws nothing.
 */
export const useBluetoothOn = () => useSyncExternalStore(subscribeBluetooth, readOn, readOn)

/** The unit picked on the Bluetooth page ('fm9'), or null: for the tuner, whose quiet line names the unit and its setting. A word, so it redraws only when it changes. */
export const useBluetoothUnit = () => useSyncExternalStore(subscribeBluetooth, readUnit, readUnit)

/** The unit that answered instead of the one picked, by its bare name, or null: for Play's Bluetooth note, which offers no Connect again once another unit has answered. A word, so it redraws only when it changes. */
export const useBluetoothAnsweredAs = () => useSyncExternalStore(subscribeBluetooth, readAnsweredAs, readAnsweredAs)

/** Whether the app is waiting for Bluetooth to come on (waitForBluetoothOn): the page says the search starts by itself only while it is. A true or false. */
export const useWaitingForBluetooth = () => useSyncExternalStore(subscribeBluetooth, readWaitingOn, readWaitingOn)

/** What stands between the phone and the adapter, or null: for the waiting screen. A word, so it redraws only when it changes. */
export const useBluetoothTrouble = () => useSyncExternalStore(subscribeBluetooth, readTrouble, readTrouble)

/** Whether nothing at all is coming back through the adapter (NOW nothingBack): Play's note leads with it, and opens the page's reset card. A true or false. */
const readNothingBack = () => snapshot.nothingBack === true
export const useNothingBack = () => useSyncExternalStore(subscribeBluetooth, readNothingBack, readNothingBack)

/*
 * AN IPHONE WHOSE ADAPTER HAS GONE, AND A TRY HAS MISSED IT: for the waiting
 * screen, which then offers Look for the adapter again at once. A customer's
 * report of 13 November 2026: an iPhone back at the rig after three hours,
 * the adapter no longer connected to it, and for the first fifteen seconds
 * the only button under "Finding WIDI Core Bluetooth…" was Use the computer
 * instead. Only Apple's screen brings an adapter back to an iPhone
 * (adapterAway), so the button that opens it does not wait. Never with
 * something else known to be in the way (Bluetooth not allowed), which the
 * screen says instead, never where Apple's screen stays shut, and never for
 * a unit on a USB cable (opensApplesScreen). A true or false.
 */
const readAdapterGone = () => saved.on === true && now.phase === 'connecting' && now.notThere === true && !now.trouble && opensApplesScreen()
export const useAdapterGone = () => useSyncExternalStore(subscribeBluetooth, readAdapterGone, readAdapterGone)

/*
 * WHO MAY USE IT: JUSTIN'S ACCOUNT ON EVERY COPY, AND EVERYBODY ELSE ONLY ON
 * A COPY BUILT TO OPEN IT.
 *
 * "Is there any way to just get the Bluetooth on the developers mode for my
 * own phone? I just feel like it's not ready to have public." (11 October
 * 2026.) The day before, it had gone out as a public beta for everybody who
 * had unlocked the app. From then the Settings row and the page were drawn
 * only for the account that opens his Developer pages (isAdmin, lib/
 * admin.js). Then, 25 October: it has worked from an iPhone and from an
 * Android phone, and it is to reach customers in the next store version.
 *
 * So the answer is the rule in ble-rule.js (bluetoothOpen): his account,
 * yes, everywhere; anybody else, yes only when the version BUILT INTO THIS
 * COPY (lib/storeVersion installedStoreVersion, read once, below) is at or
 * above the store version that opens it, which is null on both phones until
 * the build pull request sets it. Every copy that exists today says no to a
 * customer. And this is the switch's half: for anybody it says no to,
 * Bluetooth goes off and STAYS off. setBluetooth will not turn it on, and
 * the pick-up from last time will not either, so a customer who turned it
 * on during that one public day is put back on the computer at their next
 * launch, with the unit and the adapter they chose still kept for the day
 * it opens.
 *
 * AND A CUSTOMER GETS THE UNITS THIS COPY OPENS (ble-rule.js
 * UNITS_FROM_STORE): all five on the store version that opens Bluetooth,
 * each keyed to that version, so a unit added later reaches only the copies
 * built to open it. The page offers them (offeredUnits), and Connect and
 * the pick-up refuse any other. A unit kept from before that they are not
 * offered (one the page offers later, picked on a copy that opens it) is
 * CLEARED, on disk too, but only where Bluetooth is open to the account
 * signed in, where the page would otherwise show it under chips without
 * it. On a copy that keeps it closed it is kept as it was, because nothing
 * can use it there anyway, and clearing it would buy nothing. His account
 * keeps every unit the page knows.
 *
 * Asked by App.js, with the id of THE SESSION KEPT ON THE PHONE (haveSession),
 * never currentAccount(): that one asks the account server over the
 * internet, and with no signal at a gig it answers nobody, which would switch
 * his own Bluetooth off exactly where it is for. Asked at launch, before the
 * link starts, and again whenever who is signed in can have changed: signing
 * in, signing out, another account, the demo ending.
 *
 * THREE ANSWERS, NOT TWO. Yes is his account's id. No is ANOTHER REAL
 * ACCOUNT'S id, or a sign-out somebody asked for (Sign out, Delete account,
 * the paywall's way back and its demo, heading for the sign-in screen: App.js
 * says so with `signedOut`). Anything else is NOT KNOWN — no session on the
 * phone, or an id that is not an account's — and not known is not a no:
 *
 *   - yes: on, if it was on last time (the pick-up holds it until now);
 *   - no: off, and the off written down, unit and adapter kept;
 *   - not known: off for now, in memory only. The phone's storage still says
 *     on, so his phone that lost its sign-in without him asking is back on
 *     Bluetooth at the next launch that knows it is his.
 *
 * A sign-in that ran out at a gig with no signal to renew it is not one of
 * those any more: haveSession answers with its id (relay.js keptSession),
 * so his is a yes there, as it should be, and nothing here treats it apart.
 * No session now means none on the phone at all: one the account service
 * turned away, or a phone that could not read its own.
 *
 * Whichever of the pick-up and the answer lands first, Bluetooth is on only
 * once the answer is yes.
 *
 * HIDING, NOT A LOCK, and it never needs to be one: over Bluetooth the phone
 * talks to the player's own unit and nothing else, so there is no server to
 * keep anybody out of. What it decides is who is shown a feature that is not
 * finished. And nothing in here touches the native module for anybody it
 * says no to: no Bluetooth question is ever put to a customer's phone.
 *
 * NOT TO BE OPENED TO CUSTOMERS BY AN UPDATE. Switching it on for everybody
 * is a new store version whose review notes say so, never an over-the-air
 * update (CLAUDE.md says why: Apple's 2.5.19, 2.3.1(a) and its licence
 * 3.3.1(C), and Google's rule on features activated remotely). Which is why
 * the copy decides it, by a number no update can change, and never the
 * account or anything an update sends.
 */
let allowed = null
const readAllowed = () => allowed
/* Whether the account signed in here is his, so every unit is offered: false for anybody else, and for nobody known. */
let allUnits = false

/* Whether this account is offered this unit on this copy (ble-rule.js unitOffered): his, every unit; anybody else's, the units this copy's built-in version opens. */
const offered = (unit) => unitOffered(unit, { admin: allUnits, platform: Platform.OS, installed: builtInVersion() })

/*
 * THE VERSION BUILT INTO THIS COPY, read once (lib/storeVersion: the app
 * config inside the binary, which an update never touches). Never
 * APP_VERSION or expoConfig, which are the update's number. Null when the
 * copy cannot say, and the rule takes null as closed.
 */
let installed
export const builtInVersion = () => {
  if (installed === undefined) installed = installedStoreVersion()
  return installed
}

/**
 * Whether Edit opens over Bluetooth on the unit picked, for the account
 * signed in here, on this copy (ble-rule.js editOffered): his account on a
 * unit whose editing is built; anybody else's on a copy whose built-in
 * version opens it. Asked by the wire at every request and by Play's Edit
 * button, never kept, so it goes the moment the account does.
 */
export const editOverBluetooth = (unit = wireUnit()) =>
  allowed === true && editOffered(unit, { admin: allUnits, platform: Platform.OS, installed: builtInVersion() })

/**
 * Whether the unit picked is one whose Edit is built over Bluetooth and a
 * USB cable (ble-rule.js EDIT_UNITS: the AM4, FM3, FM9 and Axe-Fx III),
 * whoever it is open to. Where it is built and not open here, Play's Edit
 * stays and says why (App.js editExplained, lib/editWords). Never the VP4,
 * which has no knob editing anywhere, nor a unit not listed.
 */
export const editBuiltFor = (unit = wireUnit()) => EDIT_UNITS.includes(unit)

/** Whether this copy opens Bluetooth (beta) to customers, whoever is signed in: the log's head, and the purchase page. */
export const openForCustomersHere = () => bluetoothOpen({ platform: Platform.OS, installed: builtInVersion(), admin: false })

const OFF_FOR_OTHERS = 'Bluetooth is not open to this account in this version of the app, so it is off'

/* On or off for now, in memory only: the switch, the page, the redraw. Nothing written to the phone's storage. */
function holdOn(on) {
  saved = { ...saved, on }
  setSwitch({ on })
  now = { ...now, phase: on ? 'idle' : 'off' }
  announce()
}

/**
 * For App.js: the id of the session kept on this phone, or nothing when
 * nobody is signed in. `signedOut` when somebody has just signed out, so the
 * off is written down rather than held (see THREE ANSWERS, above).
 */
export function allowBluetooth(id, { signedOut = false } = {}) {
  const was = allowed
  const wasAll = allUnits
  allowed = accountId(id) ? bluetoothOpen({ platform: Platform.OS, installed: builtInVersion(), admin: isAdmin(id) }) : null
  allUnits = allowed !== null && isAdmin(id)
  /* A unit kept from before that this account is not offered: let go below, only where Bluetooth is open to it (see AND A CUSTOMER GETS THE UNITS THIS COPY OPENS). */
  const drop = allowed === true && !!saved.unit && !offered(saved.unit)
  if (allowed === true) {
    /* On last time, and open to this account: on now, as the pick-up would have, and nothing to write — the disk already says on. */
    if (pendingOn) {
      pendingOn = false
      if (!saved.on && saved.unit && !drop && bluetoothSupported()) {
        logDebug('ble', `Bluetooth is on, for the ${unitName(saved.unit)}`)
        holdOn(true)
      }
    }
  } else if (allowed === false || signedOut) {
    if (saved.on || pendingOn) {
      logDebug('ble', OFF_FOR_OTHERS)
      setBluetooth(false)
    }
  } else if (saved.on) {
    /* Not known: off for now, and still on on disk, for the next answer that is his. */
    logDebug('ble', 'Bluetooth is off until this phone knows whose account it is')
    pendingOn = true
    holdOn(false)
  }
  if (drop) letGoOfUnit()
  if (allowed !== was || allUnits !== wasAll) announce()
  return allowed === true
}

/* The unit kept is one this account is not offered: Bluetooth off if it was on with it, and the unit forgotten, on disk too. */
function letGoOfUnit() {
  if (saved.on) setBluetooth(false)
  logDebug('ble', `the ${unitName(saved.unit)} is not offered over Bluetooth to this account: the unit is cleared`)
  saved = { ...saved, unit: null }
  keep()
  announce()
}

/** Whether the account signed in here may use Bluetooth (beta): true only once App.js has said yes. */
export const bluetoothAllowed = () => allowed === true

/** The units the page offers this account, in the page's order: every unit the page knows for his, the ones this copy opens for a customer. */
export const offeredUnits = () => BLE_UNITS.filter((u) => offered(u.key))

/** The same, redrawn when it changes: for the Settings row and the page, which appear and go with signing in. */
export const useBluetoothAllowed = () => useSyncExternalStore(subscribeBluetooth, readAllowed, readAllowed) === true

/**
 * Whether the account signed in here is his (isAdmin of the sign-in kept on
 * the phone): every unit, and the full version as mayDrive reads it
 * (unlock-rule mayDriveBluetooth). False for anybody else, and for nobody known.
 */
export const bluetoothAdmin = () => allUnits
const readAdmin = () => allUnits
/** The same, redrawn when it changes: for the gate over the row, the page and Connect. */
export const useBluetoothAdmin = () => useSyncExternalStore(subscribeBluetooth, readAdmin, readAdmin) === true

/**
 * Pick the settings up from last time.
 *
 * ON ONLY WHERE IT CAN WORK. A phone that had it on and is now running a
 * build without the module (Expo Go, or a store build from before the module
 * went into one) comes back with it OFF, whatever the disk says: otherwise
 * every request would be refused by a Bluetooth wire that can never connect,
 * and the app would be dead. The module is not asked anything unless the
 * disk says the mode was on.
 *
 * And on only once the answer is yes (see allowBluetooth). A no that is
 * already in turns it off and writes the off back, as Stop would. With no
 * answer yet — the ordinary case, since App.js asks a moment after this
 * starts — it is held: off for now, nothing written, and the yes switches it
 * on, before the link starts. Nothing is asked of the module while it is
 * held, so a phone that turns out not to be his has been asked nothing.
 */
export async function restoreBluetooth() {
  const before = JSON.stringify(saved)
  let refused = false
  let dropped = null
  let session = null
  try {
    const memo = await AsyncStorage.getItem(CABLE_KEY)
    beforeCable = settleBeforeCable(memo ? JSON.parse(memo) : null)
  } catch {
    beforeCable = { ...NO_CABLE_MEMO }
  }
  let kept = null
  try {
    const memo = await AsyncStorage.getItem(ADAPTERS_KEY)
    kept = memo ? JSON.parse(memo) : null
  } catch {
    kept = null
  }
  byUnit = settleByUnit(kept)
  /* What has answered where, and the reset card's place: their own keys, read as the adapters are. */
  try {
    if ((await AsyncStorage.getItem(FM9_NAM_KEY)) === '1') fm9Nam = true
  } catch {
    /* Not read: the next preset with a NAM block says it again. */
  }
  try {
    const memo = await AsyncStorage.getItem(HEARD_KEY)
    heard = settleHeard(memo ? JSON.parse(memo) : null)
  } catch {
    heard = { ...NO_HEARD }
  }
  try {
    const memo = await AsyncStorage.getItem(RESET_KEY)
    const kept = settleReset(memo ? JSON.parse(memo) : null)
    /*
     * A place older than RESET_KEEP_MS is nobody's any more, and goes from
     * the phone too: nothing else would ever clear it (the unit answering
     * clears only a place still in date), and one left on 'reopen' wrote
     * "the app was opened again" into the log at every launch for good,
     * so every report after it said a reset was under way.
     */
    const r = kept && Date.now() - kept.at < RESET_KEEP_MS ? kept : null
    if (kept && !r) keepReset(null)
    /*
     * CLOSING THE APP WAS THE STEP IT WAS ON ("Close the app and open it
     * again"): opening it is that step done, so the card goes on to the one
     * after it, never the same step again under "These steps pick up where
     * you left off": the first step not done, the plugs only where this
     * adapter has answered this unit (the card shows them only then), so the
     * step written, and logged when the unit answers, is the one the card
     * shows. A card begun by an older copy, before "Another device may have
     * it" came first, goes there. Saved so, so the next launch does not count
     * the same opening again.
     */
    if (r && r.step === 'reopen') {
      const done = [...r.done.filter((k) => k !== 'reopen'), 'reopen']
      const answered = !!heard.answered[r.unit]?.[r.adapter]
      const next = RESET_STEPS.find((k) => !done.includes(k) && (k !== 'plugs' || answered)) ?? 'report'
      keepReset({ ...r, step: next, done })
      logDebug('ble', `reset steps: the app was opened again; next, “${RESET_TITLES[next]}”`)
    } else now = { ...now, reset: r }
  } catch {
    now = { ...now, reset: null }
  }
  try {
    const raw = await AsyncStorage.getItem(KEY)
    const was = settle(raw ? JSON.parse(raw) : null)
    /* A unit this account is not offered, with Bluetooth already open to it: let go of, and the disk told (see allowBluetooth). */
    dropped = allowed === true && was.unit && !offered(was.unit) ? was.unit : null
    /*
     * APPLE'S NETWORK SESSION, KEPT AS THE ADAPTER: forgotten, and the disk
     * told. Before the 2 November 2026 audit an iPhone in another language
     * could pick "Rețea Session 1" by itself (bleAdapters isNetworkSession),
     * and it stayed the adapter at every launch after, with the page saying
     * the unit was not answering. Forgotten, the page says there is no
     * adapter yet, and Connect goes looking for the real one.
     */
    session = was.adapter && isNetworkSession(was.adapter) ? was.adapter : null
    refused = was.on && allowed === false
    pendingOn = was.on && !!was.unit && allowed === null
    saved = { ...was, unit: dropped ? null : was.unit, on: was.on && !!was.unit && !dropped && allowed === true && bluetoothSupported() }
    if (session) saved = { ...saved, adapter: null }
  } catch {
    pendingOn = false
    saved = { ...SAVED }
  }
  /*
   * The adapter in use is the unit's own (WHICH ADAPTER GOES WITH WHICH
   * UNIT): one kept before the adapters were kept per unit is written down
   * for its unit here, the first launch after.
   */
  if (saved.unit) keepFor(saved.unit, saved.adapter)
  setSwitch({ on: saved.on })
  if (refused) logDebug('ble', OFF_FOR_OTHERS)
  if (dropped) logDebug('ble', `the ${unitName(dropped)} is not offered over Bluetooth to this account: the unit is cleared`)
  if (session) logDebug('ble', `the adapter kept from last time, ${adapterName(session) || 'with no name'}, is Apple’s network session, not an adapter: forgotten`)
  if (refused || dropped || session) keep()
  if (pendingOn) logDebug('ble', 'Bluetooth was on last time: off until this phone knows whose account it is')
  /* Nothing on disk is the ordinary case, and it changes nothing: no screen is redrawn for it. */
  if (JSON.stringify(saved) === before) return saved.on
  now = { ...now, phase: saved.on ? 'idle' : 'off' }
  if (saved.on) logDebug('ble', `Bluetooth is on, for the ${unitName(saved.unit)}`)
  announce()
  return saved.on
}

/** The unit's name as the page writes it. */
export const unitName = (key) => BLE_UNITS.find((u) => u.key === key)?.name || 'unit'

/**
 * Turn Bluetooth (beta) on or off.
 *
 * Not on without a unit: see SAVED. Not on for an account it is not open to,
 * nor before App.js has said whose phone this is, nor with a unit this
 * account is not offered: see allowBluetooth. Off is always allowed. The
 * switch moves at once, so from this moment nothing goes to the computer
 * while it is on; App.js sees the change and restarts the link, which is
 * what connects (bleLink.js).
 */
export function setBluetooth(on) {
  const want = on === true && allowed === true && !!saved.unit && offered(saved.unit) && bluetoothSupported()
  /* Off asked for in so many words: an on held for an answer goes too, and the disk is told. */
  if (on !== true && pendingOn) {
    pendingOn = false
    if (!saved.on) {
      keep()
      return false
    }
  }
  if (want === saved.on) return saved.on
  /* On with a cable kept: it took over from the computer (WHAT A USB CABLE TOOK OVER FROM). */
  if (want && saved.adapter && isCable(saved.adapter) && beforeCable.from !== 'computer') {
    beforeCable = { ...beforeCable, from: 'computer' }
    keepBeforeCable()
  }
  saved = { ...saved, on: want }
  setSwitch({ on: want })
  now = { ...now, phase: want ? 'idle' : 'off' }
  logDebug('ble', want ? `Bluetooth turned on, for the ${unitName(saved.unit)}` : 'Bluetooth turned off')
  if (!want) stopRejoin()
  keep()
  announce()
  return want
}

/**
 * Which unit is on the other end, from those this account is offered.
 * Changing it while connected asks the new one everything (bleLink).
 *
 * AND ITS OWN ADAPTER WITH IT (WHICH ADAPTER GOES WITH WHICH UNIT): the one
 * kept for that unit, or none, so Connect finds one for it rather than
 * using another unit's. An adapter kept with no unit at all goes to the
 * first one picked, as it always did. `carry`: the adapter in use is on the
 * new unit, proven by its answer (the page's Switch to, when the unit that
 * answered is not the one picked), so it goes with it and is let go of by
 * the unit it was kept for.
 */
export function setBluetoothUnit(key, { carry = false } = {}) {
  if (!UNIT_KEYS.includes(key) || !offered(key) || key === saved.unit) return saved.unit
  const was = saved.unit
  const using = saved.adapter
  /*
   * AN FM3 LIKE ANY UNIT, since 15 November 2026. Until then an adapter the
   * app did not name for an FM3 (anything but a WIDI Uhost) was never
   * carried onto one, by Switch to or by the first pick: "Instead of saying
   * NEVER use a different Bluetooth device, just have a warning that
   * devices on the FM3 may overheat and to use at their own risk" (Justin;
   * shared/bluetooth-gear, A WARNING, NOT A NEVER). The warning is the
   * page's, in red, wherever the FM3 is picked or has answered.
   */
  /* The unit left keeps the adapter it was using, for when it is picked again. */
  if (was && using && !carry) keepFor(was, using)
  const adapter = (carry || !was) && using ? using : byUnit[key] || null
  /* Another unit: what was let go of for the last one is no longer a question (letGoOf), nor is a note from its search about this one (it sat under the next unit's working connection). */
  letGoOf = null
  if (now.said) now = { ...now, said: null }
  /* Nor is another unit's adapter offered for the unit left (takeOffered). */
  if (now.offer) now = { ...now, offer: null }
  saved = { ...saved, unit: key, adapter: adapter ? keptAdapter(adapter) : null }
  logDebug('ble', `the unit is an ${unitName(key)}`)
  if (carry && using) logDebug('ble', `${adapterName(using) || 'the adapter'} is on the ${unitName(key)}: it is the ${unitName(key)}’s adapter now`)
  else if (was && (using || adapter)) logDebug('ble', adapter ? `the ${unitName(key)}’s own adapter: ${adapterName(adapter) || 'the one kept for it'}` : `no adapter kept for the ${unitName(key)} yet: Connect finds one`)
  keepFor(key, saved.adapter)
  keep()
  announce()
  return key
}

/**
 * ANOTHER UNIT, IN ONE TAP, WHILE BLUETOOTH IS ON (lib/unitSwitch, 19
 * November 2026). Bluetooth stops first, always: nothing of the new unit's
 * is ever sent to the adapter the last one was on. Then the unit, with its
 * own adapter (setBluetoothUnit), and Bluetooth straight back on only where
 * that adapter is another one, a Bluetooth one, and connected now
 * (switchPlan). 'on' when it is connecting, 'off' when the page's Connect is
 * next, null when nothing was switched.
 */
export function switchUnitNow(key) {
  if (!UNIT_KEYS.includes(key) || !offered(key) || key === saved.unit) return null
  const using = saved.adapter
  setBluetooth(false)
  if (setBluetoothUnit(key) !== key) return null
  const kept = saved.adapter
  const plan = switchPlan({ using, kept, devices: adapterDevices(), cable: !!kept && isCable(kept), finds: findsAdapters() })
  logDebug('ble', plan === 'on' ? `switched to the ${unitName(key)}: Bluetooth comes straight back on, through its own adapter, ${adapterName(kept) || 'the one kept for it'}` : `switched to the ${unitName(key)}: ${kept ? `its own adapter, ${adapterName(kept) || 'the one kept for it'}, is not connected now` : 'no adapter is kept for it'}, so Connect is next`)
  if (plan !== 'on') return 'off'
  return setBluetooth(true) ? 'on' : 'off'
}

/*
 * EACH UNIT WITH A BLUETOOTH ADAPTER OF ITS OWN, for Which unit's cards
 * (lib/unitSwitch bluetoothCards): in the page's order of units, only those
 * this account is offered, and never one on a USB cable, which is plugged in
 * rather than switched to. `connected`: the device lists that adapter as
 * connected now.
 */
const ownAdapter = (key) => (key === saved.unit ? saved.adapter || byUnit[key] : byUnit[key]) || null
const keptOverBluetooth = () => UNIT_KEYS.filter((key) => offered(key) && ownAdapter(key)?.id && !isCable(ownAdapter(key)))
let keptWas = { key: '', list: [] }
function readKept() {
  const units = keptOverBluetooth()
  const devices = units.length ? adapterDevices() : []
  const list = units.map((unit) => ({ unit, name: unitName(unit), adapter: adapterName(ownAdapter(unit)), connected: devices.some((d) => d.id === ownAdapter(unit).id && !d.offline) }))
  const key = JSON.stringify(list)
  if (key !== keptWas.key) keptWas = { key, list }
  return keptWas.list
}
export const useUnitsOnBluetooth = () => useSyncExternalStore(subscribeBluetooth, readKept, readKept)
/** How many there are, which asks the device nothing: for the pill, which opens Which unit where there is more than one thing on it. */
const countKept = () => keptOverBluetooth().length
export const useUnitsOnBluetoothCount = () => useSyncExternalStore(subscribeBluetooth, countKept, countKept)

/**
 * A tap on one of those cards. From another unit over Bluetooth it is Switch
 * unit's own tap (switchUnitNow); from a computer, the unit is picked and
 * Bluetooth turned on through its own adapter, as the page's Connect does
 * with one kept. 'on' when it is connecting, 'off' when the Bluetooth page's
 * Connect is next, null when nothing was done.
 */
export function goToUnitOverBluetooth(key) {
  if (saved.on) return key === saved.unit ? 'on' : switchUnitNow(key)
  if (!UNIT_KEYS.includes(key) || !offered(key) || setBluetoothUnit(key) !== key) return null
  const kept = saved.adapter
  const plan = switchPlan({ kept, devices: adapterDevices(), cable: !!kept && isCable(kept), finds: findsAdapters() })
  logDebug('ble', `the ${unitName(key)} was picked under Which unit: ${plan === 'on' ? `Bluetooth comes on, through its own adapter, ${adapterName(kept) || 'the one kept for it'}` : 'Connect is next'}`)
  if (plan !== 'on') return 'off'
  return setBluetooth(true) ? 'on' : 'off'
}

/** The unit another adapter is kept for, by its id, or null: the page's list says whose it is. */
export function adapterKeptFor(id) {
  for (const [key, a] of Object.entries(byUnit)) if (key !== saved.unit && a?.id === id) return key
  return null
}

/** The adapters kept for the other units, { unit, adapter }, in the page's order of units: Troubleshooting lists them, each with its Forget. */
export const adaptersForOtherUnits = () =>
  UNIT_KEYS.filter((key) => key !== saved.unit && byUnit[key]).map((unit) => ({ unit, adapter: byUnit[unit] }))

/** Forget the adapter kept for another unit (Troubleshooting): on the phone's storage too. The unit picked keeps its own Forget the adapter. True when it forgot one. */
export function forgetAdapterFor(unit) {
  if (!unit || unit === saved.unit || !byUnit[unit]) return false
  logDebug('ble', `the ${unitName(unit)}’s adapter, ${adapterName(byUnit[unit]) || 'with no name'}, forgotten`)
  keepFor(unit, null)
  announce()
  return true
}

/*
 * THE SAME ADAPTER, BACK UNDER A NEW ID (iPhone, 16 November 2026). CoreMIDI
 * gives an adapter connected again new ids, and the reset card's own steps
 * (the adapter restarted, Forget it and pair it again, then Reconnect or Stop
 * and Connect through Apple's screen) do exactly that. However it is chosen
 * again (adapterBackUnderNewId, the pick after Apple's screen, the port that
 * turns up just after it, a Connect after Stop), it is still the adapter it
 * was: what it has answered and where it was just moved from go with it
 * (carryHeard), so does the card's place, and bleLink keeps what it said
 * about nothing coming back (adapterCameBack). The same name, the id it had
 * no longer connected, and not an adapter kept for another unit (a second
 * one of the same make). Never on Android, where an id is the adapter's own
 * address and a new one is another adapter.
 */
function sameAdapterBack(was, dev) {
  if (Platform.OS !== 'ios' || !was?.id || !dev?.id || was.id === dev.id || isCable(was) || isCable(dev)) return false
  const name = adapterName(was)
  if (!name || (adapterName(dev) || '').toLowerCase() !== name.toLowerCase()) return false
  if (takenIds().has(dev.id)) return false
  return !adapterDevices().some((d) => d.id === was.id && !d.offline)
}
/* The last adapter chosen as the same one back under a new id: { from, to } (chooseAdapter), or null. */
let cameBack = null
/** Whether `to` was chosen as the adapter `from`, back under a new id (sameAdapterBack): bleLink's settingsMoved, so the reset card is not taken down as at a new round. */
export const adapterCameBack = (from, to) => !!cameBack && !!from && cameBack.from === from && cameBack.to === to
/*
 * The adapter forgotten to be looked for again, { unit, adapter }, until the
 * next is chosen: the page's Connect for one gone (another) forgets it
 * before Apple's screen, and the same one back there under a new id is
 * still it (sameAdapterBack). Never one forgotten by hand, a cable, or one
 * let go of by Use a different adapter, which says it is the wrong one.
 */
let forgot = null

/** Use this adapter from now on. bleLink hears the change and connects to it. */
export function chooseAdapter(dev) {
  if (!dev || typeof dev.id !== 'string' || !dev.id) return
  /* Never Apple's network session, whoever asks (bleAdapters isNetworkSession). */
  if (!isAdapter(dev)) return
  /* The adapter this one may be the same as, back under a new id (sameAdapterBack): the one kept, or the one forgotten a moment ago to be looked for again (forgetAdapter `forgot`). */
  const was = saved.adapter || (forgot && forgot.unit === saved.unit ? forgot.adapter : null)
  forgot = null
  letGo.delete(dev.id)
  /* An adapter chosen, by the phone or by a tap, ends the memory of the one let go of (letGoOf). A USB cable chosen does not: it says nothing about which adapter is the right one. */
  if (!isCable(dev)) letGoOf = null
  /* An adapter chosen answers the offer of another unit's (takeOffered), whichever it is. */
  const offered = !!now.offer
  if (offered) now = { ...now, offer: null }
  if (saved.adapter?.id === dev.id) {
    if (offered) announce()
    return
  }
  /* The same adapter under a new id: what it has answered, where it was just moved from and the reset card's place go with it, and bleLink is told it is no new round (adapterCameBack). */
  const back = sameAdapterBack(was, dev)
  cameBack = back ? { from: was.id, to: dev.id } : null
  if (back) {
    logDebug('ble', `${adapterName(dev)} is the same adapter as before, under a new id: what it has answered here, and the reset steps’ place, go with it`)
    carryHeard(was.id, dev.id)
  }
  noteBeforeCable(dev)
  saved = { ...saved, adapter: keptAdapter(dev) }
  /* The unit picked's own, from now on, and no other unit's (WHICH ADAPTER GOES WITH WHICH UNIT). */
  keepFor(saved.unit, saved.adapter)
  logDebug('ble', isCable(dev) ? `USB cable chosen: ${adapterName(dev) || 'a unit with no name'}` : `adapter chosen: ${adapterName(dev) || 'an adapter with no name'}`)
  keep()
  /*
   * A note from the search is about the search (it did not start, Apple's
   * screen stayed shut), and an adapter chosen is the end of it: left up,
   * it sat under "Connected" for the rest of the session.
   */
  if (now.said) noteBluetooth({ said: null })
  else announce()
}

/*
 * A CABLE TAKING THE ADAPTER'S PLACE notes what it took over from (WHAT A
 * USB CABLE TOOK OVER FROM): the Bluetooth adapter kept before it, and
 * whether Bluetooth was on through it or off (the computer). A cable after
 * a cable keeps the adapter from before the first. A Bluetooth adapter
 * chosen is the one kept now, and the note goes.
 */
function noteBeforeCable(dev) {
  const was = saved.adapter
  let next
  if (!isCable(dev)) next = { ...NO_CABLE_MEMO }
  else if (was && !isCable(was)) next = { adapter: keptAdapter(was), unit: saved.unit, from: saved.on ? 'adapter' : 'computer' }
  else next = { ...beforeCable, from: saved.on && was ? beforeCable.from || 'computer' : 'computer' }
  if (JSON.stringify(next) === JSON.stringify(beforeCable)) return
  beforeCable = next
  keepBeforeCable()
}

/**
 * THE BLUETOOTH ADAPTER KEPT BEFORE THE USB CABLE, for the unit picked now,
 * or null: never for another unit (an adapter on the FM3 is not the AM4's
 * way back), nor one this account is not offered.
 */
export function adapterBeforeCable() {
  const a = beforeCable.adapter
  if (!a || !saved.unit || beforeCable.unit !== saved.unit || !offered(saved.unit)) return null
  return a
}

/**
 * THE USB CABLE STAYED UNPLUGGED (lib/cablePlugIn, after a few seconds):
 * back the way it was connected before the cable took over. Through a
 * Bluetooth adapter, that adapter, with Bluetooth left on (bleLink hears it
 * and connects); through the computer, or with nothing noted, Bluetooth off,
 * and App.js starts looking for the computer, whose waiting screen offers
 * every way there is when it is not there. The cable stays kept while it is
 * the computer, so plugging it back in is offered or taken again
 * (lib/cablePlugIn). Null when it is not on a cable now.
 */
export function leaveCable() {
  const a = saved.adapter
  if (!saved.on || !a || !isCable(a)) return null
  const back = beforeCable.from === 'adapter' ? adapterBeforeCable() : null
  if (back) {
    logDebug('ble', `the USB cable stayed unplugged: back to ${adapterName(back) || 'the Bluetooth adapter'}, as it was connected before the cable`)
    chooseAdapter(back)
    return { to: 'adapter', name: adapterName(back) }
  }
  logDebug('ble', 'the USB cable stayed unplugged: back to the computer, as it was connected before the cable')
  setBluetooth(false)
  return { to: 'computer', name: null }
}

/**
 * A BLUETOOTH ADAPTER INSTEAD OF THE USB CABLE KEPT: the page's Connect with
 * the cable not plugged in, its "Use a Bluetooth adapter instead", and the
 * same button in the Live pill's note and on the waiting screen.
 *
 * The adapter kept before the cable, when there is one for this unit, is
 * chosen again (Bluetooth left as it is: on, the link moves to it; off, the
 * caller turns it on). With none, the cable is forgotten and Bluetooth goes
 * off, so the page's Connect looks for an adapter as it does the first time
 * (findAdapters). `byHand`: asked for in so many words, with the cable maybe
 * still in, so it is let go of as Forget the USB cable lets go of one (Connect
 * and lib/cablePlugIn leave it alone this session); Connect with the cable
 * unplugged does not, so plugging it in is still offered. Returns the adapter
 * chosen, or null.
 */
export function adapterInsteadOfCable({ byHand = false } = {}) {
  const a = saved.adapter
  if (!a || !isCable(a)) return null
  if (byHand) letGo.add(a.id)
  const back = adapterBeforeCable()
  if (back) {
    logDebug('ble', `a Bluetooth adapter instead of the USB cable: ${adapterName(back) || 'the adapter'}, from before the cable`)
    chooseAdapter(back)
    return back
  }
  logDebug('ble', 'a Bluetooth adapter instead of the USB cable: none from before, so Connect looks for one')
  if (saved.on) setBluetooth(false)
  forgetAdapter()
  return null
}

/**
 * WHAT THE ADAPTER KEPT IS, FILLED IN FROM THE LIST: its driver (iPhone) and
 * its transport (Android), copied from the entry with its id, when either
 * differs. For an adapter kept before 1.89.27 as its id and name alone,
 * such as his AM4 on its USB cable, which every line then called a
 * Bluetooth adapter. Asked by bleLink as it connects; the id is the same,
 * so the link does not take it for another adapter (settingsMoved). True
 * when it changed anything.
 */
export function refreshKeptAdapter() {
  const a = saved.adapter
  if (!a) return false
  const live = adapterDevices().find((d) => d.id === a.id)
  if (!live) return false
  const driver = typeof live.driver === 'string' && live.driver ? live.driver : a.driver
  const transport = typeof live.transport === 'string' && live.transport ? live.transport : a.transport
  if (driver === a.driver && transport === a.transport) return false
  saved = { ...saved, adapter: keptAdapter({ ...a, driver, transport }) }
  keepFor(saved.unit, saved.adapter)
  if (isCable(saved.adapter)) logDebug('ble', `the ${adapterName(saved.adapter) || 'unit'} kept from last time is on a USB cable`)
  keep()
  announce()
  return true
}

/** Whether the adapter kept is a unit on a USB cable (bleAdapters isCable), for every line that says how it is connected. */
export const cableNow = () => !!saved.adapter && isCable(saved.adapter)
/**
 * A USB MIDI cable on the unit's MIDI jacks (a C2MIDI Pro straight into the
 * phone), not the unit itself on its own USB cable: its port is named for no
 * unit (bleAdapters onMidiJacks). Its MIDI plugs can be swapped, so where a
 * line is about what to check, it keeps the plug checks.
 */
export const midiJacks = (a) => onMidiJacks(a, BLE_UNITS)
const readJacks = () => !!snapshot.adapter && midiJacks(snapshot.adapter)
/** The same for the adapter kept, redrawn when it changes: Phone & computer's cards. */
export const useMidiJacks = () => useSyncExternalStore(subscribeBluetooth, readJacks, readJacks)

/*
 * WHETHER A UNIT CAN PLUG INTO THIS COPY BY USB CABLE AT ALL. An iPhone or
 * iPad always could (its module lists every two-way MIDI port). Android only
 * from the build that carries docs/pending/android-usb-midi.patch, which
 * says so (listsUsb); until then no cable lists on Android, so nothing on it
 * says anything about one, the FM3's line included.
 */
export function cablesHere() {
  if (Platform.OS === 'ios') return true
  try {
    return ble()?.listsUsb?.() === true
  } catch {
    return false
  }
}

/*
 * THE ADAPTER JUST LET GO OF BY USE A DIFFERENT ADAPTER, by its id, or null:
 * the phone's own pick never takes it back by itself (bleAdapters
 * pickAdapter `letGoOf`). Until an adapter is chosen, by the phone or by a
 * tap, or another unit is picked. In memory only: a fresh launch starts with
 * nothing kept, and Connect's only one found is then the one.
 */
let letGoOf = null
/* What Connect's cable rule is told: the unit picked, the units there are, and the cables let go of by hand (bleAdapters cablesFirst). */
const cableRule = () => ({ unit: saved.unit, units: BLE_UNITS, skip: letGo })
/*
 * What the phone's own pick is told (bleAdapters pickAdapter): the same, and
 * what is never chosen by itself. That is a footswitch, on any unit, and
 * nothing else: until 15 November 2026 it was also, for an FM3, a WIDI
 * Master, a WIDI Jack, a C2MIDI Pro and an MD-BT01 by name, which were
 * listed for a tap but never picked (shared/bluetooth-gear, A WARNING, NOT
 * A NEVER). An FM3's adapter is picked like any other unit's now.
 */
/* Never picked by itself: a footswitch (notAnAdapter), on any unit. It is still listed, for a tap. */
const pickRule = () => ({ ...cableRule(), refused: (n) => notAnAdapter(n), taken: takenIds(), letGoOf })

/** The cables a tap on Connect would take straight away now, from a list already read (bleAdapters cablesFirst): the page's hint says the same as Connect does. */
export const cablesConnectTakes = (list) => cablesFirst(list, cableRule())
const readCable = () => !!snapshot.adapter && isCable(snapshot.adapter)
/** The same, redrawn when it changes: for the Live pill, Settings and the waiting screen. A true or false, so it redraws only when it changes. */
export const useCableNow = () => useSyncExternalStore(subscribeBluetooth, readCable, readCable)

/*
 * THE ADAPTER BY ITS NAME, NEVER ITS ADDRESS, in anything the log keeps. On
 * Android the module falls back to the adapter's Bluetooth address when it
 * has no name (FractalBleMidiModule.kt), and a log goes out with every
 * report. Null when all there is is the address, or nothing.
 */
export const adapterName = (a) => (a && typeof a.name === 'string' && a.name && a.name !== a.id ? a.name : null)

/**
 * WHAT A BLUETOOTH REPORT'S LOG SAYS ABOUT IT, in its head (lib/logHead, by
 * lib/bleReport bluetoothHead): the unit picked on the page, the unit that
 * answered instead, where the link stands and what is in its way, and the
 * adapter, by its name or '' for one with none, never its id. Null for no
 * adapter chosen. Read when the report is sent, and at no other moment.
 */
export const bluetoothFacts = () => ({
  /* "VP4 (not tried yet)" for a unit nobody has tried it on (shared/bluetooth-gear unitForReport), so the report says so where it is read first. */
  unit: saved.unit ? unitForReport(saved.unit) || unitName(saved.unit) : null,
  answeredAs: now.answeredAs || null,
  phase: now.phase,
  trouble: now.trouble,
  adapter: saved.adapter ? adapterName(saved.adapter) || '' : null,
  /* A unit on a USB cable, not a Bluetooth adapter (bleAdapters isCable): the head says so (lib/logHead, lib/bleReport). */
  cable: !!saved.adapter && isCable(saved.adapter),
  /*
   * How each command goes to the unit picked: what auto found
   * (methodsFor(unit).learned), any way forced in the testing tools, and the
   * Program Change channel. Not for an AM4, which has one way for everything
   * and never learns one (its routes go to am4* handlers, and the page hides
   * How each command is sent for it): its head said "none found yet" on
   * every report, which reads as something the app failed to find, and the
   * Program Change channel moved for a Gen 3 unit, which an AM4 never sends.
   * Nor for a VP4, which has one way for each (bleVp4.js) and takes its MIDI
   * channel from Settings → VP4 scenes & presets, not from here.
   */
  ways: saved.unit && saved.unit !== 'am4' && saved.unit !== 'vp4' ? waysFor(saved.unit) : null
})

/* The ways, for the log's head: only what has been found or forced, so a unit nothing has been learned on says so (bleReport waysLine). */
function waysFor(unit) {
  const m = methodsFor(unit)
  const forced = Object.fromEntries(Object.keys(WAYS).filter((k) => m[k] !== 'auto').map((k) => [k, m[k]]))
  return { learned: { ...m.learned }, forced, pcChannel: m.pcChannel }
}

/** Forget the adapter. bleLink hears it and lets go. */
/*
 * CABLES LET GO OF BY HAND, this session: Troubleshooting's Forget the USB
 * cable. Connect does not take one of these straight away (bleAdapters
 * cablesFirst), so with the cable still in, the next Connect opens Apple's
 * screen (or Android's search) and a Bluetooth adapter can be paired. Chosen
 * again (a tap in the list, or the only port after Apple's screen), it is
 * taken off. In memory only: a launch starts with none.
 */
const letGo = new Set()

/** `byHand`: the player's own Forget, not the page making room for another (see letGo). */
export function forgetAdapter({ byHand = false } = {}) {
  if (!saved.adapter) return
  /* Forgotten to be looked for again, as the page's Connect does for one gone: the same one back under a new id is still it (`forgot`, sameAdapterBack). */
  forgot = !byHand && !isCable(saved.adapter) ? { unit: saved.unit, adapter: saved.adapter } : null
  if (byHand && isCable(saved.adapter)) letGo.add(saved.adapter.id)
  saved = { ...saved, adapter: null }
  keepFor(saved.unit, null)
  logDebug('ble', 'adapter forgotten')
  keep()
  announce()
}

/**
 * USE A DIFFERENT ADAPTER: the Bluetooth page's button of that name, and
 * Troubleshooting's Forget the adapter.
 *
 * "Where is the button to change Bluetooth adapters. I have a widi jack
 * connected" (Justin, 3 November 2026, Android). The link tried the WIDI
 * Master kept from last time for ever, Stop and Connect went straight back
 * to it, and the only way to another was Forget the adapter, under
 * Troubleshooting, drawn only with Bluetooth off.
 *
 * So, with it on or off: Bluetooth off first if it is on with the adapter
 * kept, which stops the link trying it (App.js stops the link; bleLink lets
 * go of it), then the adapter forgotten, on the phone's storage too. The
 * page then does what Connect does the first time (findAdapters: Android's
 * search and its list, Apple's screen on an iPhone), and Bluetooth comes on
 * with the one chosen there. Nothing is sent to any unit here.
 *
 * Never for a unit on a USB cable, whose Forget the USB cable is its own
 * (forgetAdapter with `byHand`). True when it let one go.
 */
export function letGoOfKeptAdapter() {
  const a = saved.adapter
  if (!a || isCable(a)) return false
  if (saved.on) setBluetooth(false)
  logDebug('ble', `a different adapter is wanted: ${adapterName(a) || 'the adapter from last time'} is let go of`)
  forgetAdapter()
  /* And never taken straight back as "the only one here" (pickAdapter): he has just said it is the wrong one. Nor is one of the same name taken for it, with what it had (`forgot`). */
  letGoOf = a.id
  forgot = null
  return true
}

/**
 * WHAT THE PAGE SAYS WHEN THE ONLY ADAPTER HERE IS THE ONE JUST LET GO OF.
 * On 14 November 2026 Use a different adapter opened Apple's screen, it
 * closed with the WIDI Master still the only one connected, and the phone
 * chose the WIDI Master again without a word. Now it is left in the list
 * for a tap, and this says what to do to get the other one. An iPhone
 * connects an adapter in Apple's screen; an Android phone finds one that is
 * plugged in and lit.
 */
export const sameAdapterWords = (name, { os = Platform.OS, noun = deviceNoun() } = {}) => {
  /* The adapter first ("the adapter you had" read as the iPhone's name when it came last), and the way to keep it after all: its row is under this note. */
  const had = name ? `${name}, the adapter you had,` : 'The adapter you had'
  const keep = `To use ${name || 'it'} after all, tap it below.`
  return os === 'ios'
    ? `${had} is the only one connected to this ${noun}. To use another, tap Connect, tap the other adapter in Apple’s screen, and wait until it says Connected. ${keep}`
    : `${had} is the only one found. To use another, check it is plugged in and lit, then tap Connect. ${keep}`
}

/*
 * Nothing chosen by the phone, with something listed: the log says why
 * (bleAdapters whyNotPicked), and the page says what to do when the reason
 * is that the only one here is the one just let go of.
 */
let sameSaid = null
function sayWhyNotPicked(list, just) {
  const why = whyNotPicked(list, just, pickRule())
  if (!why) return
  logDebug('ble', `no adapter chosen by the ${deviceNoun()}: ${why.dev ? `${adapterName(why.dev) || 'the one here'}: ` : ''}${why.why}`)
  if (why.letGo) noteBluetooth({ said: (sameSaid = sameAdapterWords(adapterName(why.dev))) })
  offerFromOther(why)
}

/*
 * KEPT FOR ANOTHER UNIT, AND THE ONLY ONE HERE (16 November 2026): never
 * taken by itself (the 7 November rule, bleAdapters pickAdapter), but
 * offered by name right under Connect, one tap that moves it to this unit
 * (takeOffered). Justin's Uhost, the Axe-Fx III's until then, cost him
 * ninety seconds and three trips through Apple's screen at his FM3, one of
 * which disconnected it. Only for a unit with no adapter of its own.
 */
function offerFromOther(why) {
  const whose = why?.taken && why.dev && !saved.adapter ? adapterKeptFor(why.dev.id) : null
  if (!whose) return
  /*
   * THIS UNIT HAS AN ADAPTER OF ITS OWN, AWAY JUST NOW (`own`, 19 November
   * 2026, report d9a2f5fe). Connect lets go of one that is not connected so
   * that it can be looked for again (forgetAdapter `forgot`), which made the
   * unit look like one with no adapter, so the Axe-Fx III's WIDI Master was
   * offered to an FM3 whose own WIDI Uhost was simply not connected to the
   * iPhone. He took it, and the app then asked an Axe-Fx III to be an FM3.
   * The offer still stands (he may have moved the adapter), but the page
   * says first which adapter is this unit's and that it is not connected.
   */
  const mine = forgot && forgot.unit === saved.unit ? adapterName(forgot.adapter) || '' : ''
  const own = mine && mine.toLowerCase() !== (adapterName(why.dev) || '').toLowerCase() ? mine : null
  logDebug('ble', `${adapterName(why.dev) || 'the adapter'} is offered for the ${unitName(saved.unit)}, on a tap: it is the ${unitName(whose)}’s${own ? ` (the ${unitName(saved.unit)}’s own, ${own}, is not connected)` : ''}`)
  noteBluetooth({ offer: { ...keptAdapter(why.dev), unit: whose, ...(own ? { own } : {}) } })
}

/*
 * THE OFFER IS TRUE OF THE LIST AT ONE MOMENT: an offered adapter that is no
 * longer here, or no longer connected, is not offered (sameSaidStill's rule
 * for its own note).
 */
function offerStill(devices) {
  const o = now.offer
  if (!o) return
  const list = Array.isArray(devices) ? devices : []
  if (!list.some((d) => d?.id === o.id && !d.offline)) noteBluetooth({ offer: null })
}

/**
 * THE OFFER TAPPED: another unit's adapter, the only one here, used for the
 * unit picked from now on (chooseAdapter: kept for this unit, let go of by
 * the other, and noted as moved). Asked afresh against the list as it is
 * now: one gone since the button was drawn is not chosen. True when it was.
 */
export function takeOffered() {
  const o = now.offer
  if (!o || !saved.unit || saved.adapter) return false
  const here = adapterDevices().find((d) => d.id === o.id && !d.offline)
  if (!here) {
    noteBluetooth({ offer: null })
    return false
  }
  logDebug('ble', `${adapterName(here) || 'the adapter'}, kept for the ${unitName(o.unit)}, is the ${unitName(saved.unit)}’s now, as asked`)
  chooseAdapter(here)
  return true
}

/*
 * THAT NOTE IS TRUE OF THE LIST AT ONE MOMENT, and on an iPhone the rows
 * under it are live. Another adapter coming into the list a few seconds
 * later, or the one named being switched off, left "is the only one
 * connected" over rows that said otherwise. So when the list moves, the note
 * is taken down once it is no longer the list's own answer (only this note:
 * any other the page has put up is left alone).
 */
function sameSaidStill(devices) {
  if (!sameSaid) return
  /* Still the list's own answer: nothing kept, and the only one here is the one let go of. */
  const still = !saved.adapter && whyNotPicked(Array.isArray(devices) ? devices : now.devices, new Set(), pickRule())?.letGo === true
  /* Down when the list no longer says so; and back when it says so again with no other note up (the adapter named flickered off and on: the row was left with no word that it is the one he called wrong). */
  if (now.said === sameSaid && !still) noteBluetooth({ said: null })
  else if (!now.said && still) noteBluetooth({ said: sameSaid })
}

/**
 * SWITCH TO ANOTHER ADAPTER THE PHONE CAN SEE, on the player's tap only (the
 * page's "Use WIDI Jack Bluetooth", otherAdapterNow): the one kept is
 * forgotten and this one chosen, exactly as a tap in the search list chooses
 * one (chooseAdapter), and the link, which is trying the one kept, lets it
 * go and connects to this one (bleLink settingsMoved). Never a cable, never
 * the one kept. For an FM3 as for any unit, since 15 November 2026 (it took
 * only a WIDI Uhost for one until then). True when it switched.
 */
export function switchAdapter(dev) {
  const a = saved.adapter
  if (!a || isCable(a) || !dev || !isAdapter(dev) || isCable(dev) || dev.id === a.id) return false
  logDebug('ble', `switching from ${adapterName(a) || 'the adapter from last time'} to ${adapterName(dev) || 'an adapter with no name'}, as asked`)
  chooseAdapter(dev)
  return true
}

/** Whether this cable was let go of by hand this session (see CABLES LET GO OF BY HAND): lib/cablePlugIn never offers or takes one. */
export const cableLetGo = (id) => letGo.has(id)

/** Whether this account may use this unit over Bluetooth on this copy now: open to it, and the unit offered (ble-rule unitOffered). For lib/cablePlugIn. */
export const unitOfferedNow = (key) => allowed === true && offered(key)

/**
 * USE THE USB CABLE JUST PLUGGED IN (lib/cablePlugIn): Play's Use USB cable,
 * and the switch it makes by itself from a Bluetooth adapter. The same end
 * as Settings → Bluetooth → Connect with the cable in: the unit it is for
 * picked (setBluetoothUnit, only one this account is offered), the cable
 * chosen (chooseAdapter), and Bluetooth on (setBluetooth). bleLink hears it
 * and connects; App.js restarts the link if Bluetooth was off. A cable let go
 * of by hand is never taken here. True when Bluetooth is on with it.
 */
export function takeCable(dev, unit, { byHand = false } = {}) {
  if (!dev || !isCable(dev) || !isAdapter(dev) || (letGo.has(dev.id) && !byHand)) return false
  if (unit && unit !== saved.unit && setBluetoothUnit(unit) !== unit) return false
  if (!saved.unit || !offered(saved.unit)) return false
  chooseAdapter(dev)
  return setBluetooth(true)
}

/**
 * USE THE USB CABLE: the cables plugged in now that the Bluetooth page offers
 * by name, for a tap, or [].
 *
 * "Lots of issues connecting FM3 with U2midi pro. Finally did connect
 * though, need better way to select that when FM3 is selected in the
 * connection page" (Justin, 9 November 2026, iPad). His U2MIDI Pro was
 * plugged straight into the iPad on the FM3's MIDI jacks, and the page had
 * nothing to tap for it: Connect went to the WIDI Uhost kept from last time
 * (Apple's screen, since it was not there), the link tried the Uhost for
 * ever with the cable plugged in beside it (otherAdapterNow offers only
 * Bluetooth adapters), and after "Use a Bluetooth adapter instead" the cable
 * was let go of, so Connect would not take it either. He reached it only
 * through Apple's screen, by luck: it was the one port left after it.
 *
 * So every cable plugged in now that could be the unit picked's (bleAdapters
 * cablesFor: not one named for another unit; none is refused by its name
 * since 15 November 2026), except the one chosen. A USB MIDI cable on a unit's MIDI jacks
 * (onMidiJacks: named for no unit) kept for another unit is offered too: the
 * same U2MIDI Pro moves from the AM4's jacks to the FM3's, Connect itself
 * would take it (cablesFirst has no such rule), and the tap moves it to the
 * unit picked (chooseAdapter keepFor). A port named for a unit kept for
 * another is not (it is that unit's own). A cable let go of by hand is
 * offered: the tap is the player's own choice, and takes it back
 * (chooseCableHere). Nothing here is taken by itself. Only for a unit this
 * account is offered.
 */
export function cablesToOffer(list = adapterDevices()) {
  if (!saved.unit || !offered(saved.unit)) return []
  const taken = takenIds()
  /* No cable is refused by its name: until 15 November 2026 a C2MIDI Pro was, for an FM3, here and not at Connect, which took it all the same. */
  return cablesFor(list, { unit: saved.unit, units: BLE_UNITS }).filter(
    (d) => d.id !== saved.adapter?.id && !(taken.has(d.id) && !onMidiJacks(d, BLE_UNITS))
  )
}

/**
 * The page's Use the USB cable, tapped: that cable chosen, out of the ones
 * let go of by hand, and Bluetooth on with it (takeCable), so the link
 * connects to it at once, from the computer or from a Bluetooth adapter that
 * is not there. Asked afresh against the list as it is now: a cable pulled
 * out since the page drew the button is not chosen. True when it is on with
 * it.
 */
export function chooseCableHere(dev) {
  const here = dev && cablesToOffer().find((d) => d.id === dev.id)
  if (!here) return false
  logDebug('ble', `Use the USB cable: ${adapterName(here) || 'a cable with no name'}, as asked`)
  return takeCable(here, null, { byHand: true })
}

/* What auto learned, kept for the unit it was learned on. */
function rememberMethods(unit, m) {
  if (!UNIT_KEYS.includes(unit)) return
  const ch = Number(m?.pcChannel)
  saved = {
    ...saved,
    pcChannel: Number.isInteger(ch) && ch >= 1 && ch <= 16 ? ch : saved.pcChannel,
    methods: { ...saved.methods, [unit]: perUnit(m) }
  }
  keep()
  announce()
}

/** How each command is sent for this unit, with the phone's MIDI number. */
/**
 * A VP4 driven as an AM4 over Bluetooth or its cable (lib/features
 * VP4_LIKE_AM4_FOR_EVERYONE; bleWire vp4AsAm4Wire): his account until then.
 * Where it is, every gate that asks which unit's wire this is asks 'am4'
 * (`wireUnit`), so the AM4's Edit, save, names, volume and NAM open on it.
 */
export const vp4LikeAm4 = () => allUnits === true || VP4_LIKE_AM4_FOR_EVERYONE
export const wireUnit = (unit = saved.unit) => (unit === 'vp4' && vp4LikeAm4() ? 'am4' : unit)
export const methodsFor = (unit) => settleMethods({ ...(saved.methods[unit] || {}), pcChannel: saved.pcChannel })

/** The check panel's choices: through the wire when there is one, so it uses them at once. */
export function setMethods(patch) {
  const unit = saved.unit
  if (!unit) return null
  if (wire && wire.unit === unit) return wire.setMethods(patch)
  const next = settleMethods({ ...methodsFor(unit), ...patch })
  rememberMethods(unit, next)
  return next
}

/* ------------------------------------------------------------------ */
/* Finding the adapter                                                 */
/* ------------------------------------------------------------------ */

let listing = null
let fresh = new Set()
let lookTimer = null

/* Newly found first, so the one that was just paired is the one at the top. */
function showList(list) {
  const rows = (Array.isArray(list) ? list : []).filter(isAdapter)
  rows.sort((a, b) => Number(fresh.has(b.id)) - Number(fresh.has(a.id)))
  noteBluetooth({ devices: rows.map((d) => ({ ...d, fresh: fresh.has(d.id) })) })
}

function listenForList() {
  if (listing) return
  listing = onAdapter('onDevices', (e) => {
    showList(e?.devices)
    tookAfterScreen(e?.devices)
    sameSaidStill(now.devices)
    offerStill(now.devices)
  })
}

/*
 * A PORT THAT TURNS UP NEW JUST AFTER APPLE'S SCREEN CLOSED (iPhone), with
 * nothing chosen there: chosen as it would have been at Done, by the same
 * rule (pickAdapter, the FM3's refusals and another unit's adapter
 * included). For AFTER_SCREEN_MS after Done, and once.
 */
const AFTER_SCREEN_MS = 4000
let afterScreen = null
function tookAfterScreen(devices) {
  const a = afterScreen
  if (!a) return
  if (Date.now() > a.until) {
    afterScreen = null
    return
  }
  const list = (Array.isArray(devices) ? devices : []).filter(isAdapter)
  const just = new Set(list.filter((d) => !d.offline && !a.before.has(d.id)).map((d) => d.id))
  if (!just.size) return
  const pick = pickAdapter(list, just, pickRule())
  if (!pick || !just.has(pick.id)) return
  /* Never one kept for another unit, in this window: it may only have come online by itself, and taking it would move it to this unit with no tap. It stays in the list, marked as that unit's. */
  if (takenIds().has(pick.id)) return
  afterScreen = null
  fresh = just
  showList(list)
  logDebug('ble', `${adapterName(pick) || 'an adapter'} came into Apple’s list a moment after its screen closed: chosen`)
  chooseAdapter(pick)
}

/**
 * Whether Connect keeps Apple's Bluetooth screen shut on this iPhone
 * (bleAdapters pairScreenCrashes): iOS 27, in a build without Apple's fix.
 * The build is asked if it can say, as authorization is, and no answer is a
 * build without the fix. The page reads it for its hints, so they never
 * send anybody to a screen that will not open.
 */
export function pairScreenShut() {
  if (Platform.OS !== 'ios') return false
  let fixed = false
  try {
    fixed = ble()?.pairsOnIOS27?.() === true
  } catch {
    fixed = false
  }
  return pairScreenCrashes({ os: Platform.OS, version: Platform.Version, fixed })
}

/**
 * Look for the adapter.
 *
 * A unit on a USB cable first, on either phone: plugged in now, it is used
 * with nothing about Bluetooth asked (see A UNIT ON A USB CABLE FIRST).
 *
 * iPhone: Apple's own Bluetooth MIDI screen, the only way an app can pair
 * one. What is listed after Done that was not there before is the adapter
 * just paired, and goes first. Android: ask for "Nearby devices", then scan
 * for ten seconds; what is found arrives while it looks.
 *
 * When only one adapter could be meant it is chosen here (pickAdapter), and
 * on an iPhone the promise resolves to it; otherwise to nothing, and the list
 * on the page asks. Never a footswitch (pickRule): that is listed, for a
 * tap. Until 15 November 2026 the same held, for an FM3, of the adapters
 * then ruled out for one by name.
 */
/*
 * ONE SEARCH AT A TIME, AND SAID FROM THE TAP. "Connect" with no adapter kept
 * waited about ten seconds with nothing on the page to say it was looking,
 * and Justin pressed it twice (his log of 22 November 2026, 12:52:19 and
 * 12:52:31). The page was told only once the scan itself had started
 * (`looking`), after the permission question and the module's answer. Now
 * `finding` is up from the tap until this search has said what it found (or
 * handed on to the ten-second look, which keeps `looking` up), the page draws
 * a turning circle and a line for either, and a search asked for while one
 * is going starts nothing: no second question, no second scan, no second
 * trip to Apple's screen. What is sent and which adapter is chosen are as
 * they were.
 */
let findingNow = false
export async function findAdapters(options = {}) {
  if (!ble()) return
  if (findingNow) {
    logDebug('ble', 'Connect asked again while it is already looking for the adapter: nothing more started')
    return
  }
  findingNow = true
  noteBluetooth({ finding: true })
  try {
    return await findAdaptersOnce(options)
  } finally {
    findingNow = false
    noteBluetooth({ finding: false })
  }
}

async function findAdaptersOnce({ cableFirst = true } = {}) {
  const mod = ble()
  if (!mod) return
  /* An iPhone's list is read below: not before its MIDI has been made on the main thread (midiReady), a moment, once a launch. */
  if (!midiMade) await midiReady()
  listenForList()
  /* A new Connect: a wait for Bluetooth from the last one ends, and this one says afresh what it finds. */
  stopWaitingForBluetooth()
  afterScreen = null
  offAtConnect = null
  /* And the note about the adapter he had is this search's to say afresh, or not at all; so is another unit's adapter offered (takeOffered). */
  sameSaid = null
  if (now.offer) now = { ...now, offer: null }
  noteBluetooth({ trouble: null, said: null })
  /*
   * A UNIT ON A USB CABLE FIRST, before anything about Bluetooth. "I've
   * already used my iPhone and it does connect. It just says it's a
   * Bluetooth connection and not USB, even though it is USB." (Justin, 3
   * November 2026.) Connect opened Apple's Bluetooth screen for it, with
   * Bluetooth off, and the AM4 was picked only after Done because it was the
   * one port there. A cable needs no Bluetooth, no permission and no screen,
   * so with one plugged in now (bleAdapters cablesIn) none of them is asked:
   * one is chosen straight away, and two or more are listed for the page to
   * ask. A Bluetooth permission refused, or Bluetooth switched off, never
   * stands in its way. With none, everything below goes on as before.
   *
   * Only when nothing else could be meant (bleAdapters cablesFirst): not
   * with a Bluetooth adapter connected to the phone beside it, not a cable
   * let go of by hand, not one named for another unit than the one picked.
   * And never when a Bluetooth adapter is what is being looked for
   * (`cableFirst: false`): the page's Connect for an adapter kept from last
   * time that has gone, and Look again (lookForAdapterAgain). Then Apple's
   * screen opens as it always did, and the adapter just connected in it is
   * taken first (pickAdapter), a cable beside it or not.
   */
  const listed = adapterDevices()
  const cables = cableFirst ? cablesFirst(listed, cableRule()) : []
  if (cables.length) {
    fresh = new Set()
    showList(listed)
    logDebug('ble', Platform.OS === 'ios' ? 'a unit on a USB cable is plugged in: Bluetooth not asked, Apple’s screen not opened' : 'a unit on a USB cable is plugged in: Bluetooth not asked')
    if (cables.length > 1) return
    chooseAdapter(cables[0])
    return cables[0]
  }
  if (Platform.OS === 'ios') {
    /*
     * NOT ALLOWED IS SAID, NOT HIDDEN BEHIND APPLE'S SCREEN. Somebody who
     * tapped Don't Allow when iOS asked, or turned Bluetooth off for this
     * app later in the iPhone's Settings, got Apple's screen with nothing in
     * it, and then a line that could only say "check Bluetooth is on, and
     * allowed". The module now answers whether it is allowed ('denied', or
     * 'restricted' when Screen Time or a work profile says no), so the page
     * can say so instead of opening the screen: for 'denied', with the
     * button to the app's own page in the iPhone's Settings; for
     * 'restricted', with where the block is, since that page cannot lift it.
     * Reading the answer asks iOS nothing and shows nothing.
     *
     * ASKED IF IT IS THERE. Build 25, the TestFlight copy, has no such
     * question, and an update reaching it has to go on exactly as before:
     * no answer is not a no.
     */
    let access = null
    try {
      access = mod.authorization?.() ?? null
    } catch {
      access = null
    }
    if (access === 'denied' || access === 'restricted') {
      logDebug('ble', `Bluetooth is not allowed for Fractal Remote (${access}): Apple’s screen not opened`)
      return noteBluetooth({ trouble: access === 'restricted' ? 'restricted' : 'permission' })
    }
    /*
     * NOT OPENED WHERE IT CRASHES (pairScreenShut): on iOS 27 in a build
     * without Apple's fix, the list as it stands instead. An adapter already
     * connected to the iPhone is chosen as after Apple's screen; with none,
     * or more than one to pick from, the page says why the screen stayed
     * shut. Not with one chosen: it goes on to connect, and a warning left
     * over "Connected" would be about nothing.
     */
    if (pairScreenShut()) {
      logDebug('ble', `Apple’s Bluetooth screen not opened: it crashes on iOS ${Platform.Version} in a build without Apple’s fix`)
      fresh = new Set()
      const list = adapterDevices()
      showList(list)
      const pick = pickAdapter(list, fresh, pickRule())
      if (pick) chooseAdapter(pick)
      else {
        noteBluetooth({ said: pairScreenShutWords(deviceNoun()) })
        /* Another unit's adapter, the only one connected: offered for a tap, as after Apple's screen. */
        offerFromOther(whyNotPicked(list, fresh, pickRule()))
      }
      return pick
    }
    /*
     * WHAT WAS CONNECTED BEFORE APPLE'S SCREEN, by id. Only what was
     * connected: CoreMIDI keeps an adapter it knows in its list, not
     * connected, under the ids it had, so "an id that was not in the list"
     * missed an adapter the phone already knew that he then connected in
     * Apple's screen himself. It came back "not new", and where it was the
     * one let go of (letGoOf) it was held back with a note telling him to do
     * what he had just done.
     */
    const before = new Set(adapterDevices().filter((d) => !d.offline).map((d) => d.id))
    try {
      await mod.pair()
    } catch (err) {
      if (err?.code === 'E_BUSY') return
      noteBluetooth({ said: err?.code === 'E_SIMULATOR' ? 'This needs a real iPhone or iPad.' : `Apple’s Bluetooth screen did not open: ${err?.message || err}` })
      return
    }
    let list = adapterDevices()
    /* Nothing connected that the app can see: a build that can makes its view of MIDI afresh and looks once more (renewMidi). */
    if (!list.some((d) => !d.offline)) list = (await renewMidi()) || list
    /* Just connected: connected now, and not connected before the screen. */
    fresh = new Set(list.filter((d) => !d.offline && !before.has(d.id)).map((d) => d.id))
    /*
     * Every port and the driver that owns it, in the log. Apple writes the
     * driver names down nowhere; this line is where the real ones came from
     * (bleAdapters USB_DRIVER and BLUETOOTH_DRIVER, from Justin's logs of 27
     * to 29 October 2026), and where a new one would show.
     */
    logDebug('ble', 'ports after Apple’s Bluetooth screen', list.map((d) => `${d.name || '?'} [${d.driver || 'no driver'}${d.offline ? ', offline' : ''}${fresh.has(d.id) ? ', new' : ''}]`).join('; ') || 'none')
    showList(list)
    /* The one just connected, or the only one: chosen without asking. */
    const pick = pickAdapter(list, fresh, pickRule())
    if (pick) chooseAdapter(pick)
    /*
     * NOTHING NEW YET IS NOT NOTHING. CoreMIDI tells of a port Apple's screen
     * has just connected a moment after the screen goes (the module sends
     * the list again then), so for a few seconds a port that turns up new
     * is taken as if it had been there at Done (tookAfterScreen).
     */
    else {
      afterScreen = { before, until: Date.now() + AFTER_SCREEN_MS }
      /* Only where no adapter is kept: with one kept (Look for the adapter again) it is the one used, and "nothing chosen" was untrue. */
      if (!saved.adapter) sayWhyNotPicked(list, fresh)
    }
    return pick
  }

  let granted = false
  try {
    const answer = await mod.requestPermissions()
    granted = answer === true || answer?.granted === true
  } catch {
    granted = false
  }
  if (!granted) return noteBluetooth({ trouble: 'permission' })
  let on = false
  try {
    on = (await mod.scan(SCAN_SECONDS)) === true
  } catch (err) {
    if (err?.code === 'E_PERMISSION') return noteBluetooth({ trouble: 'permission' })
    noteBluetooth({ said: `Looking did not start: ${err?.message || err}` })
    return
  }
  if (!on) {
    /*
     * BLUETOOTH OFF: SAID, ITS BUTTON, AND THE LOOK GOES ON BY ITSELF ONCE IT
     * IS ON. "No option to pull up bluetooth connections automatically"
     * (Justin, 7 November 2026, a tablet with its Bluetooth off): three
     * Connects in four minutes each left the same red line and nothing in
     * the log, and once he had found Android's switch himself the page did
     * not notice until a fourth. Now the page offers Turn on Bluetooth under
     * the line (turnOnBluetooth), and while it is open the look starts the
     * moment Bluetooth is on (waitForBluetoothOn), and goes on to choose the
     * one adapter it finds as ever.
     */
    logDebug('ble', `Connect: Bluetooth is off on this ${deviceNoun()}, so the search did not start`)
    offAtConnect = Date.now()
    noteBluetooth({ trouble: 'bluetooth-off' })
    waitForBluetoothOn(look, offAtConnect + WAIT_ON_MS)
    return
  }
  look()
}

/*
 * THE TEN-SECOND LOOK, once the module's search has started (scan answered
 * true): what it finds is listed as it arrives, and at the end the one
 * adapter found, with none chosen, is the one; nothing at all is said.
 */
function look() {
  fresh = new Set()
  clearTimeout(lookTimer)
  noteBluetooth({ looking: true })
  showList(adapterDevices())
  lookTimer = setTimeout(() => {
    noteBluetooth({ looking: false })
    /* One adapter found and none chosen yet: that is the one. Two is a question, and the list asks it. */
    const pick = saved.adapter ? null : pickAdapter(now.devices, new Set(), pickRule())
    if (pick) chooseAdapter(pick)
    else if (!saved.adapter) sayWhyNotPicked(now.devices, new Set())
    /* Nothing at all: said, rather than a search that ends in silence. */
    if (!saved.adapter && !now.devices.length) {
      noteBluetooth({
        said: OLD_ANDROID
          ? `No adapter found. On this ${deviceNoun()}, Location has to be on for it to find one: turn it on, then tap Connect again.`
          : `No adapter found. Check it is plugged in, lit and close to the ${deviceNoun()}, then tap Connect again.`
      })
    }
  }, SCAN_SECONDS * 1000 + 500)
}

/*
 * WAITING FOR BLUETOOTH TO COME ON, on Android. The module has no question
 * for whether it is on and no word when it comes on, but its search answers
 * false at once while it is off (FractalBleMidiModule.kt scan, before
 * anything else), so asking once a second costs nothing, and the first true
 * is the search itself starting. Then `then` runs: the look, for the page's
 * Connect; nothing, for the link, which tries the adapter kept the moment
 * the trouble goes (bleLink settingsMoved). Ends when it comes on, when the
 * trouble goes some other way, when a new Connect starts its own
 * (stopWaitingForBluetooth), when the page that started it closes
 * (stopPageWait) or the link that started it stops (endLinkWait), or after
 * WAIT_ON_MS; the page opening again, or the app back on screen, starts it
 * again (refreshAdapters).
 */
export const WAIT_ON_MS = 120000
const WAIT_TICK_MS = 1000
/*
 * WHEN THE PAGE'S CONNECT FOUND BLUETOOTH OFF (findAdapters). Its promise,
 * the look that starts once Bluetooth is on and chooses the one adapter it
 * hears, and the page's `wanted` that then switches Bluetooth on, holds for
 * WAIT_ON_MS from that tap and no longer: "Bluetooth is off" from a Connect
 * hours ago, the app kept alive by Android, let a later visit to the page
 * search by itself and take a customer off the computer with no tap
 * (review, 7 November 2026). Cleared by the next Connect.
 */
let offAtConnect = null
/** The end of the page's Connect promise (the time), while Bluetooth is still said to be off and not on in the app; null when nothing is owed. */
export function connectOwedUntil() {
  if (now.trouble !== 'bluetooth-off' || saved.on || offAtConnect === null) return null
  const until = offAtConnect + WAIT_ON_MS
  return Date.now() < until ? until : null
}
let waitTimer = null
let waitRound = 0
let waiting = false
/* Whose wait it is: the page's (its `then` is the look, ended when the page closes: stopPageWait) or the link's (none, for an adapter kept, ended when the link stops: endLinkWait). */
let waitThen = null
function waitForBluetoothOn(then = null, until = Date.now() + WAIT_ON_MS) {
  const mod = ble()
  if (Platform.OS !== 'android' || typeof mod?.scan !== 'function') return
  /* The page's look only ever inside its Connect's two minutes (connectOwedUntil). */
  if (then && !(until > Date.now())) return
  stopWaitingForBluetooth()
  const mine = waitRound
  waiting = true
  waitThen = then
  noteBluetooth({ waitingOn: true })
  const left = until - Date.now()
  logDebug('ble', left >= WAIT_ON_MS ? `waiting for Bluetooth to come on, for up to ${WAIT_ON_MS / 60000} minutes` : `waiting for Bluetooth to come on again, for the ${Math.ceil(left / 1000)} s left of the Connect’s ${WAIT_ON_MS / 60000} minutes`)
  const again = () => {
    waitTimer = setTimeout(tick, WAIT_TICK_MS)
    /* Never what keeps the app (or a test run) alive. */
    waitTimer?.unref?.()
  }
  const over = (line) => {
    if (mine !== waitRound) return
    waiting = false
    waitThen = null
    noteBluetooth({ waitingOn: false })
    if (line) logDebug('ble', line)
  }
  const tick = async () => {
    waitTimer = null
    if (mine !== waitRound) return
    if (now.trouble !== 'bluetooth-off') return over(null)
    if (Date.now() > until) return over(`Bluetooth did not come on within ${WAIT_ON_MS / 60000} minutes: no longer waiting for it`)
    let on = false
    try {
      /* The page's look is the search itself; the link only needs to know, so its search is a second long. */
      on = (await mod.scan(then ? SCAN_SECONDS : 1)) === true
    } catch (err) {
      if (mine !== waitRound) return
      /*
       * A SEARCH THAT FAILS IS NOT BLUETOOTH OFF, which answers false: asked
       * again every second it would fail every second, for two minutes, with
       * Bluetooth perhaps on. So the wait ends, and says why; Connect asks
       * afresh.
       */
      if (err?.code === 'E_PERMISSION') noteBluetooth({ trouble: 'permission' })
      return over(`the search would not start while waiting for Bluetooth (${err?.message || err}): no longer waiting for it`)
    }
    if (mine !== waitRound) return
    if (now.trouble !== 'bluetooth-off') return over(null)
    if (!on) return again()
    over(then ? 'Bluetooth is on now: looking for the adapter' : 'Bluetooth is on now')
    noteBluetooth({ trouble: null })
    then?.()
  }
  again()
}

/** The wait for Bluetooth to come on, ended, whoever started it: a new Connect, which says afresh what it finds. */
export function stopWaitingForBluetooth() {
  waitRound++
  const was = waiting
  waiting = false
  waitThen = null
  clearTimeout(waitTimer)
  waitTimer = null
  if (was || now.waitingOn) noteBluetooth({ waitingOn: false })
}

/**
 * THE BLUETOOTH PAGE CLOSING (or opening one of its own pages): the look it
 * was waiting to start ends, and nothing else. The link's own wait for an
 * adapter kept goes on, so that adapter is still tried the moment
 * Bluetooth is on. A look the page started while Bluetooth came on in the
 * app (a row tapped meanwhile) stood in for the link's wait, so the link's
 * is started in its place.
 */
export function stopPageWait() {
  if (!waiting || !waitThen) return
  stopWaitingForBluetooth()
  if (saved.on && saved.adapter && now.trouble === 'bluetooth-off') waitForBluetoothOn(null)
}

/**
 * THE LINK STOPPING (the computer picked: Use the computer instead, Stop,
 * a sign-out): its wait for Bluetooth ends, and its "Bluetooth is off"
 * with it, so nobody on the computer is asked about Bluetooth, and the
 * page and the next report do not go on saying it. A wait the page started
 * for its own look is left alone (the page's Use a different adapter turns
 * Bluetooth off just before its search). Asked by bleLink once it is no
 * longer running, so the trouble going starts no try.
 */
export function endLinkWait() {
  if (waiting && waitThen) return
  stopWaitingForBluetooth()
  if (now.trouble === 'bluetooth-off') noteBluetooth({ trouble: null })
}

/*
 * ANDROID'S OWN QUESTION, "Allow Fractal Remote to turn on Bluetooth?"
 * (BluetoothAdapter.ACTION_REQUEST_ENABLE), sent through React Native's
 * Linking, which every build carries: nothing new in the build. Android 12
 * and newer answers it only with Nearby devices allowed, which Connect has
 * asked for just before. If it will not ask, its Bluetooth settings, and the
 * app's own page in its settings last. Never on an iPhone: iOS lets no app
 * turn Bluetooth on, and its Bluetooth settings have no address an app may
 * open (App Review 2.5.1).
 */
export const ANDROID_PACKAGE = 'cloud.newbold.fractalremote'
export const REQUEST_ENABLE = 'android.bluetooth.adapter.action.REQUEST_ENABLE'
export const BLUETOOTH_SETTINGS = 'android.settings.BLUETOOTH_SETTINGS'
async function askAndroidForBluetooth() {
  try {
    await Linking.sendIntent(REQUEST_ENABLE, [{ key: 'android.intent.extra.PACKAGE_NAME', value: ANDROID_PACKAGE }])
    logDebug('ble', 'asked Android to turn Bluetooth on')
    return true
  } catch (err) {
    logDebug('ble', `Android would not ask to turn Bluetooth on (${err?.message || err}): opening its Bluetooth settings`)
  }
  try {
    await Linking.sendIntent(BLUETOOTH_SETTINGS)
    logDebug('ble', 'opened Android’s Bluetooth settings')
    return true
  } catch (err) {
    logDebug('ble', `Android’s Bluetooth settings did not open (${err?.message || err}): opening the app’s own settings`)
  }
  try {
    await Linking.openSettings()
  } catch {
    // Nothing more to open; the line still says Bluetooth is off.
  }
  return false
}

/**
 * ANDROID'S BLUETOOTH SETTINGS, from the reset card's Turn Bluetooth off and
 * on (16 November 2026), and its Forget, which is there too: the same
 * intent askAndroidForBluetooth falls back to, and the app's own page if it
 * will not open. Never on an iPhone, whose Bluetooth settings no app may
 * open (App Review 2.5.1): the card says where they are instead. True when
 * they opened.
 */
export async function openBluetoothSettings() {
  if (Platform.OS !== 'android') return false
  try {
    await Linking.sendIntent(BLUETOOTH_SETTINGS)
    logDebug('ble', 'opened Android’s Bluetooth settings, from the reset steps')
    return true
  } catch (err) {
    logDebug('ble', `Android’s Bluetooth settings did not open (${err?.message || err}): opening the app’s own settings`)
  }
  try {
    await Linking.openSettings()
  } catch {
    // Nothing more to open; the step says where they are.
  }
  return false
}

/**
 * TURN ON BLUETOOTH: the button under "Bluetooth is off" on the Bluetooth
 * page and on the waiting screen. Only ever drawn once Connect, or the link
 * trying the adapter kept, has found it off (the trouble 'bluetooth-off',
 * which only Android sets), so nothing here touches Bluetooth before a tap
 * on the page. Android is asked, and the wait goes on (or starts again):
 * with nothing on, the look follows; with Bluetooth on for an adapter kept,
 * the link tries it the moment it is on. True when Android was asked.
 */
export async function turnOnBluetooth() {
  if (Platform.OS !== 'android' || !ble()) return false
  const asked = await askAndroidForBluetooth()
  /* The look only inside the Connect's two minutes; after them, Android is asked and the line says to tap Connect again. */
  if (!waiting && now.trouble === 'bluetooth-off') {
    if (saved.on) waitForBluetoothOn(null)
    else if (connectOwedUntil() !== null) waitForBluetoothOn(look, connectOwedUntil())
  }
  return asked
}

/**
 * For bleLink: Android answered no to a connect AT ONCE (an adapter that is
 * merely away takes its fifteen seconds). Bluetooth off does that, and so
 * does an adapter another app holds, so the module's own search is asked
 * which it is. Off: said, so the page and the waiting screen offer Turn on
 * Bluetooth, and waited on, so the link tries again the moment it is on.
 * True when Bluetooth is off.
 */
let onButNo = false
/* Bluetooth found on by that search, when: not asked again for a minute, so the link's quick tries do not start a search each (Android stops an app that starts five in thirty seconds from finding anything). */
const ON_AGAIN_MS = 60000
let foundOnAt = null
export async function bluetoothLooksOff() {
  const mod = ble()
  if (Platform.OS !== 'android' || typeof mod?.scan !== 'function') return false
  if (now.trouble === 'bluetooth-off' && waiting) return true
  /* The page's look under way is a search Android started, so Bluetooth is on: not asked, and that search not stopped. */
  if (now.looking) return false
  if (foundOnAt !== null && Date.now() - foundOnAt < ON_AGAIN_MS) return false
  /*
   * A NO AT ONCE IS NOT PROOF. An adapter whose MIDI port another app holds
   * open is refused as quickly (FractalBleMidiModule.kt adopt), with
   * Bluetooth on, and taking that for Bluetooth off put "Bluetooth is off"
   * up on a phone whose Bluetooth was on, and tried again every second. So
   * the module's own search is asked first: it answers false at once only
   * with Bluetooth off. On, the search is stopped again, and the link goes
   * on with its ordinary three to thirty seconds between tries.
   */
  let on = true
  try {
    on = (await mod.scan(1)) !== false
  } catch {
    on = true
  }
  if (on) {
    try {
      mod.stopScan?.()
    } catch {
      // A search that will not stop ends by itself within the second.
    }
    if (!onButNo) logDebug('ble', 'the adapter was refused at once with Bluetooth on (another app may have it open): trying again as usual')
    onButNo = true
    foundOnAt = Date.now()
    return false
  }
  onButNo = false
  foundOnAt = null
  if (now.trouble !== 'bluetooth-off') {
    logDebug('ble', `Bluetooth is off on this ${deviceNoun()}: the adapter kept could not be tried`)
    noteBluetooth({ trouble: 'bluetooth-off' })
  }
  waitForBluetoothOn(null)
  return true
}

/*
 * THE ADAPTER KEPT, BACK IN APPLE'S LIST UNDER A NEW ID (iPhone). CoreMIDI
 * gives an adapter connected again in Apple's screen new ids, and the one
 * kept by its old ids read as not connected: "Apple's screen showed the WIDI
 * Jack Connected while the app's page said not connected; leaving the
 * screens showed it was connected all along" (Justin, 7 November 2026). So
 * an adapter kept that is not connected under its own ids, with exactly one
 * port connected now on Apple's Bluetooth driver under its very name, and
 * that port not another unit's adapter, is taken to be it, and chosen
 * again. Two of that name, or none, and nothing is guessed. True when it
 * chose it.
 */
export function adapterBackUnderNewId() {
  const a = saved.adapter
  const name = adapterName(a)
  if (Platform.OS !== 'ios' || !a || isCable(a) || !name || !ble()) return false
  const list = adapterDevices()
  if (list.some((d) => d.id === a.id && !d.offline)) return false
  const taken = takenIds()
  const same = list.filter(
    (d) => d.id !== a.id && !d.offline && !isCable(d) && BLUETOOTH_DRIVER.test(String(d.driver || '')) && !taken.has(d.id) && (adapterName(d) || '').toLowerCase() === name.toLowerCase()
  )
  if (same.length !== 1) return false
  logDebug('ble', `${name} is connected to this ${deviceNoun()} again, under a new id in Apple’s list: that is the one used now`)
  /* The same adapter: what it has answered, and where it was just moved, go with it, there as wherever it is chosen again (chooseAdapter, sameAdapterBack). */
  chooseAdapter(same[0])
  return true
}

/**
 * WHAT THE PHONE CAN SEE, READ AGAIN: the Bluetooth page, as it opens and
 * each time the app is back on screen (Apple's Bluetooth screen, Android's
 * settings, Control Center). On an iPhone the list is read as it is now and
 * the adapter kept found under a new id (adapterBackUnderNewId); on Android,
 * with Bluetooth said to be off, the wait for it is started again if it had
 * ended: the link's, for an adapter kept and Bluetooth on in the app; the
 * page's look only within two minutes of the Connect that found it off
 * (connectOwedUntil), after the page closed or one of its own pages opened,
 * so the line under "Bluetooth is off" stays true. Past them the line goes,
 * and nothing is looked for. Bluetooth is said to be off only after a
 * Connect, or the link trying the adapter kept, so this touches nothing
 * before one.
 */
export function refreshAdapters() {
  if (!ble()) return
  if (Platform.OS === 'ios') {
    adapterBackUnderNewId()
    if (listing || now.devices.length) showList(adapterDevices())
    return
  }
  if (now.trouble !== 'bluetooth-off' || waiting) return
  if (saved.on) return waitForBluetoothOn(null)
  const until = connectOwedUntil()
  if (until !== null) return waitForBluetoothOn(look, until)
  /*
   * A CONNECT LONG GONE: its "Bluetooth is off" is not said again nor
   * waited on, and nothing is looked for. Connect asks afresh, so nothing
   * switches anybody to Bluetooth without a tap.
   */
  logDebug('ble', 'Bluetooth was said to be off at a Connect more than 2 minutes ago: no longer said, nothing looked for')
  noteBluetooth({ trouble: null })
}

/** For the Bluetooth page while it is open: what the phone can see, read again each time the app is back on screen (refreshAdapters). A remover. */
export function refreshOnScreen() {
  const subs = []
  try {
    subs.push(
      AppState.addEventListener('change', (status) => {
        if (status === 'active') refreshAdapters()
      })
    )
    /*
     * And on Android the app getting its focus back: the notification shade
     * closing, where its Bluetooth tile is, which is no change of AppState
     * at all, so a wait that had ended starts again.
     */
    if (Platform.OS === 'android') subs.push(AppState.addEventListener('focus', () => refreshAdapters()))
  } catch {
    // No AppState to listen to: the page reads the list as it opens.
  }
  return () => {
    for (const sub of subs.splice(0)) {
      try {
        sub?.remove?.()
      } catch {
        // Removing twice is not a failure worth reporting.
      }
    }
  }
}

/**
 * iPhone: the adapter chosen is not connected to it now. bleLink does not
 * ask an offline port (tryConnect), because on an iPhone only Apple's own
 * Bluetooth screen can connect one again, so the loop can only wait for iOS
 * to bring it back by itself, which nothing shows it doing.
 *
 * Never a unit on a USB cable (bleAdapters isCable): Apple's screen cannot
 * bring one back, plugging it in does, and the link connects the moment it
 * is (bleLink heardDevices). So no Reconnect and no Apple's screen for one
 * (opensApplesScreen, below); cableAway says it is unplugged instead.
 */
export function adapterAway() {
  if (Platform.OS !== 'ios' || !saved.adapter || isCable(saved.adapter)) return false
  return !adapterDevices().some((d) => d.id === saved.adapter.id && !d.offline)
}

/** The unit on the USB cable chosen is not plugged in now, on either phone: the page says so, and it connects by itself when it is. */
export function cableAway() {
  if (!saved.adapter || !isCable(saved.adapter)) return false
  return !adapterDevices().some((d) => d.id === saved.adapter.id && !d.offline)
}

/**
 * Whether a tap on Look again (lookForAdapterAgain) opens Apple's screen
 * now: an iPhone whose adapter has gone, with that screen not kept shut.
 * Never for a unit on a USB cable, which is never away in that sense
 * (adapterAway), so for one the tap is the link's poke alone. The
 * button says so under itself when it does (appleScreenOpens), so the one
 * question decides both what the tap does and what the button says.
 */
export const opensApplesScreen = () => adapterAway() && !pairScreenShut()

/*
 * WHAT A BUTTON THAT OPENS APPLE'S SCREEN SAYS UNDER ITSELF: Reconnect on the
 * page, and Look for the adapter again on the waiting screen and on Phone &
 * computer. "Look for the adapter again" opened Apple's screen with nothing
 * to say it would, or that the adapter is tapped there and Connected waited
 * for before Done: tapped early, Done leaves it unconnected, and the waiting
 * screen's note said only to check Bluetooth was on. The page's own words,
 * once, so the three buttons say the same thing. iPhone only, so Apple's name
 * is never on another phone. Two wordings, since on iOS 27 Apple's screen
 * has no Done (appleDoneGone, below): which one this device reads is
 * appleScreenOpens().
 */
export const APPLE_SCREEN_OPENS_DONE = 'Opens Apple’s Bluetooth screen: tap your adapter, wait for Connected, then Done.'
/* Shorter than the Done one by design: a button's line under it is two lines at most, and at a larger text size the long one lost its last words, which were these. */
export const APPLE_SCREEN_OPENS_SWIPE = 'Opens Apple’s screen: tap your adapter, wait for Connected, then swipe that screen down.'
/* The hint under Connect on the Bluetooth page, the same two ways. */
export const APPLE_SCREEN_HINT_DONE = 'In Apple’s screen, tap your adapter, wait until it says Connected, then tap Done.'
export const APPLE_SCREEN_HINT_SWIPE = 'In Apple’s screen, tap your adapter, wait until it says Connected, then swipe that screen down to close it.'

/**
 * WHETHER APPLE'S BLUETOOTH SCREEN SHOWS NO DONE BUTTON ON THIS DEVICE.
 *
 * "Can we have this screen have a button that says done? All it says now is
 * edit, which is confusing to people." (Justin, 14 November 2026, a picture
 * of Apple's Bluetooth MIDI Devices sheet on iOS 27.2.1: its title, Edit,
 * and nothing else.) The build has always put a Done on that screen's bar,
 * and every sentence here said "then Done"; on iOS 27 Apple's screen takes
 * the button off again, so the words sent people to a button that is not
 * there. Swiping the sheet down has always closed it.
 *
 * So the words say to swipe it down, until a build that draws Apple's
 * screen under a bar of its own (docs/pending/bluetooth-done, the module's
 * pairHasDone) says its Done is there. FROM iOS 26, not 27: since iOS 26
 * the system's Done item, which is what every build out today puts there,
 * is drawn as a tick and not the word, so "then tap Done" names nothing on
 * that screen either, and swiping is true on every iOS. (Only iOS 27.2.1
 * has been seen, in his picture.) Pure, so a test can ask it every way; the
 * answer for this device is read below, when it is needed.
 */
export const appleDoneGone = ({ os, version, hasDone = false } = {}) => os === 'ios' && hasDone !== true && parseInt(String(version), 10) >= 26

/*
 * THIS DEVICE'S ANSWER, ASKED WHEN THE WORDS ARE DRAWN AND NEVER BEFORE. The
 * build is asked nothing about Bluetooth until somebody is on a screen that
 * sends them to Apple's (a customer Bluetooth is not open to never is: two
 * tests hold that the module is asked nothing for them), so this is not read
 * when the file loads. Kept once it is known: neither the iOS version nor
 * the build changes while the app runs.
 */
let doneGone
const doneGoneHere = () => {
  if (doneGone !== undefined) return doneGone
  if (Platform.OS !== 'ios') return (doneGone = false)
  /* A build that cannot say, or throws saying, has no Done of its own. */
  let hasDone = false
  try {
    hasDone = ble()?.pairHasDone?.() === true
  } catch {
    hasDone = false
  }
  return (doneGone = appleDoneGone({ os: Platform.OS, version: Platform.Version, hasDone }))
}
/** What a button that opens Apple's screen says under itself, on this device. */
export const appleScreenOpens = () => (doneGoneHere() ? APPLE_SCREEN_OPENS_SWIPE : APPLE_SCREEN_OPENS_DONE)
/** The hint under Connect on the Bluetooth page, on this device. */
export const appleScreenHint = () => (doneGoneHere() ? APPLE_SCREEN_HINT_SWIPE : APPLE_SCREEN_HINT_DONE)

/*
 * THE ADAPTER, CONNECTED BY THE APP ITSELF (a build that can: the module's
 * `rejoins`, docs/pending/rejoin-adapter until a build carries it).
 *
 * "They should connect automatically every time." (Justin, 22 November
 * 2026.) On an iPhone the only way an adapter was connected was Apple's
 * Bluetooth screen, by hand, again after every drop. A build with the
 * module's Rejoiner connects the adapter kept for the unit with no screen
 * and connects it again whenever it comes back; the port then turns up in
 * CoreMIDI and the link takes it as it always has.
 *
 * Asked only while Bluetooth is on in the app with a Bluetooth adapter
 * kept (never a cable, never for an account or a unit it is off for), and
 * each time the link looks and the adapter is not there. Every copy out
 * today has no such function and is asked nothing: there, nothing changes.
 * What the build says of it goes in the log.
 */
/** Whether the app connects an adapter it knows by itself, with nothing to press: Android by its address, an iPhone where the build has the module's connector. */
const findsAdapters = () => Platform.OS === 'android' || rejoinsHere()
let rejoinHeard = false
export function rejoinsHere() {
  if (Platform.OS !== 'ios') return false
  try {
    return ble()?.rejoins?.() === true
  } catch {
    return false
  }
}
export function rejoinAdapter() {
  if (!saved.on || !saved.adapter?.name || isCable(saved.adapter) || !rejoinsHere()) return false
  try {
    if (!rejoinHeard) {
      rejoinHeard = true
      ble().addListener('onRejoin', (e) => logDebug('ble', 'connecting the adapter with no screen', String(e?.said || '')))
    }
    ble().rejoin(String(saved.adapter.name))
    return true
  } catch {
    return false
  }
}
/*
 * THE APP'S VIEW OF MIDI, MADE AFRESH (a build whose module answers
 * `renews`; docs/pending/rejoin-adapter until one carries it).
 *
 * "The first thing to try should be force closing the app, that usually
 * fixes it for me ... Which leads me to believe it's the app not the
 * Bluetooth." (Justin, 22 November 2026, with a log: six trips to Apple's
 * screen ending "ports — none" in a copy open since the day before, and
 * the adapter listed 2.5 s after Connect in the copy opened after a force
 * close.) What a force close replaces is the process's own hold on
 * CoreMIDI, so where Apple's screen closes with nothing connected that the
 * app can see, the module is asked for a new client, and if that lists
 * nothing, to have CoreMIDI restart and look again. What each did is in
 * the log. NOT SEEN ON A PHONE: whether either brings the port back is
 * what the first log from such a build says.
 */
const RENEW_WAITS = [400, 1500]
export async function renewMidi() {
  if (Platform.OS !== 'ios') return null
  let mod = null
  try {
    mod = ble()
    if (mod?.renews?.() !== true) return null
  } catch {
    return null
  }
  let list = null
  for (let i = 0; i < RENEW_WAITS.length; i += 1) {
    try {
      const said = await mod.renew(i > 0)
      await new Promise((done) => setTimeout(done, RENEW_WAITS[i]))
      list = adapterDevices()
      const here = list.filter((d) => !d.offline)
      logDebug('ble', 'nothing was listed after Apple’s screen: MIDI made afresh', `${said}; then ${here.map((d) => d.name || '?').join(', ') || 'still none'}`)
      if (here.length) break
    } catch (err) {
      logDebug('ble', 'MIDI could not be made afresh', String(err?.message || err))
      break
    }
  }
  return list
}

/*
 * BEFORE THE APP RESTARTS ITSELF FOR A NEW VERSION (lib/updates applyNow),
 * on an iPhone or iPad: let go of the adapter the way closing the app lets
 * go of it on the app's side. The app's MIDI port is unhooked from the
 * adapter, and a connect still waiting is given up; the adapter itself
 * stays connected to the iPhone, so the refreshed app finds it again at
 * once. Two copies that could not find their adapter had begun with the
 * app's own restart (lib/restartRule); whether letting go first is enough
 * to keep that from happening is NOT KNOWN, and the log line says it was
 * done. A short wait after it, for CoreMIDI to settle (the module waits
 * 0.3 s for the same). Android is left as it is: it has not been seen stuck.
 */
const LET_GO_SETTLE_MS = 400
export async function letGoBeforeRestart() {
  if (Platform.OS !== 'ios' || !bluetoothSupported()) return false
  const mod = ble()
  if (!mod) return false
  try {
    mod.stopRejoin?.()?.catch?.(() => {})
  } catch {
    // Nothing to tell: it only gives up a wait.
  }
  try {
    mod.disconnect?.()
  } catch {
    // Nothing to tell: the restart goes on either way.
  }
  logDebug('ble', 'let go of the adapter before the app restarts for a new version')
  await new Promise((done) => setTimeout(done, LET_GO_SETTLE_MS))
  return true
}

/** Bluetooth went off in the app: a connect still waiting is given up. A connected adapter is left as it is. */
export function stopRejoin() {
  if (!rejoinsHere()) return
  try {
    ble().stopRejoin?.()
  } catch {
    // Nothing to tell: it only gives up a wait.
  }
}

/**
 * LOOK AGAIN, BY HAND: the Bluetooth page's Reconnect and the waiting
 * screen's "Look for the adapter again".
 *
 * An iPhone drops a Bluetooth link nobody is using after a few minutes
 * (Apple's QA1831), a phone locked in a pocket between songs is exactly
 * that, and getting it back was Stop, Connect and Apple's screen, three taps
 * mid-set. So while the adapter is away on an iPhone, this opens Apple's
 * screen straight away (findAdapters, which chooses what comes back), and
 * only then hands over to the link's own poke. Anywhere else, or with
 * Apple's screen kept shut (pairScreenShut), it is the poke alone, as
 * before.
 *
 * `poke` is link.js's probeNow, passed in: bleLink imports this file, so it
 * cannot be imported back. Never for a watch tap or anything else that is
 * not a hand on this screen: Apple's screen is a screen.
 */
export async function lookForAdapterAgain(poke) {
  if (opensApplesScreen()) {
    try {
      /* The adapter that went is what is looked for: a cable plugged in meanwhile is not taken in its place (findAdapters). */
      await findAdapters({ cableFirst: false })
    } catch {
      // The page says what went wrong (findAdapters notes it); the poke still goes.
    }
  }
  poke?.()
}

/**
 * ANOTHER ADAPTER THE PHONE CAN SEE, while the link is trying the one kept
 * and it is not there (bleLink's notThere), or is connected to it and the
 * unit says nothing through it, or null: for the Bluetooth page
 * to offer by name ("WIDI Master isn't answering. WIDI Jack Bluetooth is
 * here."), never to take by itself (bleAdapters otherAdapterHere). `list` is
 * what the module lists (adapterDevices), as the page has it. For an FM3
 * as for any unit, since 15 November 2026: it was offered only another WIDI
 * Uhost until then.
 *
 * ON ANDROID, ONLY WHAT THIS ROUND'S LOOK HEARD (glanceForAdapters). The
 * module's list is its last search's, kept until the next search starts, so
 * before this round's look it can hold an adapter heard minutes ago in
 * another search, or, with the phone's Bluetooth off (the look does not
 * start), one that has long gone: neither is "here". The look's search
 * empties the list as it starts, so from then on everything in it was heard
 * in this round. An iPhone's list is CoreMIDI's as it is now.
 */
export const otherAdapterNow = (list = adapterDevices()) => {
  if (!saved.adapter) return null
  if (Platform.OS !== 'ios' && !lookedThisRound) return null
  /* Never one kept for another unit: it is on that unit (WHICH ADAPTER GOES WITH WHICH UNIT). */
  const taken = takenIds()
  const here = (Array.isArray(list) ? list : []).filter((d) => !taken.has(d?.id))
  /* Never a footswitch (notAnAdapter), on any unit: it is not offered, nor counted against the one real adapter here. */
  return otherAdapterHere(here, saved.adapter, { os: Platform.OS, refused: (name) => notAnAdapter(name) })
}

/*
 * What the page says about it, and its button: by name, and never the
 * adapter's address (adapterName). Two of the same model advertise the same
 * name, and "WIDI Uhost isn't answering. WIDI Uhost is here." read like a
 * mistake: then it is the other one.
 */
export function otherAdapterWords(kept, other) {
  const here = adapterName(other)
  const was = adapterName(kept)
  if (here && was && here.toLowerCase() === was.toLowerCase()) {
    return { line: `${was} isn’t answering. Another ${here} is here.`, button: `Use the other ${here}` }
  }
  return {
    line: `${was || 'The adapter from last time'} isn’t answering. ${here || 'Another adapter'} is here.`,
    button: here ? `Use ${here}` : 'Use the other adapter'
  }
}

/*
 * ONE SHORT LOOK AROUND, while the link is trying an adapter that is not
 * there (a try has missed it: notThere), or, on an iPhone, is connected to
 * one the unit says nothing through, and the page is open (otherAdapterNow
 * needs something to see).
 *
 * An iPhone's list is CoreMIDI's, always as it is now, so it is only read,
 * and its changes heard: nothing is asked of iOS. Android's list is its
 * last search's, and with an adapter kept, Connect never searches, so it
 * may be empty or from another day: one short search, the module's own
 * scan that Connect uses (findAdapters), and only that. Never Nearby
 * devices asked for (no question pops up for something nobody tapped: a
 * scan it is not allowed only fails, quietly), never a pick (no lookTimer),
 * and never over a search already under way. The link's next try ends it
 * early (the module stops a scan to connect), and what it found by then
 * stays listed. Not for a unit on a USB cable, which is plugged in or not.
 */
export const GLANCE_SECONDS = 4
let glancedAt = 0
export async function glanceForAdapters({ silent = false } = {}) {
  const mod = ble()
  const a = saved.adapter
  if (!mod || !saved.on || !a || isCable(a)) return false
  /*
   * AND WHILE THE ADAPTER IS CONNECTED AND THE UNIT SAYS NOTHING THROUGH IT
   * (`silent`: the page's silentAdapter, 14 November 2026), on an iPhone:
   * its list is CoreMIDI's as it is now, so it is only read, which asks
   * nothing of iOS and disturbs nothing. Never on Android, where a look is a
   * search, and a search is not started under a live connection for
   * something nobody tapped; Use a different adapter is there for that.
   */
  if (silent === true && now.phase === 'connected') {
    if (Platform.OS !== 'ios') return false
    listenForList()
    showList(adapterDevices())
    return true
  }
  if (now.phase !== 'connecting' || !now.notThere) return false
  listenForList()
  if (Platform.OS === 'ios') {
    showList(adapterDevices())
    return true
  }
  if (now.looking || typeof mod.scan !== 'function' || Date.now() - glancedAt < GLANCE_SECONDS * 1000) return false
  glancedAt = Date.now()
  let on = false
  try {
    on = (await mod.scan(GLANCE_SECONDS)) === true
  } catch {
    on = false
  }
  /* The look is the round's it started in: a new round begun meanwhile (a switch, Stop) gets its own. */
  if (!on || !now.notThere) return false
  lookedThisRound = true
  logDebug('ble', `${adapterName(a) || 'the adapter'} is not there: looking ${GLANCE_SECONDS} s for another adapter nearby`)
  showList(adapterDevices())
  return true
}

/* ------------------------------------------------------------------ */
/* The wire                                                            */
/* ------------------------------------------------------------------ */

let wire = null
let joiner = null
let hearing = null

/** The wire to the unit while the adapter is connected, or null. */
export const liveWire = () => wire

/**
 * A fresh wire for the chosen unit, with the bytes from the adapter routed
 * into it. One per connection: a wire that has been closed stays closed, so
 * whatever it was waiting on is answered "not connected" rather than late.
 */
export function openWire() {
  closeWire()
  const unit = saved.unit
  if (!unit || !ble()) return null
  const mod = ble()
  /* A VP4 driven as an AM4 is the AM4's wire, gates and all (wireUnit); the unit kept is still the VP4. */
  const asAm4 = wireUnit(unit) === 'am4' && unit === 'vp4'
  const gate = asAm4 ? 'am4' : unit
  wire = createBleWire({
    vp4AsAm4: asAm4,
    send: (bytes) => {
      try {
        return mod.send(bytes) !== false
      } catch {
        return false
      }
    },
    unit,
    /* The unit's own blocks (lib/gen3Catalog): an FM9's second amp, an Axe-Fx III's fourth drive. The FM3's list for the FM3 and the AM4, which names its own. */
    catalog: catalogFor(gate),
    methods: methodsFor(gate),
    log: (line) => logDebug('ble', line),
    remember: (m) => rememberMethods(gate, m),
    /* The wrong unit was picked: the page says which one answered (bleWire heardAnother, and heardAnAm4, which also stops the wire), and null takes it off when the one picked answers after all (heardFromIt). */
    onForeign: (name) => noteBluetooth({ answeredAs: name || null }),
    /* Play's and Edit's blocks in the unit's own order, from its grid (bleWire gridOrder): every account's since lib/features BLOCK_ORDER_FROM_GRID_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before); asked at every request and every send. Not behind Edit's door: it is Play's order. */
    blockOrder: () => blockOrderFromGrid(),
    /* The Input and Output blocks in the chain answer, and their reads and writes (lib/sceneLevel): every account's since lib/features OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before); asked at every request and every send. Edit's own door still has to be open (`edit`, below). */
    io: () => outputAndSceneLevels(),
    /* Edit's knobs over Bluetooth, for this unit, asked at every request (editOverBluetooth). */
    edit: () => editOverBluetooth(gate),
    /* The developer's block reader (lib/gen3-describe), his account's alone, asked at every request. */
    reader: () => allUnits === true,
    /* An Axe-Fx III's captures listed, sent and picked from this device (lib/nam-install): every account the capture picker or TONE3000 is open to (capturesOverBluetooth), asked at every request. */
    captures: () => capturesOverBluetooth(),
    /* An Axe-Fx III's own blocks with their knobs in Edit (lib/axefx3-own-knobs): the whole list for every account since lib/features OWN_KNOBS_FOR_EVERYONE (1.91.2; ownKnobsLevel, below); asked at every request and every send. Edit's own door still has to be open (`edit`, above). */
    namKnobs: () => ownKnobsLevel(allUnits === true),
    /* An FM9's NAM block (firmware 13.00): offered to add, and its captures asked for, only once an FM9 has listed one on this device (lib/fm9Nam). */
    fm9Nam: () => fm9NamSeen(),
    sawFm9Nam: () => noteFm9Nam(),
    /* Save from the phone (lib/bleSave): every account's since lib/features SAVE_OVER_BLUETOOTH_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before); asked at every request. Edit's own door still has to be open (`edit`, above). */
    save: () => saveOverBluetooth(),
    /* The chain read as a grid and changed from this device (lib/gen3-grid, lib/am4-chain): every account's since lib/features CHAIN_OVER_BLUETOOTH_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before); asked at every request and every send. Edit's own door still has to be open (`edit`, above). */
    chain: () => chainOverBluetooth(),
    /* Edit's knobs follow the unit (lib/liveKnobs): every account's since lib/features LIVE_KNOBS_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before); asked at every request and every report the unit sends. Edit's own door still has to be open (`edit`, above). */
    live: () => liveKnobsOverBluetooth(),
    /* An FM9's or an Axe-Fx III's tuner asks the unit when its switch brings no readings, as the computer app does (bleWire asksOn): his account, until lib/features TUNER_ASKS_FOR_EVERYONE; asked at each open. */
    tunerAsks: () => tunerAsksOverBluetooth(),
    /* The chain with every block's place, for the chain editor (bleWire gen3PlacedBlocks): his account, until lib/features CHAIN_EDITOR_OVER_BLUETOOTH_FOR_EVERYONE; asked at every request. The chain itself has to be open too (`chain`, above). */
    chainEditor: () => chainEditorOverBluetooth(),
    /* Rename preset and scenes, and Copy channel (lib/bleNames; bleWire namesOn): his account, until lib/features EDIT_TOOLS_OVER_BLUETOOTH_FOR_EVERYONE; asked at every request and every send. Edit's own door still has to be open (`edit`, above). */
    editTools: () => editToolsOverBluetooth(),
    /* The Looper block's buttons (lib/bleTools): his account, until lib/features LOOPER_OVER_BLUETOOTH_FOR_EVERYONE; asked at every request and every send. */
    looper: () => looperOverBluetooth(),
    /* The unit's own Metronome switch (lib/bleTools): his account, until lib/features UNIT_CLICK_OVER_BLUETOOTH_FOR_EVERYONE; asked at every request and every send. */
    unitClick: () => unitClickOverBluetooth(),
    /* Modifiers, a cab picked by name, and the Footswitches page's reads (lib/gen3-tools): his account, until each one's switch in lib/features; asked at every request and every send. */
    modifiers: () => modifiersOverBluetooth(),
    cabs: () => cabPickerOverBluetooth(),
    footswitches: () => footswitchesOverBluetooth(),
    /* An AM4's own Preset Level and scene levels (lib/am4-level, bleWire levelOn): his account, until lib/features AM4_VOLUME_FOR_EVERYONE; asked at every request and every send. Edit's own door still has to be open (`edit`, above). */
    am4Level: () => am4VolumeHere(),
    /* The AM4's NAM Player block (firmware 3.00) named and switched (lib/fractal-sysex AM4_NEW_BLOCKS): every account since lib/features AM4_NAM_FOR_EVERYONE went true (2.1.3); asked at every request and every send. */
    am4Nam: () => am4NamOverBluetooth(),
    am4NamKnobs: () => am4NamKnobsOverBluetooth(),
    /* And the NAM Player as a block the chain editor may ADD to a slot (lib/am4-chain AM4_NAM_PLACE): his account, until lib/features AM4_NAM_ADD_FOR_EVERYONE. */
    am4NamAdd: () => am4NamAddHere(),
    /* A preset kept on this device and sent back (lib/presetDump, bleWire presetDump and presetLoad): every account since 2.6.8, while lib/features BACKUPS_OVER_BLUETOOTH_FOR_EVERYONE is on; asked at every request and every send. */
    backups: () => backupsOverBluetooth()
  })
  const mine = wire
  joiner = createJoiner({
    onSysex: (frame) => mine.heard(frame),
    onShort: (msg) => mine.heardShort(msg)
  })
  const join = joiner
  hearing = onAdapter('onBytes', (e) => {
    if (joiner !== join) return
    /* Before the joiner: a long answer is timed by its bytes, not only its frames. */
    mine.heardBytes(e?.bytes)
    join.push(e?.bytes)
  })
  return wire
}

/** Close the wire: everything waiting on it is told the adapter has gone. */
export function closeWire() {
  hearing?.()
  hearing = null
  joiner = null
  const was = wire
  wire = null
  try {
    was?.close()
  } catch {
    // A wire that will not close has nothing left to say.
  }
}

/* ------------------------------------------------------------------ */
/* The check panel                                                     */
/* ------------------------------------------------------------------ */

/** The panel's steps for the chosen unit: the AM4 has its own, from its allowlist, and a VP4 none (it never answers over Bluetooth: bleVp4.js). */
export const checkSteps = (unit = wireUnit()) => CHECK_STEPS[unit === 'am4' ? 'am4' : unit === 'vp4' ? 'vp4' : 'gen3']

/** One step of the check, or 'all' for every read. Says so, rather than throwing, when nothing is connected. */
export async function runCheck(step) {
  if (!wire) return { step, ok: false, rows: [], error: 'The adapter is not connected.' }
  try {
    const out = await wire.check(step)
    logDebug('ble', `check ${step}: ${out.ok ? 'done' : `failed — ${out.error}`}`)
    return out
  } catch (err) {
    return { step, ok: false, rows: [], error: err?.message || String(err) }
  }
}

/**
 * HOW MUCH OF AN AXE-FX III'S OWN BLOCKS' KNOBS an account gets in Edit, for
 * the wire (bleWire ownEditOf) and for a block named through the computer
 * (lib/ownBlocksHere): `true` is every block in the hand-written list
 * (lib/axefx3-own-knobs), his account's until lib/features
 * OWN_KNOBS_FOR_EVERYONE, everybody's since that is on (1.91.2); `'nam'` is
 * the NAM block alone, what every other account had from
 * NAM_KNOBS_FOR_EVERYONE until then; false is none. OWN_KNOBS_FOR_EVERYONE
 * is asked first, so while it is on the NAM switch is not read at all.
 */
export const ownKnobsLevel = (admin) => (admin === true || OWN_KNOBS_FOR_EVERYONE ? true : NAM_KNOBS_FOR_EVERYONE ? 'nam' : false)

/**
 * Whether an Axe-Fx III's captures may be listed, picked and sent from this
 * device over Bluetooth or its USB cable (lib/nam-install, bleWire
 * `captureOn`, which also wants the unit to be an Axe-Fx III, so never a
 * VP4): his, by the sign-in kept on the device, or every account once the
 * capture picker (lib/features NAM_PICKER_FOR_EVERYONE) or TONE3000 from a
 * held NAM block (TONE3000_QUICK_FOR_EVERYONE) is open, since both stand on
 * these tools. Both opened to everyone with store version 2.0.0 (17 November
 * 2026). The Block reader is not this: it stays his (`reader`, above).
 */
export const capturesOverBluetooth = () => allUnits === true || NAM_PICKER_FOR_EVERYONE || TONE3000_QUICK_FOR_EVERYONE

/**
 * Whether this account saves from the app over Bluetooth or a USB cable
 * (lib/bleSave): every account's since lib/features
 * SAVE_OVER_BLUETOOTH_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before). For the wire, which also wants Edit open
 * on the unit, and for the Bluetooth page's words.
 */
export const saveOverBluetooth = () => allUnits === true || SAVE_OVER_BLUETOOTH_FOR_EVERYONE

/**
 * Whether this account's chain is read as a grid and changed from the app
 * over Bluetooth or a USB cable (lib/gen3-grid, lib/am4-chain): his, by the
 * sign-in kept on the device, until lib/features
 * CHAIN_OVER_BLUETOOTH_FOR_EVERYONE. For the wire, which also wants Edit
 * open on the unit.
 */
export const chainOverBluetooth = () => allUnits === true || CHAIN_OVER_BLUETOOTH_FOR_EVERYONE

/**
 * Whether this account keeps backups on this device over Bluetooth or the
 * unit's USB cable, and sends one back (lib/presetDump): every account since
 * 2.6.8, while lib/features BACKUPS_OVER_BLUETOOTH_FOR_EVERYONE is on. For the wire, and for
 * the Backups page (lib/useBackups).
 */
export const backupsOverBluetooth = () => allUnits === true || BACKUPS_OVER_BLUETOOTH_FOR_EVERYONE

/**
 * Whether this account's blocks are put in the unit's own order on Play and
 * in Edit over Bluetooth or a USB cable, from the grid's live read (bleWire
 * gridOrder): every account's since lib/features
 * BLOCK_ORDER_FROM_GRID_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before). For the wire alone: no screen asks.
 */
export const blockOrderFromGrid = () => allUnits === true || BLOCK_ORDER_FROM_GRID_FOR_EVERYONE

/**
 * Whether this account has the Output block's levels (lib/sceneLevel): on
 * every connection, the volume moving Output 1 and a row for the scene the
 * unit is on, and the eight scene levels in Edit's Output block; over
 * Bluetooth or a USB cable, also the Input and Output blocks handed on by
 * the wire, so Edit draws IN and OUT and the volume button is there. Every account's since lib/features
 * OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before). The wire also wants Edit open.
 */
export const outputAndSceneLevels = () => allUnits === true || OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE

/** The same, redrawn when it changes: for the volume pop-up, the top bar's speaker and Edit's Output block. */
export const useOutputAndSceneLevels = () => useBluetoothAdmin() || OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE

/**
 * Whether this account's AM4 has its volume (lib/am4-level, lib/am4Volume):
 * the top bar's speaker on an AM4 over Bluetooth or the unit's USB cable,
 * moving the AM4's own Preset Level, and its four scene levels. His
 * account, by the sign-in kept on the device, until lib/features
 * AM4_VOLUME_FOR_EVERYONE. The wire also wants Edit open (bleWire levelOn).
 */
export const am4VolumeHere = () => allUnits === true || AM4_VOLUME_FOR_EVERYONE
/** The same, redrawn when it changes: for the top bar's speaker and the volume pop-up (lib/useAm4Volume). */
export const useAm4VolumeHere = () => useBluetoothAdmin() || AM4_VOLUME_FOR_EVERYONE

/**
 * Whether the volume button is there over Bluetooth or a USB cable on this
 * unit, for the Bluetooth page's words: where the wire hands the Output
 * block on, which is an FM3, FM9 or Axe-Fx III with Edit open and the
 * levels open to this account (bleWire `ioOn`), and on an AM4, which lists
 * no Output block, where its own level is open to this account (bleWire
 * `levelOn`). A VP4 has no Edit. THE AM4'S HALF AND computerHas's CHANGE
 * TOGETHER, by the same account: the page says "No volume button" only of
 * what a computer would bring and the wire does not.
 */
export const volumeOverBluetooth = (unit = wireUnit()) => editOverBluetooth(unit) && (unit === 'am4' ? am4VolumeHere() : outputAndSceneLevels())

/**
 * Whether Edit's knobs follow the unit for this account over Bluetooth or a
 * USB cable (lib/liveKnobs: the unit's own block report kept and said, a
 * read asked fresh or only on a quiet line): his, by the sign-in kept on the
 * device, until lib/features LIVE_KNOBS_FOR_EVERYONE. For the wire, which
 * also wants Edit open on the unit and never follows an AM4.
 */
export const liveKnobsOverBluetooth = () => allUnits === true || LIVE_KNOBS_FOR_EVERYONE

/**
 * Whether an FM9's or an Axe-Fx III's tuner asks the unit for the frequency
 * when Fractal's switch brings no readings, the computer app's own way
 * (bleWire asksOn): his, by the sign-in kept on the device, until
 * lib/features TUNER_ASKS_FOR_EVERYONE. For the wire alone.
 */
export const tunerAsksOverBluetooth = () => allUnits === true || TUNER_ASKS_FOR_EVERYONE

/**
 * Whether this account has the chain editor over Bluetooth or a USB cable
 * (one block moved, added or removed; bleWire gen3PlacedBlocks): his, by the
 * sign-in kept on the device, until lib/features
 * CHAIN_EDITOR_OVER_BLUETOOTH_FOR_EVERYONE. For the wire, which also wants
 * the chain open (chainOverBluetooth) and Edit open on the unit; the screens
 * read the wire's own word for it (capabilities `chainEditor`).
 */
export const chainEditorOverBluetooth = () => (allUnits === true || CHAIN_EDITOR_OVER_BLUETOOTH_FOR_EVERYONE) && chainOverBluetooth()

/**
 * Whether this account has Edit's smaller tools over Bluetooth or a USB
 * cable (Rename preset and scenes, Copy channel): his, by the sign-in kept
 * on the device, until lib/features EDIT_TOOLS_OVER_BLUETOOTH_FOR_EVERYONE.
 * For the wire, which also wants Edit open on the unit; the screens read the
 * wire's own words for them (capabilities `namesWritable`, `channelCopy`).
 */
export const editToolsOverBluetooth = () => allUnits === true || EDIT_TOOLS_OVER_BLUETOOTH_FOR_EVERYONE

/* The units whose looper and whose own click the wire reaches (lib/bleTools): never an AM4 or a VP4. */
const TOOL_UNITS = ['fm3', 'fm9', 'axefx3']

/**
 * WHAT A COMPUTER ITSELF BRINGS ON EACH UNIT, for the Bluetooth page's words
 * alone (screens/Bluetooth BluetoothLimits): "check that what Bluetooth can
 * do and can't do is updated, as it should be able to do everything that the
 * Raspberry Pi can" (Justin, 22 November 2026, with a picture of the page on
 * his AM4: "Modifiers need the computer" and "No looper, volume button, unit
 * metronome click or Footswitches page"). Not one of those five is a
 * computer's on an AM4 either: it has no Looper block and lists no Output
 * block, the app switches its own click on no connection (shared/metronome),
 * ForgeFX attaches no modifier there (am4.ts `modBind: false`), and the
 * Footswitches page is an FM3's alone on every connection. So the page was
 * naming, as what Bluetooth lacks, things no connection has. It names only
 * what a computer would bring.
 *
 * `tapAlong` and `looperAtEnd` are the two the computer still has alone on
 * an FM3, FM9 or Axe-Fx III: the metronome's Tap along (lib/lineUp
 * tapAlongHere: closed over the wire) and the chain editor's one-tap looper
 * at the end (hidden over the wire).
 */
export const computerHas = (unit = wireUnit()) => {
  const gen3 = TOOL_UNITS.includes(unit)
  /* An AM4's volume through a computer (lib/am4Volume AM4_VOLUME_FROM): only for an account it is open to, as over the wire (volumeOverBluetooth), so no other account's page grows a line about it. */
  return { volume: gen3 || (unit === 'am4' && am4VolumeHere()), looper: gen3, click: gen3, mods: gen3, cabs: gen3, footswitches: unit === 'fm3', tapAlong: gen3, looperAtEnd: gen3 }
}

/**
 * Whether this account has the Looper block's buttons over Bluetooth or a
 * USB cable (lib/bleTools): his, by the sign-in kept on the device, until
 * lib/features LOOPER_OVER_BLUETOOTH_FOR_EVERYONE. On an FM3, FM9 or Axe-Fx
 * III only.
 */
export const looperOverBluetooth = (unit = wireUnit()) => (allUnits === true || LOOPER_OVER_BLUETOOTH_FOR_EVERYONE) && TOOL_UNITS.includes(unit)

/**
 * Whether the unit's own Metronome click can be switched from this device
 * over Bluetooth or a USB cable (lib/bleTools): his, by the sign-in kept on
 * the device, until lib/features UNIT_CLICK_OVER_BLUETOOTH_FOR_EVERYONE. On
 * an FM3, FM9 or Axe-Fx III only.
 */
export const unitClickOverBluetooth = (unit = wireUnit()) => (allUnits === true || UNIT_CLICK_OVER_BLUETOOTH_FOR_EVERYONE) && TOOL_UNITS.includes(unit)

/**
 * Whether this account has Modifiers over Bluetooth or a USB cable
 * (lib/gen3-tools): his, by the sign-in kept on the device, until
 * lib/features MODIFIERS_OVER_BLUETOOTH_FOR_EVERYONE. On an FM3, FM9 or
 * Axe-Fx III only; the wire also wants Edit open on the unit, and the
 * screens read its own word for it (capabilities `modifiers.overWire`).
 */
export const modifiersOverBluetooth = (unit = wireUnit()) => (allUnits === true || MODIFIERS_OVER_BLUETOOTH_FOR_EVERYONE) && TOOL_UNITS.includes(unit)

/**
 * Whether this account picks a cab by name over Bluetooth or a USB cable
 * (lib/gen3-tools): his, until lib/features
 * CAB_PICKER_OVER_BLUETOOTH_FOR_EVERYONE. On an FM3, FM9 or Axe-Fx III only;
 * the wire also wants Edit open on the unit.
 */
export const cabPickerOverBluetooth = (unit = wireUnit()) => (allUnits === true || CAB_PICKER_OVER_BLUETOOTH_FOR_EVERYONE) && TOOL_UNITS.includes(unit)

/**
 * Whether this account has the Footswitches page over Bluetooth or a USB
 * cable (lib/gen3-tools): his, until lib/features
 * FOOTSWITCHES_OVER_BLUETOOTH_FOR_EVERYONE. On an FM3 only, the one unit
 * whose switches the computer reads live.
 */
export const footswitchesOverBluetooth = (unit = wireUnit()) => (allUnits === true || FOOTSWITCHES_OVER_BLUETOOTH_FOR_EVERYONE) && unit === 'fm3'

/** Whether this account's AM4 has its NAM Player block named and switched (lib/features AM4_NAM_FOR_EVERYONE): his account, or the switch. */
export const am4NamOverBluetooth = () => allUnits === true || AM4_NAM_FOR_EVERYONE
/** Whether this account's AM4 NAM block has its knobs in Edit (lib/features AM4_NAM_EDIT_FOR_EVERYONE): his account, or the switch. */
export const am4NamKnobsOverBluetooth = () => allUnits === true || AM4_NAM_EDIT_FOR_EVERYONE

/** Whether this account's chain editor may ADD a NAM block to an AM4's slot, on either connection (lib/features AM4_NAM_ADD_FOR_EVERYONE): his account, or the switch. */
export const am4NamAddHere = () => allUnits === true || AM4_NAM_ADD_FOR_EVERYONE

/**
 * WHAT THE METRONOME ASKS IN PLACE OF "IS THIS BLUETOOTH?": whether this is
 * Bluetooth (or the cable) AND the unit's click cannot be switched over it.
 * The shared rule (shared/metronome.mjs unitClick) takes `bluetooth` to mean
 * exactly that, so where the click is open here it is handed false and
 * reads, offers and writes as it does through the computer.
 */
const readNoClick = () => readOn() && !unitClickOverBluetooth()
export const useBluetoothNoClick = () => {
  /* The account and the unit are part of the answer: read so a change of either draws again. */
  useBluetoothAdmin()
  useBluetoothUnit()
  return useSyncExternalStore(subscribeBluetooth, readNoClick, readNoClick)
}
