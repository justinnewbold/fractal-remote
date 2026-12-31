/**
 * THE WAITING SCREEN AND A UNIT ON A USB CABLE: what is said and done while no
 * computer has answered.
 *
 * A customer, 31 December 2026: his AM4 straight into an Android tablet by
 * USB, no computer and no Bluetooth adapter. It worked, and a few hours later
 * the app sat on "Finding your computer…". Two things were wrong here, and
 * the log showed the first: the tablet did not list the AM4 any more, and
 * nothing said so. The second he had not met yet: with the AM4 listed, the
 * card that offers it (components/CablePlugIn) is Play's, and Play is not up
 * until something answers, so on a fresh install it was never drawn at all.
 *
 * So, with no computer answering: a unit that is there has its button from
 * the first moment, and is used by itself once the computer has had its time
 * (CABLE_ALONE_MS); and one that is not seen is said, with what to try.
 *
 * Pure: no imports, so a test reads it as it is.
 */

/* The computer's time to answer first: a Raspberry Pi over a slow connection answers in three or four seconds. */
export const CABLE_ALONE_MS = 6000

/**
 * @param offer  the cable on offer (lib/cablePlugIn), or null
 * @param seen   whether this device lists anything on a cable: true, false,
 *               or null where no cable is watched for
 * @param waited whether the computer has had its time
 * @param kept   whether the way kept from last time is a cable
 * @param unit   the unit picked, or null
 * @returns { button, take, say }: the button to use it; whether it is used by
 *          itself now; and what is said of one not seen, 'kept' (the way used
 *          last time), 'ask' (a small line for whoever is on a cable) or null
 */
export function cableWait({ offer = null, seen = null, waited = false, kept = false, unit = null } = {}) {
  const here = Boolean(offer) && offer.mode === 'computer'
  if (here) return { button: true, take: waited === true, say: null }
  if (seen !== false || waited !== true) return { button: false, take: false, say: null }
  /* An FM3's own USB port is not MIDI and never lists (lib/cableWords fm3CableLine): nothing to try with it. */
  if (unit === 'fm3' && !kept) return { button: false, take: false, say: null }
  return { button: false, take: false, say: kept ? 'kept' : 'ask' }
}
