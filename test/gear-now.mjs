/*
 * WHAT A HELD PEDAL REALLY IS (mobile/src/lib/gearNow.js, components/GearNow,
 * GearStory, ModelRows and PopModel, and screens/Edit BlockPanel, which draws
 * them): the card over its knobs, the story behind it, and the models to pick
 * from by picture. "Yes do 1 and 2 and then 5" (Justin, 31 December 2026).
 *
 * And the small pictures themselves (scripts/gear-thumbs.py), and the names
 * written short for a heading (src/data, lib/lineage realName).
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const at = (p) => new URL(`../${p}`, import.meta.url)
const read = (p) => readFileSync(at(p), 'utf8')
const json = (p) => JSON.parse(read(p))
const code = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ')
const flat = (s) => code(s).replace(/\s+/g, ' ')
const phone = (name) => import(`../mobile/src/lib/${name}.js`)

/* Every model each unit lists, by kind: the three big units' own tables, the AM4's, and the cabs. */
async function everyModel() {
  const [iii, fm3, fm9, am4, tools] = await Promise.all(['axefx3-knobs', 'fm3-knobs', 'fm9-knobs', 'am4-edit', 'gen3-tools'].map(phone))
  const all = {}
  const add = (kind, name) => name && (all[kind] ||= new Set()).add(name)
  for (const rosters of [iii.AXE3_ROSTERS, fm3.FM3_ROSTERS, fm9.FM9_ROSTERS]) for (const [kind, list] of Object.entries(rosters)) for (const m of list.filter(Boolean)) add(kind, m[1])
  for (const kind of ['amp', 'drive', 'compressor', 'wah', 'delay', 'reverb', 'chorus', 'flanger', 'phaser', 'tremolo', 'filter', 'enhancer', 'gate', 'geq']) for (const m of am4.modelsOf(kind) || []) add(kind, m.name)
  for (const unit of Object.values(Object.values(tools).find((t) => t?.fm3?.cabTypes) || {})) for (const m of unit.cabTypes || []) add('cab', m.name)
  return Object.fromEntries(Object.entries(all).map(([kind, names]) => [kind, [...names]]))
}

