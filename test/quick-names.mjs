/*
 * Two of Justin's asks of 20 December 2026: an unnamed scene is called "Scene 1" on its tile, at a
 * name's size, and a Quick build names an unnamed preset after its number.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

export function run(test) {
  test('an unnamed scene is called Scene 1, Scene 2 and on, on Play’s tiles and in Stage view; a named one keeps its name', async () => {
    const { sceneTileName } = await import('../mobile/src/lib/sceneTileName.js')
    assert.equal(sceneTileName([], 0), 'Scene 1')
    assert.equal(sceneTileName(['', '  ', 'Lead'], 1), 'Scene 2')
    assert.equal(sceneTileName(['', '', 'Lead'], 2), 'Lead')
    assert.equal(sceneTileName(null, 3), 'Scene 4')
    const stage = read('mobile/src/screens/Stage.js')
    assert.match(stage, /label=\{sceneTileName\(sceneNames, i\)\}/, 'Play’s scene tile does not name an unnamed scene')
    assert.match(stage, /const name = sceneTileName\(sceneNames, i\)/, 'the tiles’ shared name size leaves out the Scene N names')
    assert.equal((read('mobile/src/components/StageView.js').match(/label=\{sceneTileName\(sceneNames, i\)\}/g) || []).length, 2)
  })

  test('a Quick build names a preset with no name “Preset N”, and never writes over a name', async () => {
    const { autoName } = await import('../mobile/src/lib/quickBuild.js')
    assert.equal(autoName('', 101), 'Preset 101')
    assert.equal(autoName('Empty', 101), 'Preset 101')
    assert.equal(autoName('<EMPTY>', 7), 'Preset 7')
    assert.equal(autoName(null, 0), 'Preset 0')
    assert.equal(autoName('Hello Test', 101), null)
    assert.equal(autoName('', null), null)
    const qb = read('mobile/src/components/QuickBuild.js')
    assert.match(qb, /const auto = onRename && on === 'same' && !landed\.unread && landed\.landed\.some\(\(p\) => !p\.end\) \? autoName\(getState\(\)\.preset\?\.name, n\) : null/)
    assert.match(qb, /await setPresetName\(auto\)\n\s+notePresetName\(auto\)/)
  })
}
