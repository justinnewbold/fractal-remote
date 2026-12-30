/**
 * THE FOOTSWITCH MIRROR, one of Play's views (lib/playView 'switches'): round
 * switches laid out as the unit's own, so the phone looks like the floor.
 *
 * "I want to keep all of them" (Justin, 15 December 2026, of the six layouts),
 * then: "The FM9 has 9 switches", "don't forget about the VP4, which has
 * four", "The FC6 and 12 also works with the FM9 and the FM3", and "go ahead
 * and build the footswitch mirror".
 *
 * WHAT THE SWITCHES DO is the app's, not the unit's own Layouts (the app
 * cannot read those): they page through the preset's scenes, then its
 * effects, as many at a time as there are switches. On a scenes page a
 * switch picks that scene; on an effects page it turns that block on or off
 * and, held, opens its quick edit, as a pedal on Play does. A VP4 gets
 * scenes only: the app sends it presets and scenes and nothing more.
 *
 * WHERE THE SWITCHES SIT: an AM4 and a VP4 four in a row, an FM3 three, an
 * FM9 nine as three rows of three (its switches are built three to a
 * board; Fractal's pages do not draw the rows, so this is the likeliest
 * reading, not a measurement), an FC-6 one row of six and an FC-12 two rows
 * of six. An FM3 or FM9 may be shown as an FC-6 or FC-12 instead, for a
 * player who stands at one; an Axe-Fx III has no switches of its own, so it
 * is an FC-6 or FC-12 only. Kept on the device, one choice per unit.
 *
 * Imports nothing, so a test runs it as it is.
 */
export const LAYOUTS = Object.freeze({ unit: 'The unit’s switches', fc6: 'FC-6', fc12: 'FC-12' })
const ROWS = Object.freeze({ am4: [4], vp4: [4], vp4am4: [4], fm3: [3], fm9: [3, 3, 3], fc6: [6], fc12: [6, 6] })

/** The layouts a unit can be shown as, by its slug (shared/device-slug). */
export function layoutsFor(slug) {
  if (slug === 'am4' || slug === 'vp4' || slug === 'vp4am4') return ['unit']
  if (slug === 'fm3' || slug === 'fm9') return ['unit', 'fc6', 'fc12']
  if (slug === 'axefxiii') return ['fc6', 'fc12']
  return []
}

/** What a layout's button says: the unit's own by its name, since "The unit's switches" is wider than a third of a phone and lost both its ends. */
export const layoutLabel = (slug, layout) => (layout === 'unit' ? { fm3: 'FM3', fm9: 'FM9' }[slug] ?? LAYOUTS.unit : LAYOUTS[layout])

/** The rows of switches for a unit in a layout: how many in each row, top first. Empty where the unit has none. */
export function rowsFor(slug, layout) {
  const offered = layoutsFor(slug)
  if (!offered.length) return []
  const pick = offered.includes(layout) ? layout : offered[0]
  /* A unit with no rows of its own here is drawn with none, never a throw: a VP4 driven as an AM4 ('vp4am4') once had no row and closed the app. */
  return [...((pick === 'unit' ? ROWS[slug] : ROWS[pick]) ?? [])]
}

export const switchCount = (rows) => rows.reduce((a, b) => a + b, 0)

/**
 * The pages the Layout arrows step through: the scenes, as many at a time as
 * there are switches, then the effects the same way (never on a VP4).
 * Each page is { kind: 'scenes' | 'effects', from, to } with `to` one past
 * the last, and its name for the line over the switches.
 */
export function pagesFor({ count = 0, scenes = 0, effects = 0, vp4 = false } = {}) {
  const out = []
  if (!(count > 0)) return out
  for (let from = 0; from < scenes; from += count) out.push({ kind: 'scenes', from, to: Math.min(scenes, from + count) })
  if (!vp4) for (let from = 0; from < effects; from += count) out.push({ kind: 'effects', from, to: Math.min(effects, from + count) })
  return out.map((p) => ({ ...p, name: `${p.kind === 'scenes' ? 'Scenes' : 'Effects'} ${p.from + 1}${p.to - p.from > 1 ? `–${p.to}` : ''}` }))
}

/** The page shown after a step of `by` from `at`, going round. */
export const pageStep = (at, by, pages) => (pages.length ? (((at + by) % pages.length) + pages.length) % pages.length : 0)

export const layoutKey = (slug) => `fractal.play.switches.${typeof slug === 'string' && /^[a-z0-9]{1,24}$/.test(slug) ? slug : 'unit'}`

export function loadLayout(storage, slug) {
  try {
    const kept = storage?.getItem(layoutKey(slug))
    return layoutsFor(slug).includes(kept) ? kept : layoutsFor(slug)[0] ?? null
  } catch {
    return layoutsFor(slug)[0] ?? null
  }
}

export function saveLayout(storage, slug, layout) {
  if (!layoutsFor(slug).includes(layout)) return false
  try {
    storage?.setItem(layoutKey(slug), layout)
    return true
  } catch {
    return false
  }
}

export const NO_SWITCHES = 'This unit has no footswitches to mirror. Pick another layout in Settings → Appearance → Layout.'
export const EMPTY_SWITCH = '—'
