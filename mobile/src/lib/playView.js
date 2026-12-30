/*
 * PLAY'S VIEW: which of the presets, the scenes and the pedals Play shows.
 *
 * "I would like to make more options for people to be able to adjust their
 * views of the screens. Right now it's mostly based around scenes they
 * should be able to adjust the views of their presets as well" (Justin, 23
 * November 2026). He was shown five pictures and said "I like that", with
 * the way in "a little round icon in between the volume and the settings".
 *
 * So Play can draw PRESET TILES, one tap to load, as a scene tile is one tap:
 *
 *   rig      scenes and pedals, Play as it always was
 *   top      a block of preset tiles over the scenes and the pedals
 *   both     presets and scenes, no pedals       (a phone held upright only)
 *   presets  presets only, as big as the screen  (a phone held upright only)
 *
 * EACH WAY OF HOLDING THE DEVICE KEEPS ITS OWN (`postureOf`): a phone, or a
 * fold or Duo closed; a big screen wider than tall; a big screen taller than
 * wide. From Play's own shape (lib/playShape `wide`) and its own width and
 * height, never the kind of device.
 *
 * WHICH PRESETS (`tilesFor`): the ones around the preset the unit is on, the
 * setlist that is on, the starred ones, or the ones wearing the same colour
 * tag. Always as PAGES of `count`, so the tiles stand still while a player
 * taps within a page, and turn only when the preset moves to the next page.
 *
 * Every account's (lib/features PLAY_VIEWS_FOR_EVERYONE, lib/usePlayViews); his alone at first.
 * This file imports nothing, so a test runs it whole.
 */
export const VIEWS = Object.freeze(['rig', 'top', 'both', 'presets', 'scenes', 'stomps', 'setlist', 'switches'])
export const POSTURES = Object.freeze(['phone', 'wide', 'tall'])
export const SOURCES = Object.freeze(['around', 'setlist', 'starred', 'colour'])
export const COUNTS = Object.freeze([4, 8, 12, 16])

export const VIEW_WORDS = Object.freeze({ rig: 'Scenes & pedals', top: 'Presets on top', both: 'Presets & scenes', presets: 'Presets only', scenes: 'Scenes only', stomps: 'Stomps only', setlist: 'Setlist', switches: 'Footswitch mirror' })
export const SOURCE_WORDS = Object.freeze({ around: 'Around this one', setlist: 'Setlist', starred: 'Starred', colour: 'By color' })
/** Beside PRESETS on Play: what the tiles are showing. */
export const SOURCE_SAID = Object.freeze({ around: 'Around this one', setlist: 'Setlist', starred: 'Starred', colour: 'Same color' })
/*
 * WHERE IT IS PICKED: Settings → Appearance → Layout, since 29 December 2026
 * ("Let's move the layout button to the settings, menu under appearance and
 * take it off of the Play screen header", Justin). Until then a round button
 * on Play's top bar opened the same pictures in a sheet.
 */
export const LAYOUT_TITLE = 'Layout'
export const LAYOUT_NOTE = (device) => `Pick what Play shows. This ${device} remembers it for the way you’re holding it.`
export const TILES_SHOW = 'Preset tiles show'
export const HOW_MANY = 'How many'
/** Under the choices, when the one picked has nothing to show and the tiles fall back to the presets around this one. */
export const SOURCE_EMPTY = Object.freeze({
  setlist: 'No setlist is on, so the tiles show the presets around this one.',
  starred: 'No presets are starred yet, so the tiles show the presets around this one.',
  colour: 'No presets have a color tag yet, so the tiles show the presets around this one.'
})

/** Which way the device is held, from Play's own shape and size. */
export const postureOf = ({ wide = false, across = 0, tall = 0 } = {}) => (!wide ? 'phone' : !(tall > 0) || across >= tall ? 'wide' : 'tall')

