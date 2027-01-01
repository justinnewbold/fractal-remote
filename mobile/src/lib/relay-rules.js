/* Generated from shared/relay-rules.mjs by scripts/sync-relay-rules.mjs.
 * Do not edit. Change the source and run `npm run sync:rules`; the test suite
 * fails on any difference between the two. */

/**
 * What may travel over the relay, how long to wait for it, and what to say
 * when it can't.
 *
 * These rules used to live in `src/lib/remote.js`, which was fine while the
 * browser was the only thing at the far end of the channel. It isn't any more:
 * the phone apps in `mobile/` speak the same protocol to the same host, and a
 * second copy of an allowlist is a second copy that drifts. That has already
 * happened once inside this repo — eight routes disagreed with ForgeFX by the
 * time anyone compared them — and the two failure modes are both bad. Allowing
 * something the host refuses turns a friendly sentence into a bare status code
 * mid-song; refusing something the host allows leaves a dead panel with no
 * explanation at all.
 *
 * So one file, imported by both ends, in the shape `desktop/lib/project.mjs`
 * already proved works: zero imports, plain ESM, readable by Node in the
 * launchers, by Vite for the web bundle, and by Metro for the phone.
 */

/**
 * A write at the footswitch setup, block 199: its params, on/off, channel or
 * model, under any spelling the computer reads as 199. The host refuses
 * these from the relay (ForgeFX remote.ts FC_SETUP_WRITE, from the pin that
 * added /fc/current and /fc/names), and its gen-3 driver refuses them from
 * anywhere: the footswitch setup is shared by every preset, and nothing in
 * either app writes it. Reading it still travels (GET, and POST …/read or
 * …/readrange, which only ask). A computer from before that pin would take
 * the write, so the rule is here too, and no phone ever sends one.
 */
export const FC_SETUP_WRITE = /^\/preset\/blocks\/0*199\/(params(\/\d+)?|bypass|channel|type)$/

/**
 * A verbatim port of the host's own rule — ForgeFX server/src/remote.ts,
 * remoteAllowed(). Keep the two in lockstep, character for character where the
 * shapes allow.
 *
 * ForgeFX refuses everything outside this with a 403 and it is right to: a
 * phone on a dark stage should not be able to overwrite slot 67 or move
 * firmware around. Naming the rule here lets both apps say so plainly instead
 * of surfacing a status code halfway through a song.
 *
 * THE READS THAT DO NOT TRAVEL, since the guard on the computer's device
 * server (23 October 2026): the account (/cloud, /remote), the library folder
 * on the computer (/local: where it is and what is in it), the shared unit
 * check (/device/cache/cloud, an account call), and every store collection but
 * `config`. The `cloud` collection is where the computer keeps its own
 * sign-in, refresh token and all, and it used to be readable from any device
 * on the account. Nothing in either app reads anything but config.
 *
 * The host checks its rule on the path as its router will read it, with the
 * percent-escapes undone, and refuses outright a path with a backslash or an
 * escaped slash in it (ForgeFX remote.ts relayPath). Every path these apps
 * send is plain, and test/run.mjs holds every config name they build to that.
 */
export function hostAllows(method, p) {
  if (method !== 'GET' && FC_SETUP_WRITE.test(p)) return false
  if (method === 'GET')
    return (
      !p.startsWith('/cloud') &&
      !p.startsWith('/remote') &&
      !p.startsWith('/local') &&
      !p.startsWith('/device/cache/cloud') &&
      p !== '/debug/raw' &&
      !/^\/store\/(?!config(\/[^/]+)?$)/.test(p)
    )
  if (method === 'PUT')
    return (
      /^\/preset\/blocks\/\d+\/params(\/\d+)?$/.test(p) ||
      /^\/preset\/grid\/cell$/.test(p) ||
      /^\/am4\/param$/.test(p) ||
      /^\/device\/param$/.test(p) ||
      p === '/telemetry/config' ||
      /^\/store\/config\/[^/]+$/.test(p)
    )
  if (method === 'POST')
    return (
      /^\/preset\/blocks\/\d+\/(bypass|channel|type|read|readrange)$/.test(p) ||
      p === '/preset/meters' ||
      p === '/preset/select' ||
      p === '/preset/grid/cable' ||
      p === '/preset/grid/select' ||
      p === '/scene' ||
      p === '/tempo' ||
      p === '/tempo/tap' ||
      p === '/tuner' ||
      /*
       * Whether this client is drawing meter bars.
       *
       * Added to the host on the pinned fork for a phone, and then missing
       * from this mirror, so the one client it was built for was the one
       * client refused it — "POST /telemetry/meters failed" on every remote
       * session since. The supervisor starts its meter loop on the first
       * listener and a phone opening the app is one, which at the balanced
       * default is four output-meter round trips every 100ms at a unit that
       * is also making sound: the audio cutting out for as long as the app is
       * open and settling the moment it is closed. Saying "not drawing it"
       * takes that to two reads every 800ms. It touches no preset and reaches
       * no slot.
       */
      p === '/telemetry/meters' ||
      p === '/mod/bind' ||
      p === '/preset/name' ||
      p === '/scene/name' ||
      /*
       * The looper's buttons. Added to the host on the pinned fork (see
       * desktop/forgefx.lock.json): a performance control like a scene tap,
       * which moves the looper's own audio, writes no parameter and reaches
       * no slot.
       */
      p === '/preset/looper/control' ||
      /*
       * An Axe-Fx III's NAM captures. Added to the host on the pinned fork
       * (see desktop/forgefx.lock.json): a capture's record into a slot, and
       * a NAM block pointed at a slot. The host writes a slot only when it
       * reads <EMPTY> (it has no replace), so nothing on the unit can be
       * written over from a phone, and pointing a block at a slot is an
       * edit-buffer write like any knob. Finding the empty slot is a GET.
       */
      /^\/nam\/slots\/\d+$/.test(p) ||
      /^\/nam\/blocks\/\d+\/slot$/.test(p) ||
      /^\/am4\/(bypass|scene|preset)$/.test(p)
    )
  /*
   * DELETE /device/cache. Added to the host on the pinned fork — see
   * desktop/forgefx.lock.json — as "dropping the parameter cache", and
   * mirrored here so the two agree about what the relay carries.
   *
   * It is not that. On the pinned server a block's values are read off the
   * unit every time (gen3.ts blockParams), and this route deletes the
   * computer's saved profile of the unit (services/deviceCache.ts
   * deleteCache) — which touches no preset and reaches no slot, but is missed
   * at the next reconnect. So neither app sends it any more; the rule stays
   * only because the host still allows it.
   */
  if (method === 'DELETE') return p === '/device/cache'
  return false
}

/** Friendly phrasings for the refusals people will actually hit. */
export const REMOTE_FORBIDDEN = [
  { match: (m, p) => m === 'POST' && p === '/preset/store', why: 'save to a slot' },
  { match: (m, p) => p.startsWith('/preset/backup'), why: 'back up a preset' },
  { match: (m, p) => p.startsWith('/preset/restore'), why: 'restore a preset' },
  { match: (m, p) => p.startsWith('/backup'), why: 'back up the device' },
  { match: (m, p) => p.startsWith('/version'), why: 'load or restore a version' },
  { match: (m, p) => p.startsWith('/local'), why: 'reach the library on your computer' },
  /* The store's other collections: the computer's own sign-in, and where its library folder is. */
  { match: (m, p) => p.startsWith('/store/') && !/^\/store\/config(\/|$)/.test(p), why: 'reach the sign-in and settings the computer keeps for itself' },
  { match: (m, p) => m !== 'GET' && p.startsWith('/ports'), why: 'change which port is used' },
  { match: (m, p) => p.startsWith('/firmware'), why: 'touch firmware' },
  { match: (m, p) => p.startsWith('/debug/raw'), why: 'send raw SysEx' },
  /* No /fc route takes a write, and block 199 is the footswitch setup itself. */
  { match: (m, p) => m !== 'GET' && (p.startsWith('/fc/') || FC_SETUP_WRITE.test(p)), why: 'change the footswitch setup' }
]

