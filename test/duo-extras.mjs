/*
 * THE iPHONE DUO'S EXTRAS AND THEIR SWITCH (mobile/src/lib/duoExtras.js).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

export async function run(test) {
  const d = await import('../mobile/src/lib/duoExtras.js')
  const box = () => {
    const m = new Map()
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) }
  }

  test('duo extras: only an iPhone with the strip down one side, on a window showing two sides', async () => {
    const fold = await import('../mobile/src/lib/foldSeam.js')
    assert.equal(d.STRIP_LEAST, fold.STRIP_LEAST)
    assert.equal(d.duoOpened({ os: 'ios', big: true, left: 0, right: 84 }), true)
    assert.equal(d.duoOpened({ os: 'ios', big: true, left: 84, right: 0 }), true)
    /* An iPhone on its side keeps the same down both; an iPad keeps none; closed it is not big. */
    assert.equal(d.duoOpened({ os: 'ios', big: true, left: 59, right: 59 }), false)
    assert.equal(d.duoOpened({ os: 'ios', big: true, left: 0, right: 0 }), false)
    assert.equal(d.duoOpened({ os: 'ios', big: false, left: 0, right: 84 }), false)
    /* Never an Android fold or tablet. */
    assert.equal(d.duoOpened({ os: 'android', big: true, left: 0, right: 84 }), false)
  })

  test('duo extras: the switch is on until switched off, and the kept tool is one that may come back', () => {
    const s = box()
    assert.equal(d.loadDuoExtras(s), true)
    d.saveDuoExtras(false, s)
    assert.equal(d.loadDuoExtras(s), false)
    d.saveDuoExtras(true, s)
    assert.equal(d.loadDuoExtras(s), true)
    assert.equal(d.loadDuoTool(s), null)
    d.saveDuoTool('setlists', s)
    assert.equal(d.loadDuoTool(s), 'setlists')
    /* Never the tuner (it is switched on at the unit) and never a held block's knobs. */
    d.saveDuoTool('tuner', s)
    assert.equal(d.loadDuoTool(s), null)
    assert.equal(d.DUO_KEEPS.includes('tuner'), false)
  })

  test('duo extras: opened with Play alone, the last tool comes back; never off, for another account, over another screen or for a tool not on offer', () => {
    const ask = (over) => d.duoOpensWith({ allowed: true, on: true, opened: true, screen: 'stage', kept: 'presets', offered: ['edit', 'setlists', 'presets', 'tuner'], ...over })
    assert.equal(ask(), 'presets')
    assert.equal(ask({ on: false }), null)
    assert.equal(ask({ allowed: false }), null)
    assert.equal(ask({ opened: false }), null)
    assert.equal(ask({ screen: 'settings' }), null)
    assert.equal(ask({ kept: null }), null)
    assert.equal(ask({ kept: 'tuner' }), null)
    assert.equal(ask({ kept: 'notes' }), null)
  })

  test('duo extras: a tool beside Play is kept, one closed with Done is forgotten, and the tuner changes nothing', () => {
    assert.equal(d.duoKeeps({ was: null, now: 'edit' }), 'edit')
    assert.equal(d.duoKeeps({ was: 'edit', now: null }), '')
    assert.equal(d.duoKeeps({ was: 'edit', now: 'tuner' }), undefined)
    assert.equal(d.duoKeeps({ was: 'tuner', now: null }), undefined)
    assert.equal(d.duoKeeps({ was: null, now: null }), undefined)
  })

  test('duo extras: his account only in the app and in Settings', () => {
    const app = read('mobile/App.js')
    assert.match(app, /const duoOn = sidesAdmin && loadDuoExtras\(sync\)/)
    assert.match(app, /duoOpensWith\(\{ allowed: sidesAdmin, on: duoOn, opened, screen, kept: duoKept, offered: toolsOffered \}\)/)
    assert.match(app, /if \(!duoOn \|\| !duoNow\) return/)
    const set = read('mobile/src/screens/Settings.js')
    assert.match(set, /const duoMine = useBluetoothAdmin\(\) && Platform\.OS === 'ios' && deviceKind\(\) !== 'ipad'/)
    assert.match(set, /\{duoMine \? <Choice on=\{duoExtras\} label=\{DUO_EXTRAS_LABEL\}/)
  })
  test('duo extras: each of the nine has a switch of its own, on until switched off, and the first is the old switch', () => {
    assert.deepEqual(d.DUO_EXTRAS.map((x) => x.name), ['open', 'sheets', 'settings', 'gig', 'tiles', 'stack', 'editSpread', 'stageSpread', 'laptop'])
    for (const x of d.DUO_EXTRAS) assert.ok(x.label && x.sub, `${x.name} has no words`)
    const s = box()
    for (const x of d.DUO_EXTRAS) assert.equal(d.loadDuoExtra(x.name, s), true)
    d.saveDuoExtra('gig', false, s)
    assert.equal(d.loadDuoExtra('gig', s), false)
    for (const x of d.DUO_EXTRAS) if (x.name !== 'gig') assert.equal(d.loadDuoExtra(x.name, s), true, `${x.name} went off with gig`)
    /* 'open' is the switch that was there first, under the key it always had. */
    d.saveDuoExtras(false, s)
    assert.equal(d.loadDuoExtra('open', s), false)
    assert.equal(d.loadDuoExtra('sheets', s), true)
  })

  test('duo extras: a pop-up comes up over the half last touched, the second by default, and nowhere without halves', () => {
    assert.equal(d.sheetHalf({}), null)
    assert.equal(d.sheetHalf({ first: 0, second: 400, x: 10 }), null)
    assert.deepEqual(d.sheetHalf({ first: 430, second: 437, left: 0, x: 100 }), { at: 0, width: 430 })
    assert.deepEqual(d.sheetHalf({ first: 430, second: 437, left: 0, x: 600 }), { at: 430, width: 437 })
    assert.deepEqual(d.sheetHalf({ first: 430, second: 437, left: 0 }), { at: 430, width: 437 })
    /* With the strip on the left, the first half starts after it. */
    assert.deepEqual(d.sheetHalf({ first: 430, second: 437, left: 84, x: 200 }), { at: 84, width: 430 })
    assert.deepEqual(d.sheetHalf({ first: 430, second: 437, left: 84, x: 600 }), { at: 514, width: 437 })
  })

  test('duo extras: Gig and Preset tiles are offered beside Play only where the app says so, and every other piece is gated to the Duo opened on his account', async () => {
    const two = await import(`data:text/javascript;base64,${Buffer.from(read('mobile/src/lib/twoSides.js').replace(/^import [^\n]*\n/gm, '')).toString('base64')}`).catch(() => null)
    if (two) {
      assert.deepEqual(two.sideTools({ editOpens: true, presetsOffered: true, tunerOffered: true, notesOffered: true }).filter((t) => t === 'tiles' || t === 'gig'), [])
      assert.deepEqual(two.sideTools({ tilesOffered: true, gigOffered: true }).filter((t) => t === 'tiles' || t === 'gig'), ['tiles', 'gig'])
    }
    const app = read('mobile/App.js')
    assert.match(app, /const duoHas = \(name\) => sidesAdmin && duoNow && loadDuoExtra\(name, sync\)/)
    assert.match(app, /const SettingsPage = duoHas\('settings'\) && frame \? DuoSettings : Settings/)
    assert.match(app, /setDuoHalves\(duoSheets && duoSplit \? /)
    assert.match(app, /tilesOffered: duoTiles && \(demo \|\| link\.link === 'connected'\),\n\s*gigOffered: duoGig,/)
    assert.match(app, /if \(\(screen === 'gig' && !\(duoGig && twoSidesUp\)\) \|\| \(screen === 'tiles' && !\(duoTiles && twoSidesUp\)\)\) \{/)
    /* The sheet asks only as it opens, and is the sheet it always was where there are no halves. */
    const sheet = read('mobile/src/components/Sheet.js')
    assert.match(sheet, /if \(open\) setHalf\(halfForSheet\(\)\)/)
    /* The two new sides send only what Play sends: its own step and its own load. */
    const sides = read('mobile/src/components/DuoSides.js')
    assert.doesNotMatch(sides, /from '\.\.\/lib\/(rig|relay|bleWire|link)'/)
    assert.match(sides, /playHands\(\)\?\.goTo\?\.\(/)
    assert.match(sides, /playHands\(\)\?\.step\?\.\(/)
    /* Settings' list half hands each pick over before anything is drawn, and is untouched without `pane`. */
    const set = read('mobile/src/screens/Settings.js')
    assert.match(set, /if \(pane !== 'list' \|\| page === null\) return\n\s*onPick\?\.\(page\)\n\s*setPage\(null\)/)
    assert.match(set, /DUO_EXTRAS\.filter\(\(x\) => x\.name !== 'open'\)\.map\(/)
  })

  test('duo top and bottom, Edit and Stage view across the fold: the rules, and wired for his account only', async () => {
    const d = await import('../mobile/src/lib/duoStack.js')
    /* Upright and wide is the Duo opened with its fold across the middle; never an iPad, an iPhone upright, or anything wider than tall. */
    assert.equal(d.duoUpright({ os: 'ios', width: 669, height: 951 }), true)
    assert.equal(d.duoUpright({ os: 'ios', pad: true, width: 820, height: 1180 }), false, 'an iPad upright was taken for the Duo')
    assert.equal(d.duoUpright({ os: 'ios', width: 440, height: 956 }), false, 'an iPhone upright was taken for the Duo')
    assert.equal(d.duoUpright({ os: 'ios', width: 951, height: 669 }), false)
    assert.equal(d.duoUpright({ os: 'android', width: 673, height: 841 }), false)
    /* The line on the fold: the middle of the whole screen, counted from where the frame starts, each side clear of it. */
    const st = d.stackSplit({ screen: 951, top: 100, height: 800 })
    assert.deepEqual(st, { play: Math.round(475.5 - 100 - d.FOLD_BAND), tool: Math.round(800 - 375.5 - d.FOLD_BAND), band: d.FOLD_BAND })
    assert.equal(d.stackSplit({ screen: 951, top: 460, height: 400 }), null, 'a fold above the frame was given a side')
    assert.equal(d.stackSplit({ screen: 0, top: 0, height: 800 }), null)
    const cols = d.foldColumns({ screen: 951, x: 0, width: 951 })
    assert.deepEqual(cols, { first: Math.round(475.5 - d.FOLD_BAND), second: Math.round(951 - 475.5 - d.FOLD_BAND), band: d.FOLD_BAND })
    assert.equal(d.foldColumns({ screen: 951, x: 0, width: 400 }), null, 'a fold outside the area was split')
    /* Wired: his account, the switch, and the old side-by-side as it was for everybody else. */
    const app = read('mobile/App.js')
    assert.match(app, /const stacked = sidesAdmin && duoUprightHere\(frame \|\| \{\}\) && loadDuoExtra\('stack', sync\)/)
    assert.match(app, /const editSpread = duoHas\('editSpread'\) && sideFull && sideTool === 'edit' && duoSplit \?/)
    assert.match(app, /stageSpread=\{sidesAdmin && loadDuoExtra\('stageSpread', sync\)\}/)
    const sides = read('mobile/src/components/Sides.js')
    assert.match(sides, /const upDown = stacked && beside/)
    assert.match(sides, /flexDirection: upDown \? 'column-reverse' : 'row'/)
    const stage = read('mobile/src/screens/Stage.js')
    assert.match(stage, /spread=\{stageSpread && viewFold\}/, 'Stage view spreads where Play has no fold')
    const edit = read('mobile/src/screens/Edit.js')
    assert.match(edit, /if \(!spread \|\| !knobsPanel\) return pageView/, 'Edit off the Duo is not the page it was')
  })
}
