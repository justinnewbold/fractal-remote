/**
 * WHICH SMALL BOARD THIS IS, in the words a person says it: "Raspberry Pi 5",
 * "Orange Pi 5 Plus", or '' for any other computer.
 *
 * "The orange pie should work just like the raspberry pi." (Justin, 24
 * December 2026.) Until then only a Raspberry Pi was known by name, so an
 * Orange Pi on a pedalboard, started with its window, waited for a quit to
 * put an update in (selfUpdatingBox in autostart.mjs) and told the phones
 * "Debian 12 (arm64)" (computerKind in host.mjs).
 *
 * A Raspberry Pi always names itself in full: "Raspberry Pi 5 Model B Rev
 * 1.0". An Orange Pi does not, and which name it gives depends on the board
 * and on whose system is on the card. These were read out of the systems
 * themselves that day (Armbian's own for each family):
 *
 *   "Orange Pi 5 Plus", "Xunlong Orange Pi 5 Plus"   (Xunlong is the maker)
 *   "OrangePi Zero3", "OrangePi 4 LTS", "OrangePi 4A"
 *   "RK3588 OPi 5 Max", "RK3588 OPi 5 Ultra", "Rockchip RK3566 OPi 3B"
 *   "sun60iw2", which is an Orange Pi Zero 4 naming only its chip
 *
 * So a rule that asked for "Orange Pi" at the front would miss most of them.
 *
 * Nothing here reads a file: the reading is deviceModel's (host.mjs).
 */
const RASPBERRY = /Raspberry Pi (Zero 2 W|Zero W|Zero|Compute Module \d+\+?|\d+\+?|400|500)/
const ORANGE = /\b(?:Orange ?Pi|OPi)\b(.*)$/i

/** The text a board's own name is kept as: one line, with no NUL on its end. */
const oneLine = (text) => String(text || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()

export function boardName(model = '') {
  const said = oneLine(model)
  const pi = said.match(RASPBERRY)
  if (pi) return `Raspberry Pi ${pi[1].replace(/^Compute Module /, 'CM')}`
  if (/^Raspberry Pi\b/.test(said)) return 'Raspberry Pi'
  const orange = said.match(ORANGE)
  if (!orange) return ''
  const which = orange[1]
    /* "3B v1.1" is a 3B; "RK3399 Board" names no board. */
    .replace(/\s+v\d[\d.]*$/i, '')
    .replace(/^\s*RK\d+ Board$/i, '')
    /* "Zero3" is what the unit's own system writes for a Zero 3. */
    .replace(/\b(Zero|Plus|Lite)(\d)/gi, '$1 $2')
    .trim()
  return which ? `Orange Pi ${which}` : 'Orange Pi'
}

/** Whether this is one of the boards that live on a pedalboard: a Raspberry Pi or an Orange Pi. */
export const pedalboardBoard = (model = '') => boardName(model) !== ''
