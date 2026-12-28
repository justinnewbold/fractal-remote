/*
 * CHECK THE WATCH: WHICH HALF OF THE LINK IS SILENT.
 *
 * "I'm having trouble on the Watch app on Android, Wear OS, where it's not
 * working correctly, not connecting, not responding to touches. How can we
 * diagnose this?" (Justin, 28 December 2026.) The phone's log says what the
 * watch asked for and nothing when it asked nothing, so a watch that never
 * got through and one that was never opened read the same.
 *
 * So Settings → the watch's page has a check, with no unit in it: the phone
 * sends the watch a page of pretend scenes and says what comes back, one step
 * at a time. NOTHING IN IT REACHES THE UNIT: the scenes are not the unit's,
 * and while it runs Play's own bridge neither sends nor hears (lib/watchBridge
 * startWatchCheck). For an Apple Watch and a Wear OS watch alike.
 *
 * Pure, so test/watch-check.mjs runs it: the picture, what a tap was, and the
 * steps' words.
 */

/** The pretend preset and its scenes, which the watch draws while the check runs. */
export const CHECK_PRESET = 'WATCH TEST'
export const CHECK_SCENES = Object.freeze(['Test 1', 'Test 2', 'Test 3', 'Test 4'])

/**
 * What watchState is handed for the check: the pretend scenes with `scene` lit,
 * or, once it is over (`over`), a phone not linked to a unit, so the watch is
 * not left showing them. The pages, only for a watch that takes them from the
 * phone (`takesPages`): Scenes first, whatever is hidden, since that is what gets
 * tapped.
 */
export function checkPicture({ scene = 0, over = false, takesPages = false } = {}) {
  return {
    preset: { number: 0, name: CHECK_PRESET },
    label: 'TEST',
    scene,
    sceneNames: [...CHECK_SCENES],
    sceneCount: CHECK_SCENES.length,
    linked: !over,
    ...(takesPages ? { pages: ['scenes', 'presets', 'pedals', 'tempo', 'tuner'], hidden: ['pedals', 'tempo', 'tuner'] } : null)
  }
}

/** What a request from the watch was, in the check's words: a scene tapped by its name, or null for one that is only the watch saying it is there. */
export function checkTapped(cmd) {
  return cmd?.do === 'scene' ? CHECK_SCENES[cmd.index] || null : null
}

const ago = (ms) => (ms < 2000 ? 'just now' : `${Math.round(ms / 1000)} seconds ago`)

/**
 * The steps, each `done` or not, with what to do or what it means. `paired`:
 * the phone has found a watch with the app; `heardAt`: when anything last came
 * from it; `tapped`: the scene last tapped; `missing`: what to look at while no
 * watch has been found, where it is not the usual (lib/wearHere).
 */
export function checkSteps({ paired = false, heardAt = null, tapped = null, now = Date.now(), missing = null, phone = 'phone' } = {}) {
  const heard = Number.isFinite(heardAt)
  /* A watch that has just spoken has the app, whatever the phone's own list says. */
  const found = paired || heard
  return [
    {
      key: 'found',
      done: found,
      label: 'Watch app found',
      body: found
        ? `Your ${phone} has found Fractal Remote on your watch.`
        : missing || `Not found yet. Check that the watch is paired with this ${phone} and has Fractal Remote on it.`
    },
    {
      key: 'heard',
      done: heard,
      label: 'Watch heard',
      body: heard ? `The watch got through ${ago(Math.max(0, now - heardAt))}.` : 'Open Fractal Remote on the watch now.'
    },
    {
      key: 'tapped',
      done: Boolean(tapped),
      label: 'Taps arrive',
      body: tapped ? `${tapped} arrived.` : 'Tap Test 2 on the watch’s Scenes page.'
    }
  ]
}

/** Under the steps: the one thing the phone cannot know, what the watch is showing. */
export const CHECK_SHOWS = `The watch should be showing ${CHECK_SCENES[0]} to ${CHECK_SCENES[3]}. If it shows something else, the watch isn’t getting what the phone sends.`
export const CHECK_SAFE = 'Nothing in this check is sent to your unit.'
export const CHECK_REPORT = 'If a step stays gray, tell us which one, and what the watch says, with Feedback on the front of Settings. The log goes with it.'

/** For the log, when it ends: what got through. */
export function checkOver({ paired = false, count = 0, firstMs = null, taps = 0 } = {}) {
  const heard = count ? `heard the watch ${count} time${count === 1 ? '' : 's'}, first after ${Math.round((firstMs || 0) / 100) / 10} s, ${taps} scene tap${taps === 1 ? '' : 's'}` : 'heard nothing from the watch'
  return `the watch check is over: ${paired ? 'a watch with the app is paired' : 'no watch with the app was found'}, ${heard}`
}
