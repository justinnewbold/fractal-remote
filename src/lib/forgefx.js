// Client for the ForgeFX device API (https://github.com/sKuhLight/ForgeFX).
//
// ForgeFX runs on the player's own machine and owns the USB serial port to the
// Fractal unit. This app is served from the cloud but every device call goes to
// localhost — the audio hardware is on their desk, not ours.
//
// Verified against FM3 firmware via ForgeFX 0.6.29-beta:
//   - blocks are addressed by effect id (the `page` field), NOT by slug
//   - parameter writes take real units ({"value": 9} for a 0-10 gain), not 0-1
//   - /preset/store commits to a slot even when capabilities report supportsSave:false

import { unitMetronome, unitMetronomeRequest } from '../../shared/metronome.mjs'
import { rememberedRefusal as refusalFromMemory, unsupportedMemo } from '../../shared/unsupported.mjs'
import {
  VP4_CANT_YET,
  holdVp4Setup,
  isVp4,
  readVp4Setup,
  vp4NameFromGrid,
  vp4SceneNamesFromGrid,
  vp4ScreenUnit,
  vp4PresetFields,
  vp4PresetGate,
  vp4Refusal,
  vp4Route,
  vp4Said,
  vp4SceneFields,
  vp4SceneGate,
  vp4SceneMissed,
  vp4SceneUnconfirmed
} from '../../shared/vp4-safety.mjs'
import { logDebug } from './debugLog.js'
import { EXCLUDED_BLOCKS, safeParams } from './guardrails.js'
import { paletteFor } from './palette.js'
import { withRetry } from './retry.js'
import { cleanPresetName, isEmptySlotName } from './presetName.js'
import { MARK_TWO_COUNT, MARK_TWO_FROM, MARK_TWO_KEY, MARK_TWO_SLUG, couldBeMarkTwo, loadMarkTwo, provesMarkTwo, saveMarkTwo, withMarkTwo, zeroBasedChain, wrongSlot } from './slots.js'
import { cableColumns, toWireCable, toWireCell } from '../../shared/grid-plan.mjs'
import { DEFAULT_SLUG, deviceSlug, isAm4Like } from '../../shared/device-slug.mjs'
import { FC_CURRENT_PATH, FC_NAMES_PATH } from '../../shared/footswitches.mjs'
import { setColourUnit } from './looks.js'
import { firmwareOf } from '../../shared/firmware.mjs'
import { fixRead } from '../../shared/param-fixes.mjs'
import { cancelledSave, pendingSaveDoc, saveProgressDoc, saveResultDoc } from '../../shared/save-wait.mjs'
import { cancelledRestore, pendingRestoreDoc, restoreProgressDoc, restoreResultDoc } from './restoreViaComputer.js'
import { toNormalized } from './scale.js'
import { withLineage } from './lineage.js'
import { remoteActive, remoteRequest, subscribeHostSeen, subscribeRemoteEvents, subscribeRemoteState } from './remote.js'
import { linkIsDown, tapsRelayed } from './tapGate.js'
import { notSentError, sendsOnce } from '../../shared/relay-rules.mjs'
import { judgeCopy } from '../../shared/own-echo.mjs'
import {
  rosterCache,
  helpTextCache,
  paramCache,
  invalidateSchema,
  patchSchemaValue,
  resetSchemaCache,
  seedSchemaCache,
  cachedSchema
} from './schemaCache.js'

export { invalidateSchema, patchSchemaValue, resetSchemaCache }
import { preferredEncoding, rememberEncoding, getEncodingMap, disambiguate } from './encoding.js'

export { preferredEncoding, rememberEncoding, getEncodingMap, disambiguate }
import { createMockDevice } from './mockDevice.js'
import { DEFAULT_UNIT, UNIT_KEYS } from './demoUnits.js'

/**
 * Where the device server is, when nobody has said otherwise.
 *
 * This was the constant `http://localhost:5056`, which is right for every way
 * the app has run until now: the browser is on the machine with the cable, and
 * localhost is the device server.
 *
 * It is wrong in exactly the case local mode exists for. When ForgeFX serves
 * this app over the network, the page arrives on a phone — and localhost on a
 * phone is the phone. The default has to be the origin the page came from,
 * because in that case the only thing that could have served it IS the device
 * server.
 *
 * The test is the protocol plus the build. A production build reached over
 * plain http was served by ForgeFX; the hosted app is https and keeps
 * localhost, which is the browser exemption that makes it work on the Mac at
 * all; a dev server is neither and keeps localhost too.
 *
 * Worth naming because of how it would have failed: on the Mac, where local
 * mode gets tested, localhost and the origin are the same machine and both
 * work. It would only have broken on the phone.
 */
const LOOPBACK = 'http://localhost:5056'

function defaultHost() {
  if (typeof window === 'undefined') return LOOPBACK
  if (import.meta.env?.DEV) return LOOPBACK
  return window.location.protocol === 'http:' ? window.location.origin : LOOPBACK
}

/**
 * Demo mode routes every device call to a simulated FM3 instead of the wire.
 *
 * Kept in the same module as the real client, and behind the same functions, so
 * there is no second code path to drift — the app cannot tell the difference,
 * which is the only way a simulator is worth having.
 */
let mock = null

export const isDemo = () => mock !== null

const UNIT_KEY = 'forgefx.demoUnit'

/**
 * Which Fractal the demo is pretending to be, remembered between visits.
 *
 * "Demo for all Fractal units." Anything unrecognised reads as the FM3 rather
 * than throwing: this comes out of storage somebody else's code may have
 * written, and a demo that refuses to start is worse than one that starts as
 * the wrong unit and can be changed in two taps.
 */
export function demoUnit() {
  try {
    const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem(UNIT_KEY)
    return UNIT_KEYS.includes(saved) ? saved : DEFAULT_UNIT
  } catch {
    return DEFAULT_UNIT
  }
}

/**
 * Become a different unit. Rebuilds the mock, because every rig, scene list
 * and preset name in it belongs to the unit it was made for — there is no
 * sensible way to change a simulated AM4 into a simulated FM9 in place, and
 * pretending otherwise would leave an FM3 chain under an AM4's name.
 */
export function setDemoUnit(key) {
  const want = UNIT_KEYS.includes(key) ? key : DEFAULT_UNIT
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(UNIT_KEY, want)
  } catch {
    /* Costs the next reload, not this press. */
  }
  if (mock) mock = createMockDevice(want)
  return want
}

export function setDemo(on) {
  const was = !!mock
  mock = on ? createMockDevice(demoUnit()) : null
  /*
   * Across the switch, the colours forget the unit they were told, which
   * belongs to the side just left: off, with the computer out of reach,
   * detect never answers to tell them again, and an AM4 owner kept the demo's
   * FM3 colours and its "fm3:demo" drawer for the session. Until the next
   * unit answers they wear the palette remembered for his own (lib/looks
   * setColourUnit). Only across it: App says "demo off" on the way to a real
   * unit that is already answering, and that unit's colours stay.
   */
  if (was !== !!mock) setColourUnit(null)
  /*
   * Remembering the demo across reloads is a browser's job, and this is not
   * only called in a browser: the tests drive the mock device through here to
   * check the write and verify paths without hardware. Unguarded, the line
   * below made turning the demo OFF throw where turning it on had worked,
   * which reads as the code under test failing rather than as this.
   *
   * The check three lines down already guards the same global on the way in.
   * This is the same rule on the way out: the demo still runs, it just is not
   * written down anywhere to come back to.
   */
  if (typeof localStorage === 'undefined') return
  if (on) localStorage.setItem('forgefx.demo', '1')
  else localStorage.removeItem('forgefx.demo')
}

if (typeof localStorage !== 'undefined' && localStorage.getItem('forgefx.demo') === '1') {
  mock = createMockDevice(demoUnit())
}

/** Simulated latency, so progress indicators behave as they do on real serial. */
const tick = () => new Promise((r) => setTimeout(r, 12))

export function getHost() {
  return localStorage.getItem('forgefx.host') || defaultHost()
}

/** The default, exported so the UI can say what it would fall back to. */
export { defaultHost }

export function setHost(host) {
  localStorage.setItem('forgefx.host', host.replace(/\/+$/, ''))
}

/**
 * ForgeFX's own words for "there is no cable any more".
 *
 * When the Mac loses its serial port to the unit — the cable pulled, the unit
 * switched off, another editor grabbing it, the server's port handle going
 * stale — every call after that comes back with `port not open`, and that is
 * what the app put on screen. Nobody knows what that means, and nobody can act
 * on it: the log from a phone is eighty lines of it.
 *
 * The important part is not the wording, it's the FLAG. A refusal ("you can't
 * rename from a phone") means the unit is fine and the old state still stands.
 * This means nothing sent from here is reaching the unit at all, the chain on
 * screen is no longer known to be true, and the app has to say so rather than
 * carry on drawing switches that do nothing.
 */
