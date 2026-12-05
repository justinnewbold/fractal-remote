/**
 * AN AM4'S OWN LEVELS: its Preset Level, and each of its four scenes' own
 * level, read and written as AM4-Edit does each.
 *
 * On an AM4 the whole preset's volume is not a block in one of its four
 * slots: it is a register of its own, 42 (0x2A), which no slot holds and no
 * chain read names. Setting 0 there is the Preset Level, and settings 24 to
 * 27 (0x18 to 0x1B) are Scene 1 Level to Scene 4 Level. The numbers are the
 * codec's, from AM4-Edit 2.00 on firmware 2.00 (forgefx-midi at the pin:
 * `preset.level`, `preset.scene_1_level`).
 *
 * READ by AM4-Edit's one-setting question (action 0x0D): one answer of 64
 * bytes, carrying the value's place along its travel and THE AM4'S OWN
 * WORDS for it ("0.0 dB"). The level this app shows is those words, never
 * the place: the Preset Level's travel is not known to be the scene
 * levels', and one point does not prove a range (`AM4_LEVEL_SPANS` is for
 * the log's own number only).
 *
 * WRITTEN as the dB itself (action 1, the codec's buildSetFloatParam),
 * never as a place along the travel (action 2): a place written to a
 * travel that is not the one assumed is another level. There is NO builder
 * for the place write in this file, and none for the short read (0x0E).
 * Held to -20 to +20 dB and to a tenth of a dB.
 *
 * NOTHING AT THIS REGISTER HAS EVER BEEN SENT TO AN AM4 FROM THE APP, so
 * the wire holds every frame of these shapes to the one read or write in
 * hand (`am4LevelShaped`, `am4LevelAllowed`), and nothing here is on the
 * AM4's allow-list.
 *
 * Pure: bytes in, bytes out. Imports nothing but the frames' own file.
 */
import { AM4, FN, MODELS, am4Float, am4Frame, am4ReadFloat, checksumOk, decode14, isFractal, sameBytes, unpackMsb } from './fractal-sysex.mjs'

/** The AM4's output register: no slot holds it. */
export const AM4_LEVEL_BLOCK = 0x2a
/** The Preset Level. */
export const AM4_LEVEL = 0
/** Scene 1 Level to Scene 4 Level. */
export const AM4_SCENE_LEVELS = Object.freeze([0x18, 0x19, 0x1a, 0x1b])
/** Every setting of the register this app reads or writes, the Preset Level first. */
export const AM4_LEVEL_SETTINGS = Object.freeze([AM4_LEVEL, ...AM4_SCENE_LEVELS])
/** The lowest and the highest a level is ever sent. */
export const AM4_LEVEL_FLOOR_DB = -20
export const AM4_LEVEL_TOP_DB = 20
/** Each setting's travel as the codec has it. FOR THE LOG'S OWN NUMBER ONLY: nothing shown or sent is worked out from it. */
export const AM4_LEVEL_SPANS = Object.freeze({ 0: Object.freeze([-80, 20]), 0x18: Object.freeze([-20, 20]), 0x19: Object.freeze([-20, 20]), 0x1a: Object.freeze([-20, 20]), 0x1b: Object.freeze([-20, 20]) })

export const isAm4LevelSetting = (n) => Number.isInteger(n) && AM4_LEVEL_SETTINGS.includes(n)
/** Whether a block id and a setting id (as Edit's routes carry them) are one of the AM4's levels. */
export const isAm4Level = (eid, id) => Number(eid) === AM4_LEVEL_BLOCK && AM4_LEVEL_SETTINGS.includes(Number(id))
/** "Level", "Scene 1 Level" to "Scene 4 Level"; null for anything else. */
export const am4LevelName = (n) => (n === AM4_LEVEL ? 'Level' : AM4_SCENE_LEVELS.includes(n) ? `Scene ${n - AM4_SCENE_LEVELS[0] + 1} Level` : null)
/** The scene a scene level is for, from 0; null for the Preset Level and anything else. */
export const am4SceneOf = (id) => (AM4_SCENE_LEVELS.includes(id) ? id - AM4_SCENE_LEVELS[0] : null)
/** A level to the tenth of a dB (and never -0). */
export const am4Tenth = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 + 0 : v)

/** AM4-Edit's question for one of the five settings; null for any other. */
export function buildAm4LevelRead(setting) {
  if (!isAm4LevelSetting(setting)) return null
  return am4Frame({ pidLow: AM4_LEVEL_BLOCK, pidHigh: setting, action: AM4.READ_LONG })
}

const answerOf = (f, setting, action) => {
  if (!Array.isArray(f) || f.length !== 64 || !isAm4LevelSetting(setting)) return null
  if (!isFractal(f) || f[4] !== MODELS.am4 || f[5] !== FN.PARAM || !checksumOk(f)) return null
  if (decode14(f[6], f[7]) !== AM4_LEVEL_BLOCK || decode14(f[8], f[9]) !== setting || decode14(f[10], f[11]) !== action) return null
  const raw = unpackMsb(f.slice(16, f.length - 2), 40)
  let text = ''
  for (let i = 8; i < 40 && raw[i]; i++) text += raw[i] >= 0x20 && raw[i] < 0x7f ? String.fromCharCode(raw[i]) : '?'
  return { wire: raw[0] | (raw[1] << 8), text: text.trim() }
}