/*
 * PLAY'S VIEWS ON A BIG SCREEN (an iPad, an Android fold opened, the iPhone
 * Duo opened). "More of Play's views for the Duo, the Fold and iPads"
 * (Justin, 11 December 2026), from the two pictures he said yes to on 24
 * November: a preset list down the side of an opened fold, and presets,
 * scenes and pedals as three columns on an iPad on its side.
 *
 *   beside   a column of preset tiles, then the scenes (no pedals)
 *   list     a scrolling list of presets down the side, then scenes and pedals
 *   three    preset tiles, scenes and pedals as three equal columns
 *   presets  the block of preset tiles alone, filling the page
 *
 * Which a big screen is offered goes by the room Play has across (`row`:
 * its page less a fold's padding) and whether a fold runs down its middle
 * (`fold`, lib/foldSeam), never by the kind of device (`viewsFor`). The view
 * KEPT is only ever written by a tap on the Layout page; where Play cannot
 * draw it this moment (a tool beside Play, a block's knobs open, too narrow)
 * it draws another and says why (`bigDrawn`), and the pick comes back with
 * the room.
 */
export const BIG_VIEWS = Object.freeze(['rig', 'top', 'beside', 'list', 'three', 'presets', 'scenes', 'stomps', 'setlist', 'switches'])
export const BIG_VIEW_WORDS = Object.freeze({ beside: 'Presets beside scenes', list: 'Preset list at the side', three: 'All three' })
/** The least row for a column of presets beside the rest: the list's least, the gap, and the rest's least, rounded up. */
export const SIDE_ROW_LEAST = 600
/** The least row for three columns: two tiles across each. */
export const THREE_ROW_LEAST = 960
/** Held upright, a big screen narrower than this (the Duo and a Pixel Fold opened upright, about 640) has its crease across Play, so it keeps rig and top. */
export const TALL_LEAST = 700
/** The gap between the column and the rest (the theme's space.xl), and on a fold the crease itself. */
export const COLUMN_GAP = 24
export const LIST_LEAST = 180
/** Where the list's line sits until dragged, and where two taps put it back. */
export const LIST_START = 220
export const LIST_MOST = 360
/** The least the scenes and pedals beside the list keep (lib/twoSides SIDE_LEAST, written again so this file imports nothing; a test holds them equal). */
export const REST_LEAST = 360
/** One row of the list, fixed, so a row's place is its index times this. */
export const LIST_ROW = 48
/** Rows drawn past each end of what shows. */
export const LIST_SPARE = 12
/** The drawn rows move in steps of this many, so the list redraws every few rows of a scroll, not every frame. */
export const LIST_STEP = 6
/** After a finger on the list, it is not scrolled to the preset playing for this long. */
export const LIST_QUIET_MS = 2500
/** A tap this soon after the list moved is a finger stopping a scroll, never a load. */
export const LIST_SETTLE_MS = 200
export const COLUMN_TILE_MOST = 160
export const listKey = (posture) => `fractal.play.list.${posture === 'tall' ? 'tall' : 'wide'}`
export const LIST_SHOWS = 'The list shows'
/** Under the pictures, where Play draws another view than the one picked. */
export const HELD_WORDS = Object.freeze({
  side: (drawn) => `With something open beside Play, Play shows ${drawn}. Your pick comes back when Play has the screen again.`,
  room: (drawn) => `Play can’t show that here, so it shows ${drawn}. Your pick comes back when it can.`
})

const bigRoom = (room) => Boolean(room) && Number(room.row) > 0 && room.low !== true

/**
 * The views a posture is offered: every one on a phone; on a big screen Play
 * as it was and presets on top, and, where `room` says there is room for
 * them, the big screen's own (Play's room across, `row`; a fold down its
 * middle, `fold`; a phone on its side, `low`).
 */
export function viewsFor(posture, room) {
  if (posture === 'phone') return VIEWS
  /* Scenes only and Stomps only (14 December 2026) are offered wherever Play is: they take parts away, they need no room. */
  if (!bigRoom(room)) return Object.freeze(['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'])
  const row = Number(room.row)
  if (posture === 'tall' && row < TALL_LEAST) return Object.freeze(['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches'])
  const fold = room.fold === true
  const out = ['rig', 'top', 'scenes', 'stomps', 'setlist', 'switches']
  if (row >= SIDE_ROW_LEAST) out.push('beside', 'list')
  if (posture === 'wide' && row >= THREE_ROW_LEAST && !fold) out.push('three')
  if (!fold) out.push('presets')
  return Object.freeze(out)
}

