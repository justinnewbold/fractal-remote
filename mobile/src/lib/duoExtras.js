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
export const DUO_KEEPS = ['edit', 'setlists', 'presets', 'notes']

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
