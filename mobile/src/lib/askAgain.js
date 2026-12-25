/**
 * A PANEL'S READ, MADE AGAIN BY ITSELF.
 *
 * "50% of the time you still get non-response ... It gets confusing" (a
 * customer, an AM4 through a WIDI Jack, 24 December 2026, with a picture of
 * Edit: the amp open, no knobs, and "The unit did not answer in time." in
 * red with nothing to press). Over the phone's own wire a block's settings
 * are asked for again and again as they are read (lib/bleWire readRegister);
 * and where even that brought nothing, the panel waits a moment and reads
 * again before it says so, since a link that has just frozen is most often
 * back a second later.
 *
 * Only a read that got no answer is made again: a 504. And one the wire gave
 * up on because a scene or a preset was chosen part-way (`moved`), there and
 * then: the panel is most often another one by then, and where it is not (the
 * scene that was lit, tapped again) its settings are still wanted. One that
 * was said no to (the block is not in this preset) says the same thing the
 * second time.
 *
 * Imports nothing, so a test runs it whole.
 */

/** The waits before each reading after the first. */
export const PANEL_AGAIN_MS = Object.freeze([1000, 3000])

const NO_ANSWER = 504

/**
 * `read()`, and again after each of `waits` while it gets no answer.
 * `over()` says nobody is waiting for it any more: then nothing more is
 * asked, and the last failure stands.
 */
export async function askAgain(read, { waits = PANEL_AGAIN_MS, over = () => false, wait = (ms) => new Promise((go) => setTimeout(go, ms)), said = () => {} } = {}) {
  for (let turn = 0; ; turn++) {
    try {
      return await read()
    } catch (err) {
      const moved = err?.moved === true
      if ((err?.status !== NO_ANSWER && !moved) || turn >= waits.length || over()) throw err
      const ms = moved ? 0 : waits[turn]
      said(err, ms)
      await wait(ms)
      if (over()) throw err
    }
  }
}