export const viewKey = (posture) => `fractal.play.view.${POSTURES.includes(posture) ? posture : 'phone'}`
export const SOURCE_KEY = 'fractal.play.presetTiles.show'
export const COUNT_KEY = 'fractal.play.presetTiles.count'

/*
 * WHERE THE PRESET TILES GO, where they share Play with something: over the
 * scenes and pedals (as they always were), or under them, right above
 * Previous, Tuner, Edit, Tap and Next. "Can we make an option to where a
 * user can select to have the presets towards the bottom of the screen right
 * above the controls instead of at the top of the screen" (Justin, 10
 * December 2026). One choice for the device, whichever way it is held.
 */
export const PLACES = Object.freeze(['top', 'bottom'])
export const PLACE_KEY = 'fractal.play.presetTiles.place'
export const PLACE_WORDS = Object.freeze({ top: 'At the top', bottom: 'Above the buttons' })
export const PRESETS_GO = 'Preset tiles go'

const read = (storage, key) => {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null
  }
}
const write = (storage, key, value) => {
  try {
    storage?.setItem(key, String(value))
    return true
  } catch {
    return false
  }
}

/**
 * The view kept for a posture: 'rig' until one is chosen, and for anything
 * kept that the posture is not offered. Asked with `room` on a big screen,
 * anything a big screen could be offered is kept, whatever this moment's
 * room, so a pick survives a narrow moment (`bigDrawn` draws what fits).
 */
export function loadView(storage, posture, room) {
  const kept = read(storage, viewKey(posture))
  if (room && posture !== 'phone') return BIG_VIEWS.includes(kept) ? kept : 'rig'
  return viewsFor(posture).includes(kept) ? kept : 'rig'
}
export const saveView = (view, posture, storage, room) => (viewsFor(posture, room).includes(view) ? write(storage, viewKey(posture), view) : false)

export function loadSource(storage) {
  const kept = read(storage, SOURCE_KEY)
  return SOURCES.includes(kept) ? kept : 'around'
}
export const saveSource = (source, storage) => (SOURCES.includes(source) ? write(storage, SOURCE_KEY, source) : false)

export function loadPlace(storage) {
  const kept = read(storage, PLACE_KEY)
  return PLACES.includes(kept) ? kept : 'top'
}
export const savePlace = (place, storage) => (PLACES.includes(place) ? write(storage, PLACE_KEY, place) : false)

export function loadCount(storage) {
  const kept = Number(read(storage, COUNT_KEY))
  return COUNTS.includes(kept) ? kept : 8
}
export const saveCount = (count, storage) => (COUNTS.includes(Number(count)) ? write(storage, COUNT_KEY, Number(count)) : false)

/**
 * The view Play draws: the one kept, except where Play has no room to be
 * anything but itself (`plain` false: in a half beside a tool, on a phone
 * held on its side, with a block's knobs open in the scenes' place), where
 * the two that hide something are drawn as presets on top, and a Play too
 * short for a block of presets stays as it was.
 */
export function viewDrawn(kept, { plain = true, short = false } = {}) {
  const view = VIEWS.includes(kept) ? kept : 'rig'
  if (view === 'rig' || short) return 'rig'
  /* Scenes only and Stomps only fall back to Play as it was, never to preset tiles, where Play has no room to be anything else. */
  if (view === 'scenes' || view === 'stomps' || view === 'setlist' || view === 'switches') return plain ? view : 'rig'
  return plain ? view : 'top'
}

/**
 * The view Play draws on a big screen, and why it is not the one kept
 * (`why`: null where it is; 'side' with a tool beside Play; 'knobs' with a
 * block's knobs open; 'room' where the window has no room for it). The two
 * that keep the pedals (list, three) stay while knobs are open, so nothing
 * moves under a thumb still on a pedal.
 */
