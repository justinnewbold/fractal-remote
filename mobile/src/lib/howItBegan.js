/*
 * HOW THIS COPY OF THE APP BEGAN: opened from closed, or by a restart from
 * inside the app (lib/restartRule says why that matters on an iPhone).
 *
 * lib/updates asks the update library once at launch and writes it here;
 * the log's head reads it (lib/logHead `began`), so EVERY report and every
 * Copy Logs says it at the top. It was a log line alone at first, and a run
 * keeps only its newest lines: a stuck copy that had written much lost it
 * before anybody read it (an independent read, 2 December 2026). The line
 * is still written once in the run as well. Pure: nothing imported.
 */
let began = null

/** Kept by lib/updates: 'closed', a number of restarts above nought, or 'unknown'. */
export const noteBegan = (how) => {
  began = how
}

/** What the log's head says, or undefined before anything was asked (a run that never asked: a development build). */
export const beganWords = () => {
  if (began === null) return undefined
  if (began === 'closed') return 'opened from closed'
  if (began === 'unknown') return 'not known (the build does not say)'
  return `by a restart from inside the app (${began} since it was opened from closed)`
}