/** One path, one shape, whatever the caller wrote — query strings and trailing slashes off. */
export const cleanPath = (path) => (String(path).split('?')[0] || '').replace(/\/+$/, '') || '/'

/** Why this request can't travel, or null if it can. */
export function forbiddenRemotely(method, path) {
  const clean = cleanPath(path)
  const m = method.toUpperCase()
  if (hostAllows(m, clean)) return null
  // The host will refuse it; say why in words if we have them.
  return (
    /* Read as "You can't do that from your phone — do that at the computer."
       It used to say "from a distance — it only works at the computer" here
       as well, which came out as one sentence with two endings. */
    REMOTE_FORBIDDEN.find((r) => r.match(m, clean))?.why || 'do that'
  )
}

/**
 * How long to wait for the host, by what was asked of it.
 *
 * Fifteen seconds was fine for the requests that motivated it — a scene change,
 * a parameter write, a preset select. It is not fine for a read that makes the
 * unit dump its whole preset over serial before answering. On an AM4 the block
 * list is exactly that read, and the relay was giving up on it mid-answer,
 * which the gig screen then showed as a preset with no blocks in it.
 *
 * The cost of waiting longer is only ever waiting longer. The cost of giving up
 * early is being told something false about the unit.
 */
const SLOW_READS = [
  /^\/preset\/blocks$/,
  /^\/preset\/blocks\/\d+\/(params|raw|cab)$/,
  /^\/preset\/grid$/,
  /^\/presets\/\d+(\/|$)/,
  /^\/preset\/locations$/,
  /^\/device\/cache/,
  /*
   * One footswitch. About twenty-nine questions to the unit in a row, each
   * allowed 800ms by the host before it gives up on that one (gen3.ts
   * fcReadState) — so a unit slow to answer can take longer than twenty
   * seconds and still come back right. See shared/footswitches.mjs.
   */
  /^\/fc\/state$/,
  /*
   * The layout names: up to twelve questions a layout, nine layouts, each
   * allowed 800ms by the host (gen3.ts fcReadLayoutNames).
   */
  /^\/fc\/names$/,
  /*
   * An Axe-Fx III's NAM captures: finding the first empty slot reads the
   * slots one at a time from the first up, and a capture is 130 messages
   * each sent when the unit has answered the one before.
   */
  /^\/nam\//
]

export function timeoutFor(method, path) {
  return SLOW_READS.some((re) => re.test(cleanPath(path))) ? 45000 : 20000
}

/**
 * How long a request waits for a dropped relay before giving up on it.
 *
 * Long enough for realtime-js's own rejoin, which is a couple of seconds on a
 * phone that just came back; short enough that a Mac genuinely gone still says
 * so while someone is still looking at the screen.
 */
export const RELAY_GRACE = 8000

/*
 * A TAP HAS A DEADLINE, AND A TAP THAT CANNOT MAKE IT IS DROPPED.
 *
 * "When the link drops, Play says so right away. The tiles go dim under NOT
 * CONNECTED, and a scene tap that can't get through is dropped. Today a tap
 * can be held and land up to 8 seconds late, mid-verse." (Justin, 13 October
 * 2026.) RELAY_GRACE above is what held it: a request made while the channel
 * was down waited for it to come back and was SENT when it did, up to eight
 * seconds after the press — and the roll call's wait and a second attempt
 * could each add more. A read that lands late costs nothing. A scene that
 * lands late lands in the wrong bar of the song.
 *
 * So everything the player PRESSED — a scene, a preset, a pedal, a channel,
 * a tempo, the tuner opening, a looper button — carries a deadline from the
 * moment of the press, and nothing puts it on the wire after that. Reads keep
 * their grace and their retries; they are not bound by any of this.
 *
 * WHY A SECOND AND A HALF. The relay's own reconnect is the one retry worth
 * waiting for: realtime-js opens a new socket 1000 ms after one closes, and
 * the rejoin on it is a tenth to half a second more, so a sub-second blip is
 * back inside 1.5 s and the tap still goes, as it does today. Its next try is
 * two seconds after that, three in all — a real outage, and by then the song
 * has moved on: "a scene that lands later than that mid-verse is worse than
 * one that never lands". A connected rig never comes near it; a tap there is
 * on the wire in milliseconds.
 *
 * WHAT IT CANNOT REACH. The deadline is kept on the phone and in the browser
 * and is never sent: computer app 1.87.4 has no clock in common with the
 * phone and reads nothing but { id, method, path, body } from a request, so
 * the request is the same bytes it always was. Once a tap is on the wire it
 * can still wait at the computer behind a read on the one serial port, and a
 * socket that died quietly can still deliver it late by TCP retransmission.
 * Neither end can call those back; only a new computer app could age a
 * request on arrival, and that is not this change.
 */
export const TAP_DEADLINE_MS = 1500

/** When a tap pressed at `at` must be on the wire by. */
export const tapDeadline = (at = Date.now()) => (Number.isFinite(at) ? at : Date.now()) + TAP_DEADLINE_MS

/** Whether a deadline is set and has passed at `now`. */
export const pastDeadline = (deadline, now = Date.now()) => Number.isFinite(deadline) && now >= deadline

/*
 * HOW LONG THE LINK HAS TO BE DOWN BEFORE PLAY SAYS NOT CONNECTED.
 *
 * The link stops being 'connected' for more than one reason, and two of them
 * are not outages. One slow answer — a read the unit was too busy to answer
 * in time — and one keepalive the computer missed both turn the link to "no
 * answer" for a moment, and each is put right by asking again: /healthz never
 * touches the serial port, so a computer that is there answers it in well
 * under a second even with the unit busy. Each end now asks again the moment
 * it doubts (link.js), so that moment is short. And a channel that drops and
 * heals by itself is back in about 1.0 s of reconnect, plus the rejoin, plus
 * that one /healthz: 1.2 to 1.8 s.
 *
 * Two seconds covers all three, so a working rig is never dimmed mid-song,
 * and is short enough that a computer genuinely gone is said almost at once
 * rather than after the eight to sixteen seconds the bar took on its own.
 *
 * It is longer than the tap deadline on purpose: the band never says NOT
 * CONNECTED while a tap could still have made it. Between the two — 1.5 to
 * 2 s into an outage — a tap is dropped while the band is not up yet; the bar
 * at the top already says CONNECTING or DISCONNECTED by then, and the dropped
 * tap says why in its own words.
 */
export const LINK_DOWN_HOLD_MS = 2000

/**
 * Whether the link has been down long enough to say so: off the demo, not
 * 'connected', and away since `lostAt` (when it LEFT 'connected' — it can go
 * joining, no answer, joining in one stretch, and that is one outage) for
 * LINK_DOWN_HOLD_MS. The demo is never down: it has no far end to lose.
 */
export const linkDownAt = ({ link, lostAt = 0, demo = false } = {}, now = Date.now()) =>
  !demo && link !== 'connected' && lostAt > 0 && now - lostAt >= LINK_DOWN_HOLD_MS

/* The words. The band is drawn as it is written; the note is a sentence. */
export const NOT_CONNECTED = 'NOT CONNECTED'
export const NOT_SENT = 'Not sent — not connected'
/*
 * And the one for a tap dropped while the link still reads as up: the roll
 * call after a join still counting, the tempo before it still unanswered, a
 * Bluetooth unit still busy sending a stored preset. "Not connected" would be
 * a claim the bar disagrees with; what is true is that it would have landed
 * late, which is the reason it was dropped.
 */
export const NOT_SENT_LATE = 'Not sent — it would have landed late'

/*
 * And how long a dropped tap is said for: "a dropped tap is said on screen
 * briefly". Long enough to read at a glance from the floor, gone before the
 * next bar; NOT CONNECTED over the tiles says the lasting part for as long as
 * it is true. The phone's fault-rule.js keeps the same number (it imports
 * nothing), and a test holds the two together.
 */
export const NOT_SENT_SHOWN_MS = 3000