export function bigDrawn(kept, { posture = 'wide', room = null, inSide = false, low = false, knobs = false, cramped = false } = {}) {
  const view = BIG_VIEWS.includes(kept) ? kept : 'rig'
  if (view === 'rig' || low) return { view: 'rig', why: null }
  if (view === 'top') return { view: 'top', why: null }
  if (view === 'scenes' || view === 'stomps' || view === 'setlist' || view === 'switches') return inSide ? { view: 'rig', why: 'side' } : { view, why: null }
  if (inSide) return { view: 'top', why: 'side' }
  if (knobs && (view === 'beside' || view === 'presets')) return { view: 'top', why: 'knobs' }
  const offered = viewsFor(posture, room)
  /* The list on a fold takes a whole half; where the scenes and pedals then cannot fit the other half without scrolling (`cramped`, lib/playView listCramps, seen on this preset's counts), presets go on top instead. */
  if (view === 'list' && cramped === true && room?.fold === true && offered.includes('list')) return { view: 'top', why: 'room' }
  if (offered.includes(view)) return { view, why: null }
  if (view === 'three' && offered.includes('list')) return { view: 'list', why: 'room' }
  return { view: 'top', why: 'room' }
}

/** What runs down the side of Play in a view: the preset list, a column of preset tiles, or nothing. */
export const presetColumn = (view) => (view === 'list' ? 'list' : view === 'beside' || view === 'three' ? 'tiles' : null)

/**
 * How wide that column is, in whole points (0: none). All three: a third of
 * the row less its two gaps. Beside, and the list on a fold: half the row
 * less the gap, so on a fold the gap is the crease. The list elsewhere:
 * where it was left (`kept`), held between its least and its most and never
 * leaving the rest under REST_LEAST.
 */
export function columnWidth({ view, row = 0, fold = false, kept = null } = {}) {
  const r = Math.max(0, Number(row) || 0)
  if (!(r > 0)) return 0
  if (view === 'three') return Math.max(0, Math.floor((r - 2 * COLUMN_GAP) / 3))
  if (view === 'beside' || (view === 'list' && fold === true)) return Math.max(0, Math.floor((r - COLUMN_GAP) / 2))
  if (view !== 'list') return 0
  const most = Math.min(LIST_MOST, r - COLUMN_GAP - REST_LEAST)
  if (most < LIST_LEAST) return 0
  const want = Number.isFinite(Number(kept)) && kept !== null ? Number(kept) : LIST_START
  return Math.floor(Math.max(LIST_LEAST, Math.min(most, want)))
}
/** Whether the rest beside the column is two equal halves side by side (All three's columns). */
export const columnEven = (view) => view === 'three'
/** Whether the list's line can be dragged: never on a fold, where the crease is the line. */
export const listResizes = ({ view, fold = false } = {}) => view === 'list' && fold !== true
/** The list's width after a drag of `dx` from `line`, held as columnWidth holds it; null on a fold. */
export const listLineEnds = ({ line = 0, dx = 0, row = 0, fold = false } = {}) =>
  fold === true ? null : columnWidth({ view: 'list', row, kept: (Number(line) || 0) + (Number(dx) || 0) }) || null

/*
 * THE LIST ON A FOLD, CRAMPED. On a fold the list is half the row, so the
 * scenes and pedals have the other half only; on the Duo opened (751 across,
 * 310 tall) an FM3's 8 scenes and 12 pedals then scroll, where Scenes and
 * pedals fits them whole. A rest whose plan scrolls there is cramped, and
 * Play draws presets on top for that preset (bigDrawn `cramped`). It is seen
 * on the drawn plan, so Stage keeps it for the counts and the row it was
 * seen on (`crampKey`); new counts try the list again.
 */
export const listCramps = ({ view, fold = false, sideWide = 0, plan = null } = {}) =>
  view === 'list' && fold === true && sideWide > 0 && Boolean(plan) && plan.scrolls === true
