/**
 * A HELD AMP SWAPPED FOR A NAM BLOCK (mobile/src/lib/ampToNam.js,
 * lib/ampToNamHere.js, components/AmpToNam.js, and the button in Play's hold
 * pop-up, screens/Stage.js).
 *
 * "Let's make it so holding the amp button down shows TONE3000 just like the
 * NAM block when you hold it down. and you can switch out the amp block out
 * directly to a NAM block. Build that for AX3 and AM4" (Justin, 19 November
 * 2026).
 *
 * What these hold: who and what is offered it; which NAM block goes in; the
 * cables kept through the cell; that it asks first; and that it reaches a
 * unit by the chain editor's own calls and nothing else.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const code = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
const flat = (s) => code(s).replace(/\s+/g, ' ')

export function run(test) {
  test('amp to NAM: offered on a held amp of an Axe-Fx III or an AM4 for an account it is open to, and on nothing else', async () => {
    const m = await import('../mobile/src/lib/ampToNam.js')
    const amp = { slug: 'amp', name: 'Amp 1' }
    assert.equal(m.ampToNamFor(true, amp, 'axefxiii'), true)
    assert.equal(m.ampToNamFor(true, amp, 'am4'), true)
    for (const slug of ['fm3', 'fm9', 'vp4', 'axefxii', '', null]) assert.equal(m.ampToNamFor(true, amp, slug), false, String(slug))
    assert.equal(m.ampToNamFor(false, amp, 'am4'), false)
    assert.equal(m.ampToNamFor(true, { slug: 'nam' }, 'am4'), false)
    assert.equal(m.ampToNamFor(true, { slug: 'drive' }, 'axefxiii'), false)
    assert.equal(m.ampToNamFor(true, null, 'axefxiii'), false)
    /* His account first. */
    assert.match(read('mobile/src/lib/features.js'), /export const AMP_TO_NAM_FOR_EVERYONE = true/)
    assert.ok(flat(read('mobile/src/lib/ampToNamHere.js')).includes('export const useAmpToNam = () => { const his = useBluetoothAdmin() return AMP_TO_NAM_FOR_EVERYONE || his }'))
  })

  test('amp to NAM: an FM9 is offered it only once an FM9 has shown a NAM block on this device, and is given the III’s two ids', async () => {
    const m = await import('../mobile/src/lib/ampToNam.js')
    const amp = { slug: 'amp', name: 'Amp 1' }
    /* Firmware before 13.00 has no NAM block, and the app cannot read an FM9's firmware: nothing is offered until one has been seen. */
    assert.equal(m.swapUnit('fm9'), null)
    assert.equal(m.swapUnit('FM9', false), null)
    for (const seen of [undefined, null, 'yes', 1, {}]) assert.equal(m.swapUnit('fm9', seen), null, String(seen))
    assert.equal(m.swapUnit('fm9', true), 'fm9')
    assert.equal(m.swapUnit('FM9', true), 'fm9')
    assert.equal(m.ampToNamFor(true, amp, 'fm9'), false)
    assert.equal(m.ampToNamFor(true, amp, 'fm9', false), false)
    assert.equal(m.ampToNamFor(true, amp, 'fm9', true), true)
    assert.equal(m.ampToNamFor(false, amp, 'fm9', true), false)
    assert.equal(m.ampToNamFor(true, { slug: 'drive' }, 'fm9', true), false)
    /* What an FM9 has shown changes nothing for the others: an FM3 never, the III and the AM4 always. */
    for (const seen of [true, false]) {
      assert.equal(m.swapUnit('fm3', seen), null)
      assert.equal(m.swapUnit('axefxiii', seen), 'axefx3')
      assert.equal(m.swapUnit('am4', seen), 'am4')
    }
    /* The III's two NAM blocks, the first the preset does not hold. */
    assert.equal(m.namToPlace('fm9', [{ effectId: 58 }]), 206)
    assert.equal(m.namToPlace('fm9', [{ effectId: 206 }]), 207)
    assert.equal(m.namToPlace('fm9', [{ effectId: 206 }, { effectId: 207 }]), null)
    /* A refusal names the FM9 and its own firmware, never the AM4's. */
    const refused = m.swapRefused('fm9')
    assert.match(refused, /^The FM9 didn’t take the NAM block\./)
    assert.match(refused, /firmware 13\.00/)
    assert.doesNotMatch(refused, /AM4|Axe-Fx|\b3\.00/)
    assert.doesNotMatch(refused, /this phone/i)
    /* The swap asks lib/bluetooth whether an FM9 has shown one, at the door and in the swap itself. */
    assert.ok(flat(read('mobile/src/lib/ampToNamHere.js')).includes('const unit = swapUnit(getState().deviceSlug, fm9NamSeen())'))
    const door = flat(read('mobile/src/components/AmpToNam.js'))
    assert.ok(door.includes('const fm9Nam = useFm9Nam()'))
    assert.ok(door.includes("offered: typeof onSwapped === 'function' && ampToNamFor(allowed, block, slug, fm9Nam),"))
  })

  test('amp to NAM: the unit’s first NAM block the preset does not hold goes in, an AM4 only ever its first, and the cell’s cables are the ones to keep', async () => {
    const m = await import('../mobile/src/lib/ampToNam.js')
    assert.equal(m.namToPlace('axefx3', [{ effectId: 58 }]), 206)
    assert.equal(m.namToPlace('axefx3', [{ effectId: 58 }, { effectId: 206 }]), 207)
    assert.equal(m.namToPlace('axefx3', [{ effectId: 206 }, { effectId: 207 }]), null)
    assert.equal(m.namToPlace('am4', [{ effectId: 0x3a }]), 0xd1)
    assert.equal(m.namToPlace('am4', [{ effectId: 0xd1 }]), 0xd2, 'an AM4 with one NAM block is not given its second')
    assert.equal(m.namToPlace('am4', [{ effectId: 0xd2 }]), 0xd1)
    assert.equal(m.namToPlace('am4', [{ effectId: 0xd1 }, { effectId: 0xd2 }]), null, 'an AM4 is given a third NAM block')
    assert.equal(m.namToPlace('fm3', []), null)
    /* A row of an Axe-Fx III: Input, Drive, Amp, Cab, Output on row 3 (index 2), and a branch out of the amp into row 4. */
    const cells = [
      { row: 2, col: 0, effectId: 37, fromRows: [] },
      { row: 2, col: 1, effectId: 118, fromRows: [2] },
      { row: 2, col: 2, effectId: 58, fromRows: [2] },
      { row: 2, col: 3, effectId: 62, fromRows: [2] },
      { row: 3, col: 3, effectId: 70, fromRows: [2] },
      { row: 2, col: 4, effectId: 42, fromRows: [2, 3] }
    ]
    assert.deepEqual(m.swapPlan(cells, 58), {
      row: 2,
      col: 2,
      joins: [
        { srcRow: 2, srcCol: 1, destRow: 2 },
        { srcRow: 2, srcCol: 2, destRow: 2 },
        { srcRow: 2, srcCol: 2, destRow: 3 }
      ]
    })
    assert.equal(m.swapPlan(cells, 59), null)
    assert.equal(m.swapPlan(null, 58), null)
    /* An AM4's slots carry no cables. */
    assert.deepEqual(m.swapPlan([{ row: 0, col: 0, effectId: 0x76, fromRows: [] }, { row: 0, col: 1, effectId: 0x3a, fromRows: [] }], 0x3a), { row: 0, col: 1, joins: [] })
  })

  test('amp to NAM: it asks before anything is sent, reaches the unit by the chain editor’s own calls, and the pop-up becomes the NAM block’s with its captures open', async () => {
    const m = await import('../mobile/src/lib/ampToNam.js')
    const ask = m.swapAsk('Amp 1')
    assert.equal(ask.title, 'Swap Amp 1 for a NAM block?')
    assert.match(ask.body, /Amp 1 and its settings leave this preset/)
    assert.match(ask.body, /Nothing is saved until you save the preset/)
    /* Every word a player can be shown names no device in hand by a fixed word. */
    for (const w of [m.SWAP_LABEL, m.SWAP_SUB, m.SWAP_HAS_NAM, m.SWAP_NO_AMP, m.SWAP_NOT_READ, m.SWAP_MOVED, m.swapRefused('am4'), m.swapRefused('axefx3'), m.swapUnjoined(1), m.swapUnjoined(2), ask.body]) assert.doesNotMatch(w, /this phone/i)
    assert.match(m.swapUnjoined(1), /one cable/)
    assert.match(m.swapUnjoined(3), /3 cables/)
    const here = code(read('mobile/src/lib/ampToNamHere.js'))
    /* The unit is reached by the grid read, a block put in a cell and a cable, and nothing else of lib/device. */
    assert.equal(here.match(/^import \{ ([^}]*) \} from '\.\/device'$/m)?.[1], 'gridCells, idOf, placeBlock, setCable')
    /* Read first, the preset checked, the cell read back before it is called in, and only the cables found gone are sent. */
    const f = flat(here)
    assert.ok(f.indexOf('cells = await gridCells()') < f.indexOf('await placeBlock(plan.row, plan.col, nam)'))
    assert.ok(f.includes("if (getState().preset?.number !== n) return { ok: false, words: SWAP_MOVED }"))
    /* Read back; or where it could not be, the wire's own look at an AM4's slot. And one that never got through to an AM4 changed nothing, so the amp is not said to be gone. */
    assert.ok(f.includes('const landed = Array.isArray(after) ? after.some((c) => c && c.row === plan.row && c.col === plan.col && c.effectId === nam) : seenInSlot(r)'))
    assert.ok(f.includes("if (!landed) return { ok: false, words: notSwappedWords(r, { unit: getState().deviceName || 'AM4' }) ?? swapRefused(unit) }"))
    const { notSwappedWords, seenInSlot } = await import('../mobile/src/lib/chainAdd.js')
    assert.equal(notSwappedWords({ ok: false, arrived: false }, { unit: 'AM4' }), 'That didn’t get through to the AM4, so nothing was changed. Try again.')
    for (const other of [{ ok: false, arrived: true, refused: 'slot 1 holds Amp' }, { ok: false, refused: 'x' }, { ok: true, arrived: true }, null]) assert.equal(notSwappedWords(other), null)
    assert.deepEqual([{ ok: true, arrived: true }, { ok: true }, { ok: true, unread: true }, { ok: false, arrived: true }, null].map(seenInSlot), [true, false, false, false, false])
    assert.ok(f.includes("if (unit !== 'am4' && plan.joins.length) { const gone = missingJoins(after, plan.joins)"))
    assert.ok(f.includes('for (const j of gone) { if (getState().preset?.number !== n) break await setCable(j.srcRow, j.srcCol, j.destRow, true)'))
    /* The button asks first. */
    const door = flat(read('mobile/src/components/AmpToNam.js'))
    assert.ok(door.includes("Alert.alert(w.title, w.body, [ { text: w.no, style: 'cancel' }, { text: w.yes, style: 'destructive', onPress: go } ])"))
    assert.match(door, /label: busy \? SWAPPING : SWAP_SHORT, busy, said, onPress: ask \}/, 'the swap is sent on the first tap')
    assert.ok(door.includes('disabled={swap.busy} onPress={swap.onPress}'), 'the button over the channels sends it on the first tap, or twice')
    assert.equal(m.SWAP_SHORT, 'Swap for NAM')
    /* In Play's pop-up: its button under the amp's card with the knobs (test/gear-now.mjs), its own over the channels without them, and the NAM block's captures open once the pop-up is that block's. */
    const stage = flat(read('mobile/src/screens/Stage.js'))
    assert.ok(stage.includes('const ampSwap = useAmpSwap( block, onSwapped && ((id, note) => { openOn.current = id onSwapped(id, note) }) )'))
    assert.ok(stage.includes('onSwapped={(id) => setPicking(id)}'))
    assert.ok(stage.includes('{beside === ampSwap ? <AmpSwapDoor swap={ampSwap} button={false} /> : null}'), 'a swap the unit refused says nothing with the knobs up')
    assert.ok(stage.includes('{ampSwap.offered ? <AmpSwapDoor swap={ampSwap} /> : null}'))
    /* With a slim card its button is under the knobs, with the other swap. */
    assert.ok(stage.includes('{ampSwap.offered && beside !== ampSwap && !story ? <AmpSwapDoor swap={ampSwap} /> : null}'))
    /* Its state is the pop-up's, not the button's, which is drawn afresh at every channel and scene; and another block starts with none of its words. */
    assert.ok(door.includes("const id = block ? idOf(block) : null useEffect(() => setSaid(''), [id])"))
  })
}