/**
 * A tap that never left: dropped at its deadline, or refused because the
 * link is down. Deliberately NOT `linkDown`, which is what makes the relay
 * send a request again — a dropped tap must stay dropped — and not
 * `aboutLink`, which keeps a note up until the link is back; this one is
 * said briefly (see fault-rule) and goes.
 *
 * `overtaken` is one dropped because a newer press of the same control was
 * made before it could go (see newestPresses, below). Anything that does not
 * read the flag takes it for a tap that would have landed late, which it is.
 */
export const notSentError = ({ late = false, words = null, overtaken = false } = {}) =>
  Object.assign(
    new Error(words || (late ? NOT_SENT_LATE : NOT_SENT)),
    { notSent: true, late: late === true },
    overtaken === true ? { overtaken: true } : {}
  )

/*
 * THE NEWEST PRESS OF A CONTROL WINS, WHATEVER ORDER THE WIRE TAKES THEM IN.
 *
 * Two presses of one control inside one drop of the channel — scene 2, then
 * scene 3 — each waited for it on a timer of its own, and when it came back
 * they went out in whichever order those timers fell: the older after the
 * newer, both inside their deadlines, and the unit left on scene 2 under a
 * tile that said 3. A pedal pressed on and off, the same.
 *
 * So each end's relay keeps, for every control, when its newest tap was
 * pressed, and a tap that would go after a newer press of the same control is
 * dropped instead, at the last look before the wire. Nothing lands for it,
 * and the screens neither put its tile back nor say it: the newer press is
 * the one the player meant, and it is the one on screen.
 *
 * A control is a route: the scene, the preset, the tempo, the tuner, one
 * block's bypass, one block's channel, one looper button (which travels in
 * the body). Presses of different controls are never held against each
 * other — a scene and then a pedal are both wanted. Only taps are ever
 * dropped. A write with no deadline — closing the tuner, a looper button's
 * release, a save — counts as a press of its route made as it is handed to
 * the relay, and is never dropped itself: so the tuner opened in a drop and
 * closed a moment later is not opened after the close went, leaving the unit
 * muted on its tuner screen under a Play that shows it closed. A release
 * goes once its press has been answered, so it never takes the press over.
 * The tap tempo sends one number at a time already, so it never has two
 * waiting. And a working link never meets any of this: a tap there is on the
 * wire before the next can be pressed. (Two held by the roll call after a
 * join are let go together, and there too the older is the one dropped. And
 * a tap the clock drops while a newer press of its control is still waiting
 * is that press's business the same way: `overtaken`.)
 *
 * A tap's press is its deadline less TAP_DEADLINE_MS, so a watch tap the
 * phone sends a moment after the wrist is as old as the wrist, not as the
 * moment it reached the relay. Two presses at the same instant both go.
 */
export function pressRoute(path, body) {
  const clean = String(path || '').split('?')[0]
  if (clean !== '/preset/looper/control') return clean
  try {
    const { eid, action } = JSON.parse(body)
    return `${clean} ${eid} ${action}`
  } catch {
    return clean
  }
}

export function newestPresses() {
  const newest = new Map()
  const pressedAt = (deadline) => deadline - TAP_DEADLINE_MS
  return {
    /** A tap handed to the relay: written down as the newest press of its control, unless one newer is already. */
    made(path, body, deadline) {
      if (!Number.isFinite(deadline)) return
      const route = pressRoute(path, body)
      if (!(newest.get(route) >= pressedAt(deadline))) newest.set(route, pressedAt(deadline))
    },
    /** Whether a newer press of this tap's control has been made since it was. */
    overtaken(path, body, deadline) {
      return Number.isFinite(deadline) && newest.get(pressRoute(path, body)) > pressedAt(deadline)
    }
  }
}

/*
 * WHAT A TAP THAT NEVER LANDED PUTS BACK: WHAT THE UNIT IS ON.
 *
 * A tap goes on screen at once and keeps what was there before it, to put
 * back if it does not land. Alone, that is what the unit is on. But two
 * presses of one control in one drop — scene 2, then scene 3 — and the
 * second kept the first's tile, which never reached the unit either: both
 * dropped, the screen went back to scene 2 over a unit on scene 1. Two Nexts,
 * the same: the preset passed on the way, never loaded, under the scene taps
 * after it.
 *
 * So each end keeps, for every control, its presses still in the air, and
 * one that fails puts back what was on screen before the oldest of them the
 * unit has not taken: the last one it did take, or what was there before
 * them all. Only the newest of a control puts anything back — an older one
 * failing while a newer is in the air leaves the newer's tile alone — and
 * presses of different controls never put back each other's: a pedal
 * dropped puts back that pedal, not the whole row as it was when it was
 * pressed, over a second pedal that landed after it.
 */
export function pressesInTheAir() {
  const newest = new Map()
  return {
    /** A press of `control` going on screen; `before` is what was there. */
    press(control, before) {
      const press = { control, before, prev: newest.get(control) || null, landed: false }
      newest.set(control, press)
      return press
    },
    /** It reached the unit: a press after it that fails puts back what this one left on screen. */
    landed(press) {
      press.landed = true
      press.prev = null
      if (newest.get(press.control) === press) newest.delete(press.control)
    },
    /**
     * It did not, or may not have: the press whose `before` the unit is on —
     * this one, or an older one of its control the unit never took either —
     * or null when a newer press of the control is in the air and owns the
     * screen.
     */
    failed(press) {
      if (newest.get(press.control) !== press) return null
      newest.delete(press.control)
      let from = press
      while (from.prev && !from.prev.landed) from = from.prev
      return from
    }
  }
}

/*
 * A SETLIST SONG'S SCENE AND TEMPO, WHEN THE LINK WAS AWAY WHILE ITS PRESET
 * LOADED.
 *
 * Next in a setlist is one press for the whole change between songs: the
 * preset, then — once the unit has loaded it and been read — the song's own
 * scene and tempo. Those two wait for the preset's reads on purpose, so they
 * land on the song just loaded and never on the last one, and so they cannot
 * be held to Next's own second and a half: on a working link they go one to
 * three seconds after it, and each gets a deadline of its own as it goes.
 *
 * But each of those reads keeps the relay's grace (RELAY_GRACE, above): a
 * channel that dropped just after the select had every one of them wait for
 * it, and when it came back the song's scene went out eight seconds after
 * Next, with the song under way — "a scene that lands later than that
 * mid-verse is worse than one that never lands".
 *
 * So they are dropped, and said, when the link was away from 'connected' for
 * more than a tap's own deadline, in all, between Next and the moment they
 * would go. That is how much later than usual they would land, near enough:
 * the reads wait while the link is away and go on as soon as it is back. The
 * same allowance a tap has, for the same reason — a blip that heals inside it
 * costs nothing, as it costs a tap nothing. And a rig whose link stayed up is
 * never touched, however long its own reads take: an AM4 over Bluetooth reads
 * for longer than this, and that is the unit, not the link.
 */
export const songWouldLandLate = (awayMs) => Number.isFinite(awayMs) && awayMs > TAP_DEADLINE_MS

/** What is said for it: which halves of the song were not sent, and why, in plain words. */
export const songNotSent = ({ scene = false, tempo = false } = {}) =>
  `Not sent — the song’s ${[scene && 'scene', tempo && 'tempo'].filter(Boolean).join(' and ') || 'setup'} would have landed late`

/**
 * Requests that must not be sent twice.
 *
 * Everything else the app relays is a statement of where something should end
 * up — this parameter is 4.5, this block is on channel B, load preset 12 — and
 * arriving twice leaves the unit exactly where arriving once did. Tap tempo is
 * the one that is not: it is a beat, and a resend is a beat that never
 * happened. So the retry covers the whole relay except this, and a VP4's
 * preset and scene (sendsOnce, below), which on a VP4 are not "load 12" but a
 * MIDI message that does it again.
 */
const NOT_REPEATABLE = [
  /^\/tempo\/tap$/,
  /*
   * A looper button is a press, and a press sent twice is two presses: Record
   * on, off, on again, or a second Undo taking away a layer nobody asked to
   * lose. Same as a tap of the tempo.
   */
  /^\/preset\/looper\/control$/,
  /*
   * A capture into a slot. The host writes only an empty slot, so one that
   * landed and lost its answer would be refused the second time as a slot
   * in use, and the screen would say "not sent" of a capture that is there.
   */
  /^\/nam\/slots\/\d+$/
]

