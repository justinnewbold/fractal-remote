/**
 * THE BLOCKS THE ENGINE HAS NO NAME FOR, ON PLAY IN THE BROWSER AND THE
 * COMPUTER'S OWN WINDOW (shared/own-blocks.mjs, src/components/Gig.jsx).
 *
 * "Nam blocks are showing in the APP but not computer" (Justin, 13 November
 * 2026, the computer app's window on his Raspberry Pi with an Axe-Fx III on
 * a preset called NAM, and no NAM tile). The phone names an Axe-Fx III's
 * NAM block and five more for itself; this end drew only blocks with a slug.
 * Now Play here names them from the same list: the same ids, names and
 * pictures as the phone's, his account first, and a New block still to
 * everything else on the page.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const flat = (s) => s.replace(/\s+/g, ' ')
const code = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')

const own = () => import('../shared/own-blocks.mjs')

/** An Axe-Fx III's chain as the engine sends it: its own blocks with their place, on and off, channel and id, and no slug. */
const III = () => [
  { slug: 'comp', name: 'Comp 1', effectId: 46, bypassed: false, channel: 'A', row: 1, col: 1 },
  { slug: '', name: 'eid_206', effectId: 206, bypassed: false, channel: 'B', row: 1, col: 2 },
  { slug: '', name: 'eid_207', effectId: 207, bypassed: true, channel: 'A', row: 1, col: 3 },
  { slug: '', name: 'eid_195', effectId: 195, bypassed: false, channel: 'A', row: 1, col: 4 },
  { slug: '', name: 'eid_134', effectId: 134, bypassed: true, channel: 'A', row: 1, col: 5 },
  { slug: '', name: 'eid_143', effectId: 143, bypassed: false, channel: 'A', row: 1, col: 6 },
  { slug: '', name: 'eid_170', effectId: 170, bypassed: false, channel: 'A', row: 1, col: 7 },
  { slug: '', name: 'eid_202', effectId: 202, bypassed: false, channel: 'A', row: 1, col: 8 },
  /* The preset's Performance page, and a block nobody has a name for: neither is one of these. */
  { slug: '', name: 'eid_201', effectId: 201, bypassed: false, channel: 'A', row: 2, col: 1 },
  { slug: '', name: 'eid_240', effectId: 240, bypassed: false, channel: 'A', row: 2, col: 2 },
  { slug: 'cab', name: 'Cab 1', effectId: 62, bypassed: false, channel: 'A', row: 1, col: 9 }
]

