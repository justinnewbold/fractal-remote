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
}