export const repeatable = (path) => !NOT_REPEATABLE.some((re) => re.test(cleanPath(path)))

/*
 * NOBODY IS LOOKING AT THE LEVEL READINGS, SO THE COMPUTER IS TOLD SO.
 *
 * "Stop the computer asking the unit for level readings nobody is looking
 * at. With an FM3, FM9 or Axe-Fx III, the computer asks the unit for its
 * output level about 40 times a second the whole time it's online, even when
 * no screen shows a level bar. That's the same load that once made the sound
 * cut out. The website already says 'stop' when it doesn't need them; the
 * phone never does." (Justin approved it, 15 October 2026.)
 *
 * The computer's device server runs one loop for as long as anything is
 * listening to it, and its relay host listens from the moment the computer
 * app signs in until it is turned off, for the scene and channel watches a
 * phone needs to see a footswitch pressed on the unit. On every computer app
 * up to now that loop also reads the unit's four output levels on every
 * tick, about forty reads a second, until somebody says they are not wanted.
 * Nothing in either app has ever drawn them. Play's signal bar reads the
 * output block's own monitor (GET /preset/monitors/live), which goes to the
 * unit on its own and never needed them, and the relay has never carried one
 * of these readings to a phone. So both apps only ever say OFF:
 *
 *   - the phone app, and the website used from a phone through the account,
 *     the moment the computer answers, again every couple of minutes while
 *     connected, and at once after any drop — a computer that restarted
 *     comes back with them on, and so does one whose own window (computer app
 *     1.87.4 and older) opens Play;
 *   - Play, whenever it opens, on every end (src/components/Gig.jsx).
 *
 * Footswitches are untouched: with the readings off the computer still
 * watches the unit's scene and channels, exactly as often as it did with
 * them on (every 800 ms at the usual setting).
 *
 * WHAT AN OLD COMPUTER DOES WITH IT. Every computer app since 7 September
 * 2026 (desktop 7.101.1) has the route and lets a phone use it, and answers
 * {"ok":true,"meters":false} — 1.87.4 included. One older than that refuses
 * it: 403 over the relay, 404 at the computer itself. Nothing goes on screen,
 * and the phone stops asking that computer until the link drops or another
 * computer is picked (metersRefused). The request is the same bytes Play has
 * sent from the browser since that route arrived; nothing new reaches a
 * computer that could read it wrong.
 *
 * WHY TWO MINUTES. Every request a phone sends over the relay is a line in
 * the computer's own log, and /diag keeps the last four hundred of them for
 * Copy log to paste. Once every two minutes is nothing beside the
 * eight-second keepalive; once every thirty seconds would push the lines
 * that matter out of it.
 */
export const METERS_OFF_PATH = '/telemetry/meters'

/** What is sent: off, and never anything else. */
export const metersOffBody = () => JSON.stringify({ on: false })

/** How often a connected phone says it again. */
export const QUIET_METERS_MS = 2 * 60 * 1000

/** A computer too old to have the route: refused by its relay (403) or not found (404). Said no more to it. */
export const metersRefused = (err) => err?.status === 403 || err?.status === 404

/**
 * Whether to say it now: connected, not to two computers that clash, not to a
 * computer that refused it, and not said in the last QUIET_METERS_MS on this
 * link. A clock that went backwards says it again rather than waiting for ever.
 */
export function timeToQuietMeters({ link = null, clash = null, refused = false, quietAt = 0, now = 0, every = QUIET_METERS_MS } = {}) {
  if (refused || link !== 'connected' || clash) return false
  if (!quietAt) return true
  return now - quietAt >= every || now < quietAt
}

/**
 * AND A VP4'S PRESET AND SCENE, WHICH GO ON THE WIRE ONCE, whatever happens to
 * their answer.
 *
 * "Load preset 12" arriving twice leaves an FM3 where once did. On a VP4 it
 * does not: there it is a MIDI Program Change, and the second one loads the
 * preset again — the changes the player had not saved go, and it goes back
 * to its own scene. And the computer cannot tell the second from the first
 * (each try carries a new id), so it reads the VP4 before and after the
 * second, sees nothing move, and the player is told "couldn't confirm, check
 * SETUP > MIDI/Remote" about a preset that did land, and the song's scene is
 * not set. A Scene Select is held to the same: one message a tap, never a
 * loop. They are told apart by the MIDI channel they carry, which nothing
 * else the app sends has (shared/vp4-safety.mjs vp4PresetFields and
 * vp4SceneFields).
 *
 * One that never left — the relay refused it before it went — may still go
 * once inside its deadline: that is its first send, not a second. One that
 * went and lost its answer to a drop is not sent again, and neither is one
 * whose answer came back garbled (lib/retry.js), which went too.
 */
export function sendsOnce(method, path, body) {
  if (String(method || 'GET').toUpperCase() !== 'POST') return false
  const p = cleanPath(path)
  if (p !== '/preset/select' && p !== '/scene') return false
  let b = body
  if (typeof b === 'string') {
    try {
      b = JSON.parse(b)
    } catch {
      return false
    }
  }
  return Boolean(b && typeof b === 'object' && ('midiChannel' in b || 'sceneCc' in b))
}

/**
 * Why this account's requests cannot be trusted right now, or null.
 *
 * Always null: this app no longer refuses to drive a unit because more than
 * one host answered.
 *
 * The detection was never wrong. A host is anything signed into the account
 * that answers a broadcast within the census window — it does not need a unit
 * attached, or to be the Mac in front of you. So an old install, a stray tab
 * left open, or a machine signed in months ago answers exactly like the Mac
 * doing the work, and the banner was right that two things replied.
 *
 * It was the consequence that was wrong. What it protected against is a write
 * landing on two units at once, which needs two hosts each with an amp plugged
 * into it. Answering a census is not that, and the two were treated as the
 * same thing — so a setup with one amp was told to choose between two Macs,
 * repeatedly, with no choice that settled it and a stage in front of it.
 *
 * Removed deliberately and by the owner's decision, for a rig with one unit.
 * The cost is named rather than hidden: with two hosts each holding an amp, a
 * write now reaches both and nothing here will say so. Host addressing is
 * untouched and still narrows a request to the chosen Mac where the hosts are
 * new enough to honour it — this only stops the refusal.
 *
 * The signature is kept so callers and the host-picker still work unchanged.
 */
export function hostConflict() {
  return null
}

/*
 * WHERE THE CONFIRMATION EMAIL GOES. A customer signed up, both confirmation
 * emails were delivered to his Gmail, and he never saw either: most likely
 * filed under Spam or Promotions. So every place that says "confirm it from
 * the email" says where else to look, in the same words on both ends.
 */
export const NOT_IN_INBOX = 'If it isn’t in your inbox, look in Spam, Junk or Promotions for an email from Fractal Remote.'

/** Sign-in refused because the email was never confirmed: the one a "send it again" button answers. */
export const notConfirmed = (error) =>
  error?.code === 'email_not_confirmed' || /not confirmed/i.test(String(error?.message || ''))

/** What both ends say once the confirmation email has gone again. */
export const sentAgain = (email) => `A new confirmation email is on its way to ${email}. ${NOT_IN_INBOX}`

/**
 * Supabase's auth errors are terse and one of them is actively misleading.
 *
 * An unconfirmed account fails with wording that sounds like a wrong password,
 * which sends you off changing credentials that were right all along.
 */
