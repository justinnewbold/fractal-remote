import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/*
 * EVERY NAME A FILE IMPORTS FROM ANOTHER OF OURS IS ONE THAT FILE EXPORTS.
 *
 * lib/reviews asked lib/rig for `rigState`, which it has never had, and went
 * out in 3.0.50 that way: the phone's bundler hands over undefined for a name
 * that is not there and says nothing, so the count of days threw at its first
 * look and nobody was told. Its own test stood in a rig with a `rigState`.
 * Read as text, over every file of the phone app and the browser's.
 */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ENDINGS = ['', '.js', '.jsx', '.mjs', '/index.js', '/index.jsx']

function filesIn(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'ios' || name === 'android') continue
    const at = join(dir, name)
    if (statSync(at).isDirectory()) out.push(...filesIn(at))
    else if (/\.(js|jsx|mjs)$/.test(name)) out.push(at)
  }
  return out
}

const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const names = (list) => list.split(',').map((n) => n.trim()).filter(Boolean)

/** What a file exports: its names, and the files it passes on whole. */
export function exportsOf(source) {
  const s = bare(source)
  const out = new Set()
  for (const m of s.matchAll(/^\s*export\s+(?:async\s+)?(?:const|let|var|class|function\*?)\s+([\w$]+)/gm)) out.add(m[1])
  for (const m of s.matchAll(/^\s*export\s+(?:const|let|var)\s+[{[]([^=]*)[}\]]\s*=/gm)) for (const n of names(m[1])) out.add(n.split(':').pop().trim())
  for (const m of s.matchAll(/^\s*export\s*\{([^}]*)\}/gm)) for (const n of names(m[1])) out.add(n.split(/\s+as\s+/).pop().trim())
  for (const m of s.matchAll(/^\s*export\s+\*\s+as\s+([\w$]+)/gm)) out.add(m[1])
  if (/^\s*export\s+default\b/m.test(s)) out.add('default')
  return { names: out, whole: [...s.matchAll(/^\s*export\s+\*\s+from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1]) }
}

/** The names a file asks others for: `[{ from, name }]`, relative files only. */
export function importsOf(source) {
  const s = bare(source)
  const out = []
  for (const m of s.matchAll(/^\s*import\s+(?:([\w$]+)\s*,?\s*)?(?:\{([^{}]*)\}|\*\s+as\s+[\w$]+)?\s*from\s+['"](\.{1,2}\/[^'"]+)['"]/gm)) {
    for (const n of names(m[2] || '')) out.push({ from: m[3], name: n.split(/\s+as\s+/)[0].trim() })
    if (m[1]) out.push({ from: m[3], name: 'default' })
  }
  for (const m of s.matchAll(/^\s*export\s*\{([^{}]*)\}\s*from\s+['"](\.{1,2}\/[^'"]+)['"]/gm)) for (const n of names(m[1])) out.push({ from: m[2], name: n.split(/\s+as\s+/)[0].trim() })
  return out
}

const seen = new Map()
function reads(file) {
  if (!seen.has(file)) seen.set(file, exportsOf(readFileSync(file, 'utf8')))
  return seen.get(file)
}
const found = (from, dir) => ENDINGS.map((e) => resolve(dir, from) + e).find((p) => existsSync(p) && statSync(p).isFile())
function has(file, name, past = new Set()) {
  if (past.has(file)) return false
  past.add(file)
  const { names: own, whole } = reads(file)
  if (own.has(name)) return true
  return name !== 'default' && whole.some((w) => {
    const next = found(w, dirname(file))
    return !next || has(next, name, past)
  })
}

export function run(test) {
  test('every name a file imports from another of ours is one that file exports, at both ends', () => {
    /* It can tell: the import that went out in 3.0.50, and the shapes it has to read. */
    const kept = exportsOf("export const a = 1\nexport async function b() {}\nexport { c as d, e }\nexport const { f, g: h } = x\nexport default 1\nexport * from './y'\n/* export const no = 1 */")
    assert.deepEqual([...kept.names].sort(), ['a', 'b', 'd', 'default', 'e', 'f', 'h'])
    assert.deepEqual(kept.whole, ['./y'])
    assert.deepEqual(importsOf("import One, { two, three as four } from './z'\nexport { five } from './z'\nimport { no } from 'expo'"), [
      { from: './z', name: 'two' }, { from: './z', name: 'three' }, { from: './z', name: 'default' }, { from: './z', name: 'five' }
    ])

    const files = [join(ROOT, 'mobile/App.js'), ...filesIn(join(ROOT, 'mobile/src')), ...filesIn(join(ROOT, 'src')), ...filesIn(join(ROOT, 'shared'))]
    assert.ok(files.length > 300, `only ${files.length} files were read`)
    const missing = []
    let asked = 0
    for (const file of files) {
      for (const { from, name } of importsOf(readFileSync(file, 'utf8'))) {
        const target = found(from, dirname(file))
        if (!target || !/\.(js|jsx|mjs)$/.test(target)) continue
        asked += 1
        if (!has(target, name)) missing.push(`${file.slice(ROOT.length + 1)} asks ${from} for ${name}`)
      }
    }
    assert.ok(asked > 3000, `only ${asked} names were checked`)
    assert.deepEqual(missing, [])
  })
}
