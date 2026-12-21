/* Imports nothing, so a test runs it as it is (lib/device calls it on every chain read). */
/*
 * A VP4 DRIVEN AS AN AM4 HAS KNOBS ONLY ON ITS NAM BLOCK, through a computer and over Bluetooth
 * alike. The AM4's knob messages were proven on a VP4 for the NAM block alone (his VP4-Edit
 * recording, 16 December 2026). On its Compressor they landed elsewhere: Attack Time asked for
 * half way read back at its top, and Look-Ahead and Q came back wrong ("Issues using edit",
 * 20 December 2026). So every other block keeps its on and off and its channels, and Edit and the
 * hold pop-up draw no knobs for it (`knobs: false`), until a recording of VP4-Edit turning those
 * knobs shows where they are.
 */
export const VP4_KNOB_BLOCKS = Object.freeze([0xd1, 0xd2])
export function vp4KnobsHeld(blocks, caps) {
  if (caps?.likeAm4 !== true || !Array.isArray(blocks)) return blocks
  return blocks.map((b) => (b && !VP4_KNOB_BLOCKS.includes(b.effectId) ? { ...b, knobs: false } : b))
}
