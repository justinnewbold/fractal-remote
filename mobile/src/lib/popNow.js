/*
 * WHAT THE CHANNEL IS PLAYING, said in Play's hold pop-up over the knobs.
 *
 * "Is there a way to have this show what the current capture is on the
 * quick edits when you're switching channels, so you know which amp you're
 * switching to or NAM you're switching to?" (Justin, 30 November 2026, with
 * NAM 1's pop-up on channel D.)
 *
 * The pop-up had the knobs and the A to D buttons and nothing that named
 * the sound: a NAM block's capture and an amp's model are in Edit only.
 * So one line, from what the block's own read already says (nothing more is
 * asked of the unit but a capture's name, where it is not known yet). And
 * with the line up, a channel tap leaves the pop-up open, so the line and
 * the knobs change to the channel tapped and each can be tried in turn.
 *
 * Pure: the words only. Nothing here talks to a unit.
 */

/** The line: "Channel D · 044 Jcm800", or with no channel, the sound alone. '' where neither the capture nor the model is known. */
export function popNowLine({ channel = '', capture = '', model = '' } = {}) {
  const said = (x) => (typeof x === 'string' ? x.trim() : '')
  const sound = said(capture) || said(model)
  if (!sound) return ''
  const ch = said(channel)
  return ch ? `Channel ${ch} · ${sound}` : sound
}

/** Whether a channel tap leaves the pop-up up: only where it has knobs and this account has the line. */
export const popStaysOpen = ({ knobs = false, on = false } = {}) => knobs === true && on === true

/*
 * AND THE LINE IS A BUTTON WHERE THE BLOCK HAS OTHER MODELS (components/
 * PopModel): one drive for another without leaving Play. Not a cab, whose
 * model is chosen through its cab state (Edit's cab picker), and not a NAM
 * block, whose sound is a capture. Only once the block's read has named the
 * model it is on: no list is asked for before that.
 */
export const popModelFor = ({ slug = '', type = null } = {}) => Boolean(slug) && slug !== 'cab' && slug !== 'nam' && Boolean(type?.name)

/** The small line on that button: what a tap does, or what the unit is being changed to. */
export const popModelSub = (changing = '') => (changing ? `Changing to ${changing}…` : 'Pick another model ▾')

/** The list's heading. */
export const popModelTitle = (name = '') => `${name || 'Block'} models`