export const crampKey = ({ posture = '', row = 0, scenes = 0, pedals = 0 } = {}) => `${posture}|${Math.round(Number(row) || 0)}|${Number(scenes) || 0}|${Number(pedals) || 0}`

/*
 * The line's hold and its guide. The hold is a thumb's 44 across, centred
 * on the gap (the gap alone is 24, under a thumb), as the two sides'
 * handle's is; and the guide stops where the list will land, never past
 * the list's least or most.
 */
export const LINE_HIT = 44
export const lineHitLeft = (line = 0) => (Number(line) || 0) + COLUMN_GAP / 2 - LINE_HIT / 2
export function listGuideDx({ line = 0, dx = 0, row = 0, fold = false } = {}) {
  const at = Number(line) || 0
  const end = listLineEnds({ line: at, dx, row, fold })
  return (end ?? at) - at
}

export function loadListWidth(storage, posture) {
  const raw = read(storage, listKey(posture))
  if (raw === null || raw === '') return null
  const n = Number(raw)
  return Number.isInteger(n) && n >= 120 && n <= 600 ? n : null
}
/** Keeps where the list's line was left; null puts it back (LIST_START). */
export function saveListWidth(width, posture, storage) {
  if (width === null) return write(storage, listKey(posture), '')
  const n = Number(width)
  return Number.isInteger(n) && n >= 120 && n <= 600 ? write(storage, listKey(posture), n) : false
}

/** Preset tiles in a column `width` across and `room` down: how many across, how tall, and whether they scroll there. */
export function columnTiles({ width = 0, count = 0, room = 0, gap = 8 } = {}) {
  const w = Math.max(0, Number(width) || 0)
  const n = Math.max(0, Math.floor(Number(count) || 0))
  const cols = Math.max(1, Math.min(4, Math.max(1, n), Math.floor((w + gap) / 148)))
  const rows = Math.max(1, Math.ceil(n / cols))
  const wide = Math.floor((w - gap * (cols - 1)) / cols)
  const fits = Math.floor((Math.max(0, Number(room) || 0) - gap * (rows - 1)) / rows) - 1
  const tall = Math.max(TILE_LEAST, Math.min(Math.min(COLUMN_TILE_MOST, Math.max(TILE_LEAST, wide)), fits))
  return { cols, tall, scrolls: rows * TILE_LEAST + gap * (rows - 1) > room }
}

/** The list's presets: tilesFor's sources, whole (never paged); an empty source falls back to every slot. */
export function listFor({ source = 'around', current = null, slots = 0, order = null, starred = null, sameColour = null } = {}) {
  const total = Math.max(0, Math.floor(slots) || 0)
  const from = source === 'setlist' ? cleanList(order, total) : source === 'starred' ? cleanList(starred, total).sort((a, b) => a - b) : source === 'colour' ? cleanList(sameColour, total).sort((a, b) => a - b) : []
  if (source !== 'around' && from.length) return { numbers: from, source, fell: false }
  if (!total) return { numbers: [], source: 'around', fell: source !== 'around' }
  const numbers = []
  for (let n = 0; n < total; n++) numbers.push(n)
  return { numbers, source: 'around', fell: source !== 'around' }
}

/** Which rows of the list are drawn: what shows, LIST_SPARE past each end, in steps of LIST_STEP, within the list. */
export function listWindow({ y = 0, height = 0, rows = 0 } = {}) {
  const n = Math.max(0, Math.floor(rows) || 0)
  const first = Math.floor(Math.max(0, Number(y) || 0) / LIST_ROW)
  const last = Math.ceil((Math.max(0, Number(y) || 0) + Math.max(0, Number(height) || 0)) / LIST_ROW)
  const from = Math.max(0, Math.floor((first - LIST_SPARE) / LIST_STEP) * LIST_STEP)
  const to = Math.min(n, Math.ceil((last + LIST_SPARE) / LIST_STEP) * LIST_STEP)
  return { from: Math.min(from, n), to }
}
/** Whether row `index` shows whole. */
export const listInView = ({ index = -1, y = 0, height = 0 } = {}) => index >= 0 && index * LIST_ROW >= y && (index + 1) * LIST_ROW <= y + height
/** The scroll that puts row `index` in the middle, held within the list. */
export const listCentre = ({ index = 0, height = 0, rows = 0 } = {}) =>
  Math.max(0, Math.min(Math.max(0, rows * LIST_ROW - height), Math.round(index * LIST_ROW + LIST_ROW / 2 - height / 2)))
