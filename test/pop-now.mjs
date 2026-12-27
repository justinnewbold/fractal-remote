/*
 * The hold pop-up's line that says what the channel is playing (lib/popNow),
 * and the pop-up staying up through a channel tap where that line is.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

export async function run(test) {
  const n = await import('../mobile/src/lib/popNow.js')

  test('pop now: the line names the channel and its capture or model, and is nothing where neither is known', () => {
    assert.equal(n.popNowLine({ channel: 'D', capture: '044 Jcm800' }), 'Channel D · 044 Jcm800')
    assert.equal(n.popNowLine({ channel: 'A', model: 'Brit 800' }), 'Channel A · Brit 800')
    assert.equal(n.popNowLine({ model: 'Plate' }), 'Plate')
    /* A capture wins over a model; blanks are nothing. */
    assert.equal(n.popNowLine({ channel: 'B', capture: '001 X', model: 'Y' }), 'Channel B · 001 X')
    assert.equal(n.popNowLine({ channel: 'B' }), '')
    assert.equal(n.popNowLine({ channel: 'B', capture: '  ', model: undefined }), '')
    assert.equal(n.popNowLine(), '')
  })

  test('pop now: a channel tap leaves the pop-up up only with knobs and the line, and it is every account’s since 2.6.8', () => {
    assert.equal(n.popStaysOpen({ knobs: true, on: true }), true)
    assert.equal(n.popStaysOpen({ knobs: false, on: true }), false)
    assert.equal(n.popStaysOpen({ knobs: true, on: false }), false)
    assert.equal(n.popStaysOpen(), false)
    assert.match(read('mobile/src/lib/features.js'), /export const POP_NOW_PLAYING_FOR_EVERYONE = true\n/)
    assert.match(read('mobile/src/lib/usePopNow.js'), /return POP_NOW_PLAYING_FOR_EVERYONE \|\| his/)
    const stage = read('mobile/src/screens/Stage.js')
    assert.match(stage, /writeChannel\(picking, ch\)\n[^\n]*\n\s*const shown = chainNow\.elsewhere \|\| chainNow\.outline \? null : blocks\.find\(\(b\) => sameBlock\(b, picking\)\) \|\| null\n\s*if \(!popStaysOpen\(\{ knobs: popKnobsFor\(popKnobs, shown\), on: popNowOn \}\)\) setPicking\(null\)/, 'a channel tap keeps a pop-up up that drew no knobs for the block held (knobs: false), with no line in it')
    /* Drawn only in the pop-up's own knobs (`bare`), once the block has answered, from what its read said: nothing new is asked of the block. */
    const edit = read('mobile/src/screens/Edit.js')
    assert.match(edit, /const popNow = usePopNow\(\) && bare\n/)
    assert.match(edit, /\{popNow && answered && !popPick \? <PopNow channel=\{block\.channel\} slot=\{block\.slug === 'nam' \? capture\?\.slot : null\} model=\{block\.slug === 'nam' \? '' : current\?\.name\} \/> : null\}/)
    /* The line's own file reaches a unit only for a capture's name. */
    const comp = read('mobile/src/components/PopNow.js')
    assert.deepEqual([...comp.matchAll(/from '\.\.\/lib\/([^']+)'/g)].map((m) => m[1]).sort(), ['captureList', 'captureListHere', 'popNow', 'theme'])
  })

  test('pop model: the line is a button for a block with a model to change, never a cab or a NAM block, and the way back is kept for it', () => {
    const type = { value: 3, name: 'Micro Boost' }
    assert.equal(n.popModelFor({ slug: 'drive', type }), true)
    assert.equal(n.popModelFor({ slug: 'amp', type }), true)
    for (const no of [{ slug: 'cab', type }, { slug: 'nam', type }, { slug: 'drive', type: null }, { slug: 'drive', type: { value: 3 } }, { type }, undefined]) assert.equal(n.popModelFor(no), false)
    assert.equal(n.popModelSub(), 'Pick another model ▾')
    assert.equal(n.popModelSub('Rat Distortion'), 'Changing to Rat Distortion…')
    assert.equal(n.popModelTitle('Drive'), 'Drive models')
    /* It asks and never writes: a pick is Edit's own. */
    const comp = read('mobile/src/components/PopModel.js')
    assert.doesNotMatch(comp, /lib\/device|lib\/rig/)
    assert.match(comp, /m\.value === current\?\.value \? onOpen\(false\) : onPick\(m\)/, 'a tap on the model it is already on sends it again')
    /* The Undo Edit offers after a pick has somewhere to live: only for the block and the load it was made under. */
    const pop = read('mobile/src/components/PopKnobs.js')
    assert.match(pop, /modelUndo=\{modelUndo && modelUndo\.eid === eid && modelUndo\.rev === bufferRev \? modelUndo\.snap : null\}/)
    assert.match(pop, /restoring=\{restoring\[eid\] \|\| null\}/)
    assert.match(pop, /undoSaid=\{undoSaid && undoSaid\.eid === eid && undoSaid\.rev === bufferRev \? undoSaid : null\}/)
  })
}
