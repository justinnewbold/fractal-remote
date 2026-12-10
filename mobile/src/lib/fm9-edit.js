/**
 * AN FM9 BLOCK'S KNOBS, READ AND TURNED BY THE PHONE ITSELF.
 *
 * lib/gen3-edit.js, bound to the FM9's catalog (lib/fm9-knobs.js, written
 * from the codec by ForgeFX's FM9 profile: scripts/gen3-knobs.mjs) and its
 * model byte. Everything Edit reads and writes on an FM9 goes through here,
 * and every frame of it is held to fm9EditAllowed before it goes (bleWire
 * gen3Sender).
 */
import { AXE3_OWN_BLOCKS, AXE3_OWN_FAMILIES } from './axefx3-own-knobs.js'
import { FM9_BLOCKS, FM9_FAMILIES, FM9_PAGES, FM9_ROSTERS } from './fm9-knobs.js'
import { MODELS } from './fractal-sysex.mjs'
import { gen3Edit } from './gen3-edit.js'

export { KNOB, READ_ALL, TYPED, buildKnob, buildReadAll, buildTyped, readAllCollector, readAllPart, shownKnob, sliceOf } from './gen3-edit.js'

const fm9 = gen3Edit({ model: MODELS.fm9, blocks: FM9_BLOCKS, families: FM9_FAMILIES, rosters: FM9_ROSTERS, pages: FM9_PAGES })

export const { editBlock, modelsOf, layoutFor, sliceFor, blockParamsOf, knobFrame, modelFrame, editAllowed } = fm9
/** Whether an FM9 may be sent this frame because it is one of Edit's (gen3-edit editAllowed): a name for it, or null. */
export const fm9EditAllowed = editAllowed

/**
 * THE SAME, WITH THE NAM BLOCK IN IT (FM9 firmware 13.00, in beta from 10
 * December 2026: NAM 1 and NAM 2, 206 and 207). A second Edit of the FM9's,
 * as the Axe-Fx III has (axefx3-edit `withNam`), not a change to the first.
 *
 * THE ROWS ARE THE AXE-FX III'S NAM BLOCK'S, WORD FOR WORD
 * (lib/axefx3-own-knobs.js, read off Justin's own III), AND NOBODY HAS READ
 * AN FM9'S. Fractal gave the FM9 the III's block (two a preset, the same
 * captures), and a block both units have is numbered the same on both in
 * every family but the amp (the codec's tables: the chorus's Type is setting
 * 0 and its Level 11 on either). So the capture is taken to be setting 0 and
 * the knobs the III's. If an FM9 numbers them otherwise, a knob turned here
 * lands on another of the block's settings: the log's read line says how
 * many values the unit sent for the block (the III sends four channels of
 * 27), which is the first thing to read in an FM9 owner's log.
 *
 * Only the NAM block: the III's other own blocks (the IR Player, Dynamic
 * Distortion and the rest) are not laid over an FM9. So `withNam` and
 * `namOnly` are one and the same here, whichever level the account has
 * (bleWire ownEditOf).
 */
const NAM_BLOCKS = Object.fromEntries(Object.entries(AXE3_OWN_BLOCKS).filter(([, b]) => b[1] === 'NAM'))
export const withNam = gen3Edit({
  model: MODELS.fm9,
  blocks: { ...NAM_BLOCKS, ...FM9_BLOCKS },
  families: { NAM: AXE3_OWN_FAMILIES.NAM, ...FM9_FAMILIES },
  rosters: FM9_ROSTERS,
  pages: FM9_PAGES
})
export const namOnly = withNam