const PORT_GONE = /\bport\s+(is\s+)?(not|isn['’]?t)\s+open\b|\bport\s+closed\b|\bno\s+port\s+open\b/i

export const unitUnreachable = (message) => PORT_GONE.test(String(message || ''))

const UNIT_GONE_SAYS =
  'The Fractal Remote app on your computer has lost its connection to the unit — nothing sent from here is reaching it. Check the unit is on and its cable is in, then tap Try again.'

class ForgeError extends Error {
  constructor(message, { status, cause } = {}) {
    const gone = unitUnreachable(message) || cause?.unitGone === true
    super(gone ? UNIT_GONE_SAYS : message)
    this.name = 'ForgeError'
    this.status = status
    this.cause = cause
    /*
     * The unit cannot be reached at all, as opposed to having refused this one
     * write. Read by the app to leave a screen it can no longer stand behind.
     * `detail` keeps what the server actually said, for the debug log — the
     * sentence above is for the player, the original is for the report.
     */
    if (gone) {
      this.unitGone = true
      this.detail = cause?.detail || String(message || '')
    }
    /*
     * What the relay knew about this failure, kept rather than flattened.
     *
     * Every remote error is re-thrown as one of these, and the re-throw used
     * to carry the message and the status and nothing else — so `remoteBlocked`
     * never survived the crossing, and the one branch in the app that reads it
     * (the rename a phone is not allowed to make) could never be true. What a
     * player saw was the generic "couldn't write the name" instead of the
     * sentence explaining that renaming happens at the Mac and theirs is
     * waiting there.
     *
     * `linkDown` is the same lesson learned once: the write loop has to be
     * able to tell "the relay went away" from "the unit refused this".
     */
    if (cause?.remoteBlocked) this.remoteBlocked = true
    if (cause?.hostConflict) this.hostConflict = true
    if (cause?.linkDown) this.linkDown = true
    /* A tap that was dropped, so Play says so in its own floating note (see Gig.jsx) and reads nothing back. */
    if (cause?.notSent) {
      this.notSent = true
      this.late = cause.late === true
    }
    /* And one dropped for a newer press of the same control, whose tile Play leaves up (shared/relay-rules newestPresses). */
    if (cause?.overtaken) this.overtaken = true
  }
}

/**
 * What a failure is written down as.
 *
 * The player's sentence on screen, the server's own words kept beside it in
 * the log: "port not open" is exactly what a bug report needs and exactly what
 * a guitarist cannot act on, so the log gets both rather than choosing.
 */
const whyItFailed = (err) =>
  err?.detail && err.detail !== err.message
    ? `${err.message} (${err.detail})`
    : err?.message || String(err)

/**
 * Failures that are answers, not faults, and do not belong in the debug log.
 *
 * Every debug log from a phone opened with the same two lines, twice each:
 * "POST /preset/backup failed — You can't back up a preset from your phone"
 * and "GET /store/config/scene-names-fm3:486 failed — not found". Neither is
 * anything going wrong. The first is the app asking for a safety copy the
 * relay refuses by design, which the app knows and says where it matters. The
 * second is a document the host was never given — scene names for a slot
 * nobody has saved from here — and readHostDoc answers null for it. A log
 * that opens with four alarms about nothing is a log whose real lines get
 * skimmed past.
 */
/* What the attached unit has refused as unsupported: see shared/unsupported.mjs. */
const refused = unsupportedMemo()

/** Whether this unit has already refused this kind of request as unsupported. */
export const refusedAlready = (method, path) => !mock && refused.known(method, path)

const routine = (path, options, err) =>
  !!err?.remoteBlocked ||
  /* Asked once, logged once: a remembered refusal is not news. */
  !!err?.remembered ||
  ((options.method || 'GET') === 'GET' && /^\/store\/config\//.test(path) && err?.status === 404) ||
  /* An empty slot, asked for its copy before a Put back: nothing to keep. See snapshotSlot. */
  (/^\/backup\/preset\/\d+$/.test(path) && err?.status === 422)

/*
 * A tap's options: `{ deadline }` when the caller pressed something
 * (deviceState.js stamps it at the press; see TAP_DEADLINE_MS in
 * shared/relay-rules.mjs), nothing otherwise — so every other call, and the
 * same call made without one, sends exactly what it always sent.
 */
const tapOf = (opts) => (Number.isFinite(opts?.deadline) ? { deadline: opts.deadline } : {})
const NOT_SENT_WORDS = notSentError().message

async function request(path, options = {}) {
  const method = options.method || 'GET'
  /*
   * A TAP WHILE THE LINK IS KNOWN TO BE DOWN GOES NOWHERE: refused here, at
   * once, in the words Play shows, and never queued to land when the link is
   * back. Only a phone on the web app is ever down (tapGate.js); the
   * computer's own window and its wifi page send exactly as they did.
   */
  if (!mock && options.deadline && linkIsDown()) return Promise.reject(new ForgeError(NOT_SENT_WORDS, { cause: notSentError() }))
  if (!mock && refused.known(method, path)) return Promise.reject(rememberedRefusal(method, path))
  /*
   * A VP4 IS ASKED FOR ITS CHAIN THE SAFE WAY, AND NOT FOR ITS KNOBS OR A SAVE
   * AT ALL. On the computer apps out there now, the chain read and a block's
   * knobs send a VP4 the sweep that froze an AM4, and a save writes over Y1
   * whatever slot was picked. The chain comes off GET /preset/grid instead,
   * which reads the one record VP4-Edit polls (on those old computers a grid
   * read whose record does not come still falls back to the sweep: fewer
   * sweeps, not none); the rest is refused here in words. The phone does the
   * same at its own seam. See shared/vp4-safety.mjs.
   */
  const vp4 = !mock && unitIsVp4 ? vp4Route(method, path) : null
  if (vp4?.refuse) return Promise.reject(new ForgeError(vp4.refuse, { cause: vp4Refusal(vp4.refuse) }))
  if (vp4?.local) return Promise.resolve(vp4.local)
  if (vp4?.path)
    return request(vp4.path, options).then((grid) => {
      /* The name of the preset the VP4 is on rides on the same record: see vp4PresetName. */
      vp4Name = vp4NameFromGrid(grid)
      vp4Scenes = vp4SceneNamesFromGrid(grid)
      return vp4.answer(grid)
    })
  /*
   * A dump that arrived garbled is asked for again before anyone sees it.
   * lib/retry.js says why, and which requests may be asked twice. Here
   * because this is the one place every read passes through, at the Mac or
   * over the relay alike. Not past a tap's deadline when it goes over the
   * relay (see retry.js); the computer's own window and its wifi page ask
   * again as they always did. A tap asked again has reached the unit once
   * already, so it is never "not sent".
   */
  return withRetry((again) => requestOnce(path, again > 0 && options.deadline ? { ...options, went: true } : options), {
    method: options.method || 'GET',
    path,
    deadline: remoteActive() || tapsRelayed() ? options.deadline : undefined,
    /* A VP4's preset or scene, whose garbled answer means it went: not sent again (shared/relay-rules sendsOnce). */
    once: sendsOnce(options.method || 'GET', path, options.body)
  }).catch(
    (err) => {
      // Every request the app makes comes through here, so this is the one
      // place a failed one is written to the debug log — after the retry has
      // had its say, so a garbled read that was asked again is not a failure,
      // and a refusal or an absence the app expects is not one either.
      if (!routine(path, options, err)) {
        logDebug('unit', `${options.method || 'GET'} ${path} failed`, whyItFailed(err))
      }
      if (!mock) refused.heard(method, path, err)
      throw saidOnVp4(method, path, err)
    }
  )
}

/*
 * A VP4'S "UNSUPPORTED", IN WORDS: the phone's rule (shared/vp4-safety.mjs
 * vp4Said), fresh or from memory. Still a 501, still remembered and still
 * read as "this unit cannot" by everything that asks; only the sentence is
 * new. Anything else, and anything on another unit, goes as it was.
 */
/* The memo's answer, in a VP4's words on a VP4: request() asks for it by the memo's own name. */
const rememberedRefusal = (method, path) => saidOnVp4(method, path, refusalFromMemory(method, path))
function saidOnVp4(method, path, err) {
  if (mock || !unitIsVp4) return err
  const words = vp4Said(method, path, err)
  if (words === err) return err
  const out = new ForgeError(words.message, { status: 501, cause: err })
  out.unsupported = true
  out.vp4 = true
  if (words.remembered) out.remembered = true
  if (words.quiet) out.quiet = true
  return out
}

async function requestOnce(path, options = {}) {
  // With a remote session up, everything travels the relay instead. This is the
  // one place that has to know, which is why it was worth keeping a single
  // chokepoint for every call the app makes.
  /*
   * AND A TAP FROM A PHONE ON THE WEB APP GOES TO THE RELAY EVEN WHILE ITS
   * CHANNEL IS DOWN. There is no device server on a phone to fall back to:
   * it failed at once, as "Can't reach the Fractal Remote app on your
   * computer", over a channel that was a second from coming back. In the
   * relay it waits for the channel inside its deadline, goes if it is back,
   * and is "Not sent" if not. Only the 'remote' role (tapsRelayed); the
   * computer's own window and its wifi page reach the device server as ever.
   */
  if (remoteActive() || (options.deadline && tapsRelayed())) {
    try {
      return await remoteRequest(path, options)
    } catch (err) {
      throw new ForgeError(err.message, { status: err.status, cause: err })
    }
  }

  return directRequest(path, options)
}

/**
 * Straight to this machine, whatever the relay is doing.
 *
 * A few routes are local by definition — the helper's own sign-in, and the
 * switch that puts it on the channel. ForgeFX refuses both from a distance and
 * is right to. But every call went through the relay whenever a remote session
 * was up, and at the Mac a remote session is an ordinary thing to have: the
 * page there had been relaying to a host that wasn't on, so the panel holding
 * the switch to turn it on couldn't be read, and wasn't even drawn. The one
 * control that fixes the problem hid itself exactly when it was the answer.
 */
async function directRequest(path, given = {}) {
  /* A tap's deadline and its "asked again" are for the relay; this fetch is sent as it always was. */
  // eslint-disable-next-line no-unused-vars
  const { deadline, went, ...options } = given
  const url = `${getHost()}${path}`
  let res
  try {
    // A machine that isn't running the helper refuses instantly, but a machine
    // that is busy or asleep can leave a fetch hanging, and the callers here
    // are asking a yes/no question someone is waiting on.
    const stop = options.timeoutMs ? AbortSignal.timeout(options.timeoutMs) : undefined
    res = await fetch(url, {
      ...options,
      signal: stop,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
    })
  } catch (cause) {
    /*
     * Two different failures, and telling someone the wrong one sends them to
     * check a machine that was never the problem. In the demo there is no
     * helper anywhere by definition, so blaming their Mac is simply false —
     * and it is the exact sentence a phone stuck in the demo used to show.
     */
    throw new ForgeError(
      mock
        ? 'This is the demo, so there is no Fractal Remote app to reach. Switch to a real device to connect.'
        : 'Can’t reach the Fractal Remote app on your computer. Check that it is open and the Fractal unit is connected.',
      { cause }
    )
  }

  const body = await res.text()
  let parsed = null
  if (body) {
    try {
      parsed = JSON.parse(body)
    } catch {
      parsed = body
    }
  }

  if (!res.ok) {
    const detail = parsed?.message || parsed?.error || res.statusText
    throw new ForgeError(detail, { status: res.status })
  }
  return parsed
}

/**
 * Whether the helper is running on this very machine.
 *
 * The question the app never asked: a browser at the Mac and a browser on a
 * phone are told apart today by guessing from the user agent, when the honest
 * test is whether localhost answers. It decides whether the host switch is
 * yours to throw, and whether a remote session on this machine is a relay to
 * somewhere else or a relay to the desk you're sitting at.
 */
/**
 * Could this browser ever be the machine with the cable in it?
 *
 * `localHelperAlive` answers false in the demo on purpose — the demo has no
 * helper and nothing should try to reach one. But "no helper because we are
 * pretending" and "no helper because this is a phone" are different facts, and
 * only the second one is permanent. Asked separately, and past the mock, so
 * the demo can be left for the right reason rather than trapping a phone in it.
 */
export async function canReachHelper() {
  try {
    const res = await fetch(`${getHost()}/healthz`, { signal: AbortSignal.timeout(2500) })
    return res.ok
  } catch {
    return false
  }
}

export async function localHelperAlive() {
  if (mock) return false
  try {
    await directRequest('/healthz', { timeoutMs: 2500 })
    return true
  } catch {
    return false
  }
}

/** Liveness plus the model ForgeFX thinks is attached. */
export const health = async () => (mock ? (await tick(), mock.healthz()) : request('/healthz'))

/**
 * Which unit is on the other end, as a key.
 *
 * Two units share one slot numbering. An AM4 and an FM3 both have a slot 97 and
 * they are not the same preset, so anything cached per preset has to be told
 * them apart or the FM3's scene names turn up on the AM4.
 *
 * The rule that turns a unit into that key lives in shared/device-slug.mjs,
 * because the phone files its setlists and stars under the same key and two
 * apps deriving it differently do not disagree loudly — they file into two
 * buckets that never meet, and the sync between them has nothing to match on.
 */
let unitSlug = DEFAULT_SLUG

export const currentDeviceSlug = () => unitSlug

/*
 * What the last detect said about how this unit numbers its chain.
 *
 * Cached beside the slug, and for the same reason: it is a fact about the
 * attached unit that a dozen callers need and none of them are holding. See
 * zeroBasedChain — the AM4 reports its four slots from one while the app counts
 * from zero, and the correction has to happen where the list arrives.
 */
let lastCaps = null

/*
 * And whether it is a VP4, which this end does not ask for its chain the
 * dangerous way, for its knobs, or for a save: see shared/vp4-safety.mjs and
 * request(). Never in the demo.
 */
let unitIsVp4 = false

/*
 * WHERE THIS BROWSER KEEPS THE PLAYER'S VP4 NUMBERS: its own storage, per
 * unit (shared/vp4-safety.mjs). A browser that refuses storage has none, and
 * a VP4 is then simply not set up.
 */
const vp4Storage = () => {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}
/** The player's Scene Select number and MIDI channel for the VP4, as kept in this browser. */
export const vp4Setup = () => readVp4Setup(vp4Storage())
/** Whether the unit is a VP4 (never the demo's). */
export const vp4Here = () => unitIsVp4
/*
 * EDIT'S VP4 RULES, THE DEMO'S VP4 INCLUDED: a real VP4, or the demo's. A
 * real VP4 through the computer gets its chain and its effects on and off on
 * Edit and nothing else (shared/vp4-safety.mjs VP4_NO_KNOBS, VP4_NO_EDITS),
 * and the demo's offered the knobs, the chain editor, the modifiers and
 * renaming. For Edit's screens only (App's Edit and chain sheet, Console's
 * block panel): Play and every request keep vp4Here, which is never the
 * demo's. The phone's Edit does the same (mobile Edit.js vp4Bench).
 */
export const vp4Bench = () => unitIsVp4 || (mock !== null && demoUnit() === 'vp4')
/*
 * THE NAME OF THE PRESET A VP4 IS ON, off the grid answer its chain is read
 * from — the phone's rule (mobile/src/lib/device.js vp4PresetName). A VP4
 * cannot say which preset it is on, so this end showed "Untitled" over a
 * preset with a name. Each chain read leaves it here; deviceState puts it on
 * the preset on screen.
 */
let vp4Name = null
/* And its scene names, off the same answer (shared/vp4-safety.mjs vp4SceneNamesFromGrid): the phone's rule (mobile/src/lib/device.js vp4SceneNames). */
let vp4Scenes = null
/** The name the last VP4 chain read carried, or null. */
export const vp4PresetName = () => (unitIsVp4 ? vp4Name : null)
/** The scene names the last VP4 chain read carried (blank where unnamed), or null. */
export const vp4SceneNames = () => (unitIsVp4 && vp4Scenes ? [...vp4Scenes] : null)
/** What the computer said this VP4 can do, or null when the unit is not a VP4. */
export const vp4Capabilities = () => (unitIsVp4 ? lastCaps : null)

/*
 * NO WALK THROUGH A VP4'S SCENES. The scene map, Copy a scene, an on/off or a
 * knob aimed at another scene, and a plan's scenes all go to each scene in
 * turn and read its on/offs, which a VP4 never reports. So on one the map
 * drew every effect On in every scene, a guess; the copy copied nothing and
 * said so; and each was a run of scene changes on a pedal nobody was
 * watching — "Read scenes" sent five Scene Select messages from one click.
 * The screens do not offer them on a VP4 (App.jsx's Scenes sheet, as the
 * phone's Edit); this is the second guard, before anything is sent, for any
 * door that asks.
 */
export const vp4SceneWalk = () => (!mock && unitIsVp4 ? new ForgeError(VP4_CANT_YET, { cause: vp4Refusal(VP4_CANT_YET) }) : null)

/**
 * Full capability report: grid size, scene count, preset count, what writes are
 * allowed — and what firmware the unit is running.
 *
 * TWO ENDPOINTS, BECAUSE THE FIRMWARE IS ONLY ON THE SECOND ONE. This asked
 * `/device/detect` and stopped, and `/device/detect` answers with the
 * capabilities rather than the whole unit. So the app had never once seen a
 * firmware version, and the reason written down for that was that nothing it
 * talks to carries one — which was an assumption nobody had checked. The host
 * carries it; this end was not asking.
 *
 * `/device` is best-effort on purpose. The capabilities decide what every
 * screen is allowed to draw and they are already in hand by this point; the
 * firmware is a line on a Setup page. A host too old to answer the second
 * question, or a relay that drops it, must cost a line of text and never a
 * connection — so the failure is swallowed and the unit still detects.
 */
/*
 * AN AXE-FX III MARK II'S 1,024 PRESETS (lib/slots has the rule and why the
 * unit cannot be asked). The computer says 512 for every Axe-Fx III, which
 * is all it can be sure of. Where this browser knows the unit is a Mark II,
 * because somebody said so in Settings or the unit itself said it was on a
 * preset from 512 up, the capabilities the screens are built from say 1,024
 * (detect, below). Kept in this browser's own storage; never for the demo.
 * `lastCaps` stays what the computer said.
 */
const browserStore = () => (typeof localStorage === 'undefined' ? null : localStorage)
const markTwoWatchers = new Set()
/** Be told when this browser learns, or is told, whether its Axe-Fx III is a Mark II. Returns the unsubscribe. */
export const onMarkTwo = (fn) => {
  markTwoWatchers.add(fn)
  return () => markTwoWatchers.delete(fn)
}
export const markTwoKnown = () => !mock && loadMarkTwo(browserStore())
/** Settings' own box: kept, and everything watching is told. Nothing is sent to the unit. */
export function setMarkTwo(on) {
  saveMarkTwo(!!on, browserStore())
  for (const fn of [...markTwoWatchers]) fn(!!on)
}
/*
 * ANOTHER TAB OF THIS BROWSER switching it, or learning it, is told here too:
 * the flag is the browser's, and a tab that kept the old count would back up
 * 1,024 slots while offering 512, or the other way round (an independent
 * read, 12 December 2026).
 */
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (e) => {
    if (e?.key !== MARK_TWO_KEY) return
    for (const fn of [...markTwoWatchers]) fn(e.newValue === '1')
  })
}
/*
 * The unit said which preset it is on: one from 512 up is a Mark II's, and is
 * remembered (lib/slots provesMarkTwo). Only ever the answer to GET /preset,
 * and only for the unit that answered the last detect: `gen` is the detect
 * the question was asked under, and a detect since (another unit plugged in,
 * another computer answering) means the answer may be that unit's, and
 * proves nothing about this one (an independent read, 12 December 2026).
 */
let detectGen = 0
/* An Axe-Fx III that would not name a preset from 512 up, since the last detect (storedName). */
let upperNamesOff = false
/* Upper names left blank, and whether one was ever named, since the last detect (storedName). */
let upperSilent = 0
let upperHeard = false
/* The detect under which this unit was last seen on a preset from 512 up: its own word, this session (markTwoProvedHere). */
let provedGen = -1
function seenOnPreset(number, gen) {
  if (mock || gen !== detectGen || !provesMarkTwo(number, lastCaps, unitSlug)) return
  provedGen = gen
  if (!loadMarkTwo(browserStore())) setMarkTwo(true)
}
/*
 * Whether THIS unit has said, since the last detect, that it is on a preset
 * from 512 up: its own word, never the stored flag. A save or a Put back from
 * 512 up goes on that, so a Mark II on preset 100 can save to 700 (a second
 * independent read, 13 December 2026); with no such word the unit is asked.
 */
export const markTwoProvedHere = () => !mock && provedGen === detectGen
/** The last slot a whole-unit backup reaches: 511, or a Mark II's 1023 where this browser knows it is one. */
const lastSlotToBackUp = () => (markTwoKnown() && couldBeMarkTwo(lastCaps, unitSlug) ? MARK_TWO_COUNT - 1 : 511)

export const detect = async () => {
  /* A unit detected afresh is asked everything afresh: see shared/unsupported.mjs. */
  refused.forget()
  /* And no preset read asked before it proves a Mark II (seenOnPreset), and the upper names are asked again of whatever unit this is (storedName). */
  detectGen += 1
  upperNamesOff = false
  upperSilent = 0
  upperHeard = false
  let res = mock ? (await tick(), mock.detect()) : await request('/device/detect')
  const label = res?.short || res?.name
  /* The whole answer, not the label: a VP4 driven as an AM4 (capabilities.likeAm4) files its things in a drawer of its own (shared/device-slug VP4_LIKE_AM4). */
  if (label) unitSlug = deviceSlug(res)
  /* Which unit's colours the tiles wear — an AM4's are its own — told where
     the unit is learned, the demo's included and kept to itself (lib/looks).
     An answer that names no unit is told as one, 'device', the phone's word
     for it: unitSlug keeps the last name it heard, and after the demo that
     is the demo's FM3, which the colours would then have kept as the real
     unit's (lib/looks setColourUnit). */
  setColourUnit(label ? unitSlug : DEFAULT_SLUG, { demo: !!mock })
  lastCaps = res?.capabilities ?? null
  unitIsVp4 = !mock && isVp4(res)
  vp4Name = null
  vp4Scenes = null
  /* A VP4's screens offer no channels: nothing can switch one from the app (shared/vp4-safety.mjs vp4ScreenCaps). What the computer said stays in lastCaps. */
  if (unitIsVp4) res = vp4ScreenUnit(res)
  if (mock) return res
  /* A Mark II's 1,024, where this browser knows its Axe-Fx III is one (above). Anything else is left exactly as the computer said it. */
  if (res?.capabilities) res = { ...res, capabilities: withMarkTwo(res.capabilities, label ? unitSlug : DEFAULT_SLUG, markTwoKnown()) }
  try {
    const whole = await request('/device')
    /* The detect payload wins on anything both answer: it is the one every
       screen is built from, and a second opinion about the grid is the kind of
       drift that shows up as a chain drawn one row short. */
    return { ...whole, ...res, firmware: firmwareOf(whole) ?? firmwareOf(res) }
  } catch {
    return res
  }
}

/**
 * Small documents the host holds on behalf of every browser that talks to it.
 *
 * localStorage is per-browser by definition, which is exactly the wrong shape
 * for something the Mac learns and the phone needs. ForgeFX already keeps a
 * document store for app config, it survives restarts, and writes to its config
 * collection are one of the few things allowed over the remote relay — so both
 * ends of a gig can read and write it.
 *
 * Never load-bearing. Every caller treats a miss as "not known yet", because a
 * host that has never been written to returns 404 and that is normal.
 */
export async function readHostDoc(id) {
  if (mock) return null
  try {
    const doc = await request(`/store/config/${encodeURIComponent(id)}`)
    return doc?.data ?? null
  } catch {
    return null
  }
}

/**
 * One of the computer's own documents, telling "there is none" from "the
 * computer did not answer": its data, null for a 404 (never written, which is
 * normal), or undefined when it could not be asked (the device server
 * restarting, say). readHostDoc says null for both, which suits its callers,
 * who only want a value when there is one; a switch drawn from the answer must
 * not show "off" because the computer was busy for a moment.
 */
export async function hostDocOrUnknown(id) {
  if (mock) return undefined
  try {
    const doc = await request(`/store/config/${encodeURIComponent(id)}`)
    return doc?.data ?? null
  } catch (err) {
    return err?.status === 404 ? null : undefined
  }
}

export async function deleteHostDoc(id) {
  if (mock) return false
  try {
    await request(`/store/config/${encodeURIComponent(id)}`, { method: 'DELETE' })
    return true
  } catch {
    // Deletes don't travel the relay, and a doc that was never written is
    // already in the state we wanted.
    return false
  }
}

export async function writeHostDoc(id, data) {
  if (mock) return false
  try {
    await request(`/store/config/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ data, origin: 'fractal' })
    })
    return true
  } catch {
    // Read-only or unreachable host: the local cache still works, for this browser.
    return false
  }
}

/**
 * A name that wants to be on the unit but couldn't be written yet.
 *
 * Renames are one of the things ForgeFX refuses over the remote relay, and it
 * is right to: a phone shouldn't rewrite what's in a slot. But a preset
 * generated from the phone comes with a name, and dropping it on the floor
 * meant every remote generation kept whatever the slot was called before.
 *
 * The host's own document store is the way across — writes to it are allowed
 * remotely, it survives restarts, and it is already how scene names reach the
 * phone. So the phone parks the name here, and the app at the Mac — where a
 * rename is allowed — picks it up and writes it. Keyed per unit and slot,
 * because an AM4 slot 97 and an FM3 slot 97 are different presets.
 */
const pendingNameKey = (slot) => `fractal.pendingName.${unitSlug}.${slot}`

export const parkPresetName = (slot, name) =>
  writeHostDoc(pendingNameKey(slot), { name, at: Date.now() })

export const takeParkedPresetName = async (slot) => {
  const doc = await readHostDoc(pendingNameKey(slot))
  return typeof doc?.name === 'string' && doc.name.trim() ? doc.name.trim() : null
}

export const clearParkedPresetName = (slot) => deleteHostDoc(pendingNameKey(slot))

/**
 * A slot write asked for from the phone, and carried out at the Mac.
 *
 * ForgeFX will not take a store over the relay, and that is not a bug to work
 * around: its allowlist names it, and a phone at the far side of a room that
 * can overwrite slot 67 with a mis-tap is a worse app than one that can't. But
 * "you cannot save from here" is the wrong answer to someone who has just spent
 * ten minutes on a tone with the amp across the room.
 *
 * So the request travels the one road that is open — the host's document store,
 * which the relay does allow — and the Mac does the writing, which is where the
 * writing was always allowed to happen. It carries the slot it came from, so
 * the Mac can tell "save what is loaded" from "save something the unit has
 * since moved on from", and an id, so the phone can be told what became of it
 * rather than being left to wonder.
 */
/* The names are shared with the phone app, which uses the same documents. */
export const pendingSaveKey = () => pendingSaveDoc(unitSlug)
export const saveResultKey = () => saveResultDoc(unitSlug)
export const saveProgressKey = () => saveProgressDoc(unitSlug)

export const parkSave = (request) => writeHostDoc(pendingSaveKey(), { ...request, at: Date.now() })
export const takeParkedSave = () => readHostDoc(pendingSaveKey())
export const clearParkedSave = () => deleteHostDoc(pendingSaveKey())
/* Written over rather than deleted: a phone's DELETE never reaches the store. */
export const cancelParkedSave = (id) => parkSave(cancelledSave(id))

export const reportSave = (result) => writeHostDoc(saveResultKey(), { ...result, at: Date.now() })
export const readSaveResult = () => readHostDoc(saveResultKey())

/* The computer has the request and is writing it. See shared/save-wait.mjs. */
export const reportSavePicked = (id) => writeHostDoc(saveProgressKey(), { id, picked: true, at: Date.now() })
export const readSaveProgress = () => readHostDoc(saveProgressKey())

/**
 * A snapshot put back, or played, asked for from the phone and carried out at
 * the Mac — the same road as a save, for the same reason: every /version
 * route is refused over the relay, and should be. See lib/restoreViaComputer.js.
 */
export const pendingRestoreKey = () => pendingRestoreDoc(unitSlug)
export const restoreResultKey = () => restoreResultDoc(unitSlug)
export const restoreProgressKey = () => restoreProgressDoc(unitSlug)

export const parkRestore = (request) => writeHostDoc(pendingRestoreKey(), { ...request, at: Date.now() })
export const takeParkedRestore = () => readHostDoc(pendingRestoreKey())
export const clearParkedRestore = () => deleteHostDoc(pendingRestoreKey())
/* Written over rather than deleted, as a save's is: a phone's DELETE never arrives. */
export const cancelParkedRestore = (id) => parkRestore(cancelledRestore(id))
export const reportRestore = (result) => writeHostDoc(restoreResultKey(), { ...result, at: Date.now() })
export const readRestoreResult = () => readHostDoc(restoreResultKey())
export const reportRestorePicked = (id) => writeHostDoc(restoreProgressKey(), { id, picked: true, at: Date.now() })
export const readRestoreProgress = () => readHostDoc(restoreProgressKey())

/** The preset currently loaded on the unit. */
/**
 * The preset loaded on the unit.
 *
 * The name is cleaned on the way in rather than at each place it is shown.
 * An empty gen-3 slot reports `<EMPTY>` written over the front of whatever name
 * was in the buffer before, so the tail of the old one comes back attached —
 * "<EMPTY>k Album Chug" on slot 495. Every consumer of this, from the top bar
 * to the model's context to the name a save is offered under, would otherwise
 * repeat it. See lib/presetName.js.
 */
export const currentPreset = async () => {
  /* A VP4 cannot say which preset it is on (`quiet`, shared/vp4-safety.mjs): no answer, as a read that came back empty — every caller already reads that as "not known", and none raises it. */
  const gen = detectGen
  const res = mock ? (await tick(), mock.preset()) : await request('/preset').catch((err) => (err?.quiet ? null : Promise.reject(err)))
  /* Where the unit says it is: on a preset from 512 up, an Axe-Fx III is a Mark II (seenOnPreset), if no detect has come since it was asked. */
  seenOnPreset(res?.number, gen)
  if (res && typeof res.name === 'string') {
    // The fact travels with the cleaning: past here nobody can tell an empty
    // slot from a preset somebody made and never named, and those read
    // differently on a screen you look at from arm's length.
    return { ...res, name: cleanPresetName(res.name), empty: isEmptySlotName(res.name) }
  }
  return res
}

/** Every block placed in the current preset, with grid position, bypass state and channel. */
export const presetBlocks = async () => {
  const list = mock ? (await tick(), mock.presetBlocks()) : await request('/preset/blocks')
  /* One convention inside the app, whatever the driver answered. */
  return zeroBasedChain(list, lastCaps)
}

/**
 * Named parameters for one placed block. `eid` is the effect id from presetBlocks().
 *
 * With the catalog's known mistakes put right on the way in (Presence
 * Frequency is kHz, not Hz) — see shared/param-fixes.mjs — so the knob, the
 * search and the report all start from the same words.
 */
export const blockParams = async (eid) =>
  fixRead(mock ? (await tick(), mock.blockParams(eid)) : await request(`/preset/blocks/${eid}/params`))

/** ForgeFX's own reference material for a block family. */
export const blockHelp = (slug) =>
  mock ? tick().then(() => null) : request(`/help/blocks/${slug}`)

/**
 * Model roster for a block family, e.g. 'amp' -> 331 amp models.
 *
 * With what each model is in real life put back on, because the unit does not
 * carry it. ForgeFX's AM4 driver returns `manufacturer: null, basedOn: null` for
 * every model — the catalog fields are gen-3-only — so the "Based on…" line has
 * been blank on every real unit since it was written, and the generator has
 * been choosing between 331 amps knowing none of them by the name a person
 * would use. See lib/lineage.js.
 */
export const blockTypes = async (slug) =>
  withLineage(slug, mock ? (await tick(), mock.blockTypes(slug)) : await request(`/blocks/${slug}/types`))

/**
 * Set one parameter.
 *
 * `value` is in the parameter's own units — that is what the generator produces
 * and what the player sees. `param` carries the min/max/log the device reported,
 * and is required, because the wire format is normalised 0-1 and there is no way
 * to convert without the range.
 *
 * This matters more than it looks: an out-of-range write does not error. It
 * clamps and returns {"ok":true}. Sending 7.5 for a 0-10 gain pins it at 10 and
 * reports success.
 */

export const setParam = (eid, paramId, value, param, continuous) => {
  const norm = toNormalized(value, param)

  // Recorded so the app can show what it actually put on the wire. Reading this
  // off a diagnostics panel beats asking someone to open browser devtools, and
  // it is the one piece of evidence that does not depend on which parameters a
  // given generation happened to pick.
  const outOfRange =
    param && typeof param.min === 'number' && (value < param.min || value > param.max)

  recordWire({
    eid,
    paramId,
    name: param?.name,
    wanted: value,
    sent: norm,
    outOfRange,
    continuous: continuous ?? preferredEncoding(eid, paramId),
    range: param ? { min: param.min, max: param.max, log: !!param.log } : null
  })

  if (norm === null) {
    return Promise.reject(
      new ForgeError(`No range known for parameter ${paramId}; refusing to write a guessed value.`)
    )
  }
  if (mock) return tick().then(() => mock.setParam(eid, paramId, norm))

  return request(`/preset/blocks/${eid}/params/${paramId}`, {
    method: 'PUT',
    body: JSON.stringify({
      value: norm,
      continuous: continuous ?? preferredEncoding(eid, paramId)
    })
  })
}

/**
 * Send the unit one message and keep every frame it answers with.
 *
 * The computer app's POST /debug/raw, which only answers on the computer
 * itself — never over the relay — so this is for the Mac app's own window.
 * The AM4 check (components/Am4Check.jsx) is the one caller, and it sends one
 * single-value read per press: see shared/am4-check.mjs for why nothing more.
 */
export const rawSysex = async (bytes) => {
  if (mock) return []
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('')
  const res = await directRequest('/debug/raw', { method: 'POST', body: JSON.stringify({ hex }) })
  return Array.isArray(res?.frames) ? res.frames : []
}

/**
 * The unit's own metronome, on or off: Setup → Global → Metronome.
 *
 * The phone's setUnitMetronome, here. Which number that is depends on the unit
 * (shared/metronome.mjs); a unit with none the app knows answers unsupported,
 * and the demo is never written to — the simulation makes no sound.
 */
export const setUnitMetronome = (slug, on) => {
  const ask = unitMetronomeRequest(slug, on)
  if (!ask || mock) return Promise.resolve(ask ? { ok: true, simulated: true } : { ok: false, unsupported: true })
  return request(ask.path, { method: ask.method, body: JSON.stringify(ask.body) })
}

/**
 * Where the unit says its metronome switch is — the phone's readUnitMetronome.
 * "ok" to the write only means the unit did not object, so until this reads
 * back as on, this screen keeps time under Unit as well. null when nothing
 * came back, and always in the demo.
 */
export async function readUnitMetronome(slug) {
  const how = unitMetronome(slug)
  if (!how || how.kind !== 'block' || mock) return null
  try {
    const res = await request(`/preset/blocks/${how.eid}/readrange`, { method: 'POST', body: JSON.stringify({ pids: [how.paramId] }) })
    const value = res?.[how.paramId] ?? res?.[String(how.paramId)]
    return Number.isFinite(value) ? value : null
  } catch {
    return null
  }
}

/**
 * Set a discrete selector — bypass mode, input select, cab IR slot.
 *
 * These are not knobs. They carry an ordinal from a fixed option list, and
 * normalising one would be meaningless: option 2 of 5 is not "40% of the way
 * along". They go out on the discrete path with the ordinal intact, which is
 * the same path a model change uses.
 */
export const setEnum = (eid, paramId, ordinal) => {
  recordWire({
    eid,
    paramId,
    wanted: ordinal,
    sent: ordinal,
    enum: true,
    continuous: false,
    range: null
  })
  if (mock) return tick().then(() => mock.setEnum(eid, paramId, ordinal))
  return request(`/preset/blocks/${eid}/params/${paramId}`, {
    method: 'PUT',
    body: JSON.stringify({ value: ordinal, continuous: false })
  })
}

/*
 * THE AM4 AMP'S OUT BOOST, for its pedal on Play (shared/am4-boost.mjs, which
 * says which route and which body; deviceState hands them in). A tap, so it
 * carries the press's deadline, which setEnum never does. One absolute
 * value, on the discrete path. The AM4 answers ok:false to writes that
 * landed, so the answer is handed back and never taken for a no.
 */
export const setAmpBoost = (ask, opts) => {
  recordWire({ eid: ask.eid, paramId: ask.paramId, name: 'Out Boost', wanted: ask.body.value, sent: ask.body.value, enum: true, continuous: false, range: null })
  if (mock) return tick().then(() => mock.setEnum(ask.eid, ask.paramId, ask.body.value))
  return request(ask.path, { method: ask.method, body: JSON.stringify(ask.body), ...tapOf(opts) })
}

/** Cab block state for the IR picker: mode, per-slot bank and IR selection. */
export const cabState = (eid) =>
  mock ? tick().then(() => mock.cabState(eid)) : request(`/preset/blocks/${eid}/cab`)

/** IR names by bank — Factory 1/2, Legacy, Scratchpad. */
export const listIrBanks = () => (mock ? tick().then(() => mock.irs()) : request('/cab/irs'))

/**
 * Verbatim .syx dump of a preset. Omit the location for the working buffer.
 *
 * This is the only real backup — history stores generated specs, which describe
 * an intent rather than a preset. A dump is the preset.
 */
export const backupPreset = (location) =>
  mock
    ? tick().then(() => mock.backup(location))
    : request('/preset/backup', {
        method: 'POST',
        body: JSON.stringify(location === undefined ? {} : { location })
      })

/**
 * AN AM4'S WAY BACK (26 November 2026). An AM4 has no load into its edit
 * buffer (the engine's am4 driver has no loadPresetBytes), so a snapshot of
 * one goes back as it came: the same bytes sent again, which the unit files
 * in the slot the dump's own header names (POST /preset/restore, the engine's
 * restorePreset, whose replay to the same slot is the one restore the codec
 * calls hardware-verified). It WRITES THE SLOT, with no stop in the edit
 * buffer first. Only lib/restoreViaComputer.js reaches for it.
 */
export const restorePresetDump = (bytes) =>
  mock ? tick().then(() => ({ ok: true })) : request('/preset/restore', { method: 'POST', body: JSON.stringify({ bytes: Array.from(bytes) }) })

/**
 * Push raw .syx back to the unit.
 *
 * The FM3 reports restoreDump: false, so /preset/restore is refused. /preset/load
 * takes the same bytes into the edit buffer instead, and storing is a separate
 * step — which is arguably better, since it lands somewhere you can hear before
 * it overwrites anything.
 */
export async function loadPresetBytes(bytes) {
  if (mock) return tick().then(() => mock.loadBytes(bytes))
  const res = await fetch(`${getHost()}/preset/load`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: new Uint8Array(bytes)
  })
  const body = await res.text()
  let parsed = null
  try {
    parsed = body ? JSON.parse(body) : null
  } catch {
    parsed = body
  }
  if (!res.ok) throw new ForgeError(parsed?.error || parsed?.message || res.statusText)
  return parsed
}

/**
 * Live block meters, for showing where signal actually is.
 *
 * ASK FOR ONE BLOCK. The host reads the monitors of whichever blocks you name,
 * and naming none means all of them — which it can only do by fetching the
 * whole grid first. ForgeFX says what that costs, in gen3.ts liveMonitors():
 * grid()'s cache lasts 500ms, so an all-blocks call on a 500ms tick fires "a
 * full ~24KB preset dump on every tick", serialised in front of every other
 * read on a port that handles one request at a time. Its author called the
 * all-blocks form "(rare)". A screen that polls it is not rare.
 *
 * The unit is doing that work while it is also making sound, which is what a
 * player hears: the audio cutting out for as long as the app is open, and
 * stopping the moment it is closed.
 */
export const liveMeters = (effectId) =>
  mock
    ? tick().then(() => mock.meters())
    : request(`/preset/monitors/live${Number.isInteger(effectId) ? `?eid=${effectId}` : ''}`)


/** What is said about a write whose value could not be read back. */
const UNREAD = 'the app couldn’t read it back to check'

/* An AM4, or a VP4 driven as one: four slots in a line. */
const fourSlots = () => !mock && lastCaps?.slotModel === 'linear' && lastCaps?.slotCount === 4

/*
 * One knob's current value, for confirming a write landed: { value }, with
 * its place (`norm`) where the unit was asked for it by itself. That is an
 * AM4, whose sound is interrupted by sending a whole block's settings (the
 * phone's device.js oneKnob, and its reasons there); a computer app older
 * than 3.0.88 answers that address with this page, and is not asked again.
 */
async function readParam(eid, paramId) {
  if (fourSlots()) {
    const path = `/preset/blocks/${eid}/params/${paramId}`
    try {
      const one = await request(path)
      if (typeof one?.value === 'number' && one.id === paramId) return one
      refused.heard('GET', path, { status: 501 })
    } catch (err) {
      if (err?.linkDown) throw err
    }
  }
  const res = await blockParams(eid)
  return { value: (res?.named || []).find((p) => p.id === paramId)?.value }
}

/**
 * Write a value and confirm it took, retrying on the other encoding if not.
 *
 * The device accepts a write it then ignores, and reports success either way,
 * so confirming is the only way to know. Tolerance is proportional because
 * the device rounds — asking for 40 Hz can read back 39.998.
 */
export async function setParamConfirmed(eid, paramId, value, param) {
  /*
   * ONE WAY ONLY ON AN FM3, FM9 OR AXE-FX III (the units whose driver lays
   * cables, `gridRouting`; 16 November 2026, the phone's rule too, in
   * mobile/src/lib/device.js). ForgeFX's other way sends the 0-to-1 place as
   * a TYPED value, which a gen-3 unit takes in the setting's own units: on
   * his FM3 that put Look-Ahead Time at its maximum and Bit Reduce at
   * nought. So a gen-3 knob is sent its place, checked once, and a miss is
   * said as one with no second write.
   */
  /* And an AM4, or a VP4 driven as one (four slots in a line): the same fault there (an Attack of 0.525 ms sent again and put at 100, 20 December 2026; mobile/src/lib/device.js oneWayKnobs). */
  const oneWay = lastCaps?.gridRouting === true || fourSlots()
  const first = oneWay ? true : preferredEncoding(eid, paramId)

  /* One the unit keeps as a whole number (a Pitch block's shift) is asked for as the number it will be: 9.4 lands on 9, and that is no miss. */
  if (param?.whole === true && Number.isFinite(value)) value = Math.round(value)
  const a = await setParam(eid, paramId, value, param, first)
  const checkA = await landed(eid, paramId, value)
  recordCheck({
    eid,
    paramId,
    name: param?.name,
    wanted: value,
    readBack: checkA.actual,
    landed: checkA.ok,
    stale: checkA.stale,
    encoding: first,
    attempt: 1,
    deviceOk: a?.ok
  })
  if (checkA.ok) {
    rememberEncoding(eid, paramId, first)
    return { ok: true, continuous: first, retried: false, ...(checkA.one ? { one: checkA.one } : {}) }
  }

  /*
   * A check that proved nothing is not a reason to write again.
   *
   * The retry exists for one fault: the device silently ignoring an encoding
   * it doesn't take. The evidence for that is a read that came back wrong.
   * A read that could not be made is not that evidence — and the retry sends
   * the value again in the OTHER encoding, which is a second write to the
   * hardware chosen on the strength of nothing.
   *
   * From a phone that fired on every write whose check went stale: one log
   * showed Drive, Tone, Level, Mix and Treble each written twice, the second
   * time in an encoding nothing had suggested was needed.
   */
  if (checkA.stale) return { ok: false, continuous: null, retried: false, unverified: true }
  if (oneWay) return { ok: false, continuous: null, retried: false }

  const b = await setParam(eid, paramId, value, param, !first)
  const checkB = await landed(eid, paramId, value)
  recordCheck({
    eid,
    paramId,
    name: param?.name,
    wanted: value,
    readBack: checkB.actual,
    landed: checkB.ok,
    stale: checkB.stale,
    encoding: !first,
    attempt: 2,
    deviceOk: b?.ok
  })
  if (checkB.ok) {
    rememberEncoding(eid, paramId, !first)
    return { ok: true, continuous: !first, retried: true }
  }

  /*
   * Neither read agreed — but say WHY. The first read came back wrong, which
   * is what the retry is for; if the second could not be made at all, the
   * retry proves nothing either way, and calling that a write the device
   * ignored is how a working preset gets reported as broken.
   */
  return { ok: false, continuous: null, retried: true, unverified: checkB.stale }
}

/**
 * Read the value back and say whether it matches, returning what was actually
 * there either way.
 *
 * The read-back is the only trustworthy signal. An AM4 reports {"ok": false} on
 * a continuous write that landed correctly — its driver waits 600ms for a
 * command acknowledgement and calls the write failed when none arrives, while
 * the frame goes out regardless. So the device's own answer is recorded for
 * interest but never believed.
 */
async function landed(eid, paramId, wanted) {
  /*
   * Whether the read that follows could be made at all.
   *
   * This used to send DELETE /device/cache first, to "clear the parameter
   * cache" so the read could not hand back the value just sent. On the
   * pinned device server there is no such cache: a block's values are read
   * off the unit every time they are asked for (gen3.ts blockParams), and
   * that route deletes the computer's saved profile of the FM3 — its names,
   * ranges and model lists — which is only missed at the next reconnect. So
   * every checked knob was throwing the profile away and freshening nothing.
   *
   * What is left to know is whether the read came back. A read that could
   * not be MADE — a timeout over the relay, a block that answered with no
   * such control — is reported as unchecked rather than as a failure, for
   * the reason it always was: saying "did not land" about a write that did
   * sends a player hunting a fault that isn't there, in the one screen he
   * has to trust.
   */
  try {
    const { value: actual, norm } = await readParam(eid, paramId)
    if (typeof actual !== 'number') return { ok: false, actual: null, stale: true }
    const tolerance = Math.max(0.05, Math.abs(wanted) * 0.02)
    return { ok: Math.abs(actual - wanted) <= tolerance, actual, stale: false, ...(typeof norm === 'number' ? { one: { value: actual, norm } } : {}) }
  } catch (err) {
    /* A dropped relay is not a check that came back empty: it stops a send. */
    if (err?.linkDown) throw err
    return { ok: false, actual: null, stale: true }
  }
}

const wireLog = []

function recordWire(entry) {
  wireLog.unshift({ ...entry, at: new Date() })
  if (wireLog.length > 120) wireLog.length = 120
  logDebug(
    'wire',
    `${entry.name || '#' + entry.paramId} wanted ${entry.wanted} sent ${
      entry.sent === null ? 'refused' : entry.sent
    }${entry.outOfRange ? ' OUTSIDE RANGE' : ''}`
  )
}

const checkLog = []

/**
 * What came back when a write was verified.
 *
 * The wire log says what went out; on its own it can't distinguish a value that
 * landed from one the device quietly ignored. Recording the read-back next to
 * what was asked for makes the diagnostics panel answer that without anyone
 * running curl against localhost.
 */
function recordCheck(entry) {
  checkLog.unshift({ ...entry, at: new Date() })
  if (checkLog.length > 120) checkLog.length = 120
  logDebug(
    'check',
    entry.stale
      ? /* No read was made, so there is no number to report — say that, rather
           than printing one the reader is then told to ignore. */
        `${entry.name || '#' + entry.paramId} wanted ${entry.wanted} NOT CHECKED — ${UNREAD}`
      : `${entry.name || '#' + entry.paramId} wanted ${entry.wanted} read back ${
          entry.readBack === null ? 'unreadable' : entry.readBack
        } ${entry.landed ? 'landed' : 'DID NOT LAND'}${
          entry.attempt > 1 ? ' (retry)' : ''
        }${entry.deviceOk === false ? ' · unit said ok:false' : ''}`
  )
}

/** Every verified write, newest first. */
export const getCheckLog = () => checkLog.slice()
export const clearCheckLog = () => {
  checkLog.length = 0
}

/** Everything this app has put on the wire, newest first. */
export const getWireLog = () => wireLog.slice()
export const clearWireLog = () => {
  wireLog.length = 0
}


/** Engage or bypass a block. */
export const setBypass = (eid, bypassed, opts) =>
  mock
    ? tick().then(() => mock.setBypass(eid, bypassed))
    : request(`/preset/blocks/${eid}/bypass`, {
    method: 'POST',
    body: JSON.stringify({ bypassed }),
    ...tapOf(opts)
  })

/** Swap the model loaded in a block. */
export const setType = (eid, value) =>
  mock
    ? tick().then(() => mock.setType(eid, value))
    : request(`/preset/blocks/${eid}/type`, {
    method: 'POST',
    body: JSON.stringify({ value })
  })

/** Commit the working preset to a numbered slot. Overwrites whatever is there. */
export const storePreset = (number) =>
  mock ? tick().then(() => mock.storePreset(number)) : request('/preset/store', {
    method: 'POST',
    body: JSON.stringify({ number })
  })

export { ForgeError }

/**
 * The relay went away, so stop rather than pretending to carry on.
 *
 * Every long loop below is written to survive one bad read — a block whose
 * parameters would not come back, a write the unit refused — because on a
 * serial port those happen and abandoning three hundred writes over one of
 * them would be worse. That tolerance is exactly wrong for a dropped link:
 * there, EVERY remaining step will fail the same way, instantly, and the loop
 * grinds to the end producing one bogus failure line per change it never
 * attempted. Someone sending a preset from a phone got "Written to the unit"
 * over ninety refusals for writes that never left the handset.
 *
 * remoteRequest already waits out a rejoin and goes again once, so by the time
 * a linkDown error reaches here the relay has genuinely gone. Stop, and say
 * how far it got — that is the number that decides what to do next.
 */
function relayGone(err, done, total, what) {
  if (!err?.linkDown) return null
  const stop = new Error(
    `The link to your computer dropped after ${done} of ${total} ${what}. Nothing after that was sent — reconnect and send again.`
  )
  stop.linkDown = true
  stop.done = done
  stop.total = total
  return stop
}

/**
 * Build the generation context: for every placed block, its live parameters and
 * the model roster its family offers.
 *
 * Read from the device rather than from a committed catalog, so it always
 * matches the firmware in front of the player. Sequential on purpose — the
 * transport is a single serial port and parallel reads collide.
 */
export async function readSchema(blocks, onProgress, { force = false } = {}) {
  /*
   * The generation about to happen is computed against these ranges, so the
   * only copy that can go stale is this app's own, and `force` drops it. The
   * device server's reads of a block are off the unit every time; the
   * DELETE /device/cache this used to send first deleted the computer's saved
   * profile of the FM3 rather than freshening anything.
   */
  if (force) paramCache.clear()

  const editable = blocks.filter((b) => !EXCLUDED_BLOCKS.includes(b.slug))
  const typeCache = rosterCache
  const helpCache = helpTextCache
  const schema = []

  for (let i = 0; i < editable.length; i++) {
    const block = editable[i]
    onProgress?.(i + 1, editable.length, block.name)

    let params = paramCache.get(block.effectId)
    if (!params) {
      params = []
      try {
        const res = await blockParams(block.effectId)
        params = safeParams(disambiguate(res?.named || []))
      } catch (err) {
        /*
         * A block with no readable parameters is not a failure — skip it. A
         * relay that has gone is a different thing entirely: every block after
         * this one reads empty too, and what comes out the far end is a schema
         * with no controls in it, which the generator then designs a tone
         * against. Better to say the link dropped than to design against a
         * preset nobody could read.
         */
        const stop = relayGone(err, i, editable.length, 'blocks read')
        if (stop) throw stop
      }
      paramCache.set(block.effectId, params)
    }

    let models = []
    if (!typeCache.has(block.slug)) {
      try {
        typeCache.set(block.slug, (await blockTypes(block.slug)) || [])
      } catch {
        typeCache.set(block.slug, [])
      }
    }
    models = typeCache.get(block.slug)

    // ForgeFX ships reference copy for each block family and each of its
    // parameters. Without it the generator is inferring what a control does from
    // its name, which is how "Amp1 Level" got dialled like a tone control.
    // Stable per family, so it caches with the rosters rather than costing
    // tokens every run.
    if (!helpCache.has(block.slug)) {
      try {
        helpCache.set(block.slug, await blockHelp(block.slug))
      } catch {
        helpCache.set(block.slug, null)
      }
    }
    const help = helpCache.get(block.slug)

    schema.push({
      eid: block.effectId,
      name: block.name,
      slug: block.slug,
      bypassed: block.bypassed,
      channel: block.channel,
      params: params.map((p) => {
        const blurb = help?.params?.[p.id]
        const text = typeof blurb === 'string' ? blurb : blurb?.summary || blurb?.text
        return text ? { ...p, does: text } : p
      }),
      models,
      about: help?.summary || null
    })
  }

  return schema
}

/**
 * Apply a validated set of changes, one write at a time.
 *
 * Sequential is a requirement, not a style choice: these all travel down one
 * serial port.
 *
 * Each block is finished before the next is started, because everything here
 * is relative to two things the write itself moves: the channel the block is
 * on, and the model that channel is playing.
 *
 * A channel selection goes first. Values belong to a channel, not to a block,
 * so a change carrying one is a change to *that* channel and has to be sitting
 * on it before anything is set — otherwise the lead settings land on top of
 * the rhythm ones. A model swap goes next, because changing a model resets
 * that block's parameters and would otherwise undo the values just written.
 *
 * Both also change the parameter *ranges* — different amp models have
 * different low-cut spans, and a channel is free to be on a different model
 * entirely — and values were normalised against the ranges read beforehand. So
 * after either, that block's parameters are re-read and the conversion redone
 * against what the unit now reports. Without this, a frequency asked for in
 * the middle of the old range can land pinned at the floor of the new one.
 */
export async function applyChanges(changes, onProgress) {
  const failures = []
  let step = 0
  const total = changes.reduce((n, c) => {
    // A channel or a model move costs its own write plus the re-read after it.
    const moved = c.channel !== undefined || c.type !== undefined
    return (
      n +
      c.params.length +
      (c.channel !== undefined ? 1 : 0) +
      (c.type !== undefined ? 1 : 0) +
      (moved ? 1 : 0) +
      (c.bypassed !== undefined ? 1 : 0)
    )
  }, 0)

  const advance = (label) => onProgress?.(++step, total, label)

  for (const change of changes) {
    // 1. the channel these values belong to
    let moved = false
    if (change.channel !== undefined) {
      advance(`${change.name} → channel ${change.channel}`)
      try {
        await setChannel(change.eid, change.channel)
        moved = true
      } catch (err) {
        const stop = relayGone(err, step - 1, total, 'writes')
        if (stop) {
          stop.failures = failures
          throw stop
        }
        failures.push(`${change.name} channel — ${err.message}`)
      }
    }

    // 2. the model on it
    if (change.type !== undefined) {
      advance(`${change.name} → ${change.typeName}`)
      try {
        await setType(change.eid, change.type)
        moved = true
      } catch (err) {
        const stop = relayGone(err, step - 1, total, 'writes')
        if (stop) {
          stop.failures = failures
          throw stop
        }
        failures.push(`${change.name} model — ${err.message}`)
      }
    }

    // 3. re-read ranges if either moved
    let fresh = null
    if (moved) {
      advance(`Re-reading ${change.name}`)
      try {
        const res = await blockParams(change.eid)
        fresh = new Map(
          (res?.named || []).map((p) => [p.id, { min: p.min, max: p.max, log: !!p.log }])
        )
      } catch (err) {
        // Fall back to the ranges read before the move rather than skipping
        // the writes entirely — unless there is no link left to write over.
        const stop = relayGone(err, step - 1, total, 'writes')
        if (stop) {
          stop.failures = failures
          throw stop
        }
      }
    }

    // 4. parameters, then bypass
    /*
     * Which channel the unit says this block is on, asked only when a write
     * has come back wrong, and once per change.
     *
     * Two runs of one tone, a week apart in the log and identical to the
     * digit: the Drive block moved to channel B, took a new model, and then
     * every one of its four values read back untouched — Drive 0, Tone 6,
     * Level 5, Mix 60, on both encodings — while the same block on its next
     * channel took every value first time. The channel and model moves above
     * are fire-and-forget: nothing reads back whether the unit actually went
     * to B. So a value "the device ignored" could just as well be a value
     * written to, and read from, a channel the block never reached. This
     * settles which, and puts the answer on the failure line where it is
     * read — at the price of one block-list read, and only on a failure.
     */
    let sitting
    const whereIsIt = async () => {
      if (sitting !== undefined) return sitting
      try {
        const list = await presetBlocks()
        const here = (Array.isArray(list) ? list : []).find((b) => b.effectId === change.eid)
        sitting = here?.channel ? String(here.channel).trim().toUpperCase() : null
      } catch {
        sitting = null
      }
      return sitting
    }
    for (const param of change.params) {
      const range = fresh?.get(param.id) ?? param.range
      advance(`${change.name} · ${param.name} → ${param.to}${param.unit ? ` ${param.unit}` : ''}`)
      try {
        const res = await setParamConfirmed(change.eid, param.id, param.to, {
          ...range,
          name: param.name
        })
        if (!res.ok) {
          let where = ''
          if (!res.unverified && change.channel !== undefined) {
            const asked = String(change.channel).trim().toUpperCase()
            const found = await whereIsIt()
            if (found && found !== asked) {
              where = ` — the unit says ${change.name} is on channel ${found}, not ${asked}, so the channel move did not take`
            } else if (found) {
              where = ` — the unit confirms it is on channel ${found}`
            }
            logDebug(
              'check',
              `${change.name} · ${param.name} did not land on channel ${asked}`,
              found ? `unit reports channel ${found}` : 'the unit did not say which channel it is on'
            )
          }
          failures.push(
            res.unverified
              ? `${change.name} · ${param.name} — sent, but ${UNREAD}, so nothing here can confirm it. Check it on the unit if it matters.`
              : `${change.name} · ${param.name} — device ignored both write encodings${where}`
          )
        }
      } catch (err) {
        const stop = relayGone(err, step - 1, total, 'writes')
        if (stop) {
          stop.failures = failures
          throw stop
        }
        failures.push(`${change.name} · ${param.name} — ${err.message}`)
      }
    }
    if (change.bypassed !== undefined) {
      advance(`${change.name} ${change.bypassed ? 'bypassed' : 'engaged'}`)
      try {
        await setBypass(change.eid, change.bypassed)
      } catch (err) {
        const stop = relayGone(err, step - 1, total, 'writes')
        if (stop) {
          stop.failures = failures
          throw stop
        }
        failures.push(`${change.name} bypass — ${err.message}`)
      }
    }
  }

  return failures
}

/**
 * Write a scene plan: one rig, several states of it.
 *
 * A scene carries two things per block — whether it is on, and which channel it
 * plays — and both are written here. What a channel *sounds* like is not: those
 * values belong to the channel and are written once by applyChanges. That is
 * the whole reason this is a separate pass rather than part of one: the rig,
 * and every channel of it that this preset uses, has to exist before the states
 * over it mean anything.
 *
 * The player's own scene is put back at the end. Writing scenes moves the unit
 * through all of them, and finishing on scene 6 because that was the last one
 * in the list would be the app rearranging the stage while your back is turned.
 */
export async function applyScenes(scenes, onProgress, presetNumber = null) {
  const failures = []
  if (!scenes?.length) return failures
  /* Not through a VP4's scenes: see vp4SceneWalk. Nothing sent, and said as the one failure. */
  const noWalk = vp4SceneWalk()
  if (noWalk) return [noWalk.message]

  /*
   * Every name this pass lands, so the phone can read them back.
   *
   * Same reason as noteSceneName, on the bigger path: a generated plan names
   * all eight scenes at once, and none of them were being written down. The
   * unit had them and the handset that asked for them could not see one.
   */
  const named = new Map()

  // Where the player was, so they can be put back. If this read fails the
  // scenes are still worth writing — we just cannot restore, so we do not
  // pretend to by guessing zero.
  let cameFrom = null
  try {
    const now = await getScene()
    cameFrom = typeof now?.index === 'number' ? now.index : null
  } catch {
    cameFrom = null
  }

  let step = 0
  const total = scenes.reduce(
    (n, s) => n + 1 + s.blocks.length + s.blocks.filter((b) => b.channel).length,
    0
  )
  const advance = (label) => onProgress?.(++step, total, label)

  for (const scene of scenes) {
    const label = scene.name || `Scene ${scene.index + 1}`
    advance(`Scene ${scene.index + 1} — ${label}`)
    try {
      await setScene(scene.index)
    } catch (err) {
      const stop = relayGone(err, step - 1, total, 'scene writes')
      if (stop) {
        stop.failures = failures
        throw stop
      }
      failures.push(`Scene ${scene.index + 1} — ${err.message}`)
      continue
    }

    if (scene.name) {
      try {
        await setSceneName(scene.index, scene.name)
        named.set(scene.index, scene.name)
      } catch (err) {
        /*
         * Said out loud rather than swallowed.
         *
         * This used to be an empty catch, on the reasoning that a scene which
         * works but keeps its old name is not worth failing the build over.
         * That reasoning is fine and the silence was not: naming was refused
         * outright over a remote session for months, and because nothing here
         * said so, it read as the feature simply not working. "The scene name
         * generation and saving is also still not working. I thought we
         * addressed that?"
         *
         * Still not a failure — the scene itself was written and the preset is
         * good. It goes in the same list the caller already shows, so the
         * person is told which names did not land and can see why.
         */
        const stop = relayGone(err, step - 1, total, 'scene writes')
        if (stop) {
          stop.failures = failures
          throw stop
        }
        failures.push(`Scene ${scene.index + 1} — kept its old name: ${err.message}`)
      }
    }

    for (const block of scene.blocks) {
      advance(`${label} · ${block.name} ${block.bypassed ? 'off' : 'on'}`)
      try {
        await setBypass(block.eid, block.bypassed)
      } catch (err) {
        const stop = relayGone(err, step - 1, total, 'scene writes')
        if (stop) {
          stop.failures = failures
          throw stop
        }
        failures.push(`${label} · ${block.name} — ${err.message}`)
      }
      // The channel this scene plays. Written while standing in the scene, for
      // the same reason the bypass is: it is the scene that remembers it.
      if (block.channel) {
        advance(`${label} · ${block.name} → channel ${block.channel}`)
        try {
          await setChannel(block.eid, block.channel)
        } catch (err) {
          const stop = relayGone(err, step - 1, total, 'scene writes')
          if (stop) {
            stop.failures = failures
            throw stop
          }
          failures.push(`${label} · ${block.name} channel — ${err.message}`)
        }
      }
    }
  }

  if (cameFrom !== null) {
    try {
      await setScene(cameFrom)
    } catch {
      failures.push(`Wrote the scenes but could not switch back to scene ${cameFrom + 1}.`)
    }
  }

  // One merge rather than one per scene: the host write inside this is a round
  // trip, and eight of them for one plan would be seven too many.
  noteSceneNames(presetNumber, named)

  return failures
}

/** Load a preset by slot number on the hardware. */
export const selectPreset = (number, opts) =>
  mock
    ? tick().then(() => mock.selectPreset(number))
    : unitIsVp4
      ? vp4Preset(number, opts)
      : request('/preset/select', { method: 'POST', body: JSON.stringify({ number }), ...tapOf(opts) })

/*
 * A VP4'S PRESET, BY PROGRAM CHANGE: the phone's rule (mobile/src/lib/device.js
 * vp4Preset). The channel travels as a field older computer apps ignore; on
 * one too old to send it, nothing is sent and the words say to update it.
 * `landed: false` in the answer is the computer saying it sent it and could
 * not see the VP4 change — deviceState.loadPreset says so and does not treat
 * it as a preset that landed.
 */
async function vp4Preset(number, opts) {
  const gate = vp4PresetGate(lastCaps)
  if (gate) throw new ForgeError(gate, { cause: vp4Refusal(gate) })
  return request('/preset/select', { method: 'POST', body: JSON.stringify({ number, ...vp4PresetFields(vp4Setup()) }), ...tapOf(opts) })
}

/** Name of a stored preset, without loading it. */
export const presetName = async (number) =>
  mock ? (await tick(), mock.presetName(number)) : request(`/presets/${number}`)

/** Rename the working buffer. Visible immediately; persist with storePreset. */
export const setPresetName = (name) =>
  mock ? tick().then(() => mock.setPresetName(name)) : request('/preset/name', { method: 'POST', body: JSON.stringify({ name }) })

/**
 * Fetch names for a range of slots.
 *
 * The bulk scan endpoint needs the canScanNames capability, which the FM3
 * doesn't report, so this walks slots one at a time. Sequential and paged
 * on purpose: 512 slots down one serial port is not something to do eagerly.
 *
 * Each slot goes through the same two-route read as the full scan, and shares
 * its cache — a page of a browser you've already scanned costs nothing.
 */
export async function presetRange(start, count, onProgress) {
  const out = []
  for (let i = 0; i < count; i++) {
    const number = start + i
    onProgress?.(i + 1, count)
    out.push({ number, name: await rememberedName(number) })
  }
  return out
}

/**
 * Read back what was just written and report anything that didn't stick.
 *
 * Worth the extra traffic. The unit accepts a write it then ignores and says
 * ok either way, so a write that silently didn't land looks identical to one
 * that did, unless something checks.
 */
export async function verifyChanges(changes, onProgress) {
  const mismatches = []

  /*
   * Read each channel's values back on that channel.
   *
   * "15 values read back different from what was sent" — and the list named
   * Amp 1 Gain 1 three times, wanting 6.5, then 3, then 8.5, and reading 8
   * every time. One readout, held up against three different intentions.
   *
   * A preset that dials a rhythm and a lead out of one amp lists that block
   * once per channel, which is the documented way to do it: values belong to a
   * channel, not to a block. applyChanges honours that — it selects the channel
   * before writing the values that belong to it. This did not. It read
   * whichever channel the write pass happened to finish on and compared it
   * against every change for that block, so every channel except the last one
   * was reported wrong, in full, with real-looking numbers.
   *
   * Nothing had actually failed to stick. The writes were fine; the checking
   * was looking in one place for three answers.
   */
  const leftOn = new Map()
  for (const change of changes) {
    if (change.channel !== undefined) leftOn.set(change.eid, change.channel)
  }

  for (let i = 0; i < changes.length; i++) {
    const change = changes[i]
    if (!change.params.length) continue
    onProgress?.(i + 1, changes.length, change.name)

    /*
     * Same move applyChanges made, for the same reason. A block whose change
     * named no channel is left alone: it has one set of values and is already
     * showing them.
     */
    if (change.channel !== undefined) {
      try {
        await setChannel(change.eid, change.channel)
      } catch (err) {
        const stop = relayGone(err, i, changes.length, 'blocks checked')
        if (stop) throw stop
        // Could not get to the channel, so there is nothing to say about it —
        // reporting the wrong channel's values is what this change exists to
        // stop.
        continue
      }
    }

    let live
    try {
      live = await blockParams(change.eid)
    } catch (err) {
      // One block that would not read back is not worth stopping for; a relay
      // that has gone means none of the rest will read back either.
      const stop = relayGone(err, i, changes.length, 'blocks checked')
      if (stop) throw stop
      continue
    }
    const byId = new Map((live?.named || []).map((p) => [p.id, p]))

    for (const param of change.params) {
      const actual = byId.get(param.id)
      if (!actual) continue
      const drift = Math.abs((actual.value ?? 0) - param.to)
      const tolerance = Math.max(0.05, Math.abs(param.to) * 0.02)
      if (drift > tolerance) {
        mismatches.push({
          block: change.name,
          param: param.name,
          wanted: param.to,
          got: actual.value,
          // Which channel this was true on, so three lines about one control
          // can be told apart rather than reading as the same one failing
          // three times.
          channel: change.channel ?? null
        })
      }
    }
  }

  /*
   * Put every block back on the channel the write pass left it on.
   *
   * Checking a preset must not change it. Without this, verifying ends with
   * each block sitting on whichever channel happened to be checked last — the
   * app quietly rearranging the rig on its way out, which is the same thing
   * applyScenes restores the player's own scene to avoid.
   */
  for (const [eid, channel] of leftOn) {
    try {
      await setChannel(eid, channel)
    } catch {
      // Best effort. A block left on the wrong channel is worth neither an
      // error on a check that has already reported, nor losing the report.
    }
  }

  return mismatches
}

/** Current scene index and names. */
export const getScene = async () => (mock ? (await tick(), mock.getScene()) : request('/scene'))

/** Switch scenes. The FM3 has eight. */
export const setScene = (index, opts) =>
  mock
    ? tick().then(() => mock.setScene(index))
    : unitIsVp4
      ? vp4Scene(index, opts)
      : request('/scene', { method: 'POST', body: JSON.stringify({ index }), ...tapOf(opts) })

/*
 * A VP4'S SCENE, ON THE NUMBER THE PLAYER SET ON IT: the phone's rule
 * (mobile/src/lib/device.js vp4Scene). Nothing is sent without a number, on
 * a computer app that cannot, or on a number held after a scene the VP4 did
 * not show. A scene sent and not shown throws the computer's words, and the
 * number is held in this browser until the player saves it again.
 */
async function vp4Scene(index, opts) {
  const setup = vp4Setup()
  const gate = vp4SceneGate(setup, lastCaps)
  if (gate) throw new ForgeError(gate, { cause: vp4Refusal(gate) })
  let res
  try {
    res = await request('/scene', { method: 'POST', body: JSON.stringify({ index, ...vp4SceneFields(setup) }), ...tapOf(opts) })
  } catch (err) {
    if (vp4SceneMissed(null, err, setup)) holdVp4Setup(vp4Storage(), undefined, setup.savedAt)
    throw err
  }
  if (vp4SceneMissed(res, null, setup)) {
    holdVp4Setup(vp4Storage(), undefined, setup.savedAt)
    const words = res.message || vp4SceneUnconfirmed(index, setup.sceneCc, setup.midiChannel)
    throw new ForgeError(words, { cause: vp4Refusal(words) })
  }
  return res
}

export const setSceneName = (index, name) =>
  mock ? tick().then(() => mock.setSceneName(index, name)) : request('/scene/name', { method: 'POST', body: JSON.stringify({ index, name }) })

/** Switch a block's channel. Channels are A-D and hold independent settings. */
export const setChannel = (eid, channel, opts) =>
  mock
    ? tick().then(() => mock.setChannel(eid, channel))
    : request(`/preset/blocks/${eid}/channel`, {
    method: 'POST',
    body: JSON.stringify({ channel }),
    ...tapOf(opts)
  })

/** Cab block's current IR assignment. */
export const getCab = (eid) => request(`/preset/blocks/${eid}/cab`)

/** Impulse responses available on the unit. */
export const listIrs = () => request('/cab/irs')


/**
 * One stored version's exact bytes, as a plain array.
 *
 * The route answers with an octet-stream rather than JSON, so this goes through
 * fetch directly. Local-only by nature: it exists to write files into a folder
 * this Mac chose, so it never needs to travel the relay.
 */
export async function versionBytes(id) {
  if (mock) {
    await tick()
    return []
  }
  const res = await fetch(`${getHost()}/version/${encodeURIComponent(id)}/syx`)
  if (!res.ok) throw new Error(`Version ${id} not readable (${res.status}).`)
  return new Uint8Array(await res.arrayBuffer())
}

/**
 * What a preset file actually holds, without loading any of it.
 *
 * The host decodes offline — no transport touched — and dispatches on the
 * model byte, so an AM4 dump decodes even while an FM3 is the attached unit.
 * A file can hold a whole bank; the answer is per-preset: name, slot, scene
 * names where the format carries them, and whether the checksum still agrees
 * with the bytes.
 */
export const decodePresetFile = (bytes) =>
  mock
    ? tick().then(() => ({ model: 'demo', count: 1, presets: [{ name: 'Demo preset', location: 0 }] }))
    : request('/preset/decode', { method: 'POST', body: JSON.stringify({ bytes: Array.from(bytes) }) })

/** Modifier slots and the sources that can drive them. */
export const modifierModel = () => (mock ? tick().then(() => mock.modModel()) : request('/mod/model'))

/**
 * A block's stored values as whole numbers, `{ eid, values: { pid: n } }`,
 * zeros left out. For a modifier slot, whose settings have no display range —
 * see shared/mod-read.mjs. The demo has nothing attached.
 */
export const rawBlock = (eid) =>
  mock ? tick().then(() => ({ eid, values: {} })) : request(`/preset/blocks/${Number(eid)}/raw`)

/**
 * The footswitch dictionary: the words for each kind of action, each function
 * inside it and each LED colour. Only words — what a switch is set to is
 * fcSwitch, one switch at a time. See shared/footswitches.mjs.
 */
export const fcModel = () => (mock ? tick().then(() => mock.fcModel()) : request('/fc/model'))

/**
 * One footswitch's settings, by its path from fcStatePath. About twenty-nine
 * questions to the unit, so only ever called from readView, which paces them.
 */
export const fcSwitch = (path) => {
  if (!mock) return request(path)
  const q = new URLSearchParams(String(path).split('?')[1] || '')
  return tick().then(() => mock.fcState(Number(q.get('layout')), Number(q.get('view')), Number(q.get('switch'))))
}

/**
 * Which layout and view the unit's switches are on now, and the layout
 * names: GET /fc/current (six questions) and GET /fc/names (about a hundred,
 * so asked once). Reads only. Only where the computer says it has them
 * (shared/footswitches.mjs fcKnowsCurrent, fcKnowsNames): an older computer
 * is never asked.
 */
export const fcCurrent = () => (mock ? tick().then(() => mock.fcCurrent()) : request(FC_CURRENT_PATH))
export const fcNames = () => (mock ? tick().then(() => mock.fcNames()) : request(FC_NAMES_PATH))

/** What the computer said this unit can do, at the last detect (the demo's included), or null. */
export const unitCapabilities = () => lastCaps

/**
 * Attach a modifier source to a parameter.
 *
 * This is what makes a preset respond rather than sit still — an envelope
 * follower on drive so it cleans up when you back off, an LFO on a filter, an
 * expression pedal on delay mix. Static values are a preset; these are a
 * performance.
 */
export const bindModifier = (slot, targetEffectId, targetParam, source) =>
  mock
    ? tick().then(() => mock.bindModifier(slot, targetEffectId, targetParam, source))
    : request('/mod/bind', {
        method: 'POST',
        body: JSON.stringify({ slot, targetEffectId, targetParam, source })
      })

/** Which blocks are engaged in each scene, and on which channel. */
export const sceneState = () =>
  mock ? tick().then(() => mock.sceneStateNow()) : request('/preset/scene-state')

/** Preset tempo in BPM. Delays and modulation sync to it. */
export const getTempo = () => (mock ? tick().then(() => mock.tempo()) : request('/tempo'))

export const setTempo = (bpm, opts) =>
  mock
    ? tick().then(() => mock.setTempo(bpm))
    : request('/tempo', { method: 'POST', body: JSON.stringify({ bpm }), ...tapOf(opts) })

export const tapTempo = () =>
  mock ? tick().then(() => mock.tapTempo()) : request('/tempo/tap', { method: 'POST' })

/**
 * One looper button, down (on) or up. The relay never sends it twice; see
 * shared/looper.mjs for which buttons latch and which are a quick press.
 */
export const looperControl = (eid, action, on, opts) =>
  mock
    ? tick().then(() => ({ ok: true }))
    : request('/preset/looper/control', {
        method: 'POST',
        body: JSON.stringify({ eid, action, on }),
        ...tapOf(opts)
      })

/** Where the looper's playhead is and what the loop looks like. Empty for a block that is not a looper. */
export const looperTelemetry = (eid) =>
  mock ? tick().then(() => ({ wave: [], position: null, level: null })) : request(`/preset/looper?eid=${eid}`)

/** Turn the hardware tuner on or off. */
export const setTuner = (on, opts) =>
  mock
    ? tick().then(() => ({ ok: true }))
    : request('/tuner', { method: 'POST', body: JSON.stringify({ on }), ...tapOf(opts) })

/**
 * Keep the AM4's own tuner up a while longer, on a computer whose open said
 * it would (`keepMs`; see deviceState keepUnitTuner). It opens nothing: with
 * the tuner closed, that computer answers {ok: false} and does nothing.
 */
export const renewTuner = (opts) =>
  mock
    ? tick().then(() => ({ ok: false }))
    : request('/tuner', { method: 'POST', body: JSON.stringify({ on: true, keep: true }), ...tapOf(opts) })


/**
 * ForgeFX's own preset version history.
 *
 * Distinct from the saved presets in this app. Those store a generated spec —
 * an intent, replayable against any preset. A version is a raw .syx snapshot of
 * one slot at one moment, which is what you want when the question is "put it
 * back how it was" rather than "do that again".
 */
export const listVersions = (location) =>
  mock
    ? tick().then(() => mock.versions(location))
    : request(`/versions${location === undefined ? '' : `?location=${location}`}`)

/** Play a snapshot without occupying a slot — it lands in the edit buffer. */
export const loadVersion = (id) =>
  mock ? tick().then(() => ({ ok: true })) : request(`/version/${id}/load`, { method: 'POST' })

/** Put a snapshot back in the slot it came from. Destructive. */
export const restoreVersion = (id) =>
  mock ? tick().then(() => ({ ok: true })) : request(`/version/${id}/restore`, { method: 'POST' })

/**
 * Keep what slot `n` holds as a snapshot, now. `{ version }`, or a 422 for a
 * slot with nothing in it. Taken before a Put back writes over the slot — see
 * lib/restoreViaComputer.js.
 */
export const snapshotSlot = (n) =>
  mock
    ? tick().then(() => ({ version: { id: `demo-${n}-${Date.now()}`, location: n } }))
    : request(`/backup/preset/${n}`, { method: 'POST', body: '{}' })

/** Read a stored preset without loading it onto the unit. */
export const presetSummary = (n, full) =>
  mock
    ? tick().then(() => mock.presetSummary(n))
    : request(`/presets/${n}/summary${full ? '?full=1' : ''}`)

/**
 * What a stored slot holds, block by block and value by value, without
 * loading it: `{ blocks: [{ effectId, channel?, params: [{ paramId, raw, value }] }] }`.
 * A whole dump of the slot, so it is asked for only when something needs
 * the slot itself as the answer — see lib/revertCheck.js. The demo has no
 * dump to give, and says so with null.
 */
export const presetParams = (n) => (mock ? tick().then(() => null) : request(`/presets/${n}/params`))

/** Every stored backup ForgeFX holds. */
export const listBackups = () =>
  mock ? tick().then(() => ({ backups: [] })) : request('/backups')

/**
 * Back up a range of slots in one pass.
 *
 * Per-preset .syx covers the preset you are working on. This covers the case
 * where something went wrong and you don't yet know which slot it touched.
 */
export const backupDevice = (label, from = 0, to = lastSlotToBackUp()) =>
  mock
    ? tick().then(() => ({ ok: true, label }))
    : request('/backup/device', {
        method: 'POST',
        body: JSON.stringify({ label, from, to })
      })




/* ------------------------------------------------------------------
   Grid editing

   Indexing is the trap. /preset/blocks reports col 0-indexed, while the
   grid write routes take row and col 1-indexed to match FM-Edit. Mixing
   them puts a block one column from where you meant.

   Everything below takes display coordinates — the ones /preset/blocks
   uses — and converts at the boundary, so the rest of the app only ever
   deals in one convention.
   ------------------------------------------------------------------ */

/* The 0-to-1 boundary, from shared/grid-plan — the phone gets the same copy.
   A placement write changes a preset's STRUCTURE rather than a value, and two
   apps counting columns differently would not disagree out loud: one of them
   would simply put things one column along. */

/**
 * Put a block in a cell, or clear it with blockId 0.
 *
 * ForgeFX sends a cell-select before the insert — the FM3 drops the block at a
 * default cell otherwise — and watches for a 0x64 rejection on both frames, so
 * a refusal comes back as ok:false rather than silence. Known refusals: 0x0b for
 * an impossible grid position, 0x0c for DSP overload.
 */
export const placeBlock = (row, col, blockId) =>
  mock
    ? tick().then(() => mock.placeBlock(row, col, blockId))
    : request('/preset/grid/cell', {
        method: 'PUT',
        body: JSON.stringify({ ...toWireCell(row, col), blockId })
      })

export const clearCell = (row, col) => placeBlock(row, col, 0)

/** Connect or cut a cable from one cell to a row in the next column. */
export const setCable = (srcRow, srcCol, destRow, connect = true) =>
  mock
    ? tick().then(() => (mock.cable ? mock.cable(srcRow, srcCol, destRow, connect) : { ok: true }))
    : request('/preset/grid/cable', {
        method: 'POST',
        body: JSON.stringify({ ...toWireCable(srcRow, srcCol, destRow), connect })
      })

/**
 * Run a wire the whole length of a row: input, every cell, output.
 *
 * THIS IS WHY THE BUILT PRESETS MADE NO SOUND. Placing a block puts it in a
 * cell; it does not join that cell to anything. An empty slot on an FM3 has no
 * cabling in it at all, so a chain built into one is five blocks sitting beside
 * a signal path they are not in — the values all land, the unit reads them
 * back, the preset saves, and nothing comes out of it. Every tone built from an
 * empty slot was silent for this one reason, and the app never said so because
 * it never looked.
 *
 * A cable joins a cell to a row in the NEXT column, so wiring a row means
 * asking for one per column: from the input (the column before the first cell)
 * through to the last column, which is what feeds the output. Empty cells in
 * between carry the wire, which is exactly how a hand-built preset looks.
 *
 * Every answer is collected rather than thrown. A refusal is worth saying out
 * loud — it means the chain is in and silent — but it must not undo a
 * placement that worked, and re-asserting a cable that already exists is not an
 * error either.
 */
export async function wireRow(row, lastCol) {
  const results = []
  /*
   * From the first column, not from before it.
   *
   * This used to ask for a cable out of column -1 — the input — and the unit
   * threw it out every single time: "POST /preset/grid/cable failed —
   * buildSetGridRouting: srcCol out of range (1..13): 0", and every build in
   * the log ended "Wired row 1 — 6 of 7 cables — refused at columns -1".
   *
   * There is no such cable to ask for. The FM3 stores thirteen sets of links,
   * one between each pair of columns; the input feeds the first column on its
   * own and nothing joins to it. So the request was impossible rather than
   * refused, it cost a round trip to the Mac on every chain built, and it left
   * a line in the log that reads like the chain came out broken when it did
   * not.
   */
  for (const col of cableColumns(lastCol)) {
    try {
      const res = await setCable(row, col, row)
      results.push({ col, ok: res?.ok !== false })
    } catch (err) {
      results.push({ col, ok: false, error: err?.message || String(err) })
    }
  }
  const refused = results.filter((r) => !r.ok)
  logDebug(
    'grid',
    `Wired row ${row} — ${results.length - refused.length} of ${results.length} cables`,
    refused.length ? `refused at columns ${refused.map((r) => r.col).join(', ')}` : ''
  )
  return { cables: results.length, refused: refused.length }
}

/** The routing grid as the device reports it, including cabling. */
export const readGrid = () =>
  mock ? tick().then(() => mock.grid()) : request('/preset/grid')


/**
 * Placeable blocks for whichever device is attached.
 *
 * GET /blocks is the palette: `page` is the block's own type code and goes
 * straight back to placeCell. It has to come from the device — the FM3 and AM4
 * use entirely different numbering, so a hardcoded list would place the wrong
 * blocks on the wrong unit while looking like it worked.
 */
export const blockCatalog = () =>
  mock ? tick().then(() => mock.blockCatalog()) : request('/blocks')

/**
 * The same list, remembered.
 *
 * Every caller that needs the palette to DO something — the chat placing a
 * block, the grid editor, a design adding what it wanted — goes through this:
 * a good read is kept per unit, and a failed one falls back to the last good
 * read rather than to nothing. See lib/palette for why that matters on a
 * phone. Throws only when there is nothing to fall back to.
 */
export const placeableBlocks = () =>
  paletteFor(currentDeviceSlug(), blockCatalog).then((r) => r.list)



/**
 * Subscribe to the device event stream.
 *
 * Tuner readings, meters, tempo and change notices are pushed here, not polled.
 * POST /tuner only starts the poll timer inside ForgeFX — the readings arrive
 * over this stream, so turning the tuner on without subscribing gives you a
 * running timer and nothing to look at.
 *
 * Returns an unsubscribe function.
 */
export function subscribeEvents(onEvent, { onGap } = {}) {
  if (mock) {
    const tuner = mock.tunerStream()
    const id = setInterval(() => onEvent(tuner.next()), 400)
    return () => clearInterval(id)
  }

  /*
   * `onGap` is told whenever events may have been lost — the stream dropped,
   * the relay went down or came back, the Mac went quiet — so the store knows
   * a chain it has been following is not followed any more.
   */
  const gap = () => onGap?.()

  // Over the relay the host bridges the same events onto the channel, so there
  // is no EventSource to open — localhost isn't reachable from the phone.
  if (remoteActive()) {
    const offs = [
      subscribeRemoteEvents(onEvent),
      subscribeRemoteState(gap),
      subscribeHostSeen((up) => {
        if (!up) gap()
      })
    ]
    return () => offs.forEach((off) => off())
  }

  let source
  try {
    source = new EventSource(`${getHost()}/events`)
  } catch {
    return () => {}
  }

  source.onmessage = (message) => {
    try {
      onEvent(JSON.parse(message.data))
    } catch {
      // Heartbeats and comments arrive as non-JSON; ignore them.
    }
  }
  source.onerror = () => {
    // EventSource reconnects on its own. Failing loudly here would mean an
    // error toast every time the server restarts. Quietly, though, whatever
    // was announced while it was down is lost.
    gap()
  }

  return () => source.close()
}

/**
 * The name in a stored slot, whatever it takes to learn it.
 *
 * `/presets/{n}` is the short, obvious read, and on an AM4 it answers with the
 * name the unit has stored. Gen-3 units have no such query in their firmware,
 * so ForgeFX answers that same route with a `{number, name: ''}` stub: 200 OK,
 * and nothing in it. That is what an FM3's preset list was showing — 512 slots
 * read in a blink and every one of them "empty", including the one that was
 * loaded and named on screen at the time.
 *
 * On those units a name exists only inside the preset's own body, so the
 * fallback is to make the unit dump the preset and decode it. That costs a
 * SysEx transfer per slot instead of a short reply, which is why it isn't tried
 * first — and why, once the short route has been caught stubbing, it isn't
 * tried again for the rest of the session.
 */
let nameRouteStubbed = false
let deepNamesOff = false

/** Forget what was learned about the routes — a different unit answers differently. */
export function resetNameRoutes() {
  nameRouteStubbed = false
  deepNamesOff = false
}

/** Whether names on this unit cost a preset dump each. Known only after the first read. */
export const namesCostADump = () => nameRouteStubbed

/**
 * `known` says the unit has answered about this slot and won't say more —
 * including an answer of "nothing stored here". An unknown is a slot the unit
 * declined to talk about, and is worth asking again rather than remembering.
 */
export async function storedName(number) {
  /*
   * NOT ON A VP4: no read names a VP4 preset it is not on, and its "which
   * name" answers null (shared/vp4-safety.mjs vp4Route). That null went
   * through cleanPresetName as '' and on to GET /presets/n/summary, which a
   * VP4 has none of: a 501, so deepNamesOff, so `known` — and every slot was
   * learned as "Empty", kept, and published to the computer's store, where
   * phones drew 104 rows of "Empty" over presets that are not, with no
   * Refresh on a VP4 to clear them. Not known, and nothing asked.
   */
  if (unitIsVp4) return { name: '', known: false }
  /*
   * A PRESET FROM 512 UP ON AN AXE-FX III is a Mark II's, and this browser may
   * have been told wrongly (lib/slots). An original asked about one answers
   * NOT KNOWN what: so an answer for another preset, or none, stops the upper
   * half for this unit (upperNamesOff, forgotten at the next detect), no
   * preset is dumped to name one, and nothing is filed for it. Without this
   * the computer's window walked 512 of them, a dump each, and kept whatever
   * came back under the number asked (an independent read, 12 December 2026).
   */
  const upper = number >= MARK_TWO_FROM && unitSlug === MARK_TWO_SLUG
  if (upper && upperNamesOff) return { name: '', known: false }
  if (upper) {
    /*
     * THE ENGINE NEVER FAILS ON SILENCE: a unit that does not answer comes
     * back as { number: n, name: '' } (ForgeFX gen3 storedPresetName and
     * presetNameH), so a blank name is no answer, never an empty slot. Only
     * the unit's own "<EMPTY>" is that (presetName isEmptySlotName). Two
     * blanks with none from 512 up ever named, and the upper half stops, as
     * over Bluetooth (a second independent read, 13 December 2026: a real
     * Mark II's dropped answer was filed and published as Empty, and an
     * original's silence walked all 512).
     */
    let res = null
    try {
      res = await presetName(number)
    } catch {
      res = null
    }
    if (res && Number.isInteger(res.number) && res.number !== number) {
      upperNamesOff = true
      return { name: '', known: false }
    }
    const raw = typeof res?.name === 'string' ? res.name : ''
    if (raw && isEmptySlotName(raw)) {
      upperHeard = true
      return { name: '', known: true }
    }
    const named = cleanPresetName(raw)
    if (named) {
      upperHeard = true
      return { name: named, known: true }
    }
    if (!upperHeard && ++upperSilent >= 2) upperNamesOff = true
    return { name: '', known: false }
  }
  let quick = null // null = the route didn't answer at all
  if (!nameRouteStubbed) {
    try {
      const res = await presetName(number)
      quick = cleanPresetName(res?.name)
    } catch {
      quick = null
    }
    if (quick) return { name: quick, known: true }
  }

  if (deepNamesOff) return { name: '', known: quick === '' }

  let decoded = null
  try {
    const res = await presetSummary(number)
    decoded = cleanPresetName(res?.name)
  } catch (err) {
    // 501 is ForgeFX saying this unit has no dump to decode, which is final.
    // Anything else is one slot going wrong, and the next slot deserves a try.
    if (err?.status === 501) deepNamesOff = true
    return { name: '', known: quick === '' && deepNamesOff }
  }

  // The short route said nothing about a slot that plainly has a name in it.
  // That route is the stub, and there is no point asking it about the other 511.
  if (decoded && quick === '') nameRouteStubbed = true
  return { name: decoded, known: true }
}

/**
 * The names, once learned, kept.
 *
 * They used to live for a session, which was fine when a name cost a short
 * reply. A gen-3 name costs a preset dump, so a full list is minutes of the
 * unit's attention — worth paying for once, not once per session. Kept per
 * unit, because slot 97 on an AM4 is not slot 97 on an FM3, and only ever
 * stale when something is stored, which is when the slot is forgotten.
 */
const NAME_STORE = 'fractal.presetNames'

let nameCache = new Map()
let namesFor = null

/** A VP4 slot's "empty" (blank, or the unit's empty-slot marker): nothing can have read one, so it is "not known", never "empty". */
const vp4NoName = (name) => unitIsVp4 && !cleanPresetName(typeof name === 'string' ? name : '')

/** The unit these names belong to. A demo scan is never confused for a real one. */
const nameOwner = () => (mock ? `${currentDeviceSlug()}:demo` : currentDeviceSlug())

function restoreNames() {
  const owner = nameOwner()
  if (namesFor === owner) return
  namesFor = owner
  nameCache = new Map()
  resetNameRoutes()
  try {
    const all = JSON.parse(localStorage.getItem(NAME_STORE) || '{}')
    /* A VP4's "empty" is one this app wrote before it knew better (see storedName): not believed. */
    for (const [n, name] of Object.entries(all[owner] || {})) if (!vp4NoName(name)) nameCache.set(Number(n), name)
  } catch {
    // A full or disabled localStorage costs a re-scan, nothing more.
  }
}

let saveTimer = null

/** Coalesced, because a scan learns names one at a time and this rewrites the lot. */
function persistNames() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      const all = JSON.parse(localStorage.getItem(NAME_STORE) || '{}')
      all[namesFor] = Object.fromEntries(nameCache)
      localStorage.setItem(NAME_STORE, JSON.stringify(all))
    } catch {
      // As above: the list still holds them for this session.
    }
  }, 500)
}

export function cachedPresetNames() {
  restoreNames()
  return [...nameCache.entries()]
    .map(([number, name]) => ({ number, name }))
    .sort((a, b) => a.number - b.number)
}

/**
 * The name a slot holds, written down at the one moment it is certain.
 *
 * "It says TIGHT MODERN on 98 when it's Three Days Grace. Even if I force
 * close the app and reopen it, it shows the wrong preset on the phone, even
 * though the Mac is loaded on the correct preset."
 *
 * Saving used to do one thing to this cache: forget the slot, and wait for
 * somebody to read it again. At the Mac that is nearly free — the unit is a
 * cable away and the next scan re-learns it. On a phone it is a dead end. An
 * AM4 will not dump a preset over the relay, so the phone cannot re-read a
 * name at all; every name it shows came from the Mac's copy, and that copy is
 * only merged in for slots the phone does not already know. So a slot it knew
 * under its old name kept it — through a save, through a restart, for good.
 *
 * Forgetting was also throwing away the best evidence in the app. Nothing
 * knows what slot 98 is called better than the save that just put a name in
 * it, so that is what is written down — the same reasoning as noteSceneNames,
 * which was doing it for the scene names of the very same save.
 */
export function notePresetName(number, name) {
  if (typeof number !== 'number' || typeof name !== 'string') return
  restoreNames()
  const kept = name.trim()
  if (nameCache.get(number) === kept) return
  nameCache.set(number, kept)
  persistNames()
  // From the Mac, where this is the end with the cable, the phone is told too.
  publishNames()
}

export function forgetPresetName(number) {
  restoreNames()
  if (nameCache.delete(number)) {
    persistNames()
    // The host copy loses the slot too, so a phone reading it later asks
    // the unit rather than trusting a name that was just overwritten.
    publishNames()
  }
}

/**
 * Every name this unit was known by, dropped, so the next scan reads them all
 * off the unit again. Returns how many were dropped.
 *
 * The list is only as right as the last time somebody looked. The app writes
 * a name down at the moments it can see — a save it made, a slot it read —
 * and nothing else ever touches the copy, so a preset stored from AM4-Edit
 * or renamed at the front panel keeps its old name here for as long as the
 * cache lives, which is for ever. "It's stale and stays that way for days."
 * This is the way to say: what you have is wrong, go and look again.
 *
 * The short-route flags go too: they were learned against the same unit and
 * a re-read should start from nothing, the way a first scan does.
 */
export function forgetAllPresetNames() {
  restoreNames()
  const had = nameCache.size
  nameCache = new Map()
  resetNameRoutes()
  persistNames()
  // The host copy is emptied as well, so a phone does not take the old names
  // back off the Mac before the Mac has read the new ones.
  publishNames()
  return had
}

/** Whether this slot's name has been learned (a learned "empty" counts). */
export function knowsName(number) {
  restoreNames()
  return nameCache.has(number)
}

/** How many slots the unit has not been asked about yet. */
export function unreadSlots(total) {
  restoreNames()
  let n = 0
  for (let i = 0; i < total; i++) if (!nameCache.has(i)) n++
  return n
}

/**
 * One slot, learned and kept — for the scan that reads names on its own.
 *
 * Unlike rememberedName it throws when the unit would not say: a slot that
 * came back unknown is not an answer, and a run of them is a unit that has
 * gone quiet, which the scan should notice rather than ask 500 more times.
 */
export async function learnName(number) {
  restoreNames()
  if (nameCache.has(number)) return nameCache.get(number)
  const { name, known } = await storedName(number)
  if (!known) throw new ForgeError(`Slot ${number} did not answer`)
  nameCache.set(number, name)
  persistNames()
  return name
}

/**
 * The names, shared through the host.
 *
 * localStorage is one browser's memory. The Mac is the end with the cable,
 * so it is the end that learns the names — and the phone at the gig is the
 * end that needs them. Like the scene names, they go into ForgeFX's document
 * store, which every browser that talks to the host can read, over the relay
 * included. Only a direct connection writes: a phone publishing back over the
 * relay would be telling the Mac what the Mac told it.
 */
const namesDocId = () => `preset-names-${currentDeviceSlug()}`

let publishTimer = null

/**
 * Put what this browser knows on the host. At most once every few seconds: a
 * scan learns a name at a time, and a timer that restarted on each one never
 * fired while the scan was moving — which is exactly when there was news.
 */
export function publishNames() {
  if (mock || remoteActive() || publishTimer) return
  publishTimer = setTimeout(() => {
    publishTimer = null
    writeHostDoc(namesDocId(), Object.fromEntries(nameCache))
  }, 5000)
}

/**
 * Take the host's copy. Returns how many entries changed here.
 *
 * The Mac is the end with the cable, so where the two disagree about a slot
 * the Mac is right and this browser is out of date — that is the whole shape
 * of the fault this fixes. It used to skip any slot this browser already had
 * a name for, which made a wrong name permanent: the phone had "TIGHT MODERN"
 * for slot 98, the Mac had learned the name that overwrote it, and the two
 * never met.
 *
 * Only a slot the host actually names is touched. A host copy that is missing
 * or partial — the Mac has not scanned that far — leaves what is here alone,
 * because "I have not learned it" is not "it has no name".
 */
export async function importHostNames() {
  restoreNames()
  const doc = await readHostDoc(namesDocId())
  if (!doc || typeof doc !== 'object') return 0
  let changed = 0
  for (const [key, name] of Object.entries(doc)) {
    const number = Number(key)
    if (!Number.isInteger(number) || typeof name !== 'string') continue
    /* Nor the computer's copy of one: a page left open from before wrote '' for every VP4 slot there. */
    if (vp4NoName(name)) continue
    if (nameCache.get(number) === name) continue
    /* The host's "empty" never wipes out a name: a copy taken before a preset
       was saved said the slot was empty for ever after, over the name the unit
       had just given. Only a read of the slot itself says it is empty. */
    if (!name && nameCache.get(number)) continue
    nameCache.set(number, name)
    changed++
  }
  if (changed) persistNames()
  return changed
}

/** One slot's name: from what's already known, and from the unit when it isn't. */
export async function rememberedName(number) {
  restoreNames()
  if (nameCache.has(number)) return nameCache.get(number)
  const { name, known } = await storedName(number)
  if (known) {
    nameCache.set(number, name)
    persistNames()
  }
  return name
}

/**
 * One slot's name, and whether it is actually known — for the save sheet,
 * which has to tell "slot 12 is empty" from "slot 12 could not be read".
 *
 * rememberedName answers '' for both, and the sheet used to take every slot
 * it had not read for an empty one: "Replaces an empty slot" over a preset
 * that had simply never been asked about. Over the relay that is most of them.
 */
export async function lookUpName(number) {
  restoreNames()
  if (nameCache.has(number)) return { name: nameCache.get(number), known: true }
  try {
    const { name, known } = await storedName(number)
    if (known) {
      nameCache.set(number, name)
      persistNames()
    }
    return { name: known ? name : '', known }
  } catch {
    return { name: '', known: false }
  }
}


/**
 * Scene names.
 *
 * Not available from GET /scene on either device — that returns the active
 * index and nothing else, which is why the list showed dashes. Names live in
 * the preset body and only appear once a dump is decoded, and the two families
 * expose that decode differently: gen-3 as `scenes` on the preset summary, the
 * AM4 as `sceneNames` on its backup.
 *
 * Both are heavier reads than a scene query, so this is called on preset change
 * rather than on every poll.
 */
const SCENE_NAME_CACHE = 'fractal.sceneNames'

/** Cache key for one preset on one unit. Slot 97 on an AM4 is not slot 97 on an FM3. */
export const sceneNameKey = (number) => `${currentDeviceSlug()}:${number}`

/** Names last read for a preset, so a session that can't read them still shows them. */
function rememberSceneNames(number, names) {
  if (typeof number !== 'number' || !names?.some((n) => n)) return
  try {
    const all = JSON.parse(localStorage.getItem(SCENE_NAME_CACHE) || '{}')
    all[sceneNameKey(number)] = names
    localStorage.setItem(SCENE_NAME_CACHE, JSON.stringify(all))
  } catch {
    // A full or disabled localStorage costs us a nicety, nothing more.
  }
  // And on the host, where the phone can reach them. Deliberately not awaited:
  // nothing on screen should wait on a write that only helps a later session.
  writeHostDoc(`scene-names-${sceneNameKey(number)}`, names)
}

function recallSceneNames(number) {
  if (typeof number !== 'number') return []
  try {
    const all = JSON.parse(localStorage.getItem(SCENE_NAME_CACHE) || '{}')
    const hit = all[sceneNameKey(number)]
    return Array.isArray(hit) ? hit : []
  } catch {
    return []
  }
}

/**
 * What each scene is called.
 *
 * Two routes, because the devices differ. An FM3 puts scene names in its preset
 * summary. An AM4 does not — its summary returns an empty scenes array, and the
 * names only exist inside a full preset dump, decoded from the raw bytes.
 *
 * That dump is a POST, and POSTs of preset backups are deliberately absent from
 * ForgeFX's remote allowlist. So on an AM4 driven from a phone the names are
 * genuinely unreachable — which is exactly the situation where they matter most,
 * standing on a stage looking for "Lead" rather than "3".
 *
 * So whenever they are readable they're kept — in this browser, and on the host
 * itself. The host copy is the one that matters on stage: the Mac learns the
 * names while the cable is in, and the phone reads them back over the relay,
 * which is the only reason an AM4 shows "Lead" rather than "3" from the floor.
 *
 * Renaming a scene clears both, so a stale name can't outlive the thing it named.
 */
/**
 * Where the last scene-name lookup got its answer, step by step.
 *
 * Names have four possible sources and three of them fail silently by design.
 * That is right for the gig screen — a missing nicety must not error — and
 * wrong for debugging it, which turned into guesswork twice. So the path
 * narrates itself here, and Technical details shows it.
 */
export let sceneNameTrace = []
const traceStep = (step) => sceneNameTrace.push(step)

/*
 * `shown` says what the preset on screen is called now, or undefined when
 * the preset on screen is no longer `number` or its name is not known yet.
 * Only an AM4's loaded-preset read asks it; see that step below.
 *
 * `still` says whether the preset on screen is still the one this read is
 * for. Once it is not, the read stops before the slot's own dump: its answer
 * would only be dropped (deviceState refreshSceneNames), and the dump would
 * land on a unit loading the next preset. The phone stops there too
 * (mobile/src/lib/rig.js namesOfLoaded). null then.
 *
 * `fresh` is Play's Refresh names (deviceState rereadSceneNames): the unit's
 * own answer and nothing kept. Past the reads of the unit, it stops: a name
 * this browser or the computer remembered for the slot is what the press is
 * asking past, so it is not handed back as if the unit had said it. A unit
 * that answered with every scene blank says 'none' that way; nothing read
 * at all is null, 'failed'.
 */
export async function readSceneNames(number, { shown, still, fresh = false } = {}) {
  const movedOn = () => typeof still === 'function' && !still()
  /*
   * And the unit it is read for, taken now: names that land after another
   * unit answered (the roll call moved to the AM4's computer while the FM3's
   * answer was on its way) are that other unit's, and are neither returned
   * nor kept under this one's slot (the phone's rig.js readNamesOf too).
   * `still.unit` says whether the store still has this unit on screen: once
   * another computer is driven, an answer from it would pass for this unit's
   * by its slug until its own unit has been read (deviceState
   * computerChanged), where the preset moving on is no reason not to keep
   * what was read for its slot.
   */
  const unit = typeof still?.unit === 'function' ? still.unit : null
  const slug = unitSlug
  const elsewhere = () => {
    if (unitSlug !== slug) {
      traceStep(`another unit answered (${unitSlug}, not ${slug}) — dropped`)
      return true
    }
    if (unit && !unit()) {
      traceStep('another computer is driven now — dropped')
      return true
    }
    return false
  }
  if (mock) {
    await tick()
    return mock.getScene().names
  }
  sceneNameTrace = []
  traceStep(`lookup for ${sceneNameKey(number)}${fresh ? ' (Refresh names: off the unit only)' : ''}`)
  /* The unit's own "every scene is blank", for a fresh read to say (see `fresh`). */
  let said = null

  if (typeof number === 'number') {
    try {
      const summary = await presetSummary(number)
      const names = summary?.scenes
      if (elsewhere()) return null
      if (wrongSlot(number, summary?.number)) {
        traceStep(`summary: answered for ${summary?.number}, not ${number} — ignored`)
      } else if (Array.isArray(names) && names.some((n) => (n || '').trim())) {
        const clean = names.map((n) => (n || '').trim())
        rememberSceneNames(number, clean)
        traceStep('summary: found names')
        return clean
      } else {
        traceStep('summary: no names (normal on an AM4)')
      }
    } catch (err) {
      traceStep(`summary: failed — ${err.message}`)
    }
  }

  /*
   * AN AM4'S LOADED PRESET, OFF THE COMPUTER'S STRUCTURE READ: the phone's
   * rule (mobile/src/lib/rig.js am4LoadedNames).
   *
   * "The same names are not showing up again at all. on the AM4." The read
   * below is the stored slot's whole dump, 12,352 bytes, which a Raspberry
   * Pi 3's MIDI input cut to 3,095 every time. The small read of the
   * preset's structure the computer already makes every few seconds carries
   * the loaded preset's four names as well, and GET /preset/grid hands them
   * over with the preset's name: one short request, nothing new sent to the
   * unit, never a dump. Believed only when that name is the one on screen
   * (judgeCopy), since a footswitch can have moved the unit on; and not when
   * every name is blank, which is also what a computer app from before
   * 1.87.47 answers, so the dump after this stays exactly what it had.
   * Two slots holding presets of the same name are the one case the name
   * cannot see; see judgeCopy, which takes the slot's number for the day a
   * computer app says it.
   */
  if (typeof number === 'number' && isAm4Like(unitSlug) && typeof shown === 'function') {
    const copy = await presetCopy()
    if (elsewhere()) return null
    const here = judgeCopy(copy, shown(), number)
    if (here === 'stale') {
      traceStep(`loaded: the computer read another preset ("${copy.name}"${Number.isInteger(copy.number) ? `, in ${copy.number}` : ''}) — ignored`)
    } else if (Array.isArray(here) && here.some((n) => n)) {
      rememberSceneNames(number, here)
      traceStep('loaded: found names')
      return here
    } else {
      traceStep(here ? 'loaded: every scene blank (unnamed, or a computer app before 1.87.47)' : 'loaded: nothing to tie to the preset on screen')
    }
  }

  /*
   * The unit's own dump, as a read. "Some of them work some of them don't."
   * GET /presets/{n}/scenes returns only the names, and a GET crosses the
   * relay where the backup below does not — so a browser away from the
   * computer can read an AM4's names too. An older computer app answers 404,
   * and the backup is still there for it.
   */
  if (movedOn()) {
    traceStep('the preset on screen moved on: the slot is not read')
    return null
  }
  if (typeof number === 'number') {
    try {
      const res = await request(`/presets/${number}/scenes`)
      const names = res?.names
      if (elsewhere()) return null
      if (wrongSlot(number, res?.number)) {
        traceStep(`scenes: answered for ${res?.number}, not ${number} — ignored`)
      } else if (Array.isArray(names) && names.some((n) => (n || '').trim())) {
        const clean = names.map((n) => (n || '').trim())
        rememberSceneNames(number, clean)
        traceStep('scenes: found names')
        return clean
      } else if (Array.isArray(names)) {
        /* An answer, and a true one: the scenes are unnamed. Taking the whole
           preset again as a backup would read the same 12 KB a second time to
           learn the same nothing — which an AM4 log showed it doing. */
        traceStep('scenes: the unit answered, and every scene is unnamed')
        return names.map(() => '')
      }
    } catch (err) {
      traceStep(`scenes: ${err?.status === 404 || err?.status === 501 ? 'not on this computer app' : `failed — ${err.message}`}`)
    }
  }

  if (movedOn()) {
    traceStep('the preset on screen moved on: the slot is not read')
    return null
  }
  try {
    const dump = await backupPreset(number)
    const names = dump?.sceneNames
    if (elsewhere()) return null
    /*
     * A dump that is not the slot we asked for names somebody else's scenes.
     *
     * "On the Cowboys From Hell rig it's still showing the Distortion Rigs
     * scenes." Slot 97 was showing 96's names, and kept showing them: the
     * answer was believed, cached under 97, and on a phone the cache is the
     * only source there is — the AM4 cannot be dumped over the relay — so the
     * wrong names outlived the read that produced them.
     *
     * A stored dump carries the location it came from, and an active-buffer
     * dump reports null. Either can arrive when the port is mid-preset-change,
     * which is exactly when this is asked. Checked rather than assumed.
     */
    if (wrongSlot(number, dump?.location)) {
      traceStep(`dump: came back as ${dump?.location ?? 'the active buffer'}, not ${number} — ignored`)
    } else if (Array.isArray(names) && names.some((n) => (n || '').trim())) {
      const clean = names.map((n) => (n || '').trim())
      rememberSceneNames(number, clean)
      traceStep('dump: found names')
      return clean
    }
    if (!wrongSlot(number, dump?.location) && Array.isArray(names)) said = names.map(() => '')
    traceStep(
      dump?.sceneNames === undefined
        ? `dump: no sceneNames field at all — the decode on the computer gave nothing (crcValid: ${dump?.crcValid ?? 'absent'})`
        : 'dump: sceneNames present but every name is blank — the scenes are unnamed on the unit'
    )
  } catch (err) {
    traceStep(`dump: refused or failed — ${err.message}`)
  }

  /* Refresh names asks the unit, not what was kept: its answer, or nothing (see `fresh`). */
  if (fresh) {
    traceStep(said ? 'Refresh names: the unit says every scene is unnamed' : 'Refresh names: nothing read off the unit')
    return said
  }

  // Nothing readable from the unit. What did a session that could read them keep?
  const local = recallSceneNames(number)
  if (local.some((n) => (n || '').trim())) {
    traceStep('this browser remembered them')
    return local
  }
  traceStep('nothing remembered in this browser')

  if (typeof number === 'number') {
    const held = await readHostDoc(`scene-names-${sceneNameKey(number)}`)
    if (elsewhere()) return null
    traceStep(held === null ? 'host store: nothing under this key' : 'host store: found an entry')
    if (Array.isArray(held) && held.some((n) => (n || '').trim())) {
      const clean = held.map((n) => (n || '').trim())
      // Keep it locally too, so the next preset change doesn't need the round trip.
      try {
        const all = JSON.parse(localStorage.getItem(SCENE_NAME_CACHE) || '{}')
        all[sceneNameKey(number)] = clean
        localStorage.setItem(SCENE_NAME_CACHE, JSON.stringify(all))
      } catch {
        // Nicety only.
      }
      return clean
    }
  }

  return local
}

/**
 * The computer's copy of the LOADED preset: its name and its scene names.
 *
 * GET /preset/grid answers from the same copy /preset/blocks was built from,
 * which the computer keeps for fifteen seconds, so asked straight after the
 * chain it costs the unit nothing — where readSceneNames' summary makes the
 * unit dump the whole slot again. The name is what says whether the copy is
 * of the preset on screen at all; the store checks it (judgeCopy) before any
 * name out of it is shown or kept.
 *
 * null when there is no answer (an older computer, a failed read). An AM4's
 * answer is its computer's small read of the preset's structure rather than
 * a copy, and from computer app 1.87.47 carries the loaded preset's scene
 * names (readSceneNames asks it); before that its list was always empty.
 */
export async function presetCopy() {
  if (mock) {
    await tick()
    return { name: cleanPresetName(mock.preset()?.name || ''), scenes: mock.getScene().names || [] }
  }
  let res = null
  try {
    res = await request('/preset/grid')
  } catch {
    return null
  }
  if (!Array.isArray(res?.scenes)) return null
  return {
    name: typeof res.name === 'string' ? cleanPresetName(res.name) : null,
    scenes: res.scenes.map((n) => (typeof n === 'string' ? n.trim() : '')),
    /* Which slot it is of, when the computer says (none does yet; see judgeCopy). */
    ...(Number.isInteger(res.number) && res.number >= 0 ? { number: res.number } : {})
  }
}

/**
 * Whether the computer keeps a copy of the loaded preset that reading it
 * again costs the unit nothing: a gen-3 (FM3, FM9, Axe-Fx III), whose copy
 * lasts a quarter of a minute — the one family that reports output meters,
 * which is how its report tells them apart. On an Axe-Fx II the copy lasts
 * half a second and GET /preset/grid is a whole second read of the preset;
 * a gen-1 keeps none. null before the unit has said what it is.
 */
export const hostKeepsCopy = () => (mock ? true : lastCaps ? lastCaps.meters?.outputLevels === true : null)

/** Scene names read for the loaded slot and checked: kept here and on the computer. */
export const keepSceneNames = (number, names) => rememberSceneNames(number, names)

/** What this browser already knows a slot's scenes are called. Asks nobody. */
export const rememberedSceneNames = (number) => recallSceneNames(number)

/**
 * Write down a name we just set, rather than forgetting we ever knew it.
 *
 * "After writing a scene, saving a scene and the unit confirmed it was saved,
 * when I go back on the phone and then forward again it's not there anymore."
 *
 * Renaming used to call forgetSceneNames, on the sound reasoning that a stale
 * name outliving the thing it named is worse than no name. That is right when
 * the name changed somewhere else. It is exactly wrong here, because here we
 * are the ones who changed it and we know what to.
 *
 * And on a phone those caches are not a convenience, they are the only copy
 * there is. Scene names live inside a preset dump; dumps are refused over the
 * relay by design; the summary does not carry them on this unit. So clearing
 * both on the way out of a rename left the name written to the hardware and
 * unreadable from the handset that wrote it — for good, until somebody opened
 * the preset at the Mac.
 *
 * Given the list as the panel currently has it, this is the same list with one
 * entry replaced: better evidence than any read, since it is the write itself.
 */
export function noteSceneNames(number, entries, known = []) {
  if (typeof number !== 'number' || !entries?.size) return
  // Whatever is on screen, else whatever a previous session managed to read.
  const base = known.some((n) => (n || '').trim()) ? known : recallSceneNames(number)
  const next = [...base]
  for (const [index, name] of entries) {
    if (!Number.isInteger(index) || index < 0) continue
    while (next.length <= index) next.push('')
    next[index] = name
  }
  rememberSceneNames(number, next)
}

/** One of them, which is what a rename is. */
export function noteSceneName(number, index, name, known = []) {
  noteSceneNames(number, new Map([[index, name]]), known)
}

/**
 * Drop cached names for a preset — call after renaming a scene.
 *
 * Both copies. Leaving the host copy behind would be worse than having no cache
 * at all: the phone would keep showing the old name for a scene that no longer
 * has it, and look authoritative doing it.
 */
export function forgetSceneNames(number) {
  if (typeof number !== 'number') return
  try {
    const raw = localStorage.getItem(SCENE_NAME_CACHE)
    /*
     * Nothing cached, nothing to forget — and nothing to write.
     *
     * This read `|| '{}'`, deleted from the empty object and wrote it back, so
     * renaming a scene where no name had ever been cached CREATED the key as
     * `{}`. In the demo that is every rename, because the demo keeps its names
     * in its own store: reported as `fractal.demo.sceneNames` populated beside
     * a `fractal.sceneNames` that is permanently an empty object, which reads
     * like two stores disagreeing when it is one store and a stray.
     *
     * Removing the empty one on the way past clears it for anyone already
     * carrying it, without a migration that would have to be kept for ever.
     */
    if (!raw) return
    const all = JSON.parse(raw)
    delete all[sceneNameKey(number)]
    delete all[number] // entries from before the cache was keyed by device
    if (Object.keys(all).length) localStorage.setItem(SCENE_NAME_CACHE, JSON.stringify(all))
    else localStorage.removeItem(SCENE_NAME_CACHE)
  } catch {
    // Nothing to clean up if it was never written.
  }
  deleteHostDoc(`scene-names-${sceneNameKey(number)}`)
}


/**
 * Read what every scene does, by visiting each one.
 *
 * There's no query for "scene 3's state" — sceneState() reports the scene that
 * is currently active. So building a picture of all of them means switching to
 * each in turn and reading, then returning to where you started.
 *
 * That is audible. Every switch changes the sound coming out of the amp, which
 * is fine at a bench and not fine mid-song, so callers warn before doing it.
 */
export async function readAllScenes(count, onProgress) {
  /* Not on a VP4, before anything is sent: see vp4SceneWalk. */
  const noWalk = vp4SceneWalk()
  if (noWalk) throw noWalk
  const started = (await getScene())?.index ?? 0
  const scenes = []

  try {
    for (let i = 0; i < count; i++) {
      onProgress?.(i + 1, count)
      await setScene(i)
      // The unit needs a moment to settle before its state reads back true.
      await new Promise((r) => setTimeout(r, 90))
      let blocks = []
      try {
        blocks = (await sceneState()) || []
      } catch {
        // A device without per-scene state reporting yields an empty row rather
        // than aborting the whole walk.
      }
      scenes.push({ index: i, blocks })
    }
  } finally {
    // Always come back, even if a read threw. Leaving someone on scene 6
    // because a query failed would be its own bug.
    await setScene(started).catch(() => {})
  }

  return { scenes, returnedTo: started }
}

/**
 * Change what a block does in one particular scene.
 *
 * Bypass and channel are per-scene on this hardware — that IS what a scene is —
 * so setting them means being in that scene when the write lands.
 */
export async function setSceneBlock(sceneIndex, eid, { bypassed, channel } = {}) {
  const noWalk = vp4SceneWalk()
  if (noWalk) throw noWalk
  const started = (await getScene())?.index ?? 0
  try {
    if (started !== sceneIndex) {
      await setScene(sceneIndex)
      await new Promise((r) => setTimeout(r, 90))
    }
    if (typeof bypassed === 'boolean') await setBypass(eid, bypassed)
    if (channel) await setChannel(eid, channel)
  } finally {
    if (started !== sceneIndex) await setScene(started).catch(() => {})
  }
  return { ok: true }
}

/**
 * Write a value standing in one particular scene.
 *
 * A value belongs to the channel a block is on, and which channel that is
 * belongs to the scene — so "Treble up in scene 2" means switching to scene 2,
 * writing, and coming back, exactly the way a bypass for another scene is
 * written. Confirmed by read-back like any other value write, and the read-back
 * happens while still standing in that scene, so it checks the channel that
 * was actually written.
 */
export async function setSceneParam(sceneIndex, eid, paramId, value, param) {
  const noWalk = vp4SceneWalk()
  if (noWalk) throw noWalk
  const started = (await getScene())?.index ?? 0
  try {
    if (started !== sceneIndex) {
      await setScene(sceneIndex)
      await new Promise((r) => setTimeout(r, 90))
    }
    return await setParamConfirmed(eid, paramId, value, param)
  } finally {
    if (started !== sceneIndex) await setScene(started).catch(() => {})
  }
}

/**
 * Which channel every block plays in every scene — `{ [eid]: ['A', 'D', ...] }`
 * by scene index — when that can be known without changing the sound.
 *
 * The demo keeps the map and hands it over. A real unit only answers for the
 * scene it is in (see readAllScenes, which is audible), so there this is null
 * and a scene-aimed value is presented as one that may reach other scenes.
 */
export const sceneChannels = () =>
  mock ? tick().then(() => mock.sceneChannelsNow?.() ?? null) : Promise.resolve(null)


/**
 * Serial and MIDI connections ForgeFX can see, with Fractal units flagged.
 *
 * Worth having when more than one unit is around: switching between an FM3 and
 * an AM4 otherwise means stopping the server, swapping the cable and starting
 * again.
 */
export const listPorts = () =>
  mock ? tick().then(() => mock.ports()) : request('/ports')

/**
 * Choose which connection to talk to.
 *
 * `id` null clears back to auto-detect. `model` forces a device profile —
 * useful when detection guesses wrong, and something to leave alone otherwise,
 * since a forced profile that doesn't match the hardware writes frames the unit
 * will refuse.
 */
export const selectPort = ({ transport = 'serial', id = null, inId, outId, model } = {}) =>
  mock
    ? tick().then(() => ({ ok: true }))
    : request('/ports/select', {
        method: 'POST',
        body: JSON.stringify({ transport, id, inId, outId, model })
      })

/**
 * How hard the host polls the unit while anything is listening.
 *
 * ForgeFX starts a telemetry supervisor the moment it has ONE event listener,
 * and it keeps running for as long as that listener is there. On a gen-3 unit
 * the balanced default is a 100ms tick, and each tick is FOUR back-to-back
 * output-meter round trips — about forty SysEx transactions a second, at the
 * control processor of a unit that is also making sound, forever.
 *
 * Reported as the audio cutting in and out for as long as the app was open and
 * stopping the moment it was closed. Opening the app is what supplies the
 * listener.
 *
 * 'reduced' takes that tick to 400ms and halves the CPU read, so the same
 * screen costs the unit a quarter of the traffic. The three modes are
 * ForgeFX's own — see telemetryProfiles.ts.
 */
export const setTelemetryMode = (mode) =>
  mock
    ? tick().then(() => ({ ok: true, mode }))
    : request('/telemetry/config', { method: 'PUT', body: JSON.stringify({ mode }) })

/**
 * Tell the host whether this client is drawing a meter at all.
 *
 * The other half of setTelemetryMode. The mode decides how fast the meter
 * loop runs; this decides whether it makes the meter reads. Off, the host
 * keeps only the front-panel scene and channel watches — so a footswitch
 * press is still noticed — and drops from four round trips every 100ms to two
 * every 800ms. Measured on ForgeFX's own suite: 35 frames per 900ms against 2.
 *
 * A host that predates the route answers 404, which is not worth a word to
 * anybody: it simply keeps the behaviour it already had.
 *
 * Only ever called with false. Nothing in this app draws the host's output
 * meters — Play's bar is liveMeters(), the output block's own monitor — so
 * nothing here has a reason to turn them on, and the host keeps one setting
 * for every client at once. See METERS_OFF_PATH in shared/relay-rules.mjs.
 */
export const setMetersWanted = (on) =>
  mock
    ? tick().then(() => ({ ok: true, meters: !!on }))
    : request('/telemetry/meters', { method: 'POST', body: JSON.stringify({ on: !!on }) })

/**
 * Whether this page is being served from ForgeFX itself.
 *
 * It matters for reaching the server from another device. A browser lets an
 * HTTPS page call http://localhost — that exemption is why the hosted app works
 * on the machine with the cable — but it does not extend to a LAN address. So a
 * phone loading the hosted app cannot reach http://10.0.0.x:5056 at all.
 *
 * Served from ForgeFX over plain HTTP, everything is same-origin and the phone
 * works. This is the check that lets the UI explain that rather than leaving
 * someone to discover it on stage.
 */
export function servedLocally() {
  if (typeof window === 'undefined') return false
  const here = window.location
  if (here.protocol !== 'http:') return false
  return getHost().includes(here.hostname)
}

export function pageIsSecure() {
  return typeof window !== 'undefined' && window.location.protocol === 'https:'
}


/**
 * Signing the host agent in, and turning it on.
 *
 * These are local-only by design — they aren't on ForgeFX's remote allowlist,
 * so they can only be driven from the machine holding the cable. They're POSTs,
 * which means a browser address bar can't reach them, and that was the last
 * thing in this setup that needed a terminal.
 */
export const cloudStatus = () => directRequest('/cloud/status')

export const cloudLogin = (email, password) =>
  directRequest('/cloud/login', { method: 'POST', body: JSON.stringify({ email, password }) })

export const cloudLogout = () => directRequest('/cloud/logout', { method: 'POST' })

export const remoteStatus = () => directRequest('/remote/status')

/**
 * The Mac's device server, in its own words — for the debug report.
 *
 * Whether its port to the unit is open, which port, the last ten times it
 * lost that port and why, and the last lines it said. Its stdout goes
 * nowhere on a Mac app opened from the Finder, so until this the whole of
 * that was invisible, and from a phone every failure at the unit read as
 * the one sentence "port not open". Travels the relay like any other GET.
 *
 * FIVE SECONDS ONLY ON THE FETCH TO THIS COMPUTER'S OWN SERVER, where it stops
 * a hung fetch. Over the relay, a timeout of a request's own is taken as the
 * computer being gone (seen(false), and Play dims), and a slow Pi part way
 * through an AM4 dump is not gone; there the relay's own timeout stands, as it
 * does on the phone. The press is held to five seconds either way, by
 * askComputer (shared/report-rules), which every caller here goes through.
 */
export const serverDiag = () => request('/diag', remoteActive() ? {} : { timeoutMs: 5000 })

export const remoteEnable = (on) =>
  directRequest('/remote/enable', { method: 'POST', body: JSON.stringify({ on }) })
