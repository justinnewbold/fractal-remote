/*
 * WHERE THE UNIT WAS LAST KNOWN TO BE, FOR A UNIT THAT DID NOT SAY.
 *
 * Asked which preset it is on, a unit that does not answer is read as preset
 * -1 (rig takePreset): the bar says it isn't answering, and Play shows no
 * number. Next then counted from that -1 and loaded preset 0, and in a
 * setlist, where -1 is on no list, it went back to song 1 (a log of 29
 * December 2026: a computer nearly out of memory, whose AM4 never said where
 * it was; Next, "select preset 0"). One missed answer in the middle of a set
 * was enough.
 *
 * So the -1 carries the last preset the unit was known to be on, its own word
 * or the last one this device had it load (`last`; rig `lastAt`), and what
 * counts from the preset, or is about the song being played, counts from
 * that. The browser has always kept the last known preset up (its
 * lib/deviceState refreshPresetOnly).
 *
 * A unit that has said nothing since it was linked has no `last`, and slot by
 * slot there is then nothing to count from: Previous and Next wait, grey,
 * until it says. What is LIT as the preset playing never goes by this: that
 * is the unit's word or nothing.
 *
 * Pure, and it imports nothing, so test/last-known.mjs runs it.
 */
const slot = (n) => Number.isInteger(n) && n >= 0

/** The preset to count from: the one the unit says it is on, else the last known, else undefined. */
export function lastKnown(preset) {
  if (slot(preset?.number)) return preset.number
  return preset?.number === -1 && slot(preset.last) ? preset.last : undefined
}

/** What a read of the preset leaves for the screen: as it came, a silent unit's -1 with the last known preset beside it. */
export const withLast = (fresh, last) => (fresh?.number === -1 && slot(last) ? { ...fresh, last } : fresh)