export function explainAuth(message) {
  const m = (message || '').toLowerCase()
  if (m.includes('not confirmed') || m.includes('email not confirmed')) {
    return `That email hasn’t been confirmed yet. Look for the confirmation email, then try again. ${NOT_IN_INBOX}`
  }
  if (m.includes('invalid login')) {
    return 'Email or password didn’t match.'
  }
  /*
   * AND THE ONE THAT SAID NOTHING AT ALL. The account service ran out of its
   * disk allowance and stopped answering; sign-in sat there for twenty seconds
   * three times over and then said "server error", which is true and useless:
   *
   *   sign in — 19874ms
   *   sign in — 19661ms
   *   sign in — 19735ms
   *
   * Nothing about that is the password, and nothing the person does will help,
   * so the message has to say so and point at the one thing that still works.
   */
  if (m.includes('abort') || m.includes('timed out') || m.includes('timeout')) {
    return 'The account service didn’t answer in time. It may be overloaded — wait a few minutes and try again. The demo works without it.'
  }
  if (m.includes('network request failed') || m.includes('failed to fetch') || m.includes('load failed')) {
    return 'Couldn’t reach the account service. Check your internet connection and try again.'
  }
  if (m.includes('server error') || m.includes('503') || m.includes('504') || m.includes('unexpected_failure')) {
    return 'The account service is having trouble at its end. Try again in a few minutes. The demo works without it.'
  }
  /*
   * A change to the account (its name, its password) asked for after the
   * sign-in it rides on has ended, elsewhere or by running out: the account
   * service says "Auth session missing!" or names the token, which means
   * nothing to a guitarist (7 November 2026).
   */
  if (m.includes('session missing') || m.includes('refresh token') || m.includes('claim in jwt does not exist')) {
    return 'This sign-in has ended. Sign out and sign in again, then try once more.'
  }
  return message
}

/** What an answer whose name cannot be read is called (hostNamesFrom): not a name a computer has, nor one anybody gave it. */
export const NO_NAME = 'a computer'

/**
 * Turn the answers to a roll call into names, one per Mac that replied.
 *
 * An answer that cannot be read still counts. The count is the part that
 * matters — it is what decides whether anything may be written — and a Mac that
 * answered in a shape we did not expect is still a Mac that would carry out the
 * next write. Losing it from the list would turn a fault back into silence.
 */
export async function hostNamesFrom(answers, read) {
  const named = []
  for (const answer of answers) {
    let name = null
    try {
      const body = JSON.parse(await read(answer))
      name = body?.data?.name || body?.name || null
    } catch {
      // Unreadable, but present. See above.
    }
    named.push(typeof name === 'string' && name.trim() ? name.trim() : NO_NAME)
  }
  return named
}

/**
 * WHICH UNIT EACH COMPUTER HAS, from one addressed /healthz each.
 *
 * "Instead of which computer, have it say which unit, and list the units
 * online." Two computers on one account, an AM4 on one and an FM3 on the
 * other: the person choosing is choosing a unit, and the computer it hangs
 * off is the detail. Each computer's /device says which unit it detected,
 * and its /healthz whether one is plugged in at all.
 *
 * Only an answer that came back ALONE can be tied to the computer it was
 * addressed to. A computer too old to honour addressing answers for itself
 * whatever name was asked, so two answers mean nothing here can say whose is
 * whose — and a guess would put the FM3's name on the AM4's button. That is
 * null, and the button says the computer instead.
 */
export async function unitFrom(answers, read, deviceAnswers = []) {
  if (!Array.isArray(answers) || answers.length !== 1) return null
  const body = async (list) => {
    if (!Array.isArray(list) || list.length !== 1) return null
    try {
      const b = JSON.parse(await read(list[0]))
      return b?.data && typeof b.data === 'object' ? b.data : b
    } catch {
      return null
    }
  }
  const health = await body(answers)
  /*
   * THE MODEL FROM /device, NOT /healthz, when the computer says it.
   *
   * "It's just showing both listed as FM3." /healthz names the profile the
   * server started with — the gen-3 one, FM3 — and an AM4 is driven by a
   * driver of its own without that ever changing, so a computer with an AM4
   * on it answered FM3 there. /device names the unit it actually detected
   * (registryCore deviceInfo: "the provisional gen-3 profile can't identify
   * an AM4"). /healthz still says whether one is plugged in at all.
   */
  const device = await body(deviceAnswers)
  const detected = typeof device?.model === 'string' ? device.model.trim() : ''
  const named = typeof health?.device === 'string' ? health.device.trim() : ''
  const model = detected || named
  if (!health || !model) return null
  return { model, plugged: health.ok !== false }
}

/*
 * A COMPUTER THAT HAS NOT SAID ITS UNIT, ASKED AGAIN WITH LONGER TO ANSWER.
 *
 * "raspberry pi 3 — Unit not known. Update the computer app on it to see
 * which." That Pi 3 had the newest computer app. It answered the roll call,
 * but a busy Pi 3 takes nearly two seconds to say what is plugged in, and
 * the roll call listens for one and a half. Nor could the old words ever be
 * right: a computer app too old to be asked alone answers every computer's
 * question, so the unknown unit is the OTHER computer's, and the advice
 * pointed at a computer that was fine. So a computer that has not said is
 * asked again, alone, with UNIT_ASK_MS to answer, once the count is done and
 * whenever Which unit opens (link.js askUnknownUnits). Reads only, and only
 * with two or more computers.
 */
export const UNIT_ASK_MS = 4000

/** The line under a computer that has not said which unit: while it is asked again, and after. */
export function unitNotSaid(asking = false) {
  return asking ? 'Asking it which unit…' : 'It didn’t say which unit in time.'
}

/**
 * THE NAMES THAT ONLY ONE COMPUTER ANSWERS TO, in the order they answered.
 * A name two computers share cannot be asked of one of them: asked by it,
 * both answer. So it is never asked its unit (relay.js and remote.js
 * readUnits, link.js askUnknownUnits), never chosen for nobody
 * (firstUnitHost), and never offered as where a unit is (unitElsewhere).
 */
export const onceNames = (hosts = []) => hosts.filter((name, i) => hosts.indexOf(name) === i && hosts.lastIndexOf(name) === i)

/*
 * TWO COMPUTERS ANSWERING TO ONE NAME. Raspberry Pi Imager fills in the last
 * Hostname it was given, so a new Pi 5 can arrive named like the old one.
 * Neither can be asked its unit, so "Asking it which unit…" under each was
 * never going to end in an answer. Said instead under each of them. A name is
 * the computer's own (desktop/lib/host.mjs prettyHostname, the system's
 * hostname): Fractal Remote has no rename of its own, and the computer app
 * reads the new one when it starts again.
 *
 * `count` is how many answer to it, said as it is: three Pis set up the
 * keyboard-and-screen way all keep raspberrypi, and "Two" under three rows
 * was wrong, as was switching one off, which leaves two.
 */
const COUNT_WORDS = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
export function sharedName(name, count = 2) {
  const n = Math.max(2, Math.floor(Number(count)) || 2)
  const many = COUNT_WORDS[n - 2] || String(n)
  const way = n === 2 ? 'Switch one off, or give one a new name and restart it.' : 'Switch all but one off, or give the others new names and restart them.'
  return `${many} computers are called ${name}, so they can’t be told apart. ${way}`
}

/*
 * TWO OR MORE ANSWERS WHOSE NAME COULD NOT BE READ. hostNamesFrom calls each
 * NO_NAME, so they look like one name heard twice; but neither computer is
 * called that, and a new name would not make the answer readable. Never
 * asked their unit either (onceNames), so never "Asking it which unit…".
 */
export const NO_NAME_SAID = 'It answered, but didn’t say its name, so it can’t be asked which unit.'

/**
 * HOW A COMPUTER YOU DON'T USE COMES OFF THE LIST. "How can a user remove old
 * units they aren't connected to": the list is a roll call, never kept, and a
 * computer only leaves it by not answering. Nothing here can make it stop
 * (a hide that still let it carry out writes, or still asked it its unit,
 * would be worse than none), so the line says what does, at that computer:
 * Turn off in its Phone remote fold, which it keeps through a restart
 * (desktop/lib/host.mjs remote.host wanted:false), or switching it off. The
 * roll call is taken once per link (relay.js remoteCountDue), so the list
 * changes on a fresh one: the app closed all the way and opened again, or
 * the page reloaded. A computer this end picked stays, as not answering,
 * with Forget (missingPickRow).
 *
 * `where` is 'app' (the phone app) or 'page' (the website), said by the
 * caller and never read off the device kind: Safari on an iPad is the page.
 */
export function notUsingOne(where) {
  return `${NOT_USING_ONE} ${notUsingOneHow(where)}`
}

