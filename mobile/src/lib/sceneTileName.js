/* Imports nothing, so a test runs it as it is. Play's scene tiles and Stage view ask it. */
/*
 * A SCENE WITH NO NAME IS CALLED "Scene 1", "Scene 2" AND SO ON on its tile, at the size a name is
 * drawn: "On scene names if they're empty, make them actually say scene one scene two ... as if it
 * was a scene name, so it's not just a tiny number in the middle of the screen" (Justin, 20 December
 * 2026). What is shown only: nothing is written to the unit, and the names the app keeps are untouched.
 */
export const sceneTileName = (names, i) => (String(names?.[i] ?? '').trim() ? names[i] : `Scene ${i + 1}`)
