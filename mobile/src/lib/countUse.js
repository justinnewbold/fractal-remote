/**
 * SOMETHING WAS USED, said by the thing itself: a kind of button from
 * lib/feature-use-rules USES ("scene", "knob"), or a tap line whose words are
 * the app's own. Heard by lib/featureUse and by nothing else, which counts it
 * only on a device whose owner said Yes. Imports nothing, and never throws:
 * a tap is worth more than its count.
 */
const hearing = new Set()

export function countUse(what) {
  for (const fn of hearing) {
    try {
      fn(what)
    } catch {
      /* Not counted. */
    }
  }
}

/** Hear every one. Returns the function that stops listening. */
export function onCountUse(fn) {
  hearing.add(fn)
  return () => hearing.delete(fn)
}