/*
 * IN TWO HALVES, for the phone's Which unit cards (6 November 2026): the
 * question alone as a small link under the cards, and the rest shown only
 * when it is tapped. The long paragraph under every list was the most words
 * on the sheet, about the thing done least. The same sentence, split where
 * the question ends: notUsingOne is still the whole of it.
 */
export const NOT_USING_ONE = 'Not using one of these?'
export function notUsingOneHow(where) {
  const fresh = where === 'page' ? 'Then reload this page' : 'Then close Fractal Remote here all the way (swipe it away) and open it again'
  return `On that computer, open Fractal Remote, go to Settings → My rig → Phone & computer → Phone remote and press Turn off, or switch that computer off. ${fresh}: it’s gone from this list. If you had picked it, it says not answering: press Forget. Turn off lasts until someone presses Turn on there.`
}

/**
 * The buttons under Which unit, one per computer that answered.
 *
 * The unit leads and the computer follows: "FM3", then "on Justin's MacBook
 * Pro". A computer with nothing plugged in still gets a button — it answered,
 * and it is the one somebody plugs a unit into next — but says so, and goes
 * after the ones with a unit on them. `asking` is while one that has not
 * said is asked again (UNIT_ASK_MS). A name two or more computers answer to
 * says so, and how many (sharedName): it is never asked, so it never says.
 * Answers with no name that could be read say that instead (NO_NAME_SAID).
 */
export function unitChoices(hostNames = [], units = {}, chosen = null, asking = false) {
  const once = onceNames(hostNames)
  const rows = hostNames.map((name, i) => {
    const unit = units?.[name] || null
    return {
      name,
      key: `${name}-${i}`,
      label: unit ? (unit.plugged ? unit.model : 'No unit plugged in') : name,
      detail: once.includes(name) ? (unit ? `on ${name}` : unitNotSaid(asking)) : name === NO_NAME ? NO_NAME_SAID : sharedName(name, hostNames.filter((n) => n === name).length),
      plugged: Boolean(unit?.plugged),
      on: name === chosen
    }
  })
  return [...rows.filter((r) => r.plugged), ...rows.filter((r) => !r.plugged)]
}

/*
 * WHICH UNIT AS CARDS (Justin's mockup, 6 November 2026): one card per
 * computer, the whole card one button. The unit's name and the computer it
 * is on in one line, a tag saying which is CONNECTED (the one driven) and
 * which are ONLINE (answered the roll call), and under a unit, the preset
 * and the scene it is on:
 *
 *   ● AM4  on raspberry pi 5                    CONNECTED
 *     Preset  100 · 3 Days Grace
 *     Scene   2 · Chorus
 *
 * Built on unitChoices, whose rows and words are unchanged: the cards only
 * add to them. `here` is what the one driven is on, from the screen's own
 * reads (playingOf); `others` what each other computer said when Which unit
 * opened (readOthersPlaying, below), by name. A line not known is left out,
 * never a placeholder. `connected` is whether the link is up: the tags are
 * the last roll call's, and with the link down neither is true now.
 */
export const CONNECTED_TAG = 'CONNECTED'
export const ONLINE_TAG = 'ONLINE'
export const SWITCHING = 'Switching…'

/** What a unit is on, in the shape the cards read: the loaded preset, the live scene and its name. Null with no preset known. */
export function playingOf(preset, sceneIndex = null, sceneNames = []) {
  const number = preset?.number
  if (!Number.isInteger(number) || number < 0) return null
  const raw = typeof preset?.name === 'string' ? preset.name : ''
  const empty = Boolean(preset?.empty) || EMPTY_SLOT.test(raw)
  const out = { number, name: empty ? '' : raw.trim(), empty }
  if (Number.isInteger(sceneIndex) && sceneIndex >= 0) {
    const said = Array.isArray(sceneNames) ? sceneNames[sceneIndex] : null
    out.scene = sceneIndex
    out.sceneName = typeof said === 'string' ? said.trim() : ''
  }
  return out
}

/* How a gen-3 unit says a slot is empty (the phone's and the browser's presetName.js MARKER, here without an import). */
const EMPTY_SLOT = /^\s*<\s*empty\s*>/i

/**
 * The lines under a card: "Preset" with the number as Play pads it and the
 * name ("Empty" for a slot with nothing in it, as Play says), and "Scene"
 * with its number and its name when it has one. None with no preset known,
 * and no scene line without a preset: a scene of an unknown preset is not
 * worth a line.
 */
export function playingLines(now) {
  if (!now || !Number.isInteger(now.number) || now.number < 0) return []
  const slot = String(now.number).padStart(3, '0')
  const name = now.empty ? 'Empty' : now.name
  const lines = [{ label: 'Preset', value: name ? `${slot} · ${name}` : slot }]
  if (Number.isInteger(now.scene) && now.scene >= 0) {
    lines.push({ label: 'Scene', value: now.sceneName ? `${now.scene + 1} · ${now.sceneName}` : String(now.scene + 1) })
  }
  return lines
}

export function unitCards(hostNames = [], units = {}, chosen = null, asking = false, { here = null, others = {}, connected = true } = {}) {
  const once = onceNames(hostNames)
  return unitChoices(hostNames, units, chosen, asking).map((row) => {
    /* "on raspberry pi 5" beside the unit, when that is what the line under it said; anything longer stays a line of its own. */
    const where = once.includes(row.name) && units?.[row.name] ? row.detail : null
    const tag = connected ? (row.on ? CONNECTED_TAG : ONLINE_TAG) : null
    const lines = row.plugged ? playingLines(row.on ? here : others?.[row.name]) : []
    const heard = [row.label, where, tag ? tag.toLowerCase() : null, ...lines.map((l) => `${l.label} ${l.value}`)].filter(Boolean)
    return { ...row, where, note: where ? null : row.detail, tag, lines, said: heard.join(', ') }
  })
}

/*
 * WHAT THE OTHER COMPUTERS' UNITS ARE ON, asked once when Which unit opens.
 *
 * Two reads, both the ones Play asks of the computer it drives every few
 * seconds (GET /preset, GET /scene), addressed by name to each computer that
 * is not the one driven, has a unit plugged in, and has a name of its own:
 * a name two answer to cannot be asked of one (onceNames). Never a write,
 * and nothing that makes a unit dump a preset. Never a VP4, which cannot
 * say which preset it is on (vp4-safety VP4_NO_WHICH_PRESET). Both are
 * reads the computer allows over the relay (hostAllows), and a test holds
 * them to that.
 */
export const OTHERS_READ = Object.freeze(['/preset', '/scene'])
/** How long each other computer is given to say, once: a busy Pi 3 takes nearly two seconds (UNIT_ASK_MS). */
export const PLAYING_ASK_MS = 2500

/** Which computers are asked what they are on: see OTHERS_READ. */
export function othersToAsk(hostNames = [], units = {}, chosen = null) {
  return onceNames(hostNames).filter((name) => name !== chosen && units?.[name]?.plugged === true && !/^\s*vp4\b/i.test(String(units[name].model || '')))
}

/**
 * One computer's answers to OTHERS_READ, as playingOf has it. Only an answer
 * that came back alone is believed (unitFrom says why), and one with an
 * error status says nothing. Null with no preset said.
 */
export async function playingFrom(presetAnswers, sceneAnswers, read) {
  const body = async (list) => {
    if (!Array.isArray(list) || list.length !== 1 || Number(list[0]?.status) >= 400) return null
    try {
      const b = JSON.parse(await read(list[0]))
      return b?.data && typeof b.data === 'object' ? b.data : b
    } catch {
      return null
    }
  }
  const preset = await body(presetAnswers)
  if (!preset || typeof preset !== 'object') return null
  const scene = await body(sceneAnswers)
  const index = typeof scene === 'number' ? scene : scene?.index
  return playingOf(preset, Number.isInteger(index) ? index : null, Array.isArray(scene?.names) ? scene.names : [])
}