export function run(test) {
  test('the list is the phone’s own: the same ids, the same names and the same borrowed pictures, on an FM9 and an Axe-Fx III', async () => {
    const { OWN_BLOCKS, OWN_ICON, ownBlock } = await own()
    const { catalogFor } = await import('../mobile/src/lib/gen3Catalog.js')
    const { OWN_FAMILIES } = await import('../mobile/src/lib/ownBlocks.js')
    const { PHONE_ONLY } = await import('../mobile/src/lib/blockIcons.js').catch(() => ({ PHONE_ONLY: null }))
    assert.deepEqual(Object.keys(OWN_BLOCKS), ['fm9', 'axefxiii'])
    for (const [unitSlug, unit] of [['fm9', 'fm9'], ['axefxiii', 'axefx3']]) {
      /* Every block the phone names for itself on this unit, by its id, is named the same here. */
      const phones = catalogFor(unit).filter((b) => OWN_FAMILIES.includes(b.slug))
      assert.ok(phones.length > 0, unit)
      for (const b of phones) assert.deepEqual(ownBlock(unitSlug, b.page), { slug: b.slug, name: b.name }, `${unit} ${b.page}`)
      /* And nothing here that the phone does not name. */
      const ids = OWN_BLOCKS[unitSlug].flatMap((fam) => Array.from({ length: fam.count }, (_, i) => fam.id + i))
      assert.deepEqual(ids.slice().sort((a, b) => a - b), phones.map((b) => b.page).sort((a, b) => a - b), unit)
    }
    assert.deepEqual(ownBlock('axefxiii', 206), { slug: 'nam', name: 'NAM 1' })
    assert.deepEqual(ownBlock('axefxiii', 207), { slug: 'nam', name: 'NAM 2' })
    assert.deepEqual(ownBlock('axefxiii', 134), { slug: 'vocoder', name: 'Vocoder' })
    /* An FM9 has the III's two NAM ids since its firmware 13.00 (December 2026), named the same; no other unit has any of them. */
    assert.deepEqual(ownBlock('fm9', 206), { slug: 'nam', name: 'NAM 1' })
    assert.deepEqual(ownBlock('fm9', 207), { slug: 'nam', name: 'NAM 2' })
    assert.equal(ownBlock('fm9', 208), null)
    /* Never offered to add on an FM9 here: this end cannot tell an FM9 on older firmware, which has no such block. */
    assert.deepEqual(
      OWN_BLOCKS.fm9.filter((fam) => fam.listed === false).map((fam) => [fam.id, fam.slug, fam.count]),
      [[206, 'nam', 2]]
    )
    assert.ok(OWN_BLOCKS.axefxiii.every((fam) => fam.listed !== false), 'an Axe-Fx III block is left out of its add-list')
    /* The FM9 still has no IR Player or Dynamic Distortion. */
    for (const not of [195, 202]) assert.equal(ownBlock('fm9', not), null, String(not))
    for (const other of ['fm3', 'am4', 'vp4', 'axefxii', '', null, undefined]) assert.equal(ownBlock(other, 206), null, String(other))
    for (const not of [201, 174, 208, 205, 199, 144, 133, '206', 206.5, null]) assert.equal(ownBlock('axefxiii', not), null, String(not))

    /* The pictures: the phone's own choice, read from its file (it imports pictures, so it is read as text where it cannot be loaded). */
    const phoneIcons = PHONE_ONLY || Function(`return (${/export const PHONE_ONLY = Object\.freeze\((\{[^}]*\})\)/.exec(read('mobile/src/lib/blockIcons.js'))[1]})`)()
    assert.deepEqual({ ...OWN_ICON }, { ...phoneIcons })
    /* Each is a picture this end has, and the browser's lookup falls back to it. */
    const icons = read('src/lib/blockIcons.js')
    const files = /const FILES = \{([^}]*)\}/.exec(icons)[1].split(',').map((s) => s.trim())
    for (const pic of Object.values(OWN_ICON)) assert.ok(files.includes(pic), pic)
    assert.match(flat(code(icons)), /const name = blockIconName\(slug\) \|\| OWN_ICON\[String\(slug \|\| ''\)\.toLowerCase\(\)\] \|\| null/)
    /* And a colour of its own at this end already. */
    const palettes = read('src/lib/blockPalettes.js')
    for (const slug of Object.keys(OWN_ICON)) assert.match(palettes, new RegExp(`\\b${slug}: '#[0-9a-f]{6}'`), slug)
  })

  test('Play’s chain names them by effect id, keeps each a New block, and leaves every other unnamed block alone', async () => {
    const { nameOwnBlocks } = await own()
    const { isNewBlock, markNewBlocks } = await import('../shared/new-block.mjs')
    const chain = III()
    const named = nameOwnBlocks(chain, 'axefxiii', true)
    assert.notEqual(named, chain)
    assert.deepEqual(
      named.map((b) => [b.effectId, b.slug, b.name]),
      [
        [46, 'comp', 'Comp 1'],
        [206, 'nam', 'NAM 1'],
        [207, 'nam', 'NAM 2'],
        [195, 'irplayer', 'IR Player 1'],
        [134, 'vocoder', 'Vocoder'],
        [143, 'crossover', 'Crossover 2'],
        [170, 'tonematch', 'Tone Match'],
        [202, 'dynadist', 'Dynamic Distortion 1'],
        [201, '', 'eid_201'],
        [240, '', 'eid_240'],
        [62, 'cab', 'Cab 1']
      ]
    )
    /* What the unit said of each is carried as it came: on and off, channel, place. */
    const nam2 = named.find((b) => b.effectId === 207)
    assert.deepEqual([nam2.bypassed, nam2.channel, nam2.row, nam2.col], [true, 'A', 1, 3])
    /* Still a New block to everything that moves or edits the chain, and marked as Play's. */
    for (const b of named.filter((x) => [206, 207, 195, 134, 143, 170, 202].includes(x.effectId))) {
      assert.equal(b.unknown, true, b.name)
      assert.equal(b.onPlay, true, b.name)
      assert.equal(isNewBlock(b), true, b.name)
    }
    /* The chain handed in is not changed: the rest of the page keeps its New blocks. */
    assert.deepEqual(chain, III())
    assert.deepEqual(nameOwnBlocks(markNewBlocks(III()), 'axefxiii', true).map((b) => b.slug), named.map((b) => b.slug))

    /* The same list back, the very same, where there is nothing to do. */
    assert.equal(nameOwnBlocks(chain, 'axefxiii', false), chain)
    assert.equal(nameOwnBlocks(chain, 'axefxiii', undefined), chain)
    assert.equal(nameOwnBlocks(chain, 'axefxiii', 'yes'), chain)
    for (const other of ['fm3', 'am4', 'vp4', '', null]) assert.equal(nameOwnBlocks(chain, other, true), chain, String(other))
    const plain = [{ slug: 'amp', name: 'Amp 1', effectId: 58 }, { slug: '', name: 'eid_240', effectId: 240 }]
    assert.equal(nameOwnBlocks(plain, 'axefxiii', true), plain)
    assert.equal(nameOwnBlocks(null, 'axefxiii', true), null)
    /* An FM9 gets its four families: NAM (firmware 13.00) is named and switched where the unit lists it, and the III's IR Player and Dynamic Distortion are not. */
    const fm9 = nameOwnBlocks(chain, 'fm9', true)
    assert.deepEqual(
      fm9.filter((b) => b.onPlay).map((b) => b.name),
      ['NAM 1', 'NAM 2', 'Vocoder', 'Crossover 2', 'Tone Match']
    )
    for (const b of fm9.filter((x) => x.slug === 'nam')) {
      assert.equal(b.unknown, true, b.name)
      assert.equal(isNewBlock(b), true, b.name)
    }
    assert.deepEqual([fm9.find((b) => b.effectId === 207).bypassed, fm9.find((b) => b.effectId === 206).channel], [true, 'B'])
    for (const not of [195, 202]) assert.equal(fm9.find((b) => b.effectId === not).slug, '', String(not))
    /* The computer's name for the unit, squeezed the way the page squeezes it. */
    const { deviceSlug } = await import('../shared/device-slug.mjs')
    assert.equal(deviceSlug('Axe-Fx III'), 'axefxiii')
    assert.equal(deviceSlug('FM9'), 'fm9')
  })

  test('open to everybody since 2.0.0 (17 November 2026); closed, his account alone and nobody else’s Play, signed out or the demo’s, changes', async () => {
    const { OWN_BLOCKS_ON_THE_WEB_FOR_EVERYONE, ownBlocksOpenTo } = await own()
    const { ADMINS } = await import('../shared/admin.mjs')
    assert.equal(OWN_BLOCKS_ON_THE_WEB_FOR_EVERYONE, true)
    /* As it stands: every account, signed out and the demo too. */
    assert.equal(ownBlocksOpenTo(ADMINS[0]), true)
    for (const other of ['11111111-2222-3333-4444-555555555555', '', null, undefined]) assert.equal(ownBlocksOpenTo(other), true, String(other))
    /* Closed again: his account alone. */
    assert.equal(ownBlocksOpenTo(ADMINS[0], false), true)
    for (const other of ['11111111-2222-3333-4444-555555555555', '', null, undefined]) assert.equal(ownBlocksOpenTo(other, false), false, String(other))
    /* Only `true` opens it. */
    assert.equal(ownBlocksOpenTo(null, true), true)
    assert.equal(ownBlocksOpenTo(null, 'true'), false)
  })

  test('only Play asks it: the page’s own chain, Edit, the chain editor and the report still see a New block', () => {
    const app = flat(code(read('src/App.jsx')))
    const gig = flat(code(read('src/components/Gig.jsx')))
    /* Play is told who it is open to, by the account the Developer rows go by. */
    assert.match(app, /ownOpen=\{ownBlocksOpenTo\(link\.account\?\.id\)\}/)
    assert.equal((app.match(/ownBlocksOpenTo/g) || []).length, 4, 'the import, Play’s one prop and the chain editor’s two (it is mounted twice)')
    /* And names the chain it draws, once, off by default. */
    assert.match(gig, /sideways = false, ownOpen = false, headSlot = null,/)
    assert.match(gig, /const blocks = useMemo\( \(\) => nameOwnBlocks\(allBlocks, deviceKey, ownOpen\)\.filter\(\(b\) => b\.slug && !STAGE_HIDDEN\.includes\(b\.slug\)\), \[allBlocks, deviceKey, ownOpen\] \)/)
    assert.equal((gig.match(/nameOwnBlocks/g) || []).length, 2, 'the import and the one chain Play draws')
    /* Nothing else on this end reads the list: no other screen, and never the state the page keeps. */
    for (const f of ['src/components/Console.jsx', 'src/lib/deviceState.js', 'shared/new-block.mjs', 'shared/grid-plan.mjs']) {
      assert.ok(!/own-blocks|nameOwnBlocks|ownBlocksOpenTo/.test(read(f)), f)
    }
    /* The list imports the account check and nothing else, so it brings nothing new into the computer app. */
    assert.equal(read('shared/own-blocks.mjs').match(/^import .*$/gm).join('\n'), "import { isAdmin } from './admin.mjs'")
    /* Nothing under mobile/ imports it: the phone has its own (lib/ownBlocks), and this one is the computer's. */
    for (const f of ['mobile/src/lib/ownBlocks.js', 'mobile/src/lib/ownBlocksHere.js', 'mobile/src/lib/blockIcons.js']) assert.ok(!/own-blocks/.test(read(f)), f)
  })

  test('the chain editor’s list has them, and one in the chain is the editor’s to move and remove: the phone’s own rule, for the same accounts', async () => {
    /*
     * "Looks like NAM blocks and some others are missing from the chain
     * editor when adding new blocks not currently in the chain" (Justin, 15
     * November 2026). The engine's list of blocks to add has none of these
     * in it; its route that places a block takes any effect id.
     */
    const { ownInPalette, ownInChainEditor, nameOwnBlocks, OWN_BLOCKS } = await own()
    const phone = await import('../mobile/src/lib/ownBlocks.js')
    const fromEngine = () => [
      { page: 58, name: 'Amp 1', slug: 'amp', family: 'amp' },
      { page: 62, name: 'Cab 1', slug: 'cab', family: 'cab' }
    ]
    /* The same list as the phone makes of the same one, on each unit, entry for entry. */
    for (const unit of ['axefxiii', 'fm9']) {
      assert.deepEqual(ownInPalette(fromEngine(), unit, true), phone.ownInPalette(fromEngine(), unit, true), unit)
      assert.ok(ownInPalette(fromEngine(), unit, true).length > 2, unit)
    }
    assert.deepEqual(ownInPalette(fromEngine(), 'axefxiii', true).slice(2).map((b) => b.page), [134, 142, 143, 170, 195, 196, 197, 198, 202, 203, 206, 207])
    assert.deepEqual(ownInPalette(fromEngine(), 'axefxiii', true).find((b) => b.page === 207), { page: 207, name: 'NAM 2', slug: 'nam', family: 'nam' })
    /* An FM9's list here never gains NAM (listed: false): its three families alone. The phone gives it NAM only once an FM9 has listed one on that device (fm9Nam), which this end cannot know. */
    assert.deepEqual(ownInPalette(fromEngine(), 'fm9', true).slice(2).map((b) => b.page), [134, 142, 143, 170])
    assert.deepEqual(phone.ownInPalette(fromEngine(), 'fm9', true, false).slice(2).map((b) => b.page), [134, 142, 143, 170])
    assert.deepEqual(phone.ownInPalette(fromEngine(), 'fm9', true, true).slice(2).map((b) => b.page), [134, 142, 143, 170, 206, 207])
    assert.deepEqual(phone.ownInPalette(fromEngine(), 'fm9', true, true).find((b) => b.page === 206), { page: 206, name: 'NAM 1', slug: 'nam', family: 'nam' })
    for (const seen of [undefined, null, 'yes', 1]) assert.deepEqual(phone.ownInPalette(fromEngine(), 'fm9', true, seen).slice(2).map((b) => b.page), [134, 142, 143, 170], String(seen))
    /* The III's NAM is offered whatever an FM9 has shown. */
    assert.deepEqual(phone.ownInPalette(fromEngine(), 'axefxiii', true, false).slice(2).map((b) => b.page), [134, 142, 143, 170, 195, 196, 197, 198, 202, 203, 206, 207])
    /* Nothing twice, and the very same list back for every other unit, an account not shown them, and a list that failed. */
    const has206 = [...fromEngine(), { page: 206, name: 'NAM', slug: 'nam', family: 'nam' }]
    assert.equal(ownInPalette(has206, 'axefxiii', true).filter((b) => b.page === 206).length, 1)
    const list = fromEngine()
    for (const unit of ['fm3', 'am4', 'vp4', 'axefxii', '', null]) assert.equal(ownInPalette(list, unit, true), list, String(unit))
    for (const open of [false, undefined, null, 'yes', 1]) assert.equal(ownInPalette(list, 'axefxiii', open), list, String(open))
    const empty = []
    assert.equal(ownInPalette(empty, 'axefxiii', true), empty)
    assert.equal(ownInPalette(undefined, 'axefxiii', true), undefined)

    /* In the chain: as the engine sends it (no slug), named and made the editor's own in one step; the stranger and the Performance page stay as they were. */
    const { lanesFor } = await import('../shared/grid-plan.mjs')
    const { markNewBlocks } = await import('../shared/new-block.mjs')
    const chain = markNewBlocks(III())
    const forEditor = ownInChainEditor(chain, 'axefxiii', true)
    const caps = { grid: { rows: 6, cols: 14 } }
    const row1 = (blocks) => lanesFor(blocks, caps).find((l) => l.row === 1)
    assert.deepEqual(row1(chain).blocks.map((b) => b.name), ['Comp 1', 'Cab 1'], 'the chain as the page keeps it changed')
    assert.deepEqual(row1(forEditor).blocks.map((b) => b.name), ['Comp 1', 'NAM 1', 'NAM 2', 'IR Player 1', 'Vocoder', 'Crossover 2', 'Tone Match', 'Dynamic Distortion 1', 'Cab 1'])
    assert.equal(row1(forEditor).held.length, 0)
    assert.deepEqual(lanesFor(forEditor, caps).find((l) => l.row === 2).held.map((b) => b.effectId), [201, 240])
    /* The names Play gives them, and only `unknown` differs from Play's copy. */
    const onPlay = nameOwnBlocks(chain, 'axefxiii', true)
    for (const b of forEditor.filter((x) => x.onPlay)) assert.deepEqual({ ...b, unknown: true }, onPlay.find((x) => x.effectId === b.effectId))
    assert.equal(chain.find((b) => b.effectId === 206).slug, '', 'the page’s own chain was named in place')
    /* The same chain back where it is not open, on another unit, and where there is none of them. */
    for (const open of [false, undefined, null, 'yes']) assert.equal(ownInChainEditor(chain, 'axefxiii', open), chain, String(open))
    assert.equal(ownInChainEditor(chain, 'fm3', true), chain)
    /* An FM9's NAM block in the chain is the editor's to move and remove, though it is never offered here. */
    const fm9Editor = ownInChainEditor(chain, 'fm9', true)
    assert.deepEqual(fm9Editor.filter((b) => b.slug === 'nam').map((b) => [b.effectId, b.name, b.unknown]), [[206, 'NAM 1', false], [207, 'NAM 2', false]])
    /* The phone's side: an FM9's NAM block is named in a grid read's log line, and through the computer it turns its knobs (the III's list) where the account has them; the FM9's other own blocks still have none. */
    assert.equal(phone.ownCellName({ effectId: 206 }, 'fm9'), 'NAM 1')
    assert.equal(phone.ownCellName({ effectId: 195 }, 'fm9'), null)
    for (const knobs of [true, 'nam']) assert.equal(phone.turnsThroughComputer('fm9', 'nam', knobs), true, String(knobs))
    assert.equal(phone.turnsThroughComputer('fm9', 'nam', false), false)
    for (const slug of ['vocoder', 'crossover', 'tonematch']) assert.equal(phone.turnsThroughComputer('fm9', slug, true), false, slug)
    const phoneFm9 = phone.nameOwnBlocks(markNewBlocks(III()), 'fm9', true, 'nam')
    assert.deepEqual(phoneFm9.filter((b) => b.slug === 'nam').map((b) => [b.name, b.turns === true, b.knobs]), [['NAM 1', true, undefined], ['NAM 2', true, undefined]])
    assert.equal(phoneFm9.find((b) => b.effectId === 134).knobs, false)
    assert.deepEqual(phone.nameOwnBlocks(markNewBlocks(III()), 'fm9', true, false).filter((b) => b.slug === 'nam').map((b) => b.knobs), [false, false])
    const plain = [{ slug: 'amp', name: 'Amp 1', effectId: 58, row: 1, col: 1 }]
    assert.equal(ownInChainEditor(plain, 'axefxiii', true), plain)
    assert.ok(Object.keys(OWN_BLOCKS).length === 2)

    /* Where it is asked: the editor alone, told the unit and the account by the page, at both places it is mounted. */
    const editor = flat(code(read('src/components/GridEditor.jsx')))
    assert.match(editor, /export default function GridEditor\(\{ blocks: asRead, capabilities, busy, onError, onChanged, deviceKey = null, ownOpen = false(?:, admin = false(?:, onReread = null)?)? \}\) \{ const blocks = useMemo\(\(\) => ownInChainEditor\(asRead, deviceKey, ownOpen\), \[asRead, deviceKey, ownOpen\]\) const withOwn = \(list\) => ownInPalette\(list, deviceKey, ownOpen\)/)
    assert.equal((editor.match(/const list = withOwn\(Array\.isArray\(res\) \? res : \[\]\)/g) || []).length, 2, 'the list is read somewhere that leaves them out')
    assert.equal((editor.match(/await blockCatalog\(\)/g) || []).length, 2)
    assert.ok(!/\basRead\b/.test(editor.slice(editor.indexOf('const withOwn'))), 'the editor reads the chain as it came somewhere')
    const app = flat(code(read('src/App.jsx')))
    assert.equal((app.match(/<GridEditor blocks=\{blocks\} capabilities=\{device\?\.capabilities\} deviceKey=\{currentDeviceSlug\(\)\} ownOpen=\{ownBlocksOpenTo\(link\.account\?\.id\)\} busy=\{busy\}/g) || []).length, 2)
    assert.equal((app.match(/<GridEditor /g) || []).length, 2)
  })
}
