/*
 * THE iPHONE DUO'S OWN EXTRAS, AND THE SWITCH THAT TURNS THEM OFF.
 *
 * "What other features can we add to the iPhone duo?? ... I don't want it
 * to mess up other tablets or anything either, or other fold devices, just
 * what we can do with the iPhone duo specifically" and, of doing them on
 * his account first, "can I have a way to turn it on and off so that I can
 * compare the two?" (Justin, 30 November 2026).
 *
 * WHICH DEVICE. An iPhone whose screen keeps one side clear and not the
 * other by STRIP_LEAST or more (lib/foldSeam: the Duo's strip is 84
 * points), on a window that shows two sides. No other iPhone, no iPad and
 * no Android device answers so. Closed, a Duo is a phone and nothing here
 * applies.
 *
 * THE SWITCH is kept on the device (DUO_EXTRAS_KEY), on unless it has been
 * switched off, and is drawn in Settings → Play screen for his account
 * only, until he says to open it.
 *
 * THE FIRST EXTRA: opened, the second half fills itself with the tool last
 * beside Play on the Duo (never the tuner, which is switched on at the
 * unit, and never a held block's knobs). A tool closed with Done while the
 * Duo is open is forgotten, so Play alone stays Play alone.
 *
 * Nothing here imports anything, so the tests run it as it is.
 */
/** lib/foldSeam's own number, written out so this file imports nothing (a test holds the two equal). */
export const STRIP_LEAST = 40

export const DUO_EXTRAS_KEY = 'fractal.duo.extras'
export const DUO_TOOL_KEY = 'fractal.duo.tool'
export const DUO_EXTRAS_LABEL = 'iPhone Duo extras'
export const DUO_EXTRAS_SUB = 'Opened up, the second half fills itself with what you last had beside Play. Switch it off to compare.'

/** The tools that come back by themselves. */
export const DUO_KEEPS = ['edit', 'setlists', 'presets', 'notes', 'tiles', 'gig']

const num = (n) => Math.max(0, Number(n) || 0)

export function loadDuoExtras(storage) {
  try {
    return storage?.getItem(DUO_EXTRAS_KEY) !== '0'
  } catch {
    return true
  }
}

export function saveDuoExtras(on, storage) {
  try {
    storage?.setItem(DUO_EXTRAS_KEY, on ? '1' : '0')
    return true
  } catch {
    return false
  }
}

export function loadDuoTool(storage) {
  try {
    const raw = storage?.getItem(DUO_TOOL_KEY)
    return DUO_KEEPS.includes(raw) ? raw : null
  } catch {
    return null
  }
}

export function saveDuoTool(tool, storage) {
  try {
    storage?.setItem(DUO_TOOL_KEY, DUO_KEEPS.includes(tool) ? tool : '')
    return true
  } catch {
    return false
  }
}

/** Whether this is the Duo opened up: `big` is the window showing two sides, `left` and `right` the frame's clear sides. */
export function duoOpened({ os = '', big = false, left = 0, right = 0 } = {}) {
  return os === 'ios' && big === true && Math.abs(num(left) - num(right)) >= STRIP_LEAST
}

/**
 * The tool to open beside Play as the Duo opens, or null. `opened` is the
 * Duo having just opened (not open already), `screen` what is showing,
 * `kept` the tool last beside Play there, `offered` the tools on offer now.
 */
export function duoOpensWith({ allowed = false, on = false, opened = false, screen = null, kept = null, offered = [] } = {}) {
  if (!allowed || !on || !opened || screen !== 'stage') return null
  if (!DUO_KEEPS.includes(kept)) return null
  return Array.isArray(offered) && offered.includes(kept) ? kept : null
}

/** What to keep when the tool beside Play changes on the Duo opened: a tool's name, '' to forget (closed with Done), or undefined to leave what is kept. */
export function duoKeeps({ was = null, now = null } = {}) {
  if (DUO_KEEPS.includes(now)) return now
  if (now === null && DUO_KEEPS.includes(was)) return ''
  return undefined
}

/*
 * EACH EXTRA HAS ITS OWN SWITCH ("I want all of them built ... turn them on
 * and off while testing so I can see the differences", Justin, 30 November
 * 2026). The first (the second half filling itself) keeps the key it had;
 * the rest are kept under DUO_EXTRAS_KEY and their own name. Each is on
 * unless switched off.
 */
export const DUO_EXTRAS = [
  { name: 'open', label: 'Duo: second half fills itself', sub: 'Opened up, the second half fills with what you last had beside Play.' },
  { name: 'sheets', label: 'Duo: pop-ups on one half', sub: 'A pop-up comes up over the half you touched, so the other half stays in view.' },
  { name: 'settings', label: 'Duo: Settings side by side', sub: 'The Settings list on one half, and the page you picked on the other.' },
  { name: 'gig', label: 'Duo: Gig side', sub: 'Adds Gig to what goes beside Play: the song’s notes, what’s next, and big Previous and Next.' },
  { name: 'tiles', label: 'Duo: preset tiles side', sub: 'Adds Preset tiles to what goes beside Play: one tap loads a preset.' },
  /* The three of 17 December 2026 (lib/duoStack): "Yes, build all three", of their pictures. */
  { name: 'stack', label: 'Duo: top and bottom', sub: 'Opened with the fold across the middle, Play is on the top screen and what goes beside it on the bottom.' },
  { name: 'editSpread', label: 'Duo: Edit on both screens', sub: 'Edit filling the Duo opened: the chain and the block on one screen, its knobs on the other.' },
  { name: 'stageSpread', label: 'Duo: Stage view on both screens', sub: 'The preset, the scene and what’s next on one screen, the scenes and Previous and Next on the other.' },
  /* Laptop mode, 23 December 2026 (lib/duoLaptop). */
  { name: 'laptop', label: 'Duo: Laptop mode', sub: 'Half folded and standing up, Play shows the preset, scene and what’s next on the screen facing you, and the scenes, pedals and buttons on the one lying flat.' }
]

const keyOf = (name) => (name === 'open' ? DUO_EXTRAS_KEY : `${DUO_EXTRAS_KEY}.${name}`)

export function loadDuoExtra(name, storage) {
  try {
    return storage?.getItem(keyOf(name)) !== '0'
  } catch {
    return true
  }
}

export function saveDuoExtra(name, on, storage) {
  try {
    storage?.setItem(keyOf(name), on ? '1' : '0')
    return true
  } catch {
    return false
  }
}

/*
 * WHICH HALF A POP-UP COMES UP OVER: the one last touched. `first` and
 * `second` are the two halves' widths either side of the fold, `left` the
 * screen's own clear strip before the first, `x` where the last touch
 * landed across the window. Answers where the sheet starts and how wide it
 * is, or null where there are no halves.
 */
export function sheetHalf({ first = 0, second = 0, left = 0, x = null } = {}) {
  const a = num(first)
  const b = num(second)
  if (!a || !b) return null
  const edge = num(left) + a
  return Number.isFinite(Number(x)) && x !== null && Number(x) < edge ? { at: num(left), width: a } : { at: edge, width: b }
}