/**
 * Which computer to drive when more than one answers and nobody has said.
 *
 * "unit: AM4 … POST /preset/select failed — Preset location index must be
 * integer 0..103, got 495." A browser that had never been told which unit to
 * drive addressed nothing, so every request went to BOTH computers: the FM3's
 * answered the reads first (preset 494 of 512) and the AM4's refused the
 * writes those reads led to — and the ones it did not refuse landed on both
 * units. Not choosing is the dangerous answer, so one is chosen: the first
 * computer with a unit plugged in, else the first that answered. Not
 * remembered — a choice somebody makes under Which unit is, and outranks it.
 */
export function firstUnitHost(hostNames = [], units = {}) {
  const once = onceNames(hostNames)
  return once.find((name) => units?.[name]?.plugged) || once[0] || null
}

/*
 * A PICK THAT NEVER ANSWERS, SAID ON PLAY. A computer picked under Which
 * unit that did not answer the roll call at all (renamed, switched off, or
 * signed out) leaves the phone driving the first computer with a unit, as
 * 1.87.47 did (firstUnitHost): a renamed Pi would otherwise leave the stage
 * dead. Nothing on Play said so, and the unit on screen was not the one
 * picked. Now it is said, with the one driven instead, and two ways out:
 * keep the one driven as the pick (so it is not said again), or the list.
 *
 *   fractalpi, picked under Which unit, isn’t answering. Playing the FM3 on
 *   MacBook Pro SG 566.
 *
 * Only with two or more computers answering, and only while one is driven
 * that is not the pick (relay.js remoteMissingPick). Both ends, these words.
 */
/*
 * THE UNIT IS ON ANOTHER COMPUTER. "Every time I open the app now, it shows
 * this": Play driving raspberry pi 3, the computer picked under Which unit,
 * with nothing plugged into it, and the raw "No Fractal device found on any
 * serial or MIDI port" card, while his FM3 was on the MacBook. Nothing on
 * Play said where the unit was; only Settings did, two pages in. So when
 * the computer driven has no unit and another computer on the account has
 * one, Play says both, and offers each computer with a unit as a button:
 *
 *   raspberry pi 3 has no unit plugged in. Your FM3 is on MacBook Pro SG 566.
 *   [Use the FM3 on MacBook Pro SG 566]
 *
 * The button is Which unit's own proved pick (link chooseHost): nothing
 * moves until it is pressed, and then nothing is written before the new
 * computer is proved to be asked alone.
 *
 * BY `plugged`, NEVER BY THE MODEL. A computer with nothing plugged in still
 * reports a model, FM3, ForgeFX's default profile (registryCore deviceInfo),
 * so a model alone says nothing about whether a unit is there. The one
 * driven has none when the rig says so (`unitState` 'missing', its own
 * detect) or the roll call did (`plugged` false), and never while the rig
 * says one is answering. Only with two or more computers, and only those with
 * a name of their own: two answering to one name cannot be asked apart.
 */
export function unitElsewhere({ hosts = [], units = {}, chosen = null, unitState = null } = {}) {
  if (!Array.isArray(hosts) || hosts.length < 2 || !chosen || !hosts.includes(chosen)) return null
  if (unitState === 'present' || unitState === 'silent') return null
  if (unitState !== 'missing' && units?.[chosen]?.plugged !== false) return null
  const others = onceNames(hosts).filter((name) => name !== chosen && units?.[name]?.plugged === true).map((name) => ({ name, model: units[name].model }))
  return others.length ? { here: chosen, others } : null
}

/**
 * Play's words for it, and one button per computer with a unit: "Use the FM3
 * on MacBook Pro SG 566". Also in two halves, for a button whose label is
 * one line (the phone's Press): "Use the FM3" over "on MacBook Pro SG 566",
 * as Which unit puts the unit over the computer. On one line a 320-wide
 * phone cut the computer's name, the reason the button is there.
 */
export function unitElsewhereCard(facts = {}) {
  const found = unitElsewhere(facts)
  if (!found) return null
  const where = found.others.map(({ name, model }, i) => `${i === 0 ? 'Your' : 'your'} ${model} is on ${name}`)
  const list = where.length < 3 ? where.join(', and ') : `${where.slice(0, -1).join(', ')}, and ${where[where.length - 1]}`
  return {
    /* For a notice with a heading of its own (the browser's, where Play cannot open without a unit). */
    title: found.others.length > 1 ? 'Your units are on other computers' : 'Your unit is on another computer',
    words: `${found.here} has no unit plugged in. ${list}.`,
    /* Where they are, alone, for the card of a pick that never answers (missingPickCard). */
    where: `${list}.`,
    buttons: found.others.map(({ name, model }) => ({ name, label: `Use the ${model} on ${name}`, short: `Use the ${model}`, sub: `on ${name}` }))
  }
}

/** How often the units are asked again while that card is up: as often as the unit watch asks a missing unit (rig MISSING_WATCH_MS). */
export const ELSEWHERE_WATCH_MS = 10000

export const KEEP_THIS_ONE = 'Keep this one'
export const WHICH_UNIT_LIST = 'Which unit…'
/**
 * Play's words for a pick that never answers, with the computer driven in
 * its place. `unitState` is the rig's word for the unit on it: 'missing'
 * is said too ("which has no unit plugged in"), as the roll call's plugged
 * false is, since this card then stands in for the raw "No Fractal device
 * found" fault, which floated over its first sentence and hid it.
 *
 * AND WHERE THE UNIT IS, when the one driven has none and another computer
 * has one (unitElsewhere): its sentence, and its buttons ("Use the AM4 on
 * raspberry pi 5") in place of Keep this one, which would have made the
 * computer with no unit the pick. This card stands in for the one that says
 * where the unit is, and without them neither end said it:
 *
 *   raspberry pi 3, picked under Which unit, isn’t answering. Using MacBook
 *   Pro SG 566 instead, which has no unit plugged in. Your AM4 is on
 *   raspberry pi 5.   [Use the AM4 on raspberry pi 5] [Which unit…]
 *
 * `buttons` are those (none otherwise), `keep` is null with them, and
 * `title` is the other card's, for the browser's notice.
 */
export function missingPickCard({ missing = null, driving = null, hosts = [], units = {}, unitState = null } = {}) {
  if (!missing || !driving || missing === driving || hosts.length < 2 || hosts.includes(missing) || !hosts.includes(driving)) return null
  const unit = units?.[driving]
  const none = unitState === 'missing' || unit?.plugged === false
  const playing = unit?.plugged && !none ? `Playing the ${unit.model} on ${driving}.` : none ? `Using ${driving} instead, which has no unit plugged in.` : `Using ${driving} instead.`
  const away = none ? unitElsewhereCard({ hosts, units, chosen: driving, unitState }) : null
  return {
    words: `${missing}, picked under Which unit, isn’t answering. ${playing}${away ? ` ${away.where}` : ''}`,
    keep: away ? null : KEEP_THIS_ONE,
    list: WHICH_UNIT_LIST,
    buttons: away ? away.buttons : [],
    title: away ? away.title : null
  }
}

/** The same pick under Which unit: listed, grayed, with a way to forget it. */
export const missingPickRow = (name) => (name ? { name, label: `${name} — not answering`, forget: 'Forget' } : null)

/**
 * THE ROLL CALL, IN ONE LINE OF THE LOG.
 *
 * "The roll call is never logged": a log from two computers on one account
 * said "the computer is fractalpi" at every launch and nothing about the
 * other one answering too, so nobody reading it could tell which computer
 * the phone was driving, or why. Said once per roll call that found more
 * than one, or that did not find the one picked:
 *
 *   two computers answered: fractalpi (FM3), raspberry pi 3 (AM4); driving
 *   raspberry pi 3, the one picked under Which unit, addressed
 *
 * `why` is how the one driven was chosen: 'pick' (picked under Which unit)
 * or 'first' (nobody picked: firstUnitHost). `missing` is a pick that did
 * not answer.
 *
 * `proof` is how many answered when the one driven was asked alone (the
 * proof that asking it by name leaves the others out): one is addressed,
 * two or more is a computer app too old to know names, and NONE IS NOT
 * THAT. An answer lost, or a computer gone quiet, used to be logged as an
 * old computer app, which sent whoever read the log off to update one that
 * was fine; and the one driven is asked by name all the same (relay.js
 * remoteRequest), so it is addressed, only not proved. `cut` is a count the
 * link dropped under before it was done (relay.js takeCensus): what it heard
 * is not the answer, and it is taken again when the link is back.
 */