/** Whether the list may scroll itself to the preset playing: not while it moves, nor for LIST_QUIET_MS after a finger was on it. */
export const listFollows = ({ now = 0, touchedAt = 0, moving = false } = {}) => !moving && now - touchedAt >= LIST_QUIET_MS
/** Whether a tap on a row loads it: not while the list moves, nor a moment after (a finger stopping a scroll). */
export const listTapLoads = ({ now = 0, scrolledAt = 0, moving = false } = {}) => !moving && now - scrolledAt >= LIST_SETTLE_MS
/** Whether How many means anything: the list shows the whole of its source. */
export const countMatters = (view) => view !== 'list'
/** The heading over the sources on the Layout page. */
export const showsWord = (view) => (view === 'list' ? LIST_SHOWS : TILES_SHOW)

/**
 * What a view's picture on the Layout page draws: parts one over the other
 * (`across` false), each [part, flex], as the phone's pictures always were;
 * or side by side (`across` true), where a part that is itself a list of
 * parts is a column of them.
 */
export function pictureOf(view, place) {
  if (view === 'switches') return { across: false, parts: [['switches', 1]] }
  if (view === 'beside') return { across: true, parts: [['presets', 1], ['scenes', 1]] }
  if (view === 'list') return { across: true, parts: [['presets', 1], [[['scenes', 3], ['pedals', 2]], 2]] }
  if (view === 'three') return { across: true, parts: [['presets', 1], ['scenes', 1], ['pedals', 1]] }
  const parts = [showsPresets(view) ? ['presets', view === 'top' ? 1 : view === 'both' ? 2 : 3] : null, showsScenes(view) ? ['scenes', view === 'both' ? 2 : 3] : null, showsPedals(view) ? ['pedals', 2] : null].filter(Boolean)
  if (presetsLow(view, place)) parts.push(parts.shift())
  return { across: false, parts }
}

/** Whether the view has a place to choose: the tiles share Play with the scenes, or with the scenes and pedals. Alone, they are the whole page. */
export const placeMatters = (view) => view === 'top' || view === 'both'
/** Whether the preset tiles are drawn under the scenes and pedals, right above Play's buttons. */
export const presetsLow = (view, place) => place === 'bottom' && placeMatters(view)
/** What a view is called on the Layout page, for where the tiles go. */
export const viewWord = (view, place) =>
  presetsLow(view, place) ? (view === 'top' ? 'Presets at the bottom' : 'Scenes & presets') : (VIEW_WORDS[view] ?? BIG_VIEW_WORDS[view] ?? VIEW_WORDS.rig)
/**
 * What the layouts that end at the bottom of Play's page (the lined-up and
 * the filled ones) must leave under the scenes and pedals for the tiles:
 * the block as measured, and the page's gap over it. Nought on top, where
 * the tiles are above where those layouts start.
 */
export const roomUnder = ({ low = false, shown = false, block = 0, gap = 0 } = {}) => (low && shown && block > 0 ? block + gap : 0)

export const showsScenes = (view) => view !== 'presets' && view !== 'stomps' && view !== 'switches'
export const showsPedals = (view) => view === 'rig' || view === 'top' || view === 'list' || view === 'three' || view === 'stomps'
export const showsPresets = (view) => view !== 'rig' && view !== 'scenes' && view !== 'stomps' && view !== 'setlist' && view !== 'switches'
/* The footswitch mirror (lib/footswitchMirror): round switches in the unit's own rows, in the scenes' and pedals' place. */
export const showsSwitches = (view) => view === 'switches'
/*
 * THE SETLIST VIEW (14 December 2026, the fourth of the six he kept): the
 * song's name big, the next one named under it as a button, and the scenes,
 * with no pedals. For gigs. Screens/Stage draws the name and the next line.
 */
