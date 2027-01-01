/**
 * A HELD PEDAL SWAPPED FOR ANOTHER FROM A LIST (mobile/src/lib/swapBlock.js,
 * lib/swapBlockHere.js, components/SwapBlock.js, and the button in Play's
 * hold pop-up, screens/Stage.js).
 *
 * "It would be nice to be able to swap pedals out from the screen as well
 * ... pulls up a list" (Justin's report 9361e16b, 21 November 2026).
 *
 * What these hold: where and for whom it is offered; what the list leaves
 * out; that it asks first; and that it reaches a unit by the chain
 * editor's own calls, reads the cell back, and joins only what went.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const code = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
const flat = (s) => code(s).replace(/\s+/g, ' ')

export function run(test) {
  test('swap a pedal: offered where the chain editor is, on a block of the chain’s middle, for an account it is open to', async () => {
    const m = await import('../mobile/src/lib/swapBlock.js')
    const drive = { slug: 'drive', name: 'Drive 1' }
    const computer = { gridEdit: true }
    const ok = { allowed: true, block: drive, id: 118, caps: computer }
    assert.equal(m.swapBlockFor(ok), true)
    assert.equal(m.swapBlockFor({ ...ok, allowed: false }), false)
    assert.equal(m.swapBlockFor({ ...ok, vp4: true }), false)
    assert.equal(m.swapBlockFor({ ...ok, elsewhere: true }), false)
    assert.equal(m.swapBlockFor({ ...ok, id: null }), false)
    assert.equal(m.swapBlockFor({ ...ok, caps: {} }), false, 'a unit that places no blocks')
    assert.equal(m.swapBlockFor({ ...ok, block: null }), false)
    for (const slug of ['input', 'output']) assert.equal(m.swapBlockFor({ ...ok, block: { slug } }), false, slug)
    assert.equal(m.swapBlockFor({ ...ok, block: { ...drive, fixed: true } }), false)
    assert.equal(m.swapBlockFor({ ...ok, block: { ...drive, noControls: true } }), false)
    /* Over Bluetooth only where the wire says the editor is there. */
    assert.equal(m.swapBlockFor({ ...ok, viaBle: true }), false)
    assert.equal(m.swapBlockFor({ ...ok, viaBle: true, caps: { gridEdit: true, chainEditor: true } }), true)
    /* Open to every account since 2.6.8 (3 December 2026, on his word): shutting it again is his to say, and he is told first. */
    assert.match(read('mobile/src/lib/features.js'), /export const SWAP_BLOCK_FOR_EVERYONE = true\n/, 'Swap for another pedal is his account’s alone again: it opened to everyone on 3 December 2026')
    assert.ok(flat(read('mobile/src/lib/swapBlockHere.js')).includes('allowed: SWAP_BLOCK_FOR_EVERYONE || his,'))
  })

  test('swap a pedal: the list is the unit’s blocks less the ones the preset holds, one of each kind until something is typed', async () => {
    const m = await import('../mobile/src/lib/swapBlock.js')
    const palette = [
      { page: 118, name: 'Drive 1', family: 'drive' },
      { page: 119, name: 'Drive 2', family: 'drive' },
      { page: 70, name: 'Delay 1', family: 'delay' },
      { page: 71, name: 'Delay 2', family: 'delay' },
      { page: 66, name: 'Reverb 1', family: 'reverb' },
      { name: 'no number' }
    ]
    const used = new Set([118, 66])
    assert.deepEqual(m.swapList(palette, used).map((b) => b.page), [119, 70, 71])
    assert.deepEqual(m.swapKinds(m.swapList(palette, used), used).map((b) => b.name), ['Drive 2', 'Delay 1'])
    assert.deepEqual(m.swapList(null, used), [])
    const w = m.swapBlockAsk('Drive 1', 'Chorus 1')
    assert.match(w.body, /Drive 1 and its settings leave this preset/)
    assert.match(w.body, /Nothing is saved until you save the preset/)
  })

  test('swap a pedal: it asks first, sends by the chain editor’s calls alone, reads the cell back and joins only what went', () => {
    const here = flat(read('mobile/src/lib/swapBlockHere.js'))
    assert.match(here, /import \{ blockCatalog, gridCells, idOf, placeBlock, setCable, vp4Here \} from '\.\/device'/)
    assert.doesNotMatch(here, /remoteRequest|bleWire|clearCell/)
    /* Read first; nothing sent to another preset, for a block that is gone, or for one the preset holds. */
    const order = ['cells = await gridCells()', 'getState().preset?.number !== n) return { ok: false, words: SWAP_BLOCK_MOVED }', 'if (!plan)', 'c.effectId === to)) {', 'beginChainWrite()', 'await placeBlock(plan.row, plan.col, to)', 'const landed =', 'if (!landed) return', 'noteEdited()', 'missingJoins(after, plan.joins)', 'endChainWrite({ refresh: false })']
    let at = -1
    for (const piece of order) {
      const i = here.indexOf(piece, at + 1)
      assert.ok(i > at, `out of order or missing: ${piece}`)
      at = i
    }
    assert.ok(here.includes('if (cables && plan.joins.length)'), 'cables only where the unit has them')
    assert.ok(here.includes("const cables = getState().capabilities?.gridRouting === true"))
    const door = flat(read('mobile/src/components/SwapBlock.js'))
    assert.ok(door.includes("Alert.alert(w.title, w.body, [ { text: w.no, style: 'cancel' }, { text: w.yes, style: 'destructive', onPress: () => go(pick) } ])"))
    assert.ok(door.includes('onPick={swap.ask}'), 'a pick swaps without asking')
    assert.ok(door.includes("const offered = useSwapBlock(block, elsewhere) && typeof onSwapped === 'function'"))
    /* What the unit can add is asked for as the list comes up, never at every hold; the list says so meanwhile, and says so where it will not come. */
    assert.ok(door.includes('const show = useCallback((on) => { setUp(on) if (!on) return setPalette((was) => (was?.length ? was : null)) swapPalette() .then((list) => setPalette(list || [])) .catch(() => setPalette([])) }, [])'))
    assert.equal(door.split('swapPalette()').length - 1, 1)
    assert.ok(door.includes('up={swap.up} onUp={swap.show}'))
    assert.ok(door.includes('nothing={palette === null ? SWAP_BLOCK_READING : all.length ? NOTHING_FOUND : SWAP_BLOCK_NO_LIST}'))
    /* Another block held starts with its own list shut and none of the last one's words. */
    assert.ok(door.includes("useEffect(() => { setSaid('') setUp(false) }, [id])"))
    /* In the pop-up: its own button under the knobs and the channels' words, never over them, except where it is one of the two under the pedal's card (test/gear-now.mjs). Then its list and its words are still the pop-up's, over the card. */
    const stage = flat(read('mobile/src/screens/Stage.js'))
    assert.ok(stage.includes('const swapDoor = swap.offered ? <SwapBlockDoor key={idOf(block)} swap={swap} button={beside !== swap} /> : null'))
    const knobs = stage.slice(stage.indexOf('if (withKnobs) {'))
    assert.ok(knobs.includes('{beside === swap ? swapDoor : null}'))
    assert.ok(knobs.includes('{story || beside === swap ? null : swapDoor}'))
    assert.ok(knobs.indexOf('<PopKnobs block={block}') < knobs.indexOf('{story || beside === swap ? null : swapDoor}'), 'the knobs come first')
    assert.equal(knobs.split('{swapDoor}').length - 1, 1, 'the pop-up with the channels alone has lost its swap')
  })

  test('swap a pedal: NAM is pinned over the list as the amp’s blue button, only where the preset holds no NAM block, and it opens the captures', async () => {
    const m = await import('../mobile/src/lib/swapBlock.js')
    const nam1 = { page: 206, name: 'NAM 1', slug: 'nam', family: 'NAM' }
    const nam2 = { page: 207, name: 'NAM 2', slug: 'nam', family: 'NAM' }
    const drive = { page: 133, name: 'Drive 1', slug: 'drive' }
    const am4Nam = { page: 0xd1, name: 'NAM', slug: 'nam', family: 'NAM' }
    const list = [drive, nam1, nam2]
    /* None in the preset: the first NAM block on offer, and the list leaves NAM out. */
    assert.equal(m.namOnTop(list, [{ slug: 'chorus', effectId: 70 }], list, [70]), nam1)
    assert.deepEqual(m.withoutPinned(list, nam1), [drive])
    assert.equal(m.namOnTop([drive, am4Nam], [], [drive, am4Nam], []), am4Nam)
    /* One in the preset, by name or by number (a NAM block an older computer app sent with no name): no pin, and the list as it was. */
    assert.equal(m.namOnTop([drive, nam2], [{ slug: 'nam', effectId: 206 }], list, [206]), null)
    assert.equal(m.namOnTop([drive, nam2], [{ slug: '', effectId: 206 }], list, new Set([206])), null)
    /* By name alone (a NAM block whose number the list does not have): still no pin. */
    assert.equal(m.namOnTop([drive, nam1], [{ slug: 'nam', effectId: 0xd2 }], [drive, nam1], []), null)
    assert.deepEqual(m.withoutPinned([drive, nam2], null), [drive, nam2])
    /* A unit that adds no NAM block: nothing pinned. */
    assert.equal(m.namOnTop([drive], [], [drive], []), null)
    assert.equal(m.isNam({ family: 'nam' }), true)
    assert.equal(m.isNam({ slug: 'amp' }), false)
    /* Shown with nothing typed, or words its name has; not over a search for something else. */
    assert.equal(m.pinShows(nam1, ''), true)
    assert.equal(m.pinShows(nam1, ' na '), true)
    assert.equal(m.pinShows(nam1, 'drive'), false)
    assert.equal(m.pinShows(null, ''), false)
    /* The amp's own words for the button, with the held block's name. */
    const amp = read('mobile/src/lib/ampToNam.js')
    assert.match(amp, /export const SWAP_LABEL = 'Swap for a NAM block'/)
    assert.equal(m.SWAP_NAM_LABEL, 'Swap for a NAM block')
    assert.equal(m.swapNamSub('Chorus'), 'Puts a NAM block in Chorus’s place, then opens the captures to choose one')
    assert.equal(m.swapNamSub(''), 'Puts a NAM block in this block’s place, then opens the captures to choose one')
    /* Wired: the door pins it, in the amp's blue, and a NAM block swapped in says so, which opens its captures in the pop-up and the panel. */
    const door = flat(read('mobile/src/components/SwapBlock.js'))
    assert.ok(door.includes('const nam = namOnTop(all, blocks, palette, used) const list = withoutPinned(all, nam)'))
    assert.ok(door.includes('const pinned = nam ? { block: nam, label: SWAP_NAM_LABEL, sub: swapNamSub(name), ink: color.live, shows: (find) => pinShows(nam, find) } : null'))
    assert.ok(door.includes('pinned={pinned}'))
    /* The search sees every block but the pinned one, so "NAM 2" is still found; the rows with nothing typed leave NAM out. */
    assert.ok(door.includes('palette={nam ? all.filter((b) => b !== nam) : all} kinds={swapKinds(list, used)}'))
    const menu = await import('../mobile/src/lib/blockMenu.js')
    const all = [drive, nam1, nam2]
    const kinds = m.swapKinds(m.withoutPinned(all, nam1), [])
    assert.deepEqual(menu.blocksListed(all.filter((b) => b !== nam1), kinds, '').map((b) => b.name), ['Drive 1'])
    assert.deepEqual(menu.blocksListed(all.filter((b) => b !== nam1), kinds, 'nam 2').map((b) => b.name), ['NAM 2'])
    assert.ok(door.includes("onSwapped(r.id, r.note || '', { captures: isNam(pick) })"))
    const stage = flat(read('mobile/src/screens/Stage.js'))
    assert.ok(stage.includes('onSwapped && ((id, note, how) => { if (how?.captures) openOn.current = id onSwapped(id, note) })'), 'the pop-up does not open the new NAM block’s captures')
  })
}
