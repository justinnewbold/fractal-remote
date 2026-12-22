/* Imports nothing, so a test runs it as it is; lib/barEdgeHere listens. */

/*
 * WHICH SIDE AN iPHONE DUO KEEPS ITS OWN SIDE BAR ON (the clock, Wi-Fi and battery down one edge, iOS
 * 27.1's UIVerticalBarEdge, read by the fold sensor), so the app can put its top bar's buttons in that
 * strip under them, as the Claude app does: "it's supposed to let you use the right part of the
 * screen, just like the other default stuff, like where it shows the Wi-Fi and the battery"
 * (Justin, 21 December 2026). 'left' or 'right', or null on every other phone and build.
 */
export const railSideOf = (edge) => (edge === 'trailing' ? 'right' : edge === 'leading' ? 'left' : null)
/** The strip is a side column only where it is wide enough for a button (44). */
export const railOn = (side, wide) => (side && Number.isFinite(wide) && wide >= 44 ? side : null)