export const songBig = (view) => view === 'setlist'

/** The page of `count` that holds `current` in a list of preset numbers; the first page when it is not in it. */
export function pageOf(list, current, count) {
  const size = Math.max(1, Math.floor(count) || 1)
  const at = list.indexOf(current)
  const page = at < 0 ? 0 : Math.floor(at / size)
  return list.slice(page * size, page * size + size)
}

/* Real slots, once each, in the order given. */
function cleanList(list, total) {
  return Array.isArray(list) ? [...new Set(list.filter((n) => Number.isInteger(n) && n >= 0 && (!total || n < total)))] : []
}

/**
 * The preset numbers the tiles show, and which source they came from:
 * `source` where it has any, else the presets around the one the unit is on
 * (`fell` says so). `order` is the setlist that is on (lib/setlists
 * orderFor), `starred` the starred presets, `sameColour` the presets wearing
 * the tag the current one wears (every tagged preset where it wears none).
 */
export function tilesFor({ source = 'around', count = 8, current = null, slots = 0, order = null, starred = null, sameColour = null } = {}) {
  const size = COUNTS.includes(Number(count)) ? Number(count) : 8
  const total = Math.max(0, Math.floor(slots) || 0)
  const from = source === 'setlist' ? cleanList(order, total) : source === 'starred' ? cleanList(starred, total).sort((a, b) => a - b) : source === 'colour' ? cleanList(sameColour, total).sort((a, b) => a - b) : []
  if (source !== 'around' && from.length) return { numbers: pageOf(from, current, size), source, fell: false }
  if (!total) return { numbers: [], source: 'around', fell: source !== 'around' }
  const here = Number.isInteger(current) && current >= 0 && current < total ? current : 0
  const start = Math.floor(here / size) * size
  const numbers = []
  for (let n = start; n < Math.min(total, start + size); n++) numbers.push(n)
  return { numbers, source: 'around', fell: source !== 'around' }
}

/** How many preset tiles to a row: two where they share the screen with nothing or with the scenes; four on a phone's top block; up to eight on a big screen. */
export function presetCols(view, { posture = 'phone', count = 8 } = {}) {
  if (view === 'presets' && posture !== 'phone') return Math.min(Math.max(1, count), posture === 'wide' ? 4 : 3)
  if (view === 'both' || view === 'presets') return 2
  if (posture === 'phone') return 4
  return Math.min(Math.max(1, count), posture === 'wide' ? 8 : 6)
}

export const TOP_TILE = 52
export const TILE_LEAST = 44

/**
 * How tall a preset tile is. On top: TOP_TILE, a fixed block the scenes and
 * pedals fit under. Sharing the screen with the scenes (`both`): their share
 * of `room` by rows, no taller than `most`. Alone (`presets`): all of `room`.
 * `room` is what Play has for tiles (its height less everything that is not
 * a tile); with none measured yet, or Fit off, `plainTall` (the size step's
 * own tile).
 */
export function presetTall({ view, room = 0, presetRows = 0, sceneRows = 0, gap = 0, plainTall = TOP_TILE, most = 96, fit = true } = {}) {
  if (view === 'top' || view === 'rig') return TOP_TILE
  if (!fit || !(room > 0) || presetRows < 1) return Math.max(TILE_LEAST, plainTall)
  if (view === 'presets') return Math.max(TILE_LEAST, Math.min(200, Math.floor((room - gap * (presetRows - 1)) / presetRows) - 1))
  const rows = presetRows + Math.max(0, sceneRows)
  const share = (room * presetRows) / rows
  return Math.max(TILE_LEAST, Math.min(most, Math.floor((share - gap * (presetRows - 1)) / presetRows) - 1))
}