export async function run(test) {
  const g = await phone('gearNow')
  const card = (over) => g.gearCard({ slug: 'amp', name: 'Amp 1', channel: 'C', ...over })

  test('gear card: the real thing’s name and picture, the channel, and the unit’s own name for it', () => {
    assert.deepEqual(card({ model: 'Brit 800 2203 High' }), { big: 'Marshall JCM800 2203', second: 'Channel C · Brit 800 2203 High', third: '100 watt · ECC83 / EL34', picture: 'brit-800', tall: true, story: true })
    /* One family, two amplifiers: each says its own. */
    assert.equal(card({ model: 'Brit 800 2204 High' }).big, 'Marshall JCM800 2204')
    assert.match(card({ model: 'Brit 800 2204 High' }).third, /^50 watt/)
    assert.match(card({ model: 'Plexi 50W Jumped' }).third, /^50 watt/)
    assert.match(card({ model: 'Plexi 100W High' }).third, /^100 watt/)
    /* An AM4's spelling of the same amp, its compressors' own slug, and its drives by the names it gives them. */
    assert.equal(card({ model: 'Captain Hook 2' }).picture, 'capt-hook')
    assert.equal(card({ model: 'Captain Hook 2' }).big, card({ model: 'Capt Hook 2A' }).big)
    assert.equal(g.gearCard({ slug: 'compressor', channel: 'A', model: 'Dynami-Comp Classic' })?.big, 'MXR Dyna Comp')
    assert.equal(g.gearCard({ slug: 'drive', channel: 'A', model: 'Timothy' }).big, 'Paul Cochrane Timmy')
    /* Nobody's amp but Fractal's: its own name once, what it is, no picture, and nothing to open. */
    assert.deepEqual(card({ model: 'FAS Modern' }), { big: 'FAS Modern', second: 'Channel C', third: 'Fractal original · no real amp behind it', picture: null, tall: true, story: false })
    /* No channel given: only the name. And a model being changed to is said by its real name while the unit changes. */
    assert.equal(g.gearCard({ slug: 'drive', model: 'Klone Chiron' }).second, 'Klone Chiron')
    assert.equal(card({ model: 'FAS Modern', changing: 'Brit JM45' }).second, 'Changing to Marshall JTM45…')
    assert.equal(card({ model: 'FAS Modern', changing: 'FAS Brown' }).second, 'Changing to FAS Brown…')
    /* A type named for what it is says no more than it knows; one whose name says nothing is explained. */
    assert.deepEqual(g.gearCard({ slug: 'reverb', channel: 'A', model: 'Medium Plate' }), { big: 'Medium Plate', second: 'Channel A', third: '', picture: null, tall: false, story: false })
    assert.match(g.gearCard({ slug: 'filter', channel: 'A', model: 'Null' }).third, /^Flat: the sound passes through unchanged/)
    /* A spring reverb called after an amp is not shown as that amp. */
    assert.equal(g.gearCard({ slug: 'reverb', channel: 'A', model: 'Vibra-King' }).picture, null)
  })

  test('gear card: a NAM block says its capture, who made it and of what, and is never given an amp’s picture', () => {
    const nam = (head, slot = 43) => g.gearCard({ slug: 'nam', name: 'NAM 1', channel: 'A', capture: { slot, head } })
    assert.deepEqual(nam({ name: 'Jcm800', by: 'tonehunter', make: 'Marshall', model: 'JCM800 2203' }), { big: 'Jcm800', second: 'Channel A · capture 044', third: 'by tonehunter · Marshall JCM800 2203', picture: null, tall: true, story: false })
    /* Before its name is known, and a slot with nothing in it. */
    assert.deepEqual([nam(null).big, nam(null).second, nam(null).third], ['Capture 044', 'Channel A · capture 044', ''])
    assert.equal(nam({ empty: true, name: '<EMPTY>' }, 40).big, 'Empty slot')
    /* A cab on an impulse response is that response, not the cabinet it may be named like. */
    const ir = g.gearCard({ slug: 'cab', channel: 'B', model: '4x12 1960TV', ir: true })
    assert.deepEqual([ir.big, ir.third, ir.picture, ir.story], ['4x12 1960TV', 'Playing an impulse response', null, false])
    assert.equal(g.gearCard({ slug: 'cab', channel: 'B', model: '4x12 1960TV' }).big, 'Marshall 1960TV 4x12')
  })

  test('gear card: it is there from the moment a pedal is held, and gone only where the unit names nothing', async () => {
    assert.deepEqual(card({ reading: true }), { big: 'Amp 1', second: 'Channel C · reading…', third: '', picture: null, tall: true, story: false })
    assert.equal(card({}), null, 'a card that says only the title again')
    assert.equal(g.gearCard({ slug: 'mixer', name: 'Mixer 1', channel: 'A', reading: true }), null)
    assert.equal(g.gearCard(), null)
    /* Every kind a unit lists models of has the card at once, and a word of its own on the button that changes it. */
    for (const kind of [...Object.keys(await everyModel()), 'nam']) if (kind !== 'input') assert.ok(g.hasCard(kind) && g.changeLabel(kind) !== 'Change model', `${kind} has no card until it has been read`)
    for (const kind of ['mixer', 'looper', 'input', 'output', '', undefined, 'constructor']) assert.equal(g.hasCard(kind), false)
    assert.equal(g.changeLabel('amp'), 'Change amp')
    assert.equal(g.changeLabel('compressor'), 'Change compressor')
    assert.equal(g.changeLabel('nam'), 'Change capture')
  })

  test('gear story: the picture with its credit, the name, and something to read behind every picture shown', async () => {
    const s = g.gearStory('amp', 'Princetone 5F2', 'https://example.test/gear')
    assert.equal(s.big, 'Fender Tweed Princeton 5F2-A')
    assert.equal(s.unit, 'On your unit: Princetone 5F2')
    assert.equal(s.photo.src, 'https://example.test/gear/princetone.jpg')
    assert.ok(s.photo.credit && /^https:/.test(s.photo.rights) && s.about.length > 1)
    assert.equal(g.storyBack('Amp 1'), '‹ Back to Amp 1’s knobs')
    /* A channel on one with nothing written still says what it is. */
    const own = g.gearStory('amp', 'FAS Modern', 'https://example.test/gear')
    assert.deepEqual([own.big, own.unit, own.about, own.photo], ['FAS Modern', '', [], null])
    /* THE CREDIT IS ONE TAP FROM EVERY PICTURE: whatever a card shows a picture of opens, on every model every unit has. */
    const all = await everyModel()
    let pictures = 0
    for (const [slug, names] of Object.entries(all))
      for (const model of names) {
        const c = g.gearCard({ slug, channel: 'A', model })
        if (!c.picture) continue
        pictures += 1
        assert.ok(c.story && g.gearStory(slug, model, 'https://x').photo?.credit, `${model} shows a picture whose credit cannot be reached`)
      }
    assert.ok(pictures > 400, `only ${pictures} models have a picture`)
  })

  test('gear list: found by the real name or the unit’s, and up first what the block is on, then that amp’s others, then its maker’s', async () => {
    const amps = (await everyModel()).amp.map((name, value) => ({ name, value }))
    const found = (typed) => g.modelsFound('amp', amps, typed).map((m) => m.name)
    for (const typed of ['jcm800 2203', '2203 MARSHALL', 'brit 800 2203']) assert.ok(found(typed).includes('Brit 800 2203 High'), typed)
    assert.ok(found('dual rectifier').some((n) => /^Recto/.test(n)))
    assert.ok(found('marshall').length > 40 && !found('marshall').includes('FAS Modern'))
    assert.deepEqual(found('no such amp'), [])
    /* With or without the apostrophe. */
    const drives = [{ name: "Box o' Crunch", value: 1 }]
    for (const typed of ['box o’', "box o'", 'box o']) assert.equal(g.modelsFound('drive', drives, typed).length, 1, typed)

    const near = g.modelsNear('amp', amps, 'Brit 800 2203 High').map((m) => m.name)
    assert.equal(near[0], 'Brit 800 2203 High')
    assert.ok(/^Brit 800/.test(near[1]) && near.indexOf('Brit 800 2204 High') < near.indexOf('Plexi 100W High'), 'the same amp’s others are not next')
    assert.ok(near.indexOf('Plexi 100W High') < near.indexOf('Recto1 Orange Normal'))
    /* The same models and no more; the rest in the unit's own order; and that order whole where nothing is known of it. */
    assert.deepEqual([...near].sort(), amps.map((m) => m.name).sort())
    const rest = near.filter((n) => /^Recto/.test(n))
    assert.deepEqual(rest, amps.map((m) => m.name).filter((n) => /^Recto/.test(n)))
    assert.deepEqual(g.modelsNear('amp', amps, ''), amps)
    assert.deepEqual(g.modelsNear('amp', null, 'x'), [])

    assert.deepEqual(g.modelRow('amp', { name: 'Brit JM45' }), { big: 'Marshall JTM45', small: 'Brit JM45', picture: 'brit-jm45' })
    assert.deepEqual(g.modelRow('amp', { name: 'FAS Modern' }), { big: 'FAS Modern', small: 'Fractal original · no real amp behind it', picture: null })
    assert.deepEqual(g.modelRow('reverb', { name: 'Medium Plate' }), { big: 'Medium Plate', small: '', picture: null })
    assert.match(g.WHOSE_PICTURES, /cropped.*Settings → Amp & pedal names/)
  })

  test('gear names: a real one for every amp, drive and cab that has one, short enough to head a card, and none made up for the rest', async () => {
    const { realName } = await phone('lineage')
    const all = await everyModel()
    /* Fractal's own designs, which are nobody else's: no real name may be given one. */
    const OWN = {
      amp: ['Big Hair', 'Brit Brown', 'Supertweed', 'Tube Pre', ...all.amp.filter((n) => /^FAS /.test(n))],
      drive: ['Bit Crusher', 'FAS Boost', 'FAS LED-Drive', 'FET Boost', 'FET Preamp', 'Hard Fuzz', 'Mid Boost', 'Shimmer Drive', 'Tape Distortion'],
      cab: []
    }
    for (const [slug, own] of Object.entries(OWN)) assert.deepEqual(all[slug].filter((n) => !realName(slug, n)).sort(), own.sort(), `the ${slug}s with no real name are not Fractal’s own`)
    const rows = ['amp-types', 'drive-types', 'cab-types', 'amp-lineage'].flatMap((f) => json(`src/data/${f}.json`)).concat(Object.values(json('src/data/effect-lineage.json')).flat())
    const reals = rows.flatMap((r) => [r, ...(r.variants || [])]).filter((r) => 'real' in r)
    assert.ok(reals.length > 250)
    for (const { real } of reals) assert.ok(real === real.trim() && real.length > 2 && real.length <= 34, `“${real}” does not fit a card`)
    /* A part of a family begins as the family does, or as another unit spells it, or nothing would ever find it. */
    for (const r of rows) for (const v of r.variants || []) assert.ok([r.family, ...(r.also || [])].some((f) => v.starts.toLowerCase().startsWith(f.toLowerCase())), `${v.starts} is under ${r.family}`)
    /* Both ends read the same names. */
    const web = await import('../src/lib/lineage.js')
    for (const slug of ['amp', 'drive', 'cab', 'wah', 'comp']) for (const n of all[slug] || []) assert.equal(web.realName(slug, n), realName(slug, n))
  })

  test('gear pictures: one small square for each, cut from the picture as it stands, and every one of them in the list', () => {
    const list = read('mobile/src/lib/gearThumbs.js')
    const imported = [...list.matchAll(/^import (g\d+) from '\.\.\/\.\.\/assets\/gear\/([^']+)\.jpg' \/\/ ([0-9a-f]{12})$/gm)].map(([, id, name, mark]) => ({ id, name, mark }))
    const named = Object.fromEntries([...list.matchAll(/^ {2}'([^']+)': (g\d+),?$/gm)].map(([, name, id]) => [name, id]))
    const pictures = Object.values(json('src/data/gear-photos.json')).map((p) => p.file.replace(/\.jpg$/, '')).sort()
    assert.deepEqual(imported.map((i) => i.name).sort(), pictures, 'a picture has no small one, or a small one no picture: run npm run gear:thumbs')
    assert.deepEqual(readdirSync(at('mobile/assets/gear')).filter((f) => f !== 'README.md').map((f) => f.replace(/\.jpg$/, '')).sort(), pictures)
    /* By the name the app looks a model's picture up by. */
    for (const [key, p] of Object.entries(json('src/data/gear-photos.json'))) assert.equal(`${key}.jpg`, p.file, `${key} is kept under another name`)
    let all = 0
    for (const { id, name, mark } of imported) {
      assert.equal(named[name], id, `${name} is listed as another picture`)
      assert.equal(createHash('sha256').update(readFileSync(at(`public/gear/${name}.jpg`))).digest('hex').slice(0, 12), mark, `${name} has changed since its small one was cut: run npm run gear:thumbs`)
      const small = readFileSync(at(`mobile/assets/gear/${name}.jpg`))
      all += small.length
      assert.ok(small.length < 30 * 1024, `${name} is ${small.length} bytes`)
      /* Its size, out of the JPEG's own frame header. */
      let i = 2
      while (small[i] === 0xff && !(small[i + 1] >= 0xc0 && small[i + 1] <= 0xc2)) i += 2 + small.readUInt16BE(i + 2)
      assert.deepEqual([small.readUInt16BE(i + 5), small.readUInt16BE(i + 7)], [240, 240], `${name} is not 240 by 240`)
    }
    assert.ok(all < 3 * 1024 * 1024, `the small pictures are ${Math.round(all / 1024)} KB, downloaded by every phone`)
    /* The list is a bundler's: only what draws a picture asks for it, so the rules can be run without one. */
    const users = ['components', 'screens', 'lib'].flatMap((d) => readdirSync(at(`mobile/src/${d}`)).map((f) => `mobile/src/${d}/${f}`)).filter((f) => f.endsWith('.js') && /from '[^']*gearThumbs'/.test(read(f)))
    assert.deepEqual(users, ['mobile/src/components/GearPicture.js', 'mobile/src/components/GearStory.js'])
    assert.ok(existsSync(at('scripts/gear-thumbs.py')) && json('package.json').scripts['gear:thumbs'] === 'python3 scripts/gear-thumbs.py')
  })

  test('gear card: short of height it is the slim one, so the knobs are on screen without a scroll', () => {
    /* The pop-up: every phone upright has the tall one (an iPhone SE is 667 points), every phone on its side the slim one. */
    for (const h of [667, 693, 740, 852, 956, 1180]) assert.equal(g.slimCard(h, true), false, `a pop-up ${h} tall`)
    for (const h of [320, 360, 402, 440]) assert.equal(g.slimCard(h, true), true, `a pop-up ${h} tall`)
    /* The big screen's panel has what is left of Play's rows: the Duo and a Pixel Fold opened, an iPad mini and an 11-inch iPad on their side, and the 13-inch. */
    for (const h of [669, 673, 744, 834]) assert.equal(g.slimCard(h, false), true, `a panel in ${h}`)
    for (const h of [1024, 1032]) assert.equal(g.slimCard(h, false), false, `a panel in ${h}`)
    /* One word for the whole of it: who asks the window hands it down. */
    assert.match(flat(read('mobile/src/screens/Stage.js')), /const slim = useSlimCard\(true\)/)
    assert.match(flat(read('mobile/src/components/PanelDoors.js')), /const slim = useSlimCard\(false\)/)
    assert.match(flat(read('mobile/src/components/BlockSide.js')), /slim=\{doors\.slim\} beside=\{doors\.beside\}/)
    assert.match(flat(read('mobile/src/components/PopKnobs.js')), /slim=\{slim\} beside=\{beside\}/)
    /* The same card, smaller: no word on it that the tall one has not, and the channel's button is lit beside it. */
    const card = flat(read('mobile/src/components/GearNow.js'))
    assert.match(card, /channel: slim \? '' : channel/)
    assert.match(card, /\{card\.third && !slim \? \(/)
    assert.equal(g.CHANGE_SHORT, 'Change')
    /* The story's name is over its picture there, and under it where both fit. */
    assert.match(flat(read('mobile/src/components/GearStory.js')), /\{slim \? called : null\} \{photo \? \(.*\{slim \? null : called\} \{specs/)
    /* A name is never broken inside a number: "Fender Bassman 5F6-" over "A" on a 375-point iPhone. Drawn so, and found and said as it was. */
    assert.equal(g.unbroken('Fender Bassman 5F6-A'), 'Fender Bassman 5F6\u2011A')
    assert.equal(g.unbroken(null), '')
    for (const [f, n] of [['GearNow', 'card.big'], ['ModelRows', 'row.big'], ['GearStory', 'big']]) assert.ok(read(`mobile/src/components/${f}.js`).includes(`{unbroken(${n})}`), `${f} breaks a name at its hyphen`)
    for (const f of ['PopModel', 'CapturePicker']) assert.match(read(`mobile/src/components/${f}.js`), /<Press grow=\{!slim\} label=\{slim \? CHANGE_SHORT : changeLabel\((slug|'nam')\)\} accessibilityLabel=\{changeLabel\((slug|'nam')\)\} height=\{44\}/)
  })

  test('gear card: under it, Change and the one other thing most wanted on that kind of block', async () => {
    const { T3K_QUICK } = await phone('tone3000Words')
    const src = flat(read('mobile/src/components/PanelDoors.js'))
    const rule = src.match(/export const besideChange = (\(\{ slug, amp, library, browse, swap, slim = false \}\) => .*?: null) export function/)
    assert.ok(rule, 'besideChange moved')
    // eslint-disable-next-line no-new-func
    const beside = new Function('hasCard', 'T3K_QUICK', `return ${rule[1]}`)(g.hasCard, T3K_QUICK)
    const [no, amp, swap] = [{ offered: false }, { offered: true, label: 'Swap for NAM' }, { offered: true, label: 'Swap pedal' }]
    const browse = () => {}
    assert.equal(beside({ slug: 'amp', amp, library: no, browse, swap }), amp)
    assert.equal(beside({ slug: 'amp', amp: no, library: no, browse, swap }), swap, 'an FM3’s amp, which has no NAM to be swapped for')
    assert.deepEqual(beside({ slug: 'nam', amp: no, library: { offered: true }, browse, swap }), { label: 'TONE3000', onPress: browse })
    assert.equal(beside({ slug: 'drive', amp: no, library: no, browse, swap }), swap)
    /* Beside a slim card every swap is under the knobs, which keep their room; TONE3000 stays, whose block has no pages. */
    assert.equal(beside({ slug: 'amp', amp, library: no, browse, swap, slim: true }), null)
    assert.equal(beside({ slug: 'drive', amp: no, library: no, browse, swap, slim: true }), null)
    assert.equal(beside({ slug: 'nam', amp: no, library: { offered: true }, browse, swap, slim: true }).label, 'TONE3000')
    /* No card, so no row: a mixer's swap is under its knobs, as it was. */
    assert.equal(beside({ slug: 'mixer', amp: no, library: no, browse, swap }), null)
    assert.equal(beside({ slug: 'drive', amp: no, library: no, browse, swap: no }), null)
  })

  test('gear card: drawn in the hold pop-up and the big screen’s panel from what the block’s own read said, and never on the Edit screen', () => {
    const edit = flat(read('mobile/src/screens/Edit.js'))
    const panel = edit.slice(edit.indexOf('export function BlockPanel('), edit.indexOf('function BlockColour('))
    assert.match(panel, /const carded = usePopNow\(\) && panel && !knobless/)
    /* A cab is named by its cab state alone: its `type` is the Preamp Type. */
    assert.match(panel, /const onNow = \(block\.slug === 'cab' \? cabNow\?\.name : type\?\.name\) \|\| ''/)
    assert.match(panel, /const cardNow = carded \? \( <GearNow slim=\{slim\} slug=\{block\.slug\} name=\{titled\(block\.name\)\} channel=\{block\.channel\} model=\{onNow\} slot=\{capturing \?\? capture\?\.slot\} reading=\{!answered && !missed\} changing=\{changing\} ir=\{!!cabNow\?\.legacy\} onStory=\{\(\) => onStory\(true\)\} \/>/)
    /* Over the pages and the knobs; its second button there without the first. */
    assert.ok(panel.indexOf('{cardNow}') > 0 && panel.indexOf('{cardNow}') < panel.indexOf('pages.map((pg) =>'), 'the card is not over the knobs')
    assert.match(panel, /\{slim \? \( <View style=\{\{ flexDirection: 'row', alignItems: 'center', gap: space\.sm \}\}> \{cardNow\} \{changeButton\} <\/View> \) : \( cardNow \)\} \{\(changeButton && !slim\) \|\| beside \? \( <View style=\{\{ flexDirection: 'row', gap: space\.sm \}\}> \{slim \? null : changeButton\} \{beside \? <Press grow label=\{beside\.label\} height=\{44\} disabled=\{!!beside\.busy\} onPress=\{beside\.onPress\} \/> : null\} <\/View> \) : null\}/)
    /* The list is offered from the moment the block is held, and no longer once the unit has named nothing, or listed nothing. */
    assert.match(panel, /const offersModels = carded && \(answered \? !!\(block\.slug === 'cab' \? cab : type\?\.name\) && \(models\.length > 0 \|\| !listed\) : hasCard\(block\.slug\)\)/)
    assert.match(panel, /disabled=\{!models\.length \|\| !!restoring \|\| !!changing\}/)
    /* The story takes the knobs' place with everything read kept, after every hook has run, and its Back is the knobs. */
    assert.match(panel, /if \(carded && story\) \{ return \( <View style=\{\{ gap: space\.md \}\}> \{channelRow\} <GearStory slim=\{slim\} slug=\{block\.slug\} name=\{titled\(block\.name\)\} model=\{onNow\} onBack=\{\(\) => onStory\(false\)\} \/> <\/View> \) \}/)
    const after = panel.slice(panel.indexOf('if (carded && story) {'))
    assert.doesNotMatch(after, /\buse[A-Z]\w*\(/, 'a hook is called after the story’s return')
    /* Nothing of it reaches the unit but a capture's name, which its list asks for. */
    const asks = { GearNow: ['captureListHere'], GearStory: [], GearPicture: [], ModelRows: [], PopModel: [], CardPress: [] }
    for (const [name, allowed] of Object.entries(asks)) {
      const libs = [...read(`mobile/src/components/${name}.js`).matchAll(/from '\.\.\/lib\/([^']+)'/g)].map((m) => m[1])
      assert.deepEqual(libs.filter((l) => /^(device|rig|bluetooth|relay|remote|captureListHere)/.test(l)), allowed, `components/${name} asks the unit for something`)
    }
    assert.doesNotMatch(read('mobile/src/lib/gearNow.js'), /from '\.\/(device|rig|bluetooth|relay)/)
  })

  test('gear card: the pop-up and the panel keep the story, from its own top, until another pedal is held', () => {
    const stage = flat(read('mobile/src/screens/Stage.js'))
    const sheet = stage.slice(stage.indexOf('function ChannelSheet('), stage.indexOf('export const DOWN_DIM'))
    assert.match(sheet, /const \[story, setStory\] = useState\(false\) useEffect\(\(\) => setStory\(false\), \[here\]\)/)
    const side = flat(read('mobile/src/components/BlockSide.js'))
    assert.match(side, /const \[story, setStory\] = useState\(false\) useEffect\(\(\) => setStory\(false\), \[eid\]\)/)
    /* From its top without the page made afresh, which would read the block again. */
    assert.match(flat(read('mobile/src/components/Sheet.js')), /const scroller = useRef\(null\) useEffect\(\(\) => scroller\.current\?\.scrollTo\?\.\(\{ y: 0, animated: false \}\), \[page\]\)/)
    assert.match(side, /useEffect\(\(\) => page\.current\?\.scrollTo\?\.\(\{ y: 0, animated: false \}\), \[story\]\)/)
    assert.equal(g.KNOBS_NOTE, 'Knobs and channel')
    assert.notEqual(g.STORY_NOTE, g.KNOBS_NOTE)
  })

  test('gear card: a channel tap leaves the pop-up up, with the card on the channel tapped, for every account since 2.6.8', async () => {
    const n = await phone('popNow')
    assert.equal(n.popStaysOpen({ knobs: true, on: true }), true)
    assert.equal(n.popStaysOpen({ knobs: false, on: true }), false)
    assert.equal(n.popStaysOpen({ knobs: true, on: false }), false)
    assert.equal(n.popStaysOpen(), false)
    assert.match(read('mobile/src/lib/features.js'), /export const POP_NOW_PLAYING_FOR_EVERYONE = true\n/)
    assert.match(read('mobile/src/lib/usePopNow.js'), /return POP_NOW_PLAYING_FOR_EVERYONE \|\| his/)
    assert.match(read('mobile/src/screens/Stage.js'), /writeChannel\(picking, ch\)\n[^\n]*\n\s*const shown = chainNow\.elsewhere \|\| chainNow\.outline \? null : blocks\.find\(\(b\) => sameBlock\(b, picking\)\) \|\| null\n\s*if \(!popStaysOpen\(\{ knobs: popKnobsFor\(popKnobs, shown\), on: popNowOn \}\)\) setPicking\(null\)/, 'a channel tap keeps a pop-up up that drew no knobs for the block held (knobs: false), with no card in it')
  })

  test('gear list: a pick from a held pedal is Edit’s own, and the way back is kept for it', () => {
    const list = read('mobile/src/components/PopModel.js')
    assert.match(list, /m\.value === current\?\.value \? onOpen\(false\) : onPick\(m\)/, 'a tap on the model it is already on sends it again')
    /* The Undo Edit offers after a pick has somewhere to live: only for the block and the load it was made under. */
    const pop = read('mobile/src/components/PopKnobs.js')
    assert.match(pop, /modelUndo=\{modelUndo && modelUndo\.eid === eid && modelUndo\.rev === bufferRev \? modelUndo\.snap : null\}/)
    assert.match(pop, /restoring=\{restoring\[eid\] \|\| null\}/)
    assert.match(pop, /undoSaid=\{undoSaid && undoSaid\.eid === eid && undoSaid\.rev === bufferRev \? undoSaid : null\}/)
  })
}
