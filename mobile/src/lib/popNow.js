/*
 * A CHANNEL TAPPED IN PLAY'S HOLD POP-UP LEAVES IT OPEN, where it says what
 * the channel is playing.
 *
 * "Is there a way to have this show what the current capture is on the
 * quick edits when you're switching channels, so you know which amp you're
 * switching to or NAM you're switching to?" (Justin, 30 November 2026, with
 * NAM 1's pop-up on channel D.) The pop-up says it on a card over the knobs
 * (lib/gearNow), so with the card up each channel can be tried in turn and
 * the card and the knobs change to the one tapped.
 */
export const popStaysOpen = ({ knobs = false, on = false } = {}) => knobs === true && on === true
