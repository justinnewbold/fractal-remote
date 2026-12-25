/**
 * WHICH ASKING AN AM4'S ANSWER IS FOR, AND HOW LONG ITS LINK TAKES.
 *
 * An AM4's answer says what was asked (it begins with the question's own
 * first twelve bytes) and never WHICH TIME it was asked. Over Bluetooth a
 * question that gets no answer is asked again, and then two may be on their
 * way. Taking the first to come as the second's is how a pedal was lit the
 * wrong way: asked, not answered in time, a pedal pressed, asked again, and
 * the first answer comes, from before the press, and is believed (the bench,
 * 24 December 2026: a link with 0.3 s each way, the screen wrong after a
 * third of the taps).
 *
 * MESSAGES KEEP THEIR ORDER, BOTH WAYS. So the answer that comes is the
 * OLDEST asking's that can still be answered, and every question asked before
 * that one and not answered by then was lost. Where the oldest was in fact
 * the lost one this dates an answer too early, which is the safe way to be
 * wrong: whoever asked takes it as from before the press, and asks once more.
 * A unit that answers in another order is found out by an answer to a
 * question already taken as lost, and that is not gone by again.
 *
 * AND THE WAITS GO BY THE LINK (`slow`). They were written for a WIDI Jack a
 * step away, where an answer is back in a tenth of a second. A link that is
 * slow, or that freezes and catches up, was asked everything twice, and
 * given up on just before it answered. So the time each answer takes is
 * measured, the way the internet's own TCP does it (a mean, and four times
 * how far answers stray from it), and what that is over the usual is added to
 * every wait. ONLY AN ANSWER THAT CAN BE FOR ONE ASKING ALONE IS MEASURED: an
 * asking lost and asked again looks like a slow answer and is not one, and a
 * link that loses messages must be asked again sooner, not later. It comes
 * down faster than it goes up, so a freeze is soon forgotten.
 *
 * Imports nothing, so a test runs it whole.
 */

/** A question can still be answered for this long: a link that froze hands everything over at once, late. Longer than any wait here, since taking an old answer for a new one is the thing that must not happen; one asking too many is only one more question. */
export const ASKING_KEPT_MS = 10000
/** What the waits already allow for an answer: the hop there and back, and the unit's own moment. */
export const LINK_USUAL_MS = 150
/** The most a wait is ever stretched by. */
export const LINK_SLOW_MOST_MS = 1000

/* A plain question of an AM4's is eighteen bytes, function 1; what it asks is bytes 6 to 11 (the block, the setting, and what is asked of it). */
const QUESTION = 18
const PARAM = 0x01
const keyOf = (b) => (b && b.length >= QUESTION && b[5] === PARAM ? Array.from(b.slice(6, 12)).join(',') : null)

/** `now` is the wire's clock, and `byteMs` how many bytes a millisecond carries on the MIDI cable: an answer's own time on it is no part of the link's. */
export function createAskings({ now, byteMs = 3.125 } = {}) {
  /* Every question that may still be answered, oldest first: {key, t, lost}. */
  let out = []
  /* The ones taken as lost, to know a unit that answers in another order by. */
  let gone = []
  let inTurn = true
  let mean = null
  let spread = 0
  const prune = () => {
    const since = now() - ASKING_KEPT_MS
    if (out.length && out[0].t < since) out = out.filter((e) => e.t >= since)
    if (gone.length && gone[0].t < since) gone = gone.filter((e) => e.t >= since)
  }

  /** How long one answer took, in ms, beyond its own time on the cable. */
  function took(ms) {
    const it = Math.max(0, ms)
    if (mean === null) {
      mean = it
      spread = Math.max(0, it - LINK_USUAL_MS) / 4
      return
    }
    const off = it - mean
    mean += off / (off > 0 ? 8 : 4)
    const stray = Math.abs(off)
    spread += (stray - spread) / (stray > spread ? 4 : 2)
  }

  return {
    /** A question has gone: its asking, {t, lost}, or null for a message that is not a plain question. */
    went(bytes) {
      const key = bytes?.length === QUESTION ? keyOf(bytes) : null
      if (key === null) return null
      prune()
      const e = { key, t: now(), lost: false }
      out.push(e)
      return e
    },
    /** One that did not go after all. */
    unsent(e) {
      out = out.filter((o) => o !== e)
    },
    /** The asking a frame answers, or null where nothing asked for it. The ones before it are lost (`lost`). */
    heard(f) {
      if (!f || f.length <= QUESTION) return null
      const key = keyOf(f)
      if (key === null) return null
      prune()
      const i = out.findIndex((e) => e.key === key)
      if (i < 0) {
        const late = gone.findIndex((e) => e.key === key)
        if (late < 0) return null
        /* Taken as lost, and answered after all: this one does not answer in the order it is asked. */
        inTurn = false
        const [e] = gone.splice(late, 1)
        e.lost = false
        return e
      }
      const e = out[i]
      if (inTurn) {
        for (const o of out.slice(0, i)) {
          o.lost = true
          gone.push(o)
        }
        out = out.slice(i + 1)
      } else out = out.filter((o) => o !== e)
      if (!out.some((o) => o.key === key)) took(now() - e.t - f.length / byteMs)
      return e
    },
    /** Whether a question asked before may still be answered. */
    waiting(bytes) {
      const key = keyOf(bytes)
      prune()
      return out.some((e) => e.key === key)
    },
    took,
    /** What to add to a wait on this link: nothing on one as quick as the waits were written for. */
    slow: () => (mean === null ? 0 : Math.round(Math.min(LINK_SLOW_MOST_MS, Math.max(0, mean + 4 * spread - LINK_USUAL_MS)))),
    /** For the log: how long an answer takes on this link, or null. */
    usual: () => (mean === null ? null : Math.round(mean))
  }
}
