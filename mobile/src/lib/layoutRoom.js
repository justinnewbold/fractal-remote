/*
 * HOW THE DEVICE IS HELD, ASKED FROM SETTINGS (components/PlayLayout).
 *
 * Play's layouts are kept one for each way of holding the device and offered
 * by the room Play has (lib/playView). They were picked from a button on
 * Play's own top bar, with Play behind the sheet to ask; "Let's move the
 * layout button to the settings menu under appearance and take it off of the
 * Play screen header" (Justin, 29 December 2026), and in Settings there is no
 * Play on the screen. So:
 *
 *   PLAY'S OWN WORD, where the frame is still as wide as Play was when it
 *   last said (`said`, lib/usePlayViews) and Play had the frame to itself. It
 *   measured itself, foot and all, so the pick is kept under the very posture
 *   Play will ask for.
 *   OTHERWISE WORKED OUT from the frame under the top bar (App.js), by the
 *   rules Play uses itself: an iPad turned over while Settings is open, or a
 *   launch that has not drawn Play yet.
 *
 * A phone on its side keeps Play as it is and has no pick of its own, so
 * there it is the upright phone's layouts that are offered.
 */
import { foldSeam } from './foldSeam'
import { foldInset, pageRow, playLines } from './playShape'
import { postureOf } from './playView'
import { phoneSidewaysOn } from './twoSides'

/** The strip of buttons fixed under an opened-up Play, which its own height does not count: a button (56) and its padding. */
export const FOOT_STRIP = 72
const num = (n) => Math.max(0, Number(n) || 0)
const PHONE = Object.freeze({ posture: 'phone', room: undefined })

/**
 * The posture a layout is picked for, and, on a big screen, the room its
 * layouts are offered by (`room`, as lib/playView viewsFor takes it). `frame`
 * is App's { width, height, left, right }; `os` Platform.OS.
 */
export function layoutRoom({ said = null, frame = null, os = '' } = {}) {
  const across = num(frame?.width)
  const played = said && said.across > 0 && said.side !== true && said.low !== true ? said : null
  if (played && (!across || Math.abs(played.across - across) < 2)) {
    return played.posture === 'phone' ? PHONE : { posture: played.posture, room: { row: played.row, fold: played.fold === true, low: false } }
  }
  if (!across || phoneSidewaysOn(frame)) return PHONE
  const wide = playLines(pageRow(across)).opens
  const tall = Math.max(0, num(frame.height) - (wide ? FOOT_STRIP : 0))
  const posture = postureOf({ wide, across, tall })
  if (posture === 'phone') return PHONE
  const left = num(frame.left)
  const right = num(frame.right)
  const fold = foldSeam({ os, wide, across, tall, left, right })
  const edge = fold ? foldInset(left, right) : { left: 0, right: 0 }
  return { posture, room: { row: Math.round(Math.max(0, pageRow(across) - edge.left - edge.right)), fold, low: false } }
}