export function rollCallLine({ hosts = [], units = {}, chosen = null, why = null, addressed = false, missing = null, proof = null, cut = false } = {}) {
  const count = ['no computers', 'one computer', 'two computers', 'three computers'][hosts.length] || `${hosts.length} computers`
  const unitOf = (name) => {
    const unit = units?.[name]
    if (!unit) return hosts.length > 1 ? ' (unit not known)' : ''
    return ` (${unit.plugged ? unit.model : 'no unit plugged in'})`
  }
  const heard = `${count} answered${hosts.length ? `: ${hosts.map((name) => `${name}${unitOf(name)}`).join(', ')}` : ''}`
  const gone = missing ? `; ${missing}, the one picked under Which unit, did not answer` : ''
  if (cut) return `${heard}; the link dropped before the count was done: counted again when the link is back`
  if (hosts.length < 2 || !chosen) return `${heard}${gone}${hosts.length > 1 ? '; driving none of them: two share a name' : ''}`
  const reason = why === 'pick' ? 'the one picked under Which unit' : units?.[chosen]?.plugged ? 'the first with a unit plugged in' : 'the first to answer'
  /* Two answering to the one name (two Pis left at "raspberrypi"): asked by it, both answer, and no computer app is to blame. */
  const shared = hosts.filter((name) => name === chosen).length > 1
  const how = addressed
    ? 'addressed'
    : shared
      ? 'not addressed: two computers share its name'
      : proof === 0
        ? 'addressed, not proved: it did not answer when asked alone'
        : 'not addressed: a computer app on one of them is too old to be asked alone'
  return `${heard}${gone}; driving ${chosen}, ${reason}, ${how}`
}

/**
 * THE PICK, KEPT FOR EACH ACCOUNT. What Which unit picked, and whether the
 * last roll call that account finished heard two or more computers (`many`),
 * under the account's id, all in the one key each end has always kept its
 * pick in: `{"accounts":{"<id>":{"name":"raspberry pi 3","many":true}}}`.
 *
 * Until 1.87.48 the key held one bare name for the whole phone or browser,
 * whoever was signed in: a pick made on one account went on deciding for the
 * next. That bare name is `legacy` here, for the first account that reads it
 * to take as its own; nothing else ever reads it.
 *
 * Only text that is not a JSON object is a bare name (a name may read as a
 * number, "123"). An object of any other shape ({"accounts":null}, or what a
 * later version writes, read after an update is rolled back) is no pick, and
 * never the first account's computer under the whole of its text.
 */
export function readPicks(text) {
  if (typeof text !== 'string' || !text) return { accounts: {}, legacy: null }
  let kept
  try {
    kept = JSON.parse(text)
  } catch {
    // A bare name: the one pick kept before.
    return { accounts: {}, legacy: text }
  }
  if (!kept || typeof kept !== 'object') return { accounts: {}, legacy: text }
  const accounts = kept.accounts && typeof kept.accounts === 'object' && !Array.isArray(kept.accounts) ? { ...kept.accounts } : {}
  return { accounts, legacy: null }
}

/** The same, to be written back whole. */
export const writePicks = (accounts = {}) => JSON.stringify({ accounts })

/** One account's entry, as each end holds it: the pick or null, `many` true, false or null for never counted, and `known` where a count has proved anybody, the one driven last first (knownAfter). */
export function pickEntry(entry) {
  const name = typeof entry?.name === 'string' && entry.name ? entry.name : null
  const known = Array.isArray(entry?.known) ? entry.known.filter((n) => typeof n === 'string' && n && n !== NO_NAME).slice(0, KNOWN_MOST) : []
  return { name, many: entry?.many === true ? true : entry?.many === false ? false : null, ...(known.length ? { known } : {}) }
}

/*
 * A TAP DOES NOT WAIT FOR THE WHOLE COUNT WHERE AN EARLIER ONE PROVED IT.
 *
 * Justin's iPad, 31 December 2026: back on Play after three minutes in
 * another app, four computers on the account, and the Cab tapped three times
 * in two seconds. All three were thrown away, "past its deadline while the
 * computers were counted". The count is taken on every fresh link and is
 * three windows of a second and a half (who is here, what each has plugged
 * in, and the proof that the one picked answers alone), and a tap has a
 * second and a half in all: for four and a half seconds after every launch,
 * and every trip away long enough to lose the link, no tap got through.
 *
 * What the proof finds lasts. A computer app that stays out when another is
 * asked by name (every one since 5 September 2026) goes on staying out. So
 * the names a proved count heard are kept with the pick (`known`), and on
 * the next link a tap goes the moment the pick's own answer to the count is
 * in, asked of it by name, as the reads have since 1.87.48.
 *
 * Only while everybody heard so far is one of `known`, and the name was heard
 * once: anybody new may be a computer app too old to know names, which
 * carries out whatever it hears, and then the tap waits for the count as it
 * always did. An edit has no deadline to miss and always waits.
 */
const KNOWN_MOST = 12
const provedOf = (record) => (Array.isArray(record?.known) ? record.known : [])

/** Whether an account may have two computers on now (mayBeTwo), or has had: until this link's count is in, a tap there is never asked of nobody in particular. */
export const hadTwo = (record) => mayBeTwo(record) || provedOf(record).length > 1

/**
 * Who a tap may be asked of by name while the count is still running, from
 * the account's record and the names heard so far; null while it has to wait.
 * The pick, or the computer driven last where nobody is picked. And driven
 * last where the last count heard one computer, a pick that was off then
 * only once it is heard.
 */
export function tapsGoTo(record, heard = []) {
  if (!hadTwo(record)) return null
  const known = provedOf(record)
  const name = record.name && (record.many === true || heard.includes(record.name)) ? record.name : known[0]
  return heard.filter((n) => n === name).length === 1 && heard.every((n) => known.includes(n)) ? name : null
}

/**
 * `known` after a count: everybody heard, where one computer answered when it
 * was asked alone (`answers`); nobody, where two did (one is too old to know
 * names, or has the same name); as it was where none did, or none was asked.
 * The one the count left driven (`driven`, or the only one on) comes first.
 */
export function knownAfter(known, hosts = [], answers = null, driven = null) {
  const was = provedOf({ known })
  if (answers > 1) return []
  const now = answers === 1 ? [driven, ...hosts] : hosts.length === 1 && was.includes(hosts[0]) ? hosts : []
  return [...new Set([...now, ...was])].filter((n) => n && n !== NO_NAME).slice(0, KNOWN_MOST)
}

/**
 * WHETHER AN ACCOUNT'S RECORD SAYS IT MAY HAVE TWO COMPUTERS: its last roll
 * call heard two or more, or it has a pick from before it was ever counted
 * (the bare name 1.87.47 kept, which only Which unit wrote, and Which unit
 * is only offered with two answering). Only then is anything at a join done
 * otherwise than in 1.87.47: the roll call begun before the computer's name
 * is read, and a count at the first answer of a link whose join went
 * unanswered holding the taps. Everything else is one computer's, exactly as
 * 1.87.47 did it: a count that heard one, an account never counted with no
 * pick, a record not read off the disk yet (null), and storage that could not
 * be read at all.
 */
export const mayBeTwo = (record) => Boolean(record && (record.many === true || (record.many === null && record.name)))

/**
 * WHETHER WRITES GO AT ONCE WHILE A COUNT RUNS, until it hears a second
 * computer. At the computer's first answer on a link whose join went
 * unanswered (`late`): every account but one that may have two, as ever. And
 * at a join, since 1 January 2027, an account whose last count heard one
 * computer: held there for the first window, a tap made in the second and a
 * half after every launch, and every return to an app whose link had been
 * cut (Android cuts it six seconds after the app is put away), landed up to
 * that much late, or not at all. Not one that has had two (hadTwo), which may
 * be on again tonight. An account never counted, or whose record has not been
 * read, is held at a join as before.
 */
export const countsFree = (record, late = false) => !hadTwo(record) && (late || record?.many === false)
