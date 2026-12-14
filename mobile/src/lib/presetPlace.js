/**
 * WHERE PLAY'S PRESET BUTTON SITS: at the top, as it always has, or at the
 * bottom, under the scenes and the chain and just over Previous and Next.
 *
 * "Can we make an option so that the preset menu can be at the bottom of the
 * screen, right above the other buttons? So below scenes, but above the next
 * and right button" (Justin, 14 December 2026). A choice in Settings → Play
 * screen, kept on the device; the top is where it starts. Only a phone or
 * tablet's plain Play: on a phone held on its side the preset has its own
 * row (or the top bar), and that is left as it is.
 *
 * His account until features PRESET_AT_BOTTOM_FOR_EVERYONE (lib/usePresetPlace).
 * Imports nothing, so a test runs it as it is.
 */
export const PRESET_PLACE_KEY = 'fractal.play.presetBottom'
export const PRESET_PLACE_LABEL = 'Preset name at the bottom'
export const PRESET_PLACE_SUB = 'Puts the preset’s name under the scenes and pedals, just above Previous and Next, closer to your thumb.'

export function loadPresetBottom(storage) {
  try {
    return storage?.getItem(PRESET_PLACE_KEY) === '1'
  } catch {
    return false
  }
}

export function savePresetBottom(on, storage) {
  try {
    storage?.setItem(PRESET_PLACE_KEY, on ? '1' : '0')
    return true
  } catch {
    return false
  }
}
