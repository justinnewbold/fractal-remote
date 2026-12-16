/**
 * AN AM4'S VOLUME ON THE SCREEN: where the top bar's speaker is drawn for
 * one, what the pop-up's slider and its − and + may send, and its words.
 *
 * An AM4 lists no Output block: its four slots are effects, and the whole
 * preset's volume is a register of its own that no chain read names
 * (lib/am4-level). So the speaker and the pop-up are handed a STAND-IN
 * Output (`AM4_OUTPUT`: the register's number as the block to read and
 * write), made here and used by components/TopBar and components/Volume
 * alone. It never enters the chain: Play, Edit, the chain editor and the
 * report still see an AM4's four slots and nothing else.
 *
 * THE RULES ARE NARROWER THAN THE OTHER UNITS' SLIDER, on purpose, because
 * nothing at that register has been sent to an AM4 before:
 *
 *   - -20 to +20 dB, to a tenth of a dB, and nothing outside it is sent;
 *   - a level the AM4 holds UNDER -20 dB is shown as it is, and only +
 *     moves it (to -20): a drag or a − from there could only raise it to
 *     the floor, which nobody asked for;
 *   - never stepped or dragged from a level that is not known;
 *   - only the setting called exactly "Level", in dB, from -20 to +20,
 *     carrying the preset it was read on. A read with a scene's level and
 *     no Level draws no slider.
 *
 * Pure: the tests run it as it is.
 */
import { am4LevelRowOk, am4Tenth } from './am4-level.js'
import { LEVEL_FLOOR_DB } from './blockLevel.js'
import { volumeOutput } from './sceneLevel.js'

/** The stand-in Output block of an AM4: its output register as the block the pop-up reads and writes. */
export const AM4_OUTPUT = Object.freeze({ slug: 'output', name: 'Output', effectId: 42 })

/**
 * The computer app version an AM4's volume works through: the release whose
 * engine (ForgeFX am4Levels.ts) answers the AM4's levels one setting at a
 * time and writes one as the dB itself. Every computer app before it
 * answers an empty list at that register, and would send another write
 * there, which lib/device never lets through (am4LevelShut).
 */
export const AM4_VOLUME_FROM = '2.7.2'

/**
 * Which way an AM4's volume is reached here, or null where it is not
 * offered: 'wire' over Bluetooth or the unit's USB cable, for an account it
 * is open to (`open`), on an AM4, never the demo, and only where Edit's own
 * door is open over the wire (`editOpen`). 'computer' through a computer or
 * a Raspberry Pi, for the same account, unless its app is KNOWN to be older
 * than AM4_VOLUME_FROM (`older`, lib/versions isOlder of the version it
 * says): one that has not said a version is let try, and the pop-up says
 * so in words where it answers with no level (am4NoneComputer).
 */
export function am4VolumeWay({ slug, open, demo, bluetooth, editOpen, older } = {}) {
  /* An AM4, or a VP4 driven as one: the same Preset Level at register 42. */
  if ((slug !== 'am4' && slug !== 'vp4am4') || open !== true || demo === true) return null
  if (bluetooth === true) return editOpen === true ? 'wire' : null
  /* A connection not said is neither road. */
  if (bluetooth !== false) return null
  return older !== true ? 'computer' : null
}

/**
 * Why an AM4's volume is SHUT where everything else would offer it, so the
 * speaker stays and the pop-up can say it: 'old' through a computer whose
 * app has SAID a version older than AM4_VOLUME_FROM. Null everywhere else:
 * another unit, an account it is not open to, the demo, Bluetooth or a
 * cable, a connection not said, a computer app new enough or one that has
 * not said. It decides nothing about what is read or sent (am4VolumeWay is
 * null there, so nothing is): it is only why.
 *
 * It exists because the speaker used to go with the way. The driven
 * computer's version arrives some seconds after its unit does, so for those
 * seconds the speaker was drawn, and then taken away: a pop-up opened in
 * between was left saying "This unit's output block has no level this app
 * can move. Use the knob on the unit." about an AM4, which has neither
 * (Justin's AM4 through a Raspberry Pi on computer app 2.5.5, 9 December
 * 2026).
 */
export function am4VolumeShut({ slug, open, demo, bluetooth, older } = {}) {
  if ((slug !== 'am4' && slug !== 'vp4am4') || open !== true || demo === true) return null
  return bluetooth === false && older === true ? 'old' : null
}

/** Whether the top bar draws the speaker: there is a level to move (`id`: the number of the Output block, or of an AM4's stand-in), or an AM4's pop-up has a reason to give for having none (`shut`). */
export const speakerHere = (id, shut) => Number.isInteger(id) || shut === 'old'

/** The Output block the speaker and the pop-up move: an AM4's stand-in where its volume is offered (`am4`), else what it always was (lib/sceneLevel volumeOutput). */
export const volumeTarget = (blocks, levels, am4) => (am4 ? AM4_OUTPUT : volumeOutput(blocks, levels))

/** The AM4's Preset Level out of its levels' read: setting 0, called exactly "Level", one of the levels' own rows, with a level in it. Null for anything else: never a scene's level in its place. */
export function am4LevelParam(named) {
  const p = (Array.isArray(named) ? named : []).find((q) => q?.id === 0)
  if (!p || p.name !== 'Level' || !am4LevelRowOk(p)) return null
  return typeof p.value === 'number' && Number.isFinite(p.value) ? p : null
}

const known = (v) => typeof v === 'number' && Number.isFinite(v)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