/** The AM4's answer to buildAm4LevelRead: `{ wire, text }` (its place, 0 to 65534, and the AM4's own words). Null for anything else. */
export const readAm4Level = (f, setting) => answerOf(f, setting, AM4.READ_LONG)
/** The AM4's answer to a level WRITE: the same 64 bytes under the write's action. Null for anything else, the write's own 23 bytes come back among them. */
export const readAm4LevelSet = (f, setting) => answerOf(f, setting, AM4.SET)

/** The level in the AM4's words, as a number of dB; null for words that are not that ("MUTE", "-INF dB", a bare number). */
export function am4LevelDb(text) {
  const m = /^\s*([+-]?\d+(?:\.\d+)?)\s*dB\s*$/i.exec(String(text ?? ''))
  if (!m) return null
  const n = Number(m[1])
  return Number.isFinite(n) ? n : null
}

/** What the place would be in dB along the codec's travel, to one decimal. For the log only. */
export function am4LevelGuess(setting, wire) {
  const span = AM4_LEVEL_SPANS[setting]
  if (!span || typeof wire !== 'number' || !Number.isFinite(wire)) return null
  return am4Tenth(span[0] + (wire / 65534) * (span[1] - span[0]))
}

/** THE ONE dB-TO-PLACE RULE (what Edit's write route carries): along -20 to +20, never a row's own range. Null for anything outside it. */
export function am4LevelPlace(db) {
  if (typeof db !== 'number' || !Number.isFinite(db) || db < AM4_LEVEL_FLOOR_DB || db > AM4_LEVEL_TOP_DB) return null
  return (am4Tenth(db) - AM4_LEVEL_FLOOR_DB) / (AM4_LEVEL_TOP_DB - AM4_LEVEL_FLOOR_DB)
}

/** And back: the dB a place is, to a tenth. Null for anything that is not a number from 0 to 1. */
export function am4LevelFromPlace(place) {
  if (typeof place !== 'number' || !Number.isFinite(place) || place < 0 || place > 1) return null
  return am4Tenth(AM4_LEVEL_FLOOR_DB + place * (AM4_LEVEL_TOP_DB - AM4_LEVEL_FLOOR_DB))
}

/** Whether a row is one of this file's: in dB, -20 to +20, and carrying the preset it was read on (`at`). */
export const am4LevelRowOk = (p) => !!p && p.unit === 'dB' && p.min === AM4_LEVEL_FLOOR_DB && p.max === AM4_LEVEL_TOP_DB && Number.isInteger(p.at)

/** One level written, as the dB itself. Null unless it is one of the five, a tenth of a dB, and -20 to +20. */
export function buildAm4LevelWrite(setting, db) {
  if (!isAm4LevelSetting(setting)) return null
  if (typeof db !== 'number' || !Number.isFinite(db) || am4Tenth(db) !== db || db < AM4_LEVEL_FLOOR_DB || db > AM4_LEVEL_TOP_DB) return null
  return am4Frame({ pidLow: AM4_LEVEL_BLOCK, pidHigh: setting, action: AM4.SET, hdr4: 4, payload: am4Float(db) })
}

/** THE ONE WAY OUT. Whether these bytes are ANY message for the AM4's output register, whatever setting, action or length. */
export function am4LevelShaped(bytes) {
  if (!Array.isArray(bytes) || bytes.length < 8 || bytes[0] !== 0xf0 || bytes[4] !== MODELS.am4 || bytes[5] !== FN.PARAM) return false
  return decode14(bytes[6], bytes[7]) === AM4_LEVEL_BLOCK
}

/** Whether a frame of that shape may go: only as, byte for byte, the one in hand, AND only if it is one this file builds. */
export function am4LevelAllowed(bytes, hand) {
  if (!Array.isArray(hand) || !Array.isArray(bytes) || !sameBytes(bytes, hand)) return false
  const setting = decode14(bytes[8], bytes[9])
  if (bytes.length === 18) return sameBytes(bytes, buildAm4LevelRead(setting))
  if (bytes.length === 23) return sameBytes(bytes, buildAm4LevelWrite(setting, am4Tenth(am4ReadFloat(bytes.slice(16, 21)))))
  return false
}

/*
 * THE TWO REFUSALS OF A LEVEL WRITE, in the words both roads say them: the
 * wire's own (bleWire am4LevelWrite) and, through a computer, lib/device for
 * the engine's `moved` and `scene` (ForgeFX am4Levels.ts).
 */
export const AM4_LEVEL_UNREAD = 'The AM4’s level hasn’t been read on the preset it is on now. Nothing was changed. Tap Done, then the speaker, to read it again.'
export const AM4_LEVEL_OTHER_SCENE = 'The AM4 is on another scene now, so that scene’s level wasn’t sent.'
/* And a third, through a computer only: the AM4 did not say which preset it is on when asked before the write (the engine's `silent`). Not another preset: the level read stands. */
export const AM4_LEVEL_SILENT = 'The AM4 didn’t answer, so the level wasn’t sent. Try again in a moment.'

/** A row of the levels' answer: the level in dB, where it sits along -20 to +20, and the preset it was read on. */
export const am4LevelRow = (setting, db, at) => ({
  id: setting,
  name: am4LevelName(setting),
  value: db,
  norm: Math.max(0, Math.min(1, (db - AM4_LEVEL_FLOOR_DB) / (AM4_LEVEL_TOP_DB - AM4_LEVEL_FLOOR_DB))),
  unit: 'dB',
  min: AM4_LEVEL_FLOOR_DB,
  max: AM4_LEVEL_TOP_DB,
  at
})