/** The lowest a level is sent: the floor, whatever the row says its bottom is. */
export const am4Floor = (p) => Math.max(known(p?.min) ? p.min : LEVEL_FLOOR_DB, LEVEL_FLOOR_DB)
/** Whether a level is under the floor: shown, and only + moves it. */
export const am4Under = (p, v) => known(v) && v < am4Floor(p)

/** Where a drag that began at `from` puts the level: a tenth of a dB, floor to top. Null, and nothing is drawn or sent, from a level not known or under the floor. */
export function am4Dragged(p, from, next) {
  if (!p || !known(from) || !known(next) || from < am4Floor(p)) return null
  return am4Tenth(clamp(next, am4Floor(p), p.max))
}

/** Where one press of − (-1) or + (1) lands: the next whole dB on the half-dB grid, floor to top. From under the floor only + moves, to the floor. Null where nothing is sent. */
export function am4Pressed(p, from, direction) {
  if (!p || !known(from) || (direction !== 1 && direction !== -1)) return null
  const floor = am4Floor(p)
  if (from < floor) return direction === 1 ? floor : null
  const step = Math.round((from + direction) / 0.5) * 0.5
  const next = am4Tenth(clamp(step, floor, p.max))
  return next === from ? null : next
}

/** Whether a value may go to the AM4 at all: a tenth of a dB, floor to top. */
export const am4Sends = (p, v) => !!p && known(v) && v >= am4Floor(p) && v <= p.max && am4Tenth(v) === v

/** Why there is no level to move: the preset changed under the read ('moved', the wire's word for it), the AM4 said nothing ('silent', any other failure), it has been given up on for this connection (`gone`, the read's own word: 'gone' or 'refused'), or it answered with no Level this app can read ('none'), or, through a computer, the computer app answered as one from before the AM4's volume (`unmarked`: 'old'). */
export function am4Missed(named, err, gone, unmarked) {
  if (err) return am4Refusal(err) || (err.am4Level === 'moved' ? 'moved' : 'silent')
  if (gone === 'gone' || gone === 'refused') return gone
  if (am4LevelParam(named)) return null
  /* Through a computer (`unmarked`: its answer was not the levels' own, `levels: 'am4'`): a computer app from before AM4_VOLUME_FROM, which holds nothing at that register. */
  return unmarked === true ? 'old' : 'none'
}

/** Whether a levels answer that came through a computer is NOT the new engine's own: no `levels: 'am4'` on it. Over the wire, never. */
export const am4Unmarked = (way, res) => way === 'computer' && res?.levels !== 'am4'

/**
 * Whether a refusal means the level on screen is no longer one to move, and
 * why: 'moved' (the wire's `am4Level: 'unread'`: it was read on another
 * preset, or has not been read), 'gone' or 'refused' (the AM4 is not
 * answering its level on this connection). Null for everything else, a 409
 * too: the scene or preset changed before a write was sent, another scene's
 * level, a capture going. Those are said as any failure is and the level
 * kept; the next read decides.
 */
export function am4Refusal(err) {
  const kind = err?.am4Level
  if (kind === 'unread') return 'moved'
  return kind === 'gone' || kind === 'refused' ? kind : null
}

export const AM4_SILENT = 'The AM4 didn’t say its level, so there is nothing to move here. Nothing was changed. Tap Done, then the speaker, to ask again.'
export const AM4_MOVED = 'The AM4 changed preset while its level was being read. Tap Done, then the speaker, to read it again.'
export const AM4_NONE_WIRE = 'The AM4 answered, but not with a level this app can read, so there is nothing to move here. Nothing was changed. Please send a report from Settings → Troubleshooting → Feedback.'
export const AM4_GONE = 'The AM4 didn’t answer when asked for its level, so there is no volume here on this connection. Nothing was changed. Please send a report from Settings → Troubleshooting → Feedback.'
export const AM4_REFUSED = 'The AM4 refused when asked for its level, so there is no volume here on this connection. Nothing was changed. Please send a report from Settings → Troubleshooting → Feedback.'
export const am4BelowFloor = (label) => `The AM4 has this preset at ${label}, lower than this slider goes. Press + to bring it up to −20 dB.`
/** Through a computer whose app answered with nothing of the AM4's levels: which computer, and the version that has them. */
export const am4NoneComputer = (name, from = AM4_VOLUME_FROM) => `The computer app${name ? ` on ${name}` : ''} didn’t give the AM4’s level. Update the computer app to version ${from} or later, then open this again.`
/**
 * Through a computer whose app has SAID it is older than the AM4's volume
 * (am4VolumeShut): which computer, its version, the version that has it,
 * and where its update is shown. `page` is that Settings page's name on the
 * device in hand ("iPad & computer" on an iPad: lib/device-word pairTitle,
 * handed in so this file stays plain). It says what that page SHOWS, never
 * that it "has how": for a computer that says it is up to date, or says
 * nothing, the page has no steps (an independent read, before it went out).
 */
export const am4OldComputer = (name, version, { from = AM4_VOLUME_FROM, page = 'Phone & computer' } = {}) =>
  `The computer app${name ? ` on ${name}` : ''} is ${version ? `version ${version}` : 'an older version'}. The AM4’s volume needs version ${from} or later. Update the computer app, then open this again. Settings → ${page} shows how its update is going.`
/** What the pop-up says in the slider's place, by why there is none. `computer`: the driven computer's name, for 'old'. */
export const am4MissedWords = (missed, computer) =>
  missed === 'moved' ? AM4_MOVED : missed === 'none' ? AM4_NONE_WIRE : missed === 'gone' ? AM4_GONE : missed === 'refused' ? AM4_REFUSED : missed === 'old' ? am4NoneComputer(computer) : AM4_SILENT
