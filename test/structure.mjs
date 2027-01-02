/**
 * Structural checks on App.jsx.
 *
 * Three bugs this session were about where things were rather than what they
 * did, and all sixty logic tests passed through every one: panels rendering in
 * Edit while every announcement said Library, the error banner living inside
 * Design so failures anywhere else were silent, and four props dropped while
 * rewriting a view.
 *
 * These read the source rather than mount it. That is a deliberate trade —
 * App.jsx cannot be imported by node, because the mock device imports JSON —
 * and it is enough, because the failures were all visible in the structure. A
 * panel in the wrong block, a missing prop and a banner nested inside a
 * conditional are all things you can see without a browser.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
/* The grid rules both apps share, so the checks below can RUN them rather than
   read them out of whichever file happens to hold them this month. */
import { cableColumns, doubtfulWrite, toWireCell as wireCell } from '../shared/grid-plan.mjs'
import { linkTone, linkWord, toneOfRemote } from '../shared/link-word.mjs'
import { describeLink } from '../src/lib/link.js'
/* Used by the one check below that reads the TEST files rather than the app. */
import { parse } from '@babel/parser'
import babelTraverse from '@babel/traverse'

/* CommonJS interop: @babel/traverse's default export is on `.default` under
   some resolutions and is the module itself under others. */
const traverse = babelTraverse.default || babelTraverse

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
/* The Ask button's rule lives in a module so it can be asserted as behaviour
   rather than as a line of App.jsx that a comment could impersonate. */
const play = await import('../src/lib/playMode.js')

/** Everything rendered inside one view's conditional block. */
function view(name) {
  const start = src.indexOf(`view === '${name}' ? (`)
  assert.notEqual(start, -1, `no ${name} view found`)

  /*
   * Ends at the next view, or at the sheets that follow the last one. It used
   * to end at a trailing `<section hidden=`, which Phase 4 deleted — without
   * this the final view's segment ran to the end of the file and every
   * placement assertion silently started reading components in no view at all.
   */
  const rest = src.slice(start + 20)
  const next = rest.search(/\{status === 'live' && view === '|\{status === 'live' \? \(|Sheets\. Things you open/)
  return rest.slice(0, next === -1 ? undefined : next)
}

/** Everything rendered inside one sheet, asserted against the sheet itself. */
function sheet(title) {
  const at = src.indexOf(`title="${title}"`)
  assert.notEqual(at, -1, `no sheet titled ${title}`)
  const open = src.lastIndexOf('<Sheet', at)
  const shut = src.indexOf('</Sheet>', at)
  assert.ok(open !== -1 && shut > open, `the ${title} sheet is not closed`)
  return src.slice(open, shut)
}

const components = (segment) => [...new Set([...segment.matchAll(/<([A-Z]\w+)/g)].map((m) => m[1]))]

/**
 * The props of a component, as written.
 *
 * Not a regex to the first `>`: props hold arrow functions, and `(a, b) =>`
 * contains a `>` that ends the match early — which had this reporting a missing
 * onError on a component that plainly has one. So it walks the braces instead
 * and stops at the `>` that is actually outside them.
 */
function tag(segment, name) {
  const at = segment.search(new RegExp(`<${name}\\b`))
  if (at === -1) return null
  let depth = 0
  for (let i = at + name.length + 1; i < segment.length; i++) {
    const ch = segment[i]
    if (ch === '{') depth++
    else if (ch === '}') depth--
    else if (ch === '>' && depth === 0) return segment.slice(at, i)
  }
  return null
}

/**
 * The props a component actually declares, read from its own signature.
 *
 * Written after passing <Cost writes={...} /> — a prop that component has never
 * had. It rendered nothing, forever, silently. Comparing what a call site
 * passes against what the component destructures catches invented props and
 * renamed ones, which no amount of reading the call site will.
 */
function declaredProps(component) {
  // A component may be a named export of a differently-named file, so find the
  // file that declares it rather than assuming the two match.
  const dir = new URL('../src/components/', import.meta.url)
  let src = null
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.jsx')) continue
    const body = readFileSync(new URL(file, dir), 'utf8')
    if (new RegExp(`function ${component}\\s*\\(`).test(body)) {
      src = body
      break
    }
  }
  if (!src) return null
  const m = src.match(new RegExp(`function ${component}\\s*\\(\\s*\\{([^}]*)\\}`, 's'))
  if (!m) return null
  return m[1]
    .split(',')
    .map((x) => x.split(/[=:]/)[0].trim())
    .filter(Boolean)
}

/*
 * THE BROWSER'S COLOURS PAGE, DRAWN: src/components/Colours.jsx and the
 * colour sheet, bundled by esbuild (which Vite already brings) with the real
 * React, the real colours and the real looks, and drawn to markup by React's
 * own server renderer. One bundle, so the page, the store it reads and the
 * renderer share one React and one set of colours; `looks` and `setDevice`
 * come out of the same bundle, so a test can put an AM4 on before it draws.
 * The one stand-in is react-dom's portal, which has no page to portal into
 * here: the panel is drawn where it stands. Effects do not run in a server
 * render, so this is the first frame — what is on the screen before anything
 * is pressed.
 */
async function coloursOnABench() {
  const { build } = await import('esbuild')
  const root = fileURLToPath(new URL('../', import.meta.url))
  const out = await build({
    stdin: {
      contents: `
        export { renderToStaticMarkup } from 'react-dom/server'
        export { createElement } from 'react'
        export { default as Colours } from './src/components/Colours.jsx'
        export { default as ColourSheet } from './src/components/ColourSheet.jsx'
        export * as looks from './src/lib/looks.js'
        export * as page from './src/lib/colourPage.js'
        export { LOOKS } from './src/lib/blockPalettes.js'
        export { setDevice } from './shared/device-word.mjs'
      `,
      resolveDir: root,
      loader: 'js'
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    jsx: 'automatic',
    loader: { '.png': 'empty', '.js': 'jsx' },
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'portal-in-place',
        setup(b) {
          b.onResolve({ filter: /^react-dom$/ }, () => ({ path: 'react-dom', namespace: 'bench' }))
          b.onLoad({ filter: /.*/, namespace: 'bench' }, () => ({ contents: 'export const createPortal = (node) => node', loader: 'js' }))
        }
      }
    ]
  })
  const dir = mkdtempSync(join(tmpdir(), 'colours-page-'))
  const file = join(dir, 'bench.cjs')
  writeFileSync(file, out.outputFiles[0].text)
  try {
    const bench = createRequire(import.meta.url)(file)
    const kept = {}
    bench.looks.loadLooks({ getItem: (k) => (k in kept ? kept[k] : null), setItem: (k, v) => (kept[k] = String(v)) })
    bench.looks.setColourUnit(null)
    /* The panel names the page's body as where it portals to; here there is no page. */
    bench.draw = (component, props) => {
      const had = 'document' in globalThis
      if (!had) globalThis.document = { body: null }
      try {
        return bench.renderToStaticMarkup(bench.createElement(component, props))
      } finally {
        if (!had) delete globalThis.document
      }
    }
    return bench
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/*
 * SETTINGS' SECTION AND PAGE HEAD, DRAWN: src/components/SetupGroup.jsx and
 * SetupHead.jsx, bundled by esbuild with the real React and drawn by React's
 * own server renderer, as the colours page is above. The first frame only:
 * what is on the screen before anything is pressed.
 */
async function setupOnABench() {
  const { build } = await import('esbuild')
  const root = fileURLToPath(new URL('../', import.meta.url))
  const out = await build({
    stdin: {
      contents: `
        export { renderToStaticMarkup } from 'react-dom/server'
        export { createElement } from 'react'
        export { default as SetupGroup } from './src/components/SetupGroup.jsx'
        export { default as SetupHead } from './src/components/SetupHead.jsx'
      `,
      resolveDir: root,
      loader: 'js'
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    jsx: 'automatic',
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' }
  })
  const dir = mkdtempSync(join(tmpdir(), 'setup-bench-'))
  const file = join(dir, 'bench.cjs')
  writeFileSync(file, out.outputFiles[0].text)
  try {
    const bench = createRequire(import.meta.url)(file)
    bench.draw = (component, props) => bench.renderToStaticMarkup(bench.createElement(component, props))
    return bench
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export function run(test) {
  test('call sites only pass props the component has', () => {
    // Every component, every caller — including components calling components.
    // The six-name version of this check missed <Stages partial={...} /> when
    // Stages takes active: rendered fine, sat frozen forever.
    const dir = new URL('../src/components/', import.meta.url)
    const files = readdirSync(dir).filter((f) => f.endsWith('.jsx'))
    const bodies = Object.fromEntries(files.map((f) => [f, readFileSync(new URL(f, dir), 'utf8')]))

    /*
     * Signatures per file, resolved local-first.
     *
     * Two files can declare components with the same name — Grid.jsx has a
     * private Chain that takes different props from Console.jsx's exported
     * Chain — and a flat name-to-signature map picks whichever file happened to
     * parse last. That false positive nearly caused a real bug: acting on it
     * removed a prop the local component genuinely declares.
     */
    const perFile = {}
    const everywhere = {}
    for (const [file, body] of Object.entries(bodies)) {
      perFile[file] = {}
      /*
       * Comments out before the signature is read.
       *
       * The parameter list is matched as everything up to the first `}`, then
       * split on commas — so a block comment explaining one prop puts its own
       * prose and its own commas into the list, and every name it touches is
       * dropped from the accepted set. The failure that follows is a call site
       * being told a prop "does not accept", which is the opposite of true and
       * sends you to fix the wrong file. This app comments almost everything;
       * a guard that breaks when a prop is explained is a guard that punishes
       * the house style.
       */
      const declarations = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
      for (const m of declarations.matchAll(
        /(?:export default |export )?function ([A-Z]\w+)\s*\(\s*\{([^}]*)\}/gs
      )) {
        const props = m[2]
          .split(',')
          .map((x) => x.split(/[=:]/)[0].trim())
          .filter((x) => /^\w+$/.test(x))
        perFile[file][m[1]] = props
        everywhere[m[1]] = [...new Set([...(everywhere[m[1]] || []), ...props])]
      }
    }

    const callers = { 'App.jsx': src, ...bodies }
    for (const [caller, body] of Object.entries(callers)) {
      for (const name of Object.keys(everywhere)) {
        // The component defined in the caller's own file wins; otherwise the
        // union of every declaration, which cannot produce a false failure.
        const props = perFile[caller]?.[name] || everywhere[name]
        // Skip a component's own definition file matching its wrapper usage.
        let from = 0
        for (;;) {
          const at = body.indexOf('<' + name, from)
          if (at === -1) break
          const boundary = body[at + name.length + 1]
          if (boundary && /[\w-]/.test(boundary)) {
            from = at + 1
            continue
          }
          let i = at + name.length + 1
          let depth = 0
          while (i < body.length) {
            const ch = body[i]
            if (ch === '{') depth++
            else if (ch === '}') depth--
            else if (ch === '>' && depth === 0) break
            i++
          }
          /*
           * Only this tag's own props.
           *
           * A prop whose value is JSX — <TopBar menu={<div className=…/>} /> —
           * carries other components' props inside it, and a flat scan read
           * every one of them as belonging to the outer tag. So the braced
           * values are removed before the names are taken; what is left is the
           * attribute list this tag actually writes.
           */
          const bare = body.slice(at, i).replace(/=\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, '=')
          const passed = [...bare.matchAll(/(\w+)=/g)].map((m) => m[1])
          for (const prop of passed) {
            assert.ok(
              props.includes(prop) || prop === 'key' || prop === 'children',
              `${caller}: <${name}> is passed "${prop}", which it does not accept`
            )
          }
          from = i
        }
      }
    }
  })

  test('no file of the phone app or the browser declares a name it also imports', () => {
    /*
     * THE CRASH THAT NEVER SHIPPED (the review of 3 November 2026). A ref
     * added to App.js was named restoreBluetooth, the name of the function
     * imported from lib/bluetooth that picks Bluetooth up at launch. Inside
     * App the ref won, so the launch effect called an object, and every
     * phone would have thrown on its first frame, for every customer, by
     * over-the-air update. It is legal JavaScript: expo export bundled it,
     * and every test that reads App.js as text passed. So this reads the
     * files as code, scope by scope, and fails on any binding that hides one
     * of the file's own imports.
     */
    const roots = ['../mobile/App.js', '../mobile/src/screens/', '../mobile/src/components/', '../mobile/src/lib/', '../src/', '../src/components/', '../src/lib/']
    const files = []
    for (const r of roots) {
      const url = new URL(r, import.meta.url)
      if (r.endsWith('.js')) files.push(url)
      else for (const f of readdirSync(url)) if (/\.(js|jsx|mjs)$/.test(f)) files.push(new URL(f, url))
    }
    assert.ok(files.length > 100, 'the app’s files read as empty; this check would pass on nothing')
    const hidden = []
    for (const url of files) {
      let ast
      try {
        ast = parse(readFileSync(url, 'utf8'), { sourceType: 'module', plugins: ['jsx'] })
      } catch {
        continue
      }
      const imported = new Set()
      traverse(ast, {
        ImportDeclaration(path) {
          for (const spec of path.node.specifiers) imported.add(spec.local.name)
        }
      })
      if (!imported.size) continue
      traverse(ast, {
        Scope(path) {
          if (path.isProgram()) return
          for (const name of Object.keys(path.scope.bindings)) {
            if (imported.has(name) && path.scope.bindings[name].path.node !== undefined) {
              hidden.push(`${fileURLToPath(url).split('/fractal-remote/').pop() || fileURLToPath(url)}: ${name} (line ${path.scope.bindings[name].path.node.loc?.start.line})`)
            }
          }
        }
      })
    }
    assert.deepEqual([...new Set(hidden)], [], 'a name declared here hides one this file imports')
  })

  test('no hook watches something declared further down its own function', () => {
    /*
     * The blank page. "The app couldn't draw — Cannot access 'we' before
     * initialization", and nothing else on the screen, on every device at
     * once.
     *
     * A dependency array is evaluated DURING RENDER. An effect written near
     * the top of a component that lists a `const` defined further down reaches
     * into that const's temporal dead zone and throws before anything is
     * drawn — and it throws in the one place nothing catches usefully, so the
     * whole app is a sentence on an empty page. Minified, the name in that
     * sentence is two letters and says nothing about where to look.
     *
     * Console.jsx has carried a comment about this trap for months, learned
     * the same way, and it happened again anyway — in App.jsx, four hundred
     * lines apart, with 640 passing tests. Nothing here runs the app, so
     * nothing here could catch it. This can: the hazard is visible in the
     * order of the file, which is exactly what these tests read.
     *
     * Function declarations are hoisted and are not a hazard, so they are not
     * listed. Each top-level function is scanned as its own scope, because a
     * name declared in one component says nothing about a name used in
     * another.
     */
    const scopes = (text) => {
      const starts = [...text.matchAll(/\n(?:export default |export )?function [A-Za-z_$][\w$]*\s*\(/g)].map(
        (m) => m.index
      )
      if (!starts.length) return [{ at: 0, text }]
      return starts.map((at, i) => ({ at, text: text.slice(at, starts[i + 1] ?? text.length) }))
    }

    /* Where a name's dead zone ends, or null when nothing here declares it —
       a prop, an import, or something from an enclosing scope. */
    const declaredAt = (text, name) => {
      const n = name.replace(/\$/g, '\\$')
      const patterns = [
        `\\n\\s*const ${n}\\b\\s*=`,
        `\\n\\s*let ${n}\\b\\s*=`,
        `\\n\\s*const \\[\\s*${n}\\b`,
        `\\n\\s*const \\[[^\\]]*,\\s*${n}\\s*\\]`,
        `\\n\\s*const \\{[^}]*\\b${n}\\b[^}]*\\}\\s*=`
      ]
      let first = null
      for (const p of patterns) {
        const m = text.match(new RegExp(p))
        if (m && (first === null || m.index < first)) first = m.index
      }
      return first
    }

    const files = [
      ['App.jsx', src],
      ...readdirSync(new URL('../src/components/', import.meta.url))
        .filter((f) => f.endsWith('.jsx'))
        .map((f) => [
          `components/${f}`,
          readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8')
        ])
    ]

    const found = []
    for (const [name, text] of files) {
      for (const scope of scopes(text)) {
        for (const arr of scope.text.matchAll(/\},\s*\[([^\]]*)\]\)/g)) {
          const deps = arr[1]
            .split(',')
            .map((d) => d.trim().split(/[.?[(]/)[0].trim())
            .filter((d) => /^[A-Za-z_$][\w$]*$/.test(d))
          for (const dep of new Set(deps)) {
            const at = declaredAt(scope.text, dep)
            if (at === null || at < arr.index) continue
            const line = text.slice(0, scope.at + arr.index).split('\n').length
            found.push(`${name}:${line} watches \`${dep}\`, which is declared below it`)
          }
        }
      }
    }

    assert.deepEqual(found, [], `a hook reaches into a dead zone and the app will not draw:\n${found.join('\n')}`)
  })

  test('every component rendered is one this file can actually see', () => {
    /*
     * `<DeviceDetail>` moved from the top bar into a sheet in App and was not
     * imported there. The build was green — Vite bundles JSX without resolving
     * identifiers — and every one of these tests passed. The app threw
     * "DeviceDetail is not defined" on first paint, and only running it found
     * that out.
     *
     * A component tag is a plain identifier. Either the file imports it or the
     * file defines it; anything else is a reference error waiting for the
     * branch that renders it to be reached, which may be a screen nobody
     * opens in testing.
     */
    const dir = new URL('../src/', import.meta.url)
    const files = {}
    const walk = (at, prefix = '') => {
      for (const entry of readdirSync(at, { withFileTypes: true })) {
        const next = new URL(entry.name + (entry.isDirectory() ? '/' : ''), at)
        if (entry.isDirectory()) walk(next, prefix + entry.name + '/')
        else if (/\.jsx$/.test(entry.name)) files[prefix + entry.name] = readFileSync(next, 'utf8')
      }
    }
    walk(dir)

    // React's own, plus the fragment shorthand, which has no import.
    const builtin = new Set(['Fragment', 'StrictMode', 'Suspense', 'Profiler'])

    for (const [name, raw] of Object.entries(files)) {
      const body = raw.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ')
      const known = new Set(builtin)
      for (const m of body.matchAll(/^import\s+([\s\S]*?)\s+from\s+/gm)) {
        for (const part of m[1].replace(/[{}]/g, ',').split(',')) {
          const id = part.trim().split(/\s+as\s+/).pop().trim()
          if (/^[A-Za-z_$][\w$]*$/.test(id)) known.add(id)
        }
      }
      for (const m of body.matchAll(/(?:function|const|class)\s+([A-Z]\w*)/g)) known.add(m[1])

      for (const m of body.matchAll(/<([A-Z]\w*)[\s/>]/g)) {
        assert.ok(
          known.has(m[1]),
          `${name} renders <${m[1]}> but neither imports nor defines it`
        )
      }
    }
  })

  test('each screen holds what it is for, and nothing it is not', () => {
    /*
     * Two screens now, and the things you open are sheets. The original of
     * this test existed because five panels named in the UI as Library spent
     * three releases rendering in Edit; the same mistake is now possible in a
     * new direction — setup leaking onto a screen you look at on a stage.
     *
     * There were three. Create held the conversation and went with the AI,
     * taking BandBook out of the Setup sheet with it.
     */
    const play = components(view('play'))
    assert.deepEqual(play, ['Gig'], `Play should be the gig screen alone, not ${play.join(', ')}`)

    for (const name of ['Chain', 'ParamSearch', 'GridEditor', 'Modifiers']) {
      assert.ok(components(view('shape')).includes(name), `${name} should be on Shape`)
    }

    // Setup on the stage screen is how you change the host address by accident.
    for (const name of ['PhoneRemote', 'LinkDetails', 'ConnectScreen', 'SignInSheet', 'Ports', 'Diagnostics', 'LocalLibrary']) {
      assert.ok(!play.includes(name), `${name} is on Play`)
      assert.ok(!components(view('shape')).includes(name), `${name} is on Shape, not in a sheet`)
    }

    // And the sheets hold what was taken out of the views.
    for (const [title, names] of [
      ['Presets', ['PresetList', 'LocalLibrary', 'Backup', 'Versions', 'DeviceBackup']],
      ['Scenes', ['Scenes', 'SceneMatrix']],
      ['Settings', ['DeviceDetail', 'PhoneRemote', 'Ports', 'ChangeLog', 'DebugLog', 'Diagnostics', 'LinkDetails']]
    ]) {
      for (const name of names) {
        assert.ok(components(sheet(title)).includes(name), `${name} should be in the ${title} sheet`)
      }
    }
  })

  test('Play can fit the whole rig on one screen, and the bar sits clear of the glass', () => {
    /*
     * "It would be nice just to have everything static on the screen without
     * being able to scroll." Fit is a switch under Button size: Play wears
     * the trimmed layout, measures what the screen has left after its own
     * chrome, and hands that to fitTiles for the tile height and the block
     * columns. And "I'm on iOS 27 and the top of the screen is now blurry":
     * the bar lost its backdrop blur and sits ten pixels under the inset on
     * the home screen.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    assert.match(gig, /const compact = fit \|\| size === 0/, 'Fit does not wear the trimmed layout')
    assert.match(gig, /const chrome = el\.scrollHeight - grids/, 'the chrome is not measured as the screen less its grids')
    assert.match(gig, /fitTiles\(\{\s*\n\s*available: viewport - top - chrome/, 'the grids are not handed what the screen has left')
    assert.match(gig, /'--gig-fit-tile': `\$\{fitVars\.tile\}px`, '--gig-fx-cols': String\(fitVars\.fxCols\)/, 'the measured height does not reach the tiles')
    assert.match(gig, /\}, \[fit, hasScenes, sceneCount, fitCount, sceneLayout\]\)/, 'the measure does not follow the rig')
    assert.match(src, /fit=\{fit\}/, 'Play is not told about Fit')
    assert.match(src, /Fit everything on one screen/, 'Setup has no Fit switch')
    assert.match(src, /disabled=\{fit \|\| size <= 0\}/, 'the size steps still move while Fit is on')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(css, /\.gig\[data-compact\] button\.gig-scene \{[^}]*height: var\(--gig-fit-tile, 56px\)/, 'a scene tile ignores the fitted height')
    assert.match(css, /\.gig\[data-compact\] button\.gig-block \{[^}]*height: var\(--gig-fit-tile, 52px\)/, 'a block tile ignores the fitted height')
    assert.doesNotMatch(css, /\.topbar \{[^}]*backdrop-filter/, 'the bar is a blurred layer again')
    assert.match(css, /@media \(display-mode: standalone\) \{\s*\n\s*\.topbar \{\s*\n\s*padding-top: calc\(env\(safe-area-inset-top, 0px\) \+ 10px\)/, 'the bar starts under the glass on the home screen')
  })

  
  
  
  
  
  
  
  test('the build says which build it is, not just which version', () => {
    /*
     * Seven merges shipped under v6.9.5, because the number is hand-written and
     * hand-written numbers get forgotten. The commit doesn't: it changes with
     * every build on its own. So the two travel together wherever the build
     * identifies itself, and "is my fix in the thing I'm looking at" stops
     * depending on anyone's memory.
     */
    const detail = readFileSync(new URL('../src/components/DeviceDetail.jsx', import.meta.url), 'utf8')
    assert.ok(detail.includes('{FULL}'), 'the setup fold shows a version with no commit beside it')
    assert.ok(!/\bVERSION\b/.test(detail), 'a bare version number is back on screen')
  })

  test('the chrome above the first control stays one bar deep', () => {
    /*
     * The number this restructure exists for. It was six stacked elements and
     * about 290px on a phone — 35-40% of the screen spent before anything you
     * came to do. A browser measures it properly (there's a harness for that);
     * what a text test can hold is the shape that produced it, so it can't be
     * rebuilt one well-meaning row at a time.
     *
     * The rule: between the update notice and the first view, the only things
     * rendered are the bar, the states that mean the app can't work yet, and
     * the assistant.
     */
    const from = src.indexOf('<TopBar')
    const to = src.indexOf("view === 'play' ? (")
    assert.ok(from !== -1 && to > from, 'the chrome no longer starts at the top bar')
    const chrome = src.slice(from, to)
    const allowed = new Set([
      'TopBar', // the bar itself
      'SaveBar', // rides in it
      // The preset menu, passed to the bar as a prop and absolutely positioned
      // under it. It is in the bar, not stacked above the view — the height it
      // adds to the page is zero, which the browser pass measures directly.
      'PresetList',
      // The phone's connect screen: the one thing to do when it is not
      // connected, on the screen where that is the case. Replaces the bare
      // sign-in form that used to sit under an error notice here.
      'ConnectScreen',
      // The swipe surface. It wraps the views rather than sitting above them
      // and adds no height of its own: the opening tag falls in this slice
      // only because the first view is inside it.
      'Screens',
      /*
       * The two update notices, which moved from ABOVE the bar to under it so
       * that the bar could be pinned — a page reserving a strip above the bar
       * is a bar that travels every time the screen is touched. They render
       * nothing at all unless there is an update, and when there is one, being
       * the first thing under the bar is the point of them.
       */
      'UpdateNotice',
      'UpdateReadyNotice',
      /*
       * A save from here that the computer has not answered. Nothing at all
       * unless one is out and late, and then under the bar is the point: the
       * bar on a phone has no room left for the sentence, or for Cancel.
       */
      'SaveLate',
      /*
       * Inside the No unit found notice, which is one of the states that mean
       * the app can't work yet: which account this is, and whether a computer
       * on this wifi is on another one. It draws nothing on a working rig.
       */
      'AccountCheck',
      /*
       * Inside the same notice when the unit is on another computer: one
       * button per computer with a unit, the card's own (Switching… while
       * the pick is proved). Nothing at all on a working rig.
       */
      'CardButtons'
    ])
    // The assistant used to be on this list — it sat above every screen at
    // once. It is the Ask tab now, which is what took the chrome down again.
    for (const name of components(chrome)) {
      assert.ok(allowed.has(name), `${name} is stacked above the first view — that is what took 290px`)
    }
  })

  
  test('the bar that carries the whole app renders in every state', () => {
    /*
     * It replaced six stacked elements, all of which were gated on being
     * connected — so the screen you get when nothing is connected had no way to
     * reach the host address or the sign-in that fixes it. The bar is outside
     * every status check, and the gear inside it is how setup is reached when
     * setup is the thing that's wrong.
     */
    const at = src.indexOf('<TopBar')
    assert.notEqual(at, -1, 'no top bar')
    const before = src.slice(0, at)
    const gate = before.lastIndexOf("status === 'live'")
    const opened = before.lastIndexOf('{')
    assert.ok(gate < opened, 'the top bar is behind a status check')
  })

  test('a restore still waiting on the computer can be called off with the Presets sheet shut', () => {
    /*
     * The panel's notice and Cancel go when the sheet does, and the computer
     * can still load the snapshot over whatever is playing when it gets to it.
     * So the wait is drawn under the bar as a late save is, with its Cancel.
     */
    const chrome = src.slice(src.indexOf('<TopBar'), src.indexOf("view === 'play' ? ("))
    assert.match(
      chrome,
      /\{queuedRestore && sheet !== 'presets' \? \(\s*<SaveLate\s+onCancel=\{cancelQueuedRestore\}/,
      'a restore from the phone is out with nothing on screen to say so, or to stop it'
    )
  })

  test('the unit name is pressed, and goes somewhere different in the demo', () => {
    /*
     * "Make it so that if you tap the top left button where it shows the
     * current device in the demo mode, that it'll bring up that same list
     * where you can change which one you're on. In other modes, if they tap
     * that button, just have it show the about where it shows more info about
     * the current device connected."
     *
     * It was a <span>, and it was the first thing anybody pressed — the name
     * of the thing you are driving, top left, looking exactly like the preset
     * beside it, which has been a button since the bar was built.
     *
     * WHAT MAKES IT TWO DESTINATIONS is that the name means two things. In the
     * demo it is a choice, so it opens the five. On a real rig it is a fact,
     * so it opens the page holding the facts — gen, grid, scenes, slots — and
     * the connections behind them. One press, and which page is the app's
     * decision rather than the bar's.
     */
    const bar = readFileSync(new URL('../src/components/TopBar.jsx', import.meta.url), 'utf8')
    assert.match(bar, /<button\s+className="topbar-unit/, 'the unit name is a label again, not a button')
    assert.match(bar, /onClick=\{onOpenUnit\}/, 'the unit name is a button that does nothing')

    const wired = src.replace(/\s+/g, ' ')
    /*
     * Where it goes is decided once, by the phone's own expression (mobile/App.js
     * unitGoes), and the press and the bar's words for a screen reader both
     * read it: the five in the demo, Which unit with two computers only while
     * the link is up, and the page of facts otherwise.
     */
    assert.match(
      wired,
      /const unitGoes = isDemo\(\) \? 'demo' : link\.role === 'remote' && link\.hosts\.length > 1 && link\.link === 'connected' \? 'which' : 'link'/,
      'where the pill goes is not decided in one place, or Which unit opens over a link that is down'
    )
    assert.match(
      wired,
      /onOpenUnit=\{\(\) => \{.*setSetupPage\(unitGoes === 'demo' \? 'demo' : 'link'\)/,
      'the unit name no longer opens the picker in the demo and the unit page outside it'
    )
    assert.match(wired, /onOpenUnit=\{\(\) => \{ .*setSheet\('settings'\)/, 'it picks a page without opening the sheet it lives in')
    assert.match(wired, /unitGoes=\{unitGoes\}/, 'the bar is not told where its pill goes, so a screen reader is told something else')

    /* And a button has to be styled as one, or it arrives with a browser's
       default chrome in the middle of the bar. A class named in JSX and absent
       from the stylesheet is not a small mistake in this app. */
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(css, /button\.topbar-unit \{/, 'the unit button has no styling at all')

    /*
     * Both ends. The phone's bar is the browser's bar — "Make sure the iOS app
     * shows this exact header" — and a name that presses in one and not the
     * other is the seam this suite exists to hold. It opens the same page
     * now, too: Settings takes the page to open on (see both-ends.mjs).
     */
    const phone = readFileSync(new URL('../mobile/src/components/TopBar.js', import.meta.url), 'utf8')
    /* On the phone the unit's name is in the pill since 24 October 2026, and the pill is what is pressed. */
    assert.match(phone, /;\(onOpenUnit \|\| onOpenSettings\)\?\.\(\)/, 'the phone still reads its unit name without pressing it')
  })

  test('the bar says whether it is carrying a preset, and says it once', () => {
    /*
     * "In the top left corner where it shows the device name all of them look
     * good except AXE FX III cuts off... most people will be using this from
     * phones, and so it needs to be able to kind of show that all the way, so
     * it looks clean."
     *
     * The cap on the name is a real rule — a long one must not spend the eight
     * characters the preset name is promised beside it — and it was asking the
     * wrong question. It read the CONNECTION, so it defended the preset's room
     * on every screen that has no preset in this bar at all. Play is one of
     * those, and on a phone Play is the only screen there is: the cap was
     * guarding space nothing could ever use, and cutting a ten-character name
     * to do it.
     *
     * So the bar says it outright, and the ONE condition that draws the preset
     * is the same one that writes it down. Two conditions here would drift,
     * and the way that drift shows up is a name cut short beside an empty half
     * of the bar — which is exactly where this started.
     */
    const bar = readFileSync(new URL('../src/components/TopBar.jsx', import.meta.url), 'utf8')

    assert.match(
      bar,
      /const presetInBar = status === 'live' && showPreset/,
      'nothing decides, in one place, whether the preset is in this row'
    )
    assert.match(
      bar,
      /data-preset=\{presetInBar \? 'yes' : 'no'\}/,
      'the bar no longer tells the stylesheet whether it is carrying a preset'
    )
    assert.match(bar, /\{presetInBar \? \(/, 'the preset is drawn off a second condition, which can disagree with the first')

    /* And only the one. A second copy of the test is a second thing to keep in
       step with the attribute. */
    assert.equal(
      (bar.match(/status === 'live' && showPreset/g) || []).length,
      1,
      'the condition that decides whether the preset is in the bar is written out more than once'
    )
  })

  test('the preset picker keeps its controls while the list runs past them', async () => {
    /*
     * "Can we lock the top portion of the part where it shows the numbers you
     * can choose between, like 100, 200, 300, 400, and 500, and then
     * underneath it where there's the filter. So those are always visible...
     * That way, if you're down on like 400, you don't have to scroll all the
     * way back to the top to find a new preset quickly."
     *
     * THE OBVIOUS FIX IS THE ONE ALREADY RULED OUT. Giving the list its own
     * scroll window and leaving the controls outside it is what the rule
     * beside `.sheet-body .preset-scroll` forbids: two scrollers in one sheet
     * fight the same thumb, seven rows at a time. Sticky keeps the single
     * scroller and pins the controls to the top of it.
     *
     * ONE WRAPPER, NOT TWO STICKY ELEMENTS. The head wraps to two rows on a
     * narrow phone, so a separately-pinned search box would need a top offset
     * equal to a height nothing in CSS can know. Pinning the pair as one block
     * needs no such number.
     */
    const con = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')

    const pinned = con.indexOf('<div className="preset-pinned">')
    assert.notEqual(pinned, -1, 'the controls are not pinned any more')
    const head = con.indexOf('<div className="panel-head">')
    const box = con.indexOf('className="preset-filter"')
    const list = con.indexOf('<div className="preset-scroll"')
    assert.ok(pinned < head, 'the jumps are outside the pinned block')
    assert.ok(pinned < box && box < list, 'the search box is outside the pinned block, or below the list')

    const rule = css.slice(css.indexOf('.sheet-body .preset-pinned {'))
    assert.notEqual(rule.indexOf('.sheet-body .preset-pinned {'), -1, 'the pinned block has no styling at all')
    const decl = rule.slice(0, rule.indexOf('}'))
    assert.match(decl, /position: sticky/, 'the pinned block does not stick')
    assert.match(decl, /background:/, 'rows pass behind the pinned block with nothing to hide them')
    /*
     * And it reaches up into the sheet's own padding. At `top: 0` it pinned
     * twelve pixels down and the list went on moving through the strip above
     * it — half a preset row sliding along behind the word PRESETS, which
     * reads as a rendering fault rather than as a fixed header.
     */
    assert.match(decl, /top: calc\(var\(--s-3\) \* -1\)/, 'the list shows through the gap above the pinned block')
    assert.match(decl, /padding-top: var\(--s-3\)/, 'the controls sit twelve pixels high of where they were')

    /* Only in a sheet: on a wide screen the list has its own box and the
       controls never leave the screen, so there is nothing to stick to. */
    assert.ok(!/^\.preset-pinned \{/m.test(css), 'the pinned block sticks outside a sheet too, where nothing scrolls past it')

    /* "Lastly, change the word filter to search." */
    assert.match(con, /placeholder="Search"/, 'the box says Filter again')
    assert.match(con, /aria-label="Search presets"/, 'a screen reader is still told it is a filter')
    assert.ok(!/placeholder="Filter"/.test(con), 'the box says Filter again')
  })

  test('the demo opens on the first preset the unit really ships with', async () => {
    /*
     * "In demo mode, can we set it up so that it starts at preset one... and
     * that that is the one that loads first in the demo is whatever's on
     * preset one across all five demo units."
     *
     * It opened on 500, a slot outside the factory bank, invented in the mock
     * and named DEMO. Two things wrong with that: it is not a preset anybody's
     * unit has, which is the one promise this demo makes; and it put the
     * picker five hundred rows down a list of 512, so the first thing anybody
     * did on opening it was scroll back to the top — the same journey the
     * pinned controls above exist to save.
     *
     * Read off each unit's own bank rather than written as 0, so it stays the
     * first preset if a bank ever starts elsewhere.
     */
    const { createMockDevice } = await import('../src/lib/mockDevice.js')
    const { UNIT_KEYS } = await import('../src/lib/demoUnits.js')
    const { presetsFor } = await import('../src/lib/factoryPresets.js')

    for (const key of UNIT_KEYS) {
      const first = presetsFor(key).find((p) => p.name)
      assert.ok(first, `${key} has no factory bank to open on`)
      const open = createMockDevice(key).preset()
      assert.equal(open.number, first.number, `the ${key} demo does not open on its first preset`)
      assert.ok(open.name, `the ${key} demo opens on a preset with no name`)
      assert.notEqual(open.number, 500, `the ${key} demo still opens on the invented slot 500`)
    }

    /* Each unit's own, which is the whole point of carrying five banks. */
    const names = UNIT_KEYS.map((k) => createMockDevice(k).preset().name)
    assert.ok(new Set(names).size > 1, 'all five demo units open on the same preset name')
  })

  test('a song is dragged up the running order, in the browser too', () => {
    /*
     * "I thought we updated this to where presets or setlist could be
     * rearranged by just dragging and dropping. I don't know if this is just
     * only in the demo version or on the web app."
     *
     * Half right, and the half that was missing is the browser. The phone has
     * dragged setlist songs since setlists arrived; the browser kept a pair of
     * arrows. Same seam as the demo unit picker, the other way round.
     *
     * AND THE ARROWS LOOKED BROKEN, which is how this surfaced. With one song
     * in a list they are both disabled, and a disabled arrow looks exactly
     * like an arrow that does not work — "the little arrows to go up and down
     * don't work" is the phone hearing the same complaint before it changed.
     * A single song now gets no grip at all rather than a control that cannot
     * do anything.
     */
    const web = readFileSync(new URL('../src/components/Setlists.jsx', import.meta.url), 'utf8')
    assert.ok(!/setlist-move/.test(web), 'the browser still moves songs with arrows')
    assert.match(web, /className="setlist-grip"/, 'the browser has no grip to drag a song with')
    assert.match(web, /chosen\.presets\.length > 1 \? \(/, 'a list of one song still draws a control that can do nothing')

    /*
     * The chain editor's maths, out of shared/, so a song lands where a block
     * would. A second landing rule in one app is a second feel to learn.
     */
    assert.match(web, /from '\.\.\/\.\.\/shared\/lane-order\.mjs'/, 'the browser rolled its own landing maths')
    for (const on of ['onPointerDown', 'onPointerMove', 'onPointerUp', 'onPointerCancel']) {
      assert.ok(web.includes(on), `the grip does not handle ${on}, so a drag starts or ends somewhere it should not`)
    }
    assert.match(web, /setPointerCapture/, 'the drag dies the moment the pointer leaves the grip')

    /* And by keyboard, which the arrows did and a bare pointer grip would not. */
    assert.match(web, /const gripKey = /, 'the running order is now pointer-only')
    assert.match(web, /ArrowUp/, 'the grip does not answer the up arrow')

    /*
     * ONLY THE LISTS SOMEBODY MADE. "For starred items and when it shows all,
     * you can leave those in order where they can't be rearranged." True by
     * construction rather than by a flag: this editor is drawn for `chosen`,
     * which is looked up in the setlists, and All presets and Starred are
     * sources rather than setlists — there is nothing here to drag them with.
     */
    assert.match(
      web,
      /const chosen = lists\.find\(\(l\) => l\.id === source\) \|\| null/,
      'the song editor is no longer tied to a list somebody made, so slot order may be draggable'
    )

    /* The grip has to be styled, and has to take the gesture off the page:
       without touch-action the browser claims it as a scroll and the row
       never moves at all on the one device this was asked for. */
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const rule = css.slice(css.indexOf('button.setlist-grip {'))
    assert.notEqual(rule.indexOf('button.setlist-grip {'), -1, 'the grip has no styling at all')
    assert.match(rule.slice(0, rule.indexOf('}')), /touch-action: none/, 'a drag on a phone scrolls the sheet instead of moving the song')

    /* The carried row is opaque. Translated out of the list it passes over the
       search box below, and a see-through row prints its name on top of
       "Find a preset" — two rows in one place rather than one being moved. */
    const lifted = css.slice(css.indexOf('.setlist-song.lifted {'))
    assert.match(lifted.slice(0, lifted.indexOf('}')), /background:/, 'the row being dragged is see-through')
  })


  test('the block editor arrives over the screen, not below it', () => {
    /*
     * It used to be the last row of the console grid. Tapping a block on a
     * phone therefore scrolled the thing you tapped off the top of the screen,
     * and the controls you asked for landed below the fold — which is the
     * whole reason the sheet exists. Nesting is the guarantee: a BlockPanel
     * rendered as a sibling of the chain again is the old bug returning.
     */
    const panel = src.indexOf('<BlockPanel')
    assert.notEqual(panel, -1, 'the block editor is gone')
    /*
     * The sheet it is in, not the first sheet in the file: there are several
     * now, and which one comes first in App is a layout detail. What is held
     * here is that the nearest <Sheet above BlockPanel has not been closed
     * before reaching it — which is exactly "BlockPanel is nested in a sheet",
     * and stays true however the sheets are reordered.
     */
    const open = src.lastIndexOf('<Sheet', panel)
    assert.notEqual(open, -1, 'nothing opens as a sheet')
    assert.ok(
      !src.slice(open, panel).includes('</Sheet>'),
      'the block editor is not inside a sheet'
    )
    assert.equal(
      (src.match(/<BlockPanel/g) || []).length,
      1,
      'the block editor is rendered more than once — one of them is not in a sheet'
    )
  })

  test('a sheet is dismissed by its handle, never by its body', () => {
    /*
     * The single most likely way this restructure destroys the best existing
     * work. The block editor is full of knobs and a knob turn is a vertical
     * drag; a dismiss handler on the sheet body would fight every one of them,
     * and the iOS touch handling underneath took three attempts to get right.
     *
     * So the touchstart goes on the grab handle's ref and on nothing else.
     */
    const sheet = readFileSync(new URL('../src/components/Sheet.jsx', import.meta.url), 'utf8')
    const binds = [...sheet.matchAll(/(\w+)\.addEventListener\('touchstart'/g)].map((m) => m[1])
    assert.deepEqual(binds, ['grip'], `touchstart is bound to ${binds.join(', ') || 'nothing'}`)
    assert.ok(
      /const grip = handle\.current/.test(sheet),
      'the drag no longer reads the handle ref'
    )
    assert.ok(
      !/panel\.current\.addEventListener\('touch/.test(sheet),
      'the sheet body has a touch handler on it'
    )
    // Passive listeners ignore preventDefault, and React registers every touch
    // handler as passive — which is why this one is native.
    assert.ok(
      /addEventListener\('touchstart', begin, \{ passive: false \}\)/.test(sheet),
      'the drag listener is passive again, so iOS will take the gesture as a scroll'
    )
  })

  test('the knobs stay put while a parameter is written', () => {
    /*
     * "When I change any parameter the screen basically shakes up and down" —
     * with two screenshots half a second apart, the same sheet at two quite
     * different heights.
     *
     * Every knob commit ends in a full re-read of the unit, which rebuilds the
     * chain and hands the block panel an identical block under a NEW object
     * identity. The panel's parameter read depended on that object, so it
     * threw away six knobs, drew one line of text while it asked the unit for
     * the values it already had, and put them back. A sheet is as tall as its
     * contents, so that is about 200px out of the middle of the screen and
     * back, once per knob.
     *
     * Two things hold it shut: what the read is keyed on, and what is on
     * screen while it runs.
     */
    const con = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    const panel = con.slice(con.indexOf('export function BlockPanel('))
    assert.ok(panel, 'the block panel is gone')

    assert.ok(
      !/\}, \[block, onError\]\)/.test(panel),
      'the parameter read depends on the block object again, so every refresh of the chain re-reads it'
    )
    assert.match(panel, /\}, \[readKey, onError\]\)/, 'the parameter read is no longer keyed')
    /*
     * And keyed on all three things that change what a knob here means. The
     * scene is the one worth stating: a block's settings are per-scene, so a
     * footswitch on the floor changes every value on this panel without
     * touching anything in the app.
     */
    assert.match(panel, /const readKey = /)
    for (const part of ['block\\?\\.effectId', 'block\\?\\.channel', 'scene']) {
      assert.match(
        panel.slice(panel.indexOf('const readKey = '), panel.indexOf('const readKey = ') + 120),
        new RegExp(part),
        `the parameter read no longer notices a change of ${part}`
      )
    }
    assert.match(panel, /const scene = useDevice\(/, 'the panel is not watching the live scene')
    /*
     * And a fourth that moves none of those three: the buffer loaded again.
     * A Gain turned to 25 still read 25 after Revert on the play test — the
     * same slot, block, channel and scene, with every value put back.
     */
    assert.match(panel, /const rev = useDevice\(\(s\) => s\.editRev\)/, 'the panel is not watching for the buffer being loaded again')
    assert.match(
      panel.slice(panel.indexOf('const readKey = '), panel.indexOf('const readKey = ') + 120),
      /:\$\{rev\}`/,
      'a Revert or a reload of the same slot leaves the editor on the values it replaced'
    )

    // A re-read that does happen keeps the knobs up: the line is for a panel
    // with nothing in it yet, which is the only time it costs no height.
    assert.match(
      panel,
      /\{loading && !shown\.length \? \(/,
      'a re-read empties the deck again, and the sheet jumps with it'
    )

    /*
     * And the thing that handed it a new block in the first place: a knob
     * commit asked the app to re-read the unit — the preset, the block list,
     * the scene, its names and the tempo — for a change to none of them, five
     * round trips down a relay per knob. The switches beside the knobs DO
     * change the chain and still ask.
     */
    assert.match(panel, /\{ chain: false \}/, 'a knob still asks for a full re-read of the unit')
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    assert.match(
      app,
      /onChanged=\{\(summary, change, \{ chain = true \} = \{\}\) => \{/,
      'the block editor cannot say that nothing about the chain moved'
    )
    assert.match(app, /if \(chain\) read\(\)/, 'every knob still re-reads the whole unit')
  })

  test('nothing is said about the unit once the computer has gone quiet', () => {
    /*
     * "This is lying saying that a Mac is connected. My Mac is turned off
     * completely" — under a notice reading THE MAC CAN'T SEE YOUR UNIT, which
     * is a sentence about a unit that only something at the Mac could have
     * said.
     *
     * It had been said, once, while the Mac was on. `device` kept that answer
     * and the notice kept reading it, because a read that fails afterwards
     * changes the reason but leaves the object the older branch is written
     * from. So the object goes when the Mac stops answering, and only the
     * reason is left to speak.
     */
    assert.match(src, /if \(macSilent\(err\)\) setDevice\(null\)/, 'a stale answer can still write the notice')
    assert.match(
      src,
      /err\?\.unitGone \? 'unit-gone' : macSilent\(err\) \? 'no-answer' : 'unreadable'/,
      'App keeps its own copy of what a silent computer looks like'
    )
    // One definition of that, in the module the reads live in, so the screen
    // and the asking cannot disagree about what a dead line is.
    const store = readFileSync(new URL('../src/lib/deviceState.js', import.meta.url), 'utf8')
    assert.match(store, /export const macSilent = /)
    assert.match(store, /if \(macSilent\(err\)\) break/, 'a dead line is asked five times again')
  })

  test('a failure inside a sheet is shown inside that sheet', () => {
    /*
     * "On the chain screen it always says on. When I tap one of the buttons it
     * will turn it off on the unit, but there's no way to turn it back on."
     *
     * The Mac had lost its port to the unit, so every write came back refused,
     * the store put each block back the way it found it, and the explanation
     * went into the app's one notice — which is drawn on the page, under the
     * sheet, on a page a sheet makes inert. A whole set of taps, each one
     * failing, and not one word on screen about any of it.
     *
     * Three things hold that shut, and each one was the bug on its own:
     * the sheet can show a failure; the app hands it the one raised since the
     * sheet opened; and a unit that has gone closes the sheet altogether,
     * because there is nothing to edit in a preset nothing can reach.
     */
    const sheet = readFileSync(new URL('../src/components/Sheet.jsx', import.meta.url), 'utf8')
    const body = sheet.indexOf('<div className="sheet-body">')
    assert.notEqual(body, -1, 'the sheet body is gone')
    const alert = sheet.indexOf('sheet-alert')
    assert.ok(alert > body, 'a failure is drawn outside the body, where the sheet does not scroll to it')
    assert.match(sheet, /role="alert"/, 'the message is not announced')

    assert.ok(
      (src.match(/alert=\{sheetAlert\}/g) || []).length >= 2,
      'the chain and the block editor are the two sheets that write to the unit'
    )
    assert.match(
      src,
      /const sheetAlert = sheet && error && errorSheet === sheet \? error : null/,
      'a sheet shows an error raised somewhere else, or before it was opened'
    )
    assert.match(src, /setErrorSheet\(text \? sheetNow\.current : null\)/, 'nothing records where a failure happened')

    // The error itself, not its sentence: only the object carries unitGone.
    const toggle = src.slice(src.indexOf('const toggleBlock'), src.indexOf('const toggleBlock') + 2200)
    assert.ok(!/setError\(err\.message\)/.test(toggle), 'the chain toggle flattens the error and loses why it failed')
    assert.match(toggle, /setError\(err\)/)
    /* Asked with the status read, which says what is on — not the chain,
       which is the whole preset dumped while the unit is switching. */
    assert.match(
      toggle,
      /if \(!err\?\.unitGone\) refreshSceneState\(\)/,
      'a refused toggle trusts its own roll-back instead of asking the unit'
    )

    const lost = src.slice(src.indexOf('if (!lostUnit) return'), src.indexOf('if (!lostUnit) return') + 300)
    /*
     * And it is a READ that decides, not one failed write. A single call can
     * come back with the port shut while the next is answered perfectly — the
     * Mac's own screen is asking that same port several times a second — and
     * "my Mac is connected just fine, the phone says it has lost the unit" is
     * what tearing the app down over one of those looks like.
     */
    assert.match(lost, /read\(\)\.then/, 'one failed write still tears the whole screen down')
    assert.match(lost, /if \(live && !fresh\) setSheet\(null\)/, 'a read that worked still closes what was open')
    assert.ok(
      !/setStatus\('fault'\)/.test(lost),
      'the fault is declared without asking the unit, so a read that would have answered is never made'
    )

    /*
     * And when the notice does come up, it carries what the far end actually
     * said. The sentence on screen is this app's translation; "port not open"
     * is the server's own four words, and the difference between a screenshot
     * that raises a question and one that answers it.
     */
    assert.match(src, /setErrorDetail\(value && typeof value !== 'string' \? value\.detail \|\| null : null\)/)
    assert.match(
      src,
      /errorDetail \|\| \(faultReason === null \|\| faultReason === 'unreadable' \? error : null\)/,
      'the fault notice drops the one line that says what came back'
    )
  })

  
  test('the error banner is outside every view', () => {
    // It lived inside Design, so a failure in Library or Edit set the message
    // and rendered nothing. Silence reads as a dead button.
    const banner = src.indexOf('data-kind="fault" role="alert"')
    assert.notEqual(banner, -1, 'no error banner found')
    const firstView = src.indexOf("view === 'play' ? (")
    assert.ok(banner < firstView, 'the banner must render before any view block')
  })

  test('panels that need a preset are given one', () => {
    // Scenes read preset?.number without being passed a preset: silently
    // undefined, so its cache invalidation quietly did nothing. Three of these
    // live in sheets now, which is the same seam wearing a different shape.
    for (const [name, prop] of [
      ['Scenes', 'preset'],
      ['LocalLibrary', 'preset'],
      ['Backup', 'preset'],
      ['Versions', 'preset']
    ]) {
      const seg = src.slice(src.indexOf("view === 'play' ? ("))
      const props = tag(seg, name)
      assert.ok(props, `${name} is not rendered anywhere`)
      assert.ok(new RegExp(`\\b${prop}=`).test(props), `${name} is missing ${prop}`)
    }
  })

  test('panels that can fail can report it', () => {
    // A panel with no onError swallows its failures.
    for (const name of ['GridEditor', 'Scenes', 'Modifiers', 'PhoneRemote', 'BlockPanel', 'CabPicker']) {
      const props = tag(src, name)
      assert.ok(props, `${name} is not rendered`)
      assert.ok(/onError=/.test(props), `${name} cannot report errors`)
    }
  })

  test('every collapsible panel has a distinct key', () => {
    // The saved layout order is keyed on these; duplicates would render a panel
    // twice and hand React two children with the same key.
    // No floor on the count any more: seventeen folds becoming a handful is
    // the point of the restructure, so a test that demanded eleven of them
    // would be defending exactly what it was written to help remove.
    const keys = [...src.matchAll(/<Section key="([^"]+)"/g)].map((m) => m[1])
    assert.ok(keys.length, 'expected the sections to be keyed')
    assert.equal(keys.length, new Set(keys).size, 'duplicate Section keys')
  })

  test('the gear sheet is a thing to read, not a menu to pick from', () => {
    /*
     * "Add an info page like this to settings listing the real life
     * equivalents of each amp and effects pedals."
     *
     * Its own sheet rather than a fold inside Setup: four hundred rows with a
     * search over them, and a list that long inside a panel inside a sheet is
     * two scrolls fighting over one thumb.
     */
    const gear = sheet('Amp and pedal names')
    assert.ok(components(gear).includes('GearNames'), 'the gear sheet holds nothing')
    assert.match(gear, /tall/, 'a four-hundred-row list is in a sheet sized to its contents')
    // Mounted only while open — that much DOM should not sit behind a closed sheet.
    assert.match(gear, /\{sheet === 'gear' \? <GearNames \/> : null\}/, 'the list is built whether or not anyone opened it')

    const panel = readFileSync(new URL('../src/components/GearNames.jsx', import.meta.url), 'utf8')
    const code = panel.slice(panel.indexOf('export default')).replace(/\{?\/\*[\s\S]*?\*\/\}?/g, '')

    /*
     * THE ROWS ARE BUTTONS, and they were not. "There is nothing to choose
     * here, and a row that depresses under a thumb promises an action it does
     * not have" — half right. Nothing to choose, but something to READ: the
     * photographs and the descriptions existed the whole time and were
     * reachable only from the block editor's panel, for the model already
     * chosen, which is the one model nobody is wondering about.
     *
     * "Still not seeing any amp cab and pedal photos or descriptions. Should
     * be able to tap on the card and open a detailed page like this." So a row
     * opens the model's own page; picking a model is still the editor's job.
     */
    const rows = code.slice(code.indexOf('gear-list'))
    assert.match(rows, /<button type="button" className="gear-row" onClick=\{\(\) => setOpen\(e\)\}>/, 'the rows cannot be opened')
    assert.match(code, /if \(open\) return <GearCard entry=\{open\} entries=\{current\.hits\} onGo=\{setOpen\} onBack=\{\(\) => setOpen\(null\)\} \/>/, 'there is nothing behind a row')

    /*
     * And the page is the three things that were missing, in the order the
     * questions come in: what it really is, what it is like, what it looks
     * like. The credit cannot be separated from the photograph — every one of
     * these is Creative Commons and naming the photographer is the condition
     * of showing it at all.
     */
    const card = readFileSync(new URL('../src/components/GearCard.jsx', import.meta.url), 'utf8')
    assert.match(card, /descriptionFor\(entry\.slug, entry\.name\)/, 'the page never asks what the model is like')
    assert.match(card, /photoFor\(entry\.name\)/, 'the page never asks what the model looks like')
    assert.ok(
      card.indexOf('<img src={photo.src}') < card.indexOf('{photo.credit}'),
      'the photograph is drawn somewhere the credit is not'
    )
    assert.ok(
      card.indexOf('{about}') < card.indexOf('<img src={photo.src}'),
      'the picture comes before the words that say what it is'
    )
    /* A row with the slug dropped cannot be looked up at all, which is the
       whole reason the catalog carries it. */
    const catalog = readFileSync(new URL('../src/lib/gearCatalog.js', import.meta.url), 'utf8')
    assert.match(catalog, /out\.push\(\{\s*slug,/, 'a catalog row no longer knows which block it came from')

    // The search field clears the iOS zoom floor like every other one.
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const rule = css.slice(css.indexOf('.gear-search {'), css.indexOf('}', css.indexOf('.gear-search {')))
    assert.match(rule, /font-size: var\(--f-input\)/, 'tapping the search box will zoom the page on iOS')

    // And Setup's row opens it rather than unfolding four hundred rows in place.
    const setup = sheet('Settings')
    assert.match(setup, /key="gear-names"/, 'Setup has no way into the gear sheet')
    assert.match(setup, /setSheetBack\('settings'\)\s*setSheet\('gear'\)/, 'the way in does not open the sheet')
    /* And from the chain sheet: "add the amps and pedals names as a link in the edit area". */
    assert.match(readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8'), /setSheetBack\('chain'\)\s*setSheet\('gear'\)/, 'Edit has no way to the amp and pedal names')
  })

  
  test('the chain shows its two ends, and the stage screen still does not', () => {
    /*
     * "Does it just ignore the input and output so they're actually there but
     * just not showing on the chain? We obviously don't need those on the
     * pedalboard at all, but when we're actually viewing the chain, it might
     * be helpful to see that those are there and which input and output
     * they're coming from."
     *
     * Both halves of that, and the distinction is the point. The stage screen
     * draws its own tiles and filters these out by EXCLUDED_BLOCKS, because
     * nobody kicks an input block between two bars. The strip is the chain
     * being LOOKED at, and one that silently drops two of its blocks is a
     * diagram that disagrees with the unit.
     */
    const con = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    const chain = con.slice(con.indexOf('export function Chain('), con.indexOf('export function PresetList('))
    assert.match(chain, /ends\('input'\)/, 'the chain no longer looks for the input block')
    assert.match(chain, /ends\('output'\)/, 'the chain no longer looks for the output block')
    /* Which one, not just that there is one — that is the half being asked
       about, and it is the block's own name from the unit. */
    assert.match(chain, /className="io-name mono"/, 'the chain draws the ends without saying which they are')
    assert.match(chain, /\{block\.name \|\| block\.slug\}/)
    /* No on/off under them: a preset with its output bypassed is one nobody
       can hear, and it is not a switch anybody wants under a thumb. */
    const io = chain.slice(chain.indexOf('const io = (block, side)'), chain.indexOf('const tap = (block)'))
    assert.ok(io, 'nothing draws the ends of the chain')
    assert.ok(!/fx-power/.test(io), 'the input and output grew an on/off pill')
    /* And the arrow still stands in where there is no block, which on an empty
       preset is the honest drawing. */
    assert.match(io, /if \(!block\)/, 'a preset with no input block draws nothing at all')

    /* A face that is no longer painted needs lettering that is not white. The
       light theme restates the tile rule at equal weight and wins on order, so
       the io tiles have to be restated with it or they are white on off-white. */
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(css, /\[data-theme='light'\] button\.fx-tile\.io-tile \{/, 'the io tiles are white on off-white in the light theme')

    /* The stage screen is untouched: those blocks are still filtered out of it. */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    assert.match(
      gig,
      /STAGE_HIDDEN\.includes\(b\.slug\)/,
      'the stage screen now carries input and output tiles nobody can use there'
    )
  })

  
  test('the preset list opens on the one you are standing on, and keeps trying', () => {
    /*
     * "When opening the preset menu, have it scrolled to where the current
     * preset is in the middle so that you can see which ones are before and
     * after it."
     *
     * The centring was already written and did not always take. It looked
     * exactly once, on the render that mounted the list, and returned for good
     * if it found no row or nothing to scroll — and there are two perfectly
     * ordinary reasons for that instant to be the wrong one: the sheet takes
     * about a third of a second to arrive, and on iOS a scrollTop written to a
     * box inside a transform that is still animating is quietly dropped. Both
     * look identical to success from inside a single look, and both leave a
     * list of 512 at 000 with the loaded preset four hundred rows below.
     *
     * So it retries across frames, holds the position while the sheet lands,
     * and stands down the moment something else moves the list — because being
     * dragged back to the middle while you are already reading is worse than
     * opening at the top.
     */
    const list = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    const at = list.indexOf('Open where you already are')
    assert.notEqual(at, -1, 'nothing opens the preset list where the player already is')
    const centring = list.slice(at, list.indexOf('return (', at))

    assert.match(centring, /requestAnimationFrame\(place\)/, 'the centring still takes a single look')
    assert.match(centring, /frames < LOOKS/, 'the centring gives up after one try again')
    assert.match(
      centring,
      /if \(!row \|\| !box \|\| !box\.clientHeight\)/,
      'a scrollbox that has no height yet is treated as no scrollbox at all'
    )
    /* The row goes to the middle, not the top: the whole point is seeing what
       is on either side of it. */
    assert.match(
      centring,
      /\(box\.clientHeight - row\.offsetHeight\) \/ 2/,
      'the current preset is put at the top of the list rather than the middle'
    )
    /*
     * A thumb wins, and it is recognised by a gesture rather than by reading
     * scrollTop back. Comparing the value written against the value read
     * cannot tell a thumb from the engine on iOS, where they routinely differ
     * — and a guard that fires on its own is worse than none, because it stops
     * the retry that exists for that exact platform.
     */
    assert.match(
      centring,
      /addEventListener\('pointerdown', theirs, \{ passive: true \}\)/,
      'the list fights whoever scrolls it while the sheet is still arriving'
    )
    assert.ok(
      !/box\.scrollTop - mine/.test(centring),
      'a thumb is inferred from scrollTop again, which on iOS is not a thumb'
    )
    /* And the target is clamped to the scroll that exists, so a preset near
       either end is not judged against a position the box cannot reach. */
    assert.match(centring, /Math\.min\(box\.scrollHeight - box\.clientHeight, want\)/)
    /* One line in the log the player already knows how to send, because this
       has now been reported twice with nothing to read but a screenshot. */
    assert.match(centring, /logDebug\('presets'/, 'a list that fails to open in the right place says nothing')
    assert.match(list, /const LOOKS = 40/, 'the retry window is gone or unbounded')

    /* A filter is the one time the top of the list is the right place: the
       matches are what was asked for. */
    assert.match(centring, /if \(needle \|\|/, 'a filtered list is yanked away from its matches')
  })

  test('a stale app finds out quickly, and Reload actually fetches the page', () => {
    /*
     * "Doesn't look like the push went through somehow, the PWA has not
     * updated yet, still on version 7.160.0" — about a deploy that was live
     * and correct. Two faults, both of which make a working deploy look like a
     * missing one.
     *
     * The check ran every ten minutes, and only on visibilitychange. An app
     * reopened from the home screen on iOS may come back through pageshow
     * instead, and a window brought forward on a Mac through focus — so the
     * one moment this exists for could pass unnoticed.
     *
     * And Reload called location.reload(), which on an installed app is
     * entitled to hand back the copy in the HTTP cache: a button that looks
     * like it worked and changes nothing. Fetching with cache: 'reload' goes
     * to the network and replaces that copy first.
     */
    const notice = readFileSync(new URL('../src/components/UpdateNotice.jsx', import.meta.url), 'utf8')
    assert.match(notice, /const CHECK_EVERY = 60 \* 1000/, 'a stale app waits ten minutes to be told again')
    for (const moment of ['visibilitychange', 'pageshow', 'focus']) {
      assert.ok(notice.includes(`'${moment}'`), `an app coming back through ${moment} is never checked`)
    }
    assert.match(
      notice,
      /fetch\(window\.location\.pathname, \{ cache: 'reload' \}\)/,
      'Reload can hand back the same stale page it was pressed to replace'
    )
    /*
     * And then it leaves for an address no cache has an answer for. Seen on
     * v7.196 with v7.198 live: Reload, and still v7.196 until the address was
     * typed by hand — location.reload() asks for the same URL, which is
     * exactly what an installed app's document cache and an edge cache both
     * hold. A query nobody has requested before has to come from the deploy.
     */
    assert.ok(
      !/window\.location\.reload\(\)/.test(notice),
      'Reload asks for the same address again, which is the one every cache has an answer for'
    )
    assert.ok(
      notice.indexOf("cache: 'reload'") < notice.indexOf('window.location.replace(freshAddress('),
      'the page is left before the cached copy is replaced'
    )
    assert.match(notice, /url\.searchParams\.set\(FRESH_PARAM, String\(now\)\)/, 'the address Reload leaves for is one a cache may already hold')
    assert.match(notice, /url\.searchParams\.delete\(FRESH_PARAM\)/, 'the cache-buster stays in the address bar and in every copied link')
    assert.match(notice, /history\.replaceState\(/, 'stripping the cache-buster adds a history entry, which the back gesture then lands on')
    /*
     * The button cannot see the page it produces, so the page that comes up
     * checks for it: Reload remembers the script the deploy named, and the
     * next page compares it with the one it loaded and says which happened.
     */
    assert.match(notice, /sessionStorage\.setItem\(EXPECT_KEY, script\)/, 'Reload does not remember what it was reaching for, so nothing can say whether it got there')
    assert.match(notice, /wanted === mine \? 'landed' : 'missed'/, 'the page that comes up never checks it is the one Reload asked for')
    assert.match(notice, /data-kind="missed"/, 'a Reload that changed nothing is not said out loud')
    assert.match(notice, /data-kind="landed"/, 'a Reload that worked is not confirmed with the version now running')
    assert.match(notice, /Up to date — v\{VERSION\}/, 'the confirmation does not name the version on screen')
    /* The check itself must not read the cache it exists to defeat. */
    assert.match(notice, /cache: 'no-store'/, 'the staleness check is served from the cache')
  })

  
  
  
  test('a phone can reach the chain, from the bar rather than by a swipe', () => {
    /*
     * "On the PWA we need to be able to see what chain was written or what
     * chain is currently on a setting … a button to view the studio or edit
     * screen where parameters can be viewed and changed."
     *
     * The Edit screen stays off a phone's swipe — BENCH in Screens.jsx, and
     * the rule the phone apps have always had: a bench screen within reach of
     * a stage tap is a hazard. That rule is about what a thumb lands on in the
     * dark, not about what the app may show, so the way in is a button on the
     * bar that already carries Ask, under the same play-mode rule.
     */
    /* Found by what opens it, not by its title: the Edit screen has a panel
       called Chain too, and it is the same editor — which is the point. */
    const at = src.indexOf("open={sheet === 'chain'}")
    assert.notEqual(at, -1, 'nothing opens the chain as a sheet')
    const chain = src.slice(src.lastIndexOf('<Sheet', at), src.indexOf('</Sheet>', at))
    for (const part of ['<Chain', '<ParamSearch', '<GridEditor', '<Modifiers']) {
      assert.ok(chain.includes(part), `the chain sheet is missing ${part}`)
    }
    assert.match(chain, /openBlockFrom\(id, 'chain'\)/, 'a block opened from the chain sheet has no way back')

    /* Closing the block editor returns to whatever opened it. One sheet is
       open at a time, so without this a block tapped in the chain sheet drops
       you on the stage screen when you close it. */
    assert.match(src, /setSheet\(sheetBack\)/, 'the block editor forgets where it was opened from')
    assert.match(src, /onChain=\{\s*\n?\s*chainShows/, 'the chain is reachable with play mode on')
    assert.match(src, /const chainShows = editButtonShows\(\{ status, view \}\)/, 'the chain button still comes and goes with Ask')
    assert.match(
      src,
      /views\.includes\('shape'\) \? changeView\('shape'\) : setSheet\('chain'\)/,
      'a wide screen opens a second copy of the editor beside the one it already has'
    )

    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    assert.match(gig, /\{onChain \?/, 'the stage screen has no way to the chain')
    /* "We removed that a long time ago and there shouldn't be any user
       facing ASK buttons." The switched-off one went too, so a tester reading
       the code finds none either. */
    assert.ok(!/onAsk|gig-ask|>\s*Ask\s*</.test(gig), 'the stage bar has an Ask button again')
    assert.ok(!/Ask Create/.test(gig), 'the stage screen tells somebody to ask the AI for scenes again')
  })

  test('the Connection panel has one fold rather than two', () => {
    /*
     * "On the Phone and computer drop-down where it says Connection, there's a
     * redundant Connection button that then takes you to the connection — let's
     * get rid of that extra step."
     *
     * Two presses to reach one list, and the second button carried the same
     * word as the section above it.
     *
     * WHAT THE CHIP ACTUALLY DID, and why it is replaced rather than deleted:
     * nothing asks the computer what is plugged into it until somebody wants
     * to know. That answer is a scan of every port on the machine, and from a
     * phone it is a question relayed across the internet — so it waits to be
     * asked for. The panel takes that cue from the fold it already lives in
     * now.
     *
     * And it has to keep waiting. `<details>` keeps its contents mounted while
     * it is shut, so a panel that read on mount would scan the ports of every
     * computer that so much as opened Setup.
     */
    const ports = readFileSync(new URL('../src/components/Ports.jsx', import.meta.url), 'utf8')

    assert.ok(
      !/Hide connection/.test(ports),
      'the Connection panel has a second fold of its own again, inside the one titled Connection'
    )

    assert.match(ports, /closest\('details'\)/, 'the panel no longer takes its cue from the fold it lives in')
    assert.match(ports, /addEventListener\('toggle'/, 'the panel never hears the fold open, so it reads once and never again')
    assert.match(
      ports,
      /if \(open && !ports\) load\(\)/,
      'the ports are scanned whether or not anybody asked — on every computer that opens Setup'
    )

    /* All of which needs a fold above it to listen to. */
    const setup = sheet('Settings')
    const at = setup.indexOf('<Ports')
    assert.notEqual(at, -1, 'the Connection panel is gone from Setup')
    const opened = setup.lastIndexOf('<Section', at)
    assert.ok(
      opened !== -1 && setup.slice(opened, at).includes('title="Connection"'),
      'the Connection panel is no longer inside the Connection section, so it has no fold to read'
    )
  })

  test('the phone leads Setup with the gear too, and says its facts in green', () => {
    /*
     * Both ends. "On the set-up screen, let's change the text underneath the
     * button labels to green. Also let's move the amp and pedals button to the
     * top of the list" — said once, about one screen, which exists twice.
     *
     * The line under each row is not small print: it is the live answer to the
     * question the row is named after, and the whole point of the list is that
     * most of it needs no tap. Grey said the opposite.
     *
     * `ok` rather than a green of its own. It is already what both apps use
     * for a thing said in words they are sure of, and it is already tuned per
     * theme — a second near-match would drift the moment one of them is.
     */
    const phone = readFileSync(new URL('../mobile/src/screens/Settings.js', import.meta.url), 'utf8')

    const titles = [...phone.matchAll(/<SetupRow\s+title=(?:"([^"]+)"|\{(PAIR_TITLE)\})/g)].map((m) => m[1] || m[2])
    /* Settings in groups: the rig first, then help, then about. The amp and
       pedal names were under Help until 12 November 2026, and are their own
       button over the groups now. */
    /*
     * PAIR_TITLE is Phone & computer, or iPad & computer on an iPad
     * (device-word.mjs). Bluetooth over it since 7 November 2026, where this
     * copy offers Bluetooth ("make sure it's Bluetooth first as far as
     * connection options go"), and Phone & computer first wherever it does
     * not: the row is drawn only behind its gate (test/bluetooth.mjs).
     */
    /* And over them both, in no section, right under the account card: "Put it right below the profile menu" (12 November 2026). */
    assert.deepEqual(titles.slice(0, 4), ['Amp & pedal names', 'Feedback', 'Bluetooth', 'PAIR_TITLE'], `the phone's Setup opens on ${titles.join(', ')}`)
    assert.ok(titles.includes('Amp & pedal names'), 'the amp and pedal names left Settings')

    /* The row's own component, not a colour pasted per row: one place to be
       wrong, and the same one the browser has. */
    const row = phone.slice(phone.indexOf('function SetupRow({ title, status, onPress })'))
    assert.match(
      row.slice(0, row.indexOf('\n}')),
      /color: color\.ok,\s*fontSize: font\.small/,
      'the phone still says its live facts in grey'
    )
  })

  test('Setup is a list of rows with live status, each opening a page', () => {
    /*
     * "I wanna overhaul this whole settings set-up screen." Four doors under
     * a pile of unrelated buttons became: the version line at the top (kept
     * on purpose — "I like that there"), rows each carrying one live fact,
     * each opening its own page. The theme switch went in with the Play
     * screen, and the real amp names — "I do like that as well" — got a row of
     * their own.
     *
     * There were seven. "AI & cost" held the two switches, the token ledger
     * and the history of every tone designed, and went with the AI.
     *
     * Then "Unit" split in two. It held the unit's state AND the way in to
     * renaming, and those are not one thing: the state is the far end of the
     * chain Phone & computer is about, and renaming is an errand. So the
     * state moved there and the row took the errand's name. "Help & fixes"
     * became "Troubleshooting" in the same pass.
     */
    const setup = sheet('Settings')
    /* The version is on the account card at the top now, as on the phone: "Full version · v1.89.30" (the build code is on The small print). */
    assert.match(setup, /className=\{`setup-account-card[\s\S]{0,700}\{accountWhat\} · v\{VERSION\}/, 'the version line is not at the top')
    /*
     * THE FRONT LIST ONLY, and that is the whole point of this check now.
     *
     * It used to scan the entire Settings sheet, every page inside it
     * included, so a row could move one level down and still satisfy it. That
     * is exactly how Troubleshooting and the walkthrough went on reading as
     * front-list rows here for weeks after the phone had moved them into
     * About — "some of the menus aren't matching up". A rows list that counts
     * rows wherever they happen to be cannot catch a nesting change.
     *
     * Multi-line SetupRows count too, for the same reason: the old pattern
     * required key, title and status on one line, so a row wrapped over four
     * lines was invisible to it.
     */
    const frontList = (page) => {
      const at = page.indexOf('<div className="setup-rows">')
      assert.notEqual(at, -1, 'the Setup list moved; this check reads it')
      return page.slice(at, page.indexOf('</div>', at))
    }
    const rowsIn = (block) =>
      [...block.matchAll(/<SetupRow\b[\s\S]*?title=(?:"([^"]+)"|\{([A-Z_]+)\})/g)].map((m) => m[1] || m[2])
    /*
     * The whole front page now, sections and all: it runs from the account
     * card to the first page behind it. The phone's sections, the phone's
     * order, with the browser's one extra row (Get it on your phone) under My
     * rig, at the computer end only. Each section is a fold (SetupGroup) since
     * 3 November 2026, as the phone's are.
     */
    const front = setup.slice(setup.indexOf('setup-account-card'), setup.indexOf("setupPage === 'appearance'"))
    const rows = [...front.matchAll(/<SetupGroup title="([^"]+)"|<SetupRow\b[\s\S]*?title=(?:"([^"]+)"|\{([A-Z_]+)\})/g)].map((m) =>
      m[1] ? `# ${m[1]}` : m[2] || m[3]
    )
    assert.deepEqual(
      rows,
      [
        /* Its own button, in no section, right under the account card, as on the phone (12 November 2026). */
        'Amp & pedal names',
        /* On the front, in no section: "just seems buried in a lot of menus right now" (27 December 2026). */
        'Feedback',
        '# My rig',
        /* "Phone & computer", or "iPad & computer" on an iPad: the phone's own name for it (shared/device-word.mjs pairTitle). */
        'PAIR_TITLE',
        /* What each switch does, where the switches can be read, as on the phone (3 November 2026). */
        'Footswitches',
        /* Stop the looper is under Troubleshooting since 3 November 2026, as on the phone since 29 October. */
        'Metronome',
        /* On a real VP4 only: its Scene Select number and MIDI channel, the
           phone's row too (shared/vp4-safety.mjs MIDI_SETUP_TITLE). */
        'MIDI_SETUP_TITLE',
        /* While an Axe-Fx III is the unit: whether it is a Mark II, with 1,024 presets, the phone's row too (src/lib/slots.js MARK_TWO_ROW). */
        'MARK_TWO_ROW',
        /* The one row the phone has not got: "Somebody who has a rig
           connected and wants the remote in their pocket is the likeliest
           buyer there is." */
        'Get it on your phone or tablet',
        '# Help',
        'Troubleshooting',
        'REPLAY',
        /*
         * About and Developer list their rows themselves since 2 November
         * 2026: "Can you make it so that when you click on that, it shows the
         * sub menus instead of just another button that says the same word?"
         * Each had one row, About and Developer, opening a page of these.
         */
        '# About',
        'Updates',
        'What’s new',
        'Help with this app',
        'The small print',
        /* Drawn only on his own account: see shared/admin.mjs. */
        '# Developer',
        'Give someone access',
        'Sales at a glance',
        /* Who is on a free trial now, and how many started (8 November 2026). */
        'Free trials',
        'How many people',
        'Everyone with an account',
        'Messages from users',
        "What's live",
        'AM4 check',
        /* Last: "Move the Play Screen section down to the bottom of the list." */
        '# Appearance',
        'Tiles & scenes',
        /* "A section where a user can edit the colors": beside the other choices about how Play looks, as on the phone. */
        'Colors'
      ],
      `Settings opens on ${rows.length} rows: ${rows.join(', ')}`
    )
    /* Light or dark on the front, inside Play screen, as on the phone. */
    assert.match(front, /<SetupGroup title="Appearance"[\s\S]{0,800}<Theme \/>\s*<\/div>\s*<\/SetupGroup>/, 'light and dark are not inside Play screen on the front of Settings')
    /* And Stop the looper is with the fixes, under Troubleshooting, after Fixes and before This preset. */
    const trouble = setup.slice(setup.indexOf("setupPage === 'help' ? ("), setup.indexOf("setupPage === '", setup.indexOf("setupPage === 'help' ? (") + 5))
    assert.ok(trouble.indexOf('title="Stop the looper"') > trouble.indexOf('key="fixes"') && trouble.indexOf('title="Stop the looper"') < trouble.indexOf('key="preset-check"'), 'Stop the looper is not with the fixes under Troubleshooting')

    /* The page behind The small print is the small print alone: the version, Fractal Audio's sentence, where help comes from, Privacy and Licenses, open and not folded. No rows: they are on the front list, under About. */
    const about = setup.slice(setup.indexOf("setupPage === 'about'"), setup.indexOf('</Sheet>', setup.indexOf("setupPage === 'about'")))
    assert.ok(!/<SetupRow\b/.test(about), 'the small print page has rows again; they belong under About on the front list')
    assert.ok(!/<Section\b/.test(about), 'the small print is a closed fold on its own page')
    assert.ok(about.includes('{AFFILIATION}') && about.includes('{SUPPORT_LINE}') && about.includes('href="/privacy.html"') && about.includes('href="/notices.txt"'), 'the small print page lost part of the small print')
    assert.match(readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8'), /\babout: 'The small print',/, 'the page behind The small print has another name')
    assert.ok(!setup.includes('<Group'), 'the doors are back')

    /*
     * AND HOW PLAY LOOKS IS BEHIND THE APPEARANCE ROW, open once you are there.
     *
     * "Move this to its own sub menu called Appearance." They had been open
     * at the foot of the list; now they are a page of their own. On that page
     * they are still not folded: <Section> is a <details> that starts closed,
     * and a page of three closed folds is a door behind a door.
     */
    const at = setup.indexOf('className="setup-loose"')
    const loose = setup.slice(at, setup.indexOf('setupPage ===', at))
    assert.ok(loose.length > 200, 'the open panels moved; this check reads them')
    const looksAt = setup.indexOf("setupPage === 'appearance' ? (")
    assert.ok(looksAt !== -1 && looksAt < at, 'tile size and light or dark are not on the Appearance page')
    /*
     * Comments stripped first, and that is not a detail. The block carries a
     * comment SAYING not to use <Section> here, and the first version of this
     * check read that comment and failed the file for explaining itself. That
     * is the third time this shape has bitten in this repo; a guard that names
     * what it forbids has to ignore prose.
     */
    const noProse = loose.replace(/\{?\/\*[\s\S]*?\*\/\}?/g, ' ')
    assert.ok(!/<Section/.test(noProse), 'Stage tiles and Appearance are folded away again')
    assert.match(loose, />Stage tiles</, 'the tile size control is not on the Appearance page')
    assert.ok(!/<Theme \/>/.test(loose), 'light and dark are on the Tiles & scenes page as well as the front')

    const behind = (key) => {
      const at = setup.indexOf(`setupPage === '${key}' ? (`)
      assert.notEqual(at, -1, `the ${key} page is gone`)
      const next = setup.indexOf("setupPage === '", at + 1)
      return [...setup.slice(at, next === -1 ? undefined : next).matchAll(/<Section\s+key="([^"]+)"/g)].map((m) => m[1])
    }
    for (const [page, panels] of [
      /* Who this is, in one place — moved off Phone & computer. */
      ['account', ['account']],
      /* Which unit and which port lead, because they are the far end of the
         chain this page is about. The guide to getting a computer on the
         other end sits above the details about the line to it: it is the
         question somebody has when there is nothing on the other end at all.
         Account follows the phone remote, only in the demo and signed out:
         "there's actually no place to even sign in anywhere on the web app."
         Which unit leads them all when more than one computer answers: "have
         it say which unit, and list the units online." */
      ['link', ['which-unit', 'connection', 'phone-remote', 'no-internet', 'ways-in', 'link-details']],
      /* Fixes first: it is the one somebody is looking for when they open
         this page at all, and the log is what they send if it did not help. */
      ['help', ['fixes', 'preset-check', 'debug-log', 'feedback', 'what-s-changed-this-session']],
      /* The small print joins About because that is where somebody looks for
         it, and because a store requires the privacy policy to be reachable
         from the app rather than only from a form.
         And so does the introduction — "move the tutorial to replay it later
         into the about section instead of under troubleshooting". Nothing
         about it is a fault being fixed: it is what the app is and how it
         works, and somebody hunting for it under Troubleshooting has first
         had to decide they have a problem. */
      /* Updates is a page of its own now rather than a panel on About, for
         the same reason the walkthrough is a row rather than a chip: they are
         rows inside About, which is where Justin put the phone's. The rows
         themselves are asserted above. The page behind The small print is the
         small print, open, with no fold (2 November 2026). */
      ['updates', []],
      ['about', []]
    ]) {
      assert.deepEqual(behind(page), panels, `the ${page} page holds ${behind(page).join(', ')}`)
    }
    /* Ends at the help page: 'play' used to be the next one and is gone. */
    const linkPage = setup.slice(setup.indexOf("setupPage === 'link'"), setup.indexOf("setupPage === 'help'"))
    assert.ok(linkPage.includes('<DeviceDetail'), 'the unit header is not on the Phone & computer page')
    assert.ok(!setup.includes("setupPage === 'rename'"), 'renaming is back in Settings; it lives in the chain sheet now')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(css, /button\.setup-row \{[^}]*min-height: 60px/, 'a Setup row is under thumb height')
    const row = readFileSync(new URL('../src/components/SetupRow.jsx', import.meta.url), 'utf8')
    assert.match(row, /setup-row-status/, 'a row has nowhere to say its state')

    /*
     * "When you go deeper into the settings menu have swiping down or
     * clicking the X take you back to the settings menu instead of the home
     * screen." One handler answers all three (X, swipe, Escape) and the
     * browser's Back: on a page it goes up to the list and says 'stay'; the
     * sheet then keeps a history entry so the next Back is caught too. The
     * two sheets only Setup opens close back onto Setup.
     */
    assert.match(setup, /if \(setupPage\) \{\s*\n\s*setSetupPage\(null\)\s*\n\s*return 'stay'/, 'closing a page leaves Setup')
    const sheetSrc = readFileSync(new URL('../src/components/Sheet.jsx', import.meta.url), 'utf8')
    assert.match(sheetSrc, /if \(close\(\) === 'stay'\) mark\(\)/, 'a sheet that stayed open on Back has no entry for the next Back')
    assert.match(sheet('Amp and pedal names'), /setSheet\(sheetBack \|\| 'settings'\)/, 'closing the gear sheet leaves Setup, or the chain sheet that opened it')
  })

  
  test('a chain that is placed is also wired, or the preset makes no sound', () => {
    /*
     * "None of the tones created make any sound."
     *
     * They were all built into empty slots, and an empty slot has no cabling
     * in it. Placing a block fills a cell; it does not join that cell to
     * anything. So five blocks went in, sixty-three values landed, the unit
     * read every one of them back, the preset saved — and none of it was in
     * the signal path. Nothing in the app looked, so nothing said so.
     *
     * It used to start one column BEFORE the first block, on the belief that
     * the input needed joining to the chain like anything else. The unit never
     * once accepted it — "srcCol out of range (1..13): 0" on every build, and
     * every log line reading "6 of 7 cables — refused at columns -1". There is
     * no such cable: the FM3 stores one set of links between each pair of its
     * fourteen columns, the input feeds the first column by itself, and the
     * thirteenth is the last that has a next one to reach.
     *
     * THIS USED TO WATCH TWO CHAIN BUILDERS. The other was the AI's, in
     * actions.js, and went with it. The Starter chain button is the one that
     * is left, and every rule above is still its rule — the planner they
     * shared is still shared/grid-plan and lib/actions' chainPlan.
     */
    const fx = readFileSync(new URL('../src/lib/forgefx.js', import.meta.url), 'utf8')
    const wire = fx.slice(fx.indexOf('export async function wireRow'))
    assert.ok(wire, 'nothing wires a row of the grid')
    assert.match(wire, /for \(const col of cableColumns\(lastCol\)\)/, 'the wire picks its own columns again')
    assert.deepEqual(cableColumns(3), [0, 1, 2, 3], 'the wire skips the first block')
    assert.equal(
      cableColumns(20).at(-1),
      12,
      'the wire runs past the last column that can start a cable, which the unit throws out'
    )
    assert.ok(
      !cableColumns(5).includes(-1),
      'the wire still asks the unit for a cable out of the input, which it has always refused'
    )

    const grid = readFileSync(new URL('../src/components/GridEditor.jsx', import.meta.url), 'utf8')
    const build = grid.slice(grid.indexOf('const buildStarter'), grid.indexOf('const picker ='))
    assert.ok(build.length > 200, 'the starter chain moved; retarget this test')
    assert.ok(build.includes('placeBlock'), 'the starter chain no longer places anything')
    assert.match(build, /wireRow\(row,/, 'the starter chain places blocks and never joins them up — the preset will be silent')
    /*
     * ON THE ROW IT PUT THEM ON, and that row is the third on a six-row
     * unit with no Input or Output in its preset (15 November 2026: a row
     * built on an Axe-Fx III's second row came back not joined at its first cable;
     * mobile/src/lib/gen3-grid.js). Every other preset is built on as it
     * always was, row index 1.
     */
    assert.match(build, /const row = starterRow\(\{ linear, rows, blocks \}\)/)
    assert.match(build, /const onRow = \(blocks \|\| \[\]\)\.filter\(\(b\) => b\.row === row\)/, 'the blocks already there are looked for on another row than the one built on')
    assert.equal((build.match(/placeBlock\(row, /g) || []).length, 3, 'the input, the blocks and the output are not all placed on the row that is wired')
    assert.ok(!/placeBlock\(1,|wireRow\(1,|b\.row === 1\b/.test(build), 'a row is still written as 1')
    /* The rule itself, run: its source is lifted out of the file whole (it imports nothing), so what is run is what the page runs. */
    const from = grid.indexOf('export const starterRow = ({ linear, rows, blocks }) => {')
    const to = grid.indexOf('\n}\n', from)
    assert.ok(from > 0 && to > from, 'the starter chain’s row rule moved; retarget this test')
    const starterRow = new Function(`${grid.slice(from, to + 2).replace('export const starterRow =', 'const starterRow =')}\nreturn starterRow`)()
    const ends = (row) => [{ slug: 'input', row, col: 0 }, { slug: 'output', row, col: 11 }]
    /* Six rows with nothing in the preset: the third row (index 2). */
    assert.equal(starterRow({ linear: false, rows: 6, blocks: [] }), 2, 'an empty preset on a six-row unit')
    assert.equal(starterRow({ linear: false, rows: 6, blocks: undefined }), 2)
    assert.equal(starterRow({ linear: false, rows: 6, blocks: [{ slug: 'amp', row: 4, col: 3 }] }), 2, 'a block that is no end says nothing of the row')
    /*
     * SIX ROWS WITH ITS OWN ENDS: THEIR ROW, WHICHEVER IT IS. The first cut
     * sent every preset that had an end to row index 1, and an independent
     * read found what that did to the presets this very change makes (an
     * Input and an Output on the third row): a second pair placed on the
     * second row.
     */
    for (const row of [0, 1, 2, 3, 5]) assert.equal(starterRow({ linear: false, rows: 6, blocks: ends(row) }), row, `ends on row index ${row}`)
    assert.equal(starterRow({ linear: false, rows: 6, blocks: [ends(4)[1]] }), 4, 'an Output alone says the row')
    assert.equal(starterRow({ linear: false, rows: 6, blocks: [{ slug: 'output', row: 3, col: 9 }, { slug: 'input', row: 1, col: 0 }] }), 1, 'the Input’s row before the Output’s')
    assert.equal(starterRow({ linear: false, rows: 6, blocks: [{ slug: 'input' }] }), 2, 'an end with no row is not a row')
    assert.equal(starterRow({ linear: false, rows: 6, blocks: [null, { slug: 'input', row: 3, col: 0 }] }), 3)
    /* Four rows, and a linear unit, are as they always were: row index 1, wherever anything is. */
    assert.equal(starterRow({ linear: false, rows: 4, blocks: [] }), 1, 'an FM3 moved')
    for (const row of [0, 1, 2, 3]) assert.equal(starterRow({ linear: false, rows: 4, blocks: ends(row) }), 1, `an FM3 with ends on row index ${row} moved`)
    assert.equal(starterRow({ linear: false, rows: undefined, blocks: [] }), 1, 'a unit that says no rows')
    assert.equal(starterRow({ linear: true, rows: 1, blocks: [] }), 1, 'a linear unit is as it was')
    assert.equal(starterRow({ linear: true, rows: 6, blocks: ends(3) }), 1)
    assert.ok(
      build.indexOf('placeBlock') < build.indexOf('wireRow'),
      'the row is wired before the blocks are in it'
    )
    assert.ok(/linear \? null : await wireRow/.test(build), 'a unit with no grid is sent cable writes it has no cells for')

    /*
     * And the chain is built into the free cells rather than from column 0.
     *
     * "The volume slider disappeared and no presets have sound." The slider
     * moves the output block's level, and the output block had been built
     * over: a slot this app calls empty is a slot with nothing EDITABLE in it,
     * and the input and output are not editable.
     */
    assert.match(build, /chainPlan\(\{/, 'the starter chain no longer asks the planner where the free cells are')
    assert.match(build, /plan\.cols\[i\]/, 'the chain is placed from column 0 again, over whatever is there')
    assert.ok(
      !/placeBlock\(1, (?:i|col) \+ 1/.test(build),
      'the builder is 1-basing columns again'
    )
  })

  test('every panel and every sheet is closed', () => {
    // SectionStack is gone with the drag-to-reorder it existed for; what is
    // left is the pairing, which a bad splice still breaks.
    /* Any whitespace after the name, not just a space: a Section whose props
       run onto their own lines was invisible to this, which is exactly the
       shape a bad splice leaves behind. */
    assert.equal((src.match(/<Section\s/g) || []).length, (src.match(/<\/Section>/g) || []).length)
    assert.equal((src.match(/<Sheet\b/g) || []).length, (src.match(/<\/Sheet>/g) || []).length)
  })

  test('one device, one copy of its state, one subscription', () => {
    /*
     * Gig was not a view over App's state — it was a second client to the same
     * unit, with its own blocks, its own scene, its own tuner and its own
     * subscription to the event stream. Two listeners meant a footswitch press
     * arrived twice and each answered it by re-reading the block list down a
     * port that serialises every request. Scenes read the scene once at mount
     * and was then confidently wrong for the rest of its life.
     *
     * The store owns it. Anything that opens its own subscription, or keeps its
     * own copy of a device fact, is that bug growing back.
     */
    const dir = new URL('../src/', import.meta.url)
    const files = {}
    const walk = (at, prefix = '') => {
      for (const entry of readdirSync(at, { withFileTypes: true })) {
        const next = new URL(entry.name + (entry.isDirectory() ? '/' : ''), at)
        if (entry.isDirectory()) walk(next, prefix + entry.name + '/')
        else if (/\.jsx?$/.test(entry.name)) files[prefix + entry.name] = readFileSync(next, 'utf8')
      }
    }
    walk(dir)

    // Where the subscription may be named at all: the client that defines it,
    // the store that owns it, and the one line in App that hands it over.
    const subscribers = Object.entries(files)
      .filter(([name]) => name !== 'lib/forgefx.js' && name !== 'lib/deviceState.js')
      .filter(([, body]) => /subscribeEvents\s*\(/.test(body))
      .map(([name]) => name)
    assert.deepEqual(subscribers, [], `${subscribers.join(', ')} subscribes to device events directly`)

    const store = files['lib/deviceState.js']
    assert.ok(store, 'the device store is gone')
    assert.equal(
      (store.match(/driver\.subscribeEvents\(/g) || []).length,
      1,
      'the store subscribes to the event stream more than once'
    )

    // The store must stay loadable by node: it is the only place the write
    // path — optimistic set, confirm, roll back — is actually tested, and one
    // import of the device client would pull in JSON that node cannot load.
    assert.ok(
      !/from '\.\/forgefx/.test(store),
      'the device store imports the device client, so it can no longer be tested'
    )

    // Nobody keeps a private second copy of a fact the store owns.
    const owned = [
      ['sceneNames', /useState\(\s*\[\s*\]\s*\)[^\n]*\/\/\s*scene names/i],
      ['tunerOn', /const \[\s*tunerOn\s*,/],
      ['tuning', /const \[\s*tuning\s*,/]
    ]
    for (const [fact, pattern] of owned) {
      for (const [name, body] of Object.entries(files)) {
        if (name === 'lib/deviceState.js') continue
        assert.ok(!pattern.test(body), `${name} keeps its own ${fact}; the store owns it`)
      }
    }
  })

  test('the app reads the fields the device actually sends', () => {
    /*
     * The most expensive class of bug this codebase has, because it is
     * invisible in demo and total on hardware: the mock invents a shape, the
     * UI is written against the invention, and the panel is broken for every
     * real user while looking perfect to everyone who tests it.
     *
     * It has now happened four times. The ports picker read a serial/midiIn
     * split that ForgeFX has never served, and told everyone their unit wasn't
     * plugged in. The cab panel read `slot.bank` — an object on a real unit —
     * and handed React an object as a child, taking the Controls view down
     * with it. The meters read `level`, which does not exist, so every bar sat
     * at zero under a blank label. And the model picker matched
     * `block.typeName`, a field /preset/blocks has never returned, so it never
     * once named the model it was on.
     *
     * So: the names below are the device's, verified against the ForgeFX
     * driver source, and nothing may read the invented ones.
     */
    // Code only. Half the value of a rule like this is the comment beside the
    // fix explaining what the wrong field was, and a scan that reads prose
    // fails on its own documentation.
    const code = (body) => body.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ')

    const dir = new URL('../src/', import.meta.url)
    const files = {}
    const walk = (at, prefix = '') => {
      for (const entry of readdirSync(at, { withFileTypes: true })) {
        const next = new URL(entry.name + (entry.isDirectory() ? '/' : ''), at)
        if (entry.isDirectory()) walk(next, prefix + entry.name + '/')
        else if (/\.jsx?$/.test(entry.name)) files[prefix + entry.name] = code(readFileSync(next, 'utf8'))
      }
    }
    walk(dir)

    const mock = files['lib/mockDevice.js']
    assert.ok(mock, 'the mock device is gone')

    // What the routes really answer with. Drift here is the bug.
    for (const [field, route] of [
      ['irName', 'GET /preset/blocks/:eid/cab — slots carry irName/irIndex'],
      ['irIndex', 'GET /preset/blocks/:eid/cab'],
      ['effectId', 'GET /preset/monitors/live — rows are keyed by effectId'],
      ['paramName', 'GET /preset/monitors/live — one row per monitored param'],
      ['norm', 'GET /preset/monitors/live — the level is norm'],
      ['type', 'GET /preset/blocks/:eid/params — carries the current model'],
      ['slotCount', 'GET /mod/model — slotCount, not slots'],
      ['ordinal', 'GET /mod/model — sources are keyed by ordinal'],
      ['bindingSupported', 'GET /mod/model — how a unit says it cannot bind']
    ]) {
      assert.ok(mock.includes(field), `the mock no longer serves ${field} (${route})`)
    }

    // And the shapes nothing serves. Each cost a release.
    /*
     * Pinned positively, one assertion per bug, rather than by banning the
     * wrong field names: "slot", "block" and "type" each name two unrelated
     * things in this codebase — a preset slot and a cab slot, a device block
     * and a streamed spec block — so a name-ban flags honest code and gets
     * deleted the first time it cries wolf.
     */
    const hw = files['components/Hardware.jsx']
    const gig = files['components/Gig.jsx']
    assert.ok(hw && gig, 'Hardware.jsx or Gig.jsx is gone')


    // The cab panel: names and the enum labels, never the enum objects.
    /* Through the shared slotIr, which reads irName and irIndex (pinned in
       run.mjs): the host's "#12" and "<EMPTY>" are not names, and his own
       banks' names are another unit's. */
    assert.ok(/slotIr\(slot\)/.test(hw), 'the cab panel shows the unit\'s "#12" and "<EMPTY>" as if they were IR names again')
    assert.ok(!/slot\.irName \|\| `IR /.test(hw), 'the cab panel names the IR itself again, past slotIr')
    assert.ok(
      /label\(slot\.bank\)/.test(hw) && /label\(state\.mode\)/.test(hw),
      'the cab panel renders a {value,label} enum straight into JSX again — that throws'
    )

    /*
     * The monitor readings. The standalone meters panel is gone — its whole
     * content was a bar per block, which is what Play already draws — so the
     * one surviving reader is the signal bar, and `norm` is still the field.
     */
    assert.ok(/m\.norm/.test(gig), "the gig screen's signal bar no longer reads norm")
    assert.ok(!/\.level\b/.test(gig), 'the signal bar reads .level again — monitors have none')

    /*
     * And it asks for ONE block.
     *
     * Reported as "when the app is open it keeps cutting out and if I close
     * the app, then it doesn't" — the audio, on a unit that serialises every
     * request while it is also making sound.
     *
     * `liveMeters()` with no block asks the host for every block's monitors,
     * which it can only answer by fetching the whole grid first. ForgeFX's own
     * note in gen3.ts liveMonitors() says what that costs: grid()'s cache
     * lasted 500ms, so an all-blocks call on a 500ms tick fired "a full ~24KB
     * preset dump on every tick". Its author called the all-blocks form
     * "(rare)". This screen was polling it twice a second, and on a phone this
     * screen is the whole app.
     *
     * The bar draws one number. One block is all it ever needed.
     */
    const meterCall = gig.match(/await liveMeters\(([^)]*)\)/)
    assert.ok(meterCall, 'the signal bar no longer polls meters at all')
    assert.notEqual(
      meterCall[1].trim(),
      '',
      'the signal bar asks for every block again — that fetches the whole preset on every tick'
    )
    assert.match(
      gig,
      /size === 0/,
      'the signal bar polls at the smallest size, where it is not even drawn'
    )

    /*
     * And the HOST is told, which is the expensive half.
     *
     * Stopping this screen's own poll stops one request every 500ms. ForgeFX's
     * telemetry supervisor does not watch this screen: it starts on its first
     * event listener and runs four output-meter round trips every 100ms for as
     * long as anything is subscribed — about forty SysEx transactions a second
     * at a unit that is also making sound. A phone connecting supplies that
     * listener through the relay, and closing the app removes it, which is the
     * shape of what was reported in both directions.
     */
    assert.match(
      gig,
      /setMetersWanted\(/,
      'nothing tells the host whether a meter is being drawn, so it polls four of them regardless'
    )

    // And the block reaches the host as ?eid=, which is what makes it one read
    // rather than a grid fetch.
    const fx = files['lib/forgefx.js']
    assert.match(
      fx.slice(fx.indexOf('export const liveMeters'), fx.indexOf('export const liveMeters') + 400),
      /\?eid=\$\{effectId\}/,
      'liveMeters drops the block on the floor, so the host reads every one of them'
    )

    // Modifiers: the source ordinal is what gets written to the device, so a
    // wrong field name here is not a blank label, it is a bad write.
    const mods = files['components/Modifiers.jsx']
    assert.ok(mods, 'Modifiers.jsx is gone')
    assert.ok(/s\.ordinal/.test(mods), 'the source picker no longer reads the ordinal it must send')
    assert.ok(!/s\.value/.test(mods), 'a modifier source is being read as .value again — it has none')
    assert.ok(
      /model\.bindingSupported === false/.test(mods),
      'the guard that hides Attach on a unit that cannot bind is reading the wrong field'
    )
    assert.ok(/model\.slotCount/.test(mods), 'the slot count is being read as .slots again')

    const console_ = files['components/Console.jsx']
    assert.ok(console_, 'Console.jsx is gone')
    assert.ok(
      /setTypeState\(\w+\?\.type/.test(console_),
      'the model picker no longer reads the type off the params response'
    )
  })

  test('nothing user-facing talks about the plumbing', () => {
    /*
     * Terms that mean something to whoever built this and nothing to a
     * guitarist. Every component is checked, not just App.jsx: the worst
     * offenders — "run npm run serve", "relaying through your Supabase
     * project", an AXIS_CLOUD block — were in panels this test never read,
     * and they were the first thing a person saw on their phone.
     *
     * Comments are stripped first; a comment may say anything. Two files are
     * exempt because they are the diagnostics, written for exactly these
     * words: LinkDetails and Diagnostics live under Technical details.
     */
    const dir = new URL('../src/components/', import.meta.url)
    /*
     * Technical details is exempt in App.jsx too: it carries the attribution
     * to the device server by name, with a link, which is credit rather than
     * plumbing — and it is behind the fold that says "for working out why
     * something went wrong".
     */
    const techStart = src.indexOf('key="debug-log"')
    const techEnd = src.indexOf('</Section>', techStart)
    const appProse = techStart === -1 ? src : src.slice(0, techStart) + src.slice(techEnd)
    const files = { 'App.jsx': appProse }
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.jsx') || f === 'LinkDetails.jsx' || f === 'Diagnostics.jsx') continue
      files[f] = readFileSync(new URL(f, dir), 'utf8')
    }
    const terms = [
      /npm run/,
      /localhost:5056/,
      /SysEx/,
      /Supabase/,
      /\brelay(ing|ed)?\b/i,
      /helper app/i,
      /AXIS_CLOUD/,
      /anon key/i,
      /the channel/i,
      /remote session/i,
      /ForgeFX/
    ]
    const hits = []
    for (const [name, body] of Object.entries(files)) {
      const prose = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
      // Only what a person can read: text between tags, and string literals.
      const seen = [
        ...[...prose.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]),
        ...[...prose.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2])
      ]
      for (const text of seen) {
        for (const term of terms) {
          if (term.test(text)) hits.push(`${name}: ${text.trim().slice(0, 70)}`)
        }
      }
    }
    assert.deepEqual(hits, [], `plumbing on screen:\n  ${hits.join('\n  ')}`)
  })

  test('the phone remote is honest about whether the computer answered', () => {
    const remote = readFileSync(new URL('../src/lib/remote.js', import.meta.url), 'utf8')
    const linkSrc = readFileSync(new URL('../src/lib/link.js', import.meta.url), 'utf8')

    /*
     * Restored at mount, for every role, before anything is judged. It used
     * to happen inside a panel that only mounted after the app had already
     * failed — so a phone always saw an error screen first.
     */
    assert.match(
      src,
      /useEffect\(\(\) => \{\s*\n\s*const stop = subscribeLink\(setLink\)\s*\n\s*bootLink\(\)/,
      'the link is no longer booted at app mount — the phone will land on an error screen first again'
    )

    /*
     * A dead presence check used to reset hostSeen on every sync, so the chip
     * went red over a working link. The binding stays; the conclusion is gone.
     */
    assert.ok(
      !/hostSeen\s*=[^=].*presenceState/s.test(remote) && !/seen\([^)]*presenceState/.test(remote),
      'presence is deciding whether the computer is there again — it never tracks presence, so this is always "no"'
    )

    // Every write to the fact goes through the setter that announces it.
    const raw = remote.match(/^\s*hostSeen = (?!now\b)/gm) || []
    assert.equal(raw.length, 0, `hostSeen is written directly ${raw.length}× — nothing watching it will hear`)

    /*
     * Auto-connect is only ever turned off by a deliberate Disconnect. A
     * failed rejoin used to do it too, so a Mac that was merely asleep
     * disarmed the phone for good.
     */
    const files = readdirSync(new URL('../src/components/', import.meta.url))
      .filter((f) => f.endsWith('.jsx'))
      .map((f) => readFileSync(new URL('../src/components/' + f, import.meta.url), 'utf8'))
    const everywhere = [src, linkSrc, remote, ...files].join('\n')
    const offs = everywhere.match(/setAutoConnect\(false\)/g) || []
    assert.equal(offs.length, 1, `setAutoConnect(false) appears ${offs.length}× — it belongs in disconnectPhone alone`)
    assert.match(linkSrc, /export async function disconnectPhone\(\) \{[^}]*setAutoConnect\(false\)/s)
    assert.match(remote, /autoConnect !== false/, 'a sign-in no longer means "stay connected" by default')

    // The six-second bound before a dead relay is allowed to hang read().
    assert.match(
      src,
      /if \(remoteActive\(\) && !remoteHostSeen\(\) && !\(await hostResponds\(\)\)\) \{\s*\n\s*setFaultReason\('no-answer'\)\s*\n\s*setStatus\('fault'\)/,
      'read() no longer bounds a dead relay — every call waits out 20–45 s before admitting the fault'
    )

    // The phone gets a connect screen, not an error; the Mac keeps the notice.
    assert.match(src, /const showConnect =\s*\n\s*link\.role === 'remote' &&/, 'the connect screen is no longer keyed to the phone role')
    assert.match(src, /(\{| : )showConnect \? \(\s*\n\s*<ConnectScreen/, 'the connect screen is no longer the phone’s screen when not connected')
    /* Ahead of it, only the phone's own rule: signed in, not paid, the unlock first. */
    assert.match(src, /\{mustPay \? \([\s\S]{0,2000}\) : showConnect \? \(/, 'something other than the unlock stands in front of the connect screen')
    assert.match(
      src,
      /if \(showConnect && status === 'live'\) \{\s*\n[^}]*setStatus\('fault'\)/,
      'Play is rendered under the connect screen again'
    )
    /*
     * And that fault is over when the computer answers again. Left up while
     * the unit was read again, the bar said "Not answering ● AM4" in red, a
     * claim about a unit nobody had asked yet, and the notice under it that
     * the computer had stopped. So the screen goes back to looking first,
     * and only a fault about the computer: one about the unit is the read's.
     */
    const back = src.slice(src.indexOf("if (link.role !== 'remote') return\n    if (link.link === 'connected') {"))
    assert.ok(back.length < src.length, 'the read on the computer answering moved; this check follows it')
    const backBody = back.slice(0, back.indexOf('read()'))
    assert.match(backBody, /if \(status === 'fault' && faultReason === 'no-answer'\) \{\s*setFaultReason\(null\)\s*setStatus\('idle'\)\s*\}/, 'the pill blames the unit for the computer having been away, until the read lands')
    assert.ok(!/setStatus\('idle'\)/.test(backBody.replace(/if \(status === 'fault' && faultReason === 'no-answer'\) \{[^}]*\}/, '')), 'the computer answering throws away a fault about the unit, before the read has asked it')
    assert.ok(!/onAnotherDevice/.test(src), 'the user-agent guess is back; the role decides now')

    /*
     * A fault that nothing asks about again is a fault that stays on screen.
     *
     * "This keeps saying I'm not connected, but yet the Mac app says I am
     * connected to the remote." The link was up, so the effect that reads on
     * connect never fired twice, and the only thing left asking was a thumb on
     * Try again.
     */
    const retry = src.indexOf("if (isDemo() || status !== 'fault' || showConnect) return undefined")
    assert.ok(retry !== -1, 'a phone stuck on a fault waits to be tapped again — nothing asks on its own')
    const loop = src.slice(retry, retry + 900)
    assert.ok(loop.includes('nextDelay(delay)'), 'the retry no longer backs off — a busy port gets hammered')
    assert.ok(loop.includes('await read()'), 'the retry asks nothing')

    /*
     * Which kind of fault it was, recorded where it happens. Worked out from
     * `device` instead, a Mac that went quiet was described as a Mac that
     * answered — see faultCopy.
     */
    for (const reason of ["setFaultReason('no-answer')", "setFaultReason('no-unit')", "setFaultReason(null)"]) {
      assert.ok(src.includes(reason), `read() never records ${reason}`)
    }
    assert.match(src, /reason: faultReason/, 'the notice is back to guessing the reason from the device object')

    // The bar draws the link from state, never from the module at render.
    const topbar = readFileSync(new URL('../src/components/TopBar.jsx', import.meta.url), 'utf8')
    const chip = readFileSync(new URL('../src/components/LinkChip.jsx', import.meta.url), 'utf8')
    assert.ok(!/remoteActive|remoteHostSeen/.test(topbar + chip), 'the bar reads the connection module at render again — it is only as fresh as the last unrelated re-render')
    assert.match(src, /note=\{describeLink\(link\)\.note\}/, 'the Setup note no longer says what the link is')
  })

  test('the phone is never shown the computer’s error while the app works out which end it is', () => {
    /*
     * Every first-time phone visitor saw a red "Can't find your Fractal —
     * open the app on this Mac — try Chrome" before the connect screen: the
     * first read went to localhost before the role was known, and the words
     * were the Mac's, written in App where the role could not be checked.
     */
    assert.ok(
      !/useEffect\(\(\) => \{\s*\n\s*read\(\)\s*\n\s*\}, \[read\]\)/.test(src),
      'the unit is read at mount before anyone knows which end this is'
    )
    assert.match(src, /if \(isDemo\(\) \|\| servedLocally\(\)\) \{\s*\n\s*read\(\)/, 'the computer and the demo no longer read at once')
    assert.match(src, /if \(s\.role !== 'remote'\) read\(\)/, 'the phone reads the unit over localhost')

    // The words are chosen by role, in one tested place.
    assert.match(src, /faultCopy\(\{/, 'the fault notice writes its own copy again')
    assert.match(src, /status === 'fault' && fault \? \(/, 'a notice renders before the role is known')
    const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
    assert.ok(!/Try Chrome/.test(code), 'the Safari sentence is back in App, shown to everyone')
    assert.ok(!/this computer/.test(code), '"this computer" is written in App, where the role cannot be checked')

    // Leaving or entering the demo is a reload: the role was decided at load.
    const dir = new URL('../src/components/', import.meta.url)
    const files = readdirSync(dir).filter((f) => f.endsWith('.jsx')).map((f) => readFileSync(new URL(f, dir), 'utf8'))
    for (const body of [src, ...files]) {
      for (const m of body.matchAll(/setDemo\((true|false|!demo)\)/g)) {
        const after = body.slice(m.index, m.index + 120)
        assert.match(after, /window\.location\.reload\(\)/, `setDemo without a reload — the tab keeps the role it had: ${after.split('\n')[0]}`)
      }
    }
    const libDir = new URL('../src/lib/', import.meta.url)
    /*
     * And one in src/lib, on purpose (2 November 2026, found in review of
     * the audit's live-1): deviceServerAfterDemo ends the demo before it
     * signs a computer's device server in, because the demo keeps nothing
     * the device server is told. Its one caller, App's afterAccount, ends it
     * again and reloads straight after, whatever it said (held in
     * test/both-ends.mjs, "a sign-in made in the computer’s window always
     * reaches the device server"). Any other is a way out of the demo with
     * no reload.
     */
    const libCalls = readdirSync(libDir)
      .filter((f) => f.endsWith('.js') && f !== 'forgefx.js')
      .flatMap((f) => [...readFileSync(new URL(f, libDir), 'utf8').matchAll(/setDemo\((?:true|false|!demo)?\)/g)].map(() => f))
    assert.deepEqual(libCalls, ['link.js'], 'a library leaves or enters the demo with nothing to reload the page after it')
    const linkLib = readFileSync(new URL('link.js', libDir), 'utf8')
    const ending = linkLib.slice(linkLib.indexOf('export async function deviceServerAfterDemo'), linkLib.indexOf('/** The relay'))
    assert.match(ending, /^export async function deviceServerAfterDemo[\s\S]*\n {2}setDemo\(false\)\n/, 'the demo is ended somewhere in src/lib other than on the way to the device server')
    assert.equal((src.match(/deviceServerAfterDemo\(/g) || []).length, 1, 'the demo is ended from somewhere that does not reload after it')
    const libs = readdirSync(libDir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f, libDir), 'utf8'))
    const removals = [src, ...files, ...libs].join('\n').match(/removeItem\('forgefx\.demo'\)/g) || []
    assert.equal(removals.length, 1, 'something other than setDemo drops the demo flag')
  })

  
  test('the preset list shows names it has, not 512 dashes', () => {
    /*
     * The demo's Presets sheet was 512 rows of "000: —", the loaded "500 DEMO"
     * among them as "—", and the empty-state copy could never render because
     * the list was always 512 long. On a real gen-3 unit reading the names
     * takes minutes, so this is most of the list most of the time.
     */
    const at = src.indexOf('const allSlots = useMemo')
    const memo = src.slice(at, at + 900)
    assert.match(memo, /byNumber\.set\(preset\.number, \{ number: preset\.number, name: preset\.name \}\)/, 'the loaded preset’s own name is not in the list')
    for (const site of [...src.matchAll(/<PresetList\b/g)]) {
      const props = tag(src.slice(site.index), 'PresetList') || ''
      assert.match(props, /slowNames=/, 'a PresetList is not told whether names cost a dump')
    }
    const console_ = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    const list = console_.slice(console_.indexOf('export function PresetList'), console_.indexOf('export function BlockPanel'))
    assert.match(list, /const known = slots\.filter\(\(s\) => s\.name !== undefined\)/, 'the list no longer knows which slots have a name')
    assert.match(list, /const named = known\.filter/, 'the list shows slots read and found empty by default')
    /*
     * "Opened the list at 491 — the loaded preset is not a row in this list."
     * The slot had been read as empty before a tone was saved into it, so the
     * cached blank hid the row and the list opened at 000. The loaded
     * preset's own name now wins over a cached name for its slot, the loaded
     * slot is always a row, and a miss is not marked as settled.
     */
    assert.match(memo, /\(!byNumber\.has\(preset\.number\) \|\| preset\.name\.trim\(\)\)/, 'a slot read as empty before a save still hides the loaded preset')
    assert.match(list, /const named = known\.filter\(\(s\) => \(s\.name \|\| ''\)\.trim\(\) \|\| s\.number === current\)/, 'the loaded slot can be hidden behind Show all')
    assert.match(list, /done\('the loaded preset is not a row in this list'\)[\s\S]{0,600}?centredOn\.current = null/, 'a miss on opening is the only try the list ever makes')
    assert.match(list, /named\.length === 0/, 'the empty state is gated on the list length again, which is always the unit’s slot count')
    assert.ok(!/slots\.length === 0 \?/.test(list), 'the dead empty-state condition is back')
    assert.match(list, /Show all \$\{slots\.length\}/, 'the unnamed slots are shown by default again — or cannot be shown at all')
    assert.match(list, /No names read yet/, 'the empty state does not say what to do')
    assert.match(list, /scanning \? \(\s*'Reading the names off the unit/, 'a list being read still tells you to press ⟳')
  })

  test('a scene tile does one thing, and naming is one button', () => {
    /*
     * Three designs, each fixing the last. "Double-click a scene to name it"
     * never fired at all — the first click jumped, the jump re-read the unit,
     * the re-read disabled the button. Tap-the-one-you-are-in worked but was a
     * hidden gesture, so it grew a pencil beside every tile: eight extra
     * targets for something you do once a preset.
     *
     * Now the tile is one action — go there — and naming is a button that says
     * "Edit name", about the scene you are in. Which is what was asked for.
     */
    const scenes = readFileSync(new URL('../src/components/Scenes.jsx', import.meta.url), 'utf8')
    assert.ok(!/Double-click a scene/.test(scenes), 'the hint still promises a double-click')
    assert.ok(!/onDoubleClick/.test(scenes), 'the double-click path is back — it races the re-read and never fires')
    assert.ok(!/scene-pencil/.test(scenes), 'the pencil beside every scene is back')
    assert.match(scenes, /onClick=\{\(\) => jump\(i\)\}/, 'a scene tile does something other than go to that scene')
    assert.match(scenes, /scene-edit-name/, 'there is no single button for naming a scene')
    assert.match(scenes, /startRename\(current\)/, 'the name button does not name the scene you are in')

    // And the name is said once. It was in the sheet's subtitle, on the tile
    // and in the field, all at the same time.
    const sheet = src.slice(src.indexOf('title="Scenes"'), src.indexOf('title="Scenes"') + 200)
    assert.ok(!/note=\{sceneNames\[scene\]/.test(sheet), 'the Scenes sheet still repeats the live scene name in its subtitle')
  })

  test('the tabs run Play, Edit — and a swipe agrees', () => {
    /*
     * "Move the edit button to the right of create." The swipe order is a
     * separate list and has to move with the tabs, or a swipe left goes
     * somewhere the eye did not.
     *
     * There were three. Create — the conversation — sat between these two and
     * went with the AI, so the rule is now about two screens rather than
     * three. The rule itself did not change.
     */
    const tabs = src.slice(src.indexOf("['play', 'Play']"), src.indexOf("].map(([id, label])"))
    const at = (id) => tabs.indexOf(`'${id}'`)
    assert.ok(at('play') < at('shape'), `the tabs are not Play, Edit — ${tabs}`)
    assert.equal(at('ask'), -1, 'the Ask tab is back')
    const screens = readFileSync(new URL('../src/components/Screens.jsx', import.meta.url), 'utf8')
    assert.match(
      screens,
      /export const ORDER = \['play', 'shape'\]/,
      'a swipe still moves between the screens in the old order'
    )
  })

  
  
  test('Back moves between screens, through the one history ledger the sheets use', () => {
    /*
     * With no history for the screens, Back on a phone left the app from any
     * of them. The sheets already owned popstate with a ledger of their own
     * pops; a second writer that did not share it would bring back the
     * introduction that closed itself a third of a second after opening.
     */
    const sheet = readFileSync(new URL('../src/components/Sheet.jsx', import.meta.url), 'utf8')
    assert.match(sheet, /import \{ pushEntry, listen, swallowedPop, popSelf \} from '\.\.\/lib\/nav'/, 'Sheet keeps a private history ledger')
    const sheetCode = sheet.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
    assert.ok(!/let selfPops|let listening|history\.pushState|history\.back\(\)/.test(sheetCode), 'Sheet still touches history directly')
    assert.match(src, /import \{ pushEntry, replaceEntry \} from '\.\/lib\/nav'/, 'App writes history without the ledger')
    assert.match(src, /window\.addEventListener\('popstate', onPop\)/, 'App does not hear Back')
    assert.match(src, /if \(!st \|\| st\.sheet \|\| typeof st\.view !== 'string'\) return/, 'a sheet’s own pop is taken for a screen change')
    assert.match(src, /pushEntry\(\{ view \}\)/, 'a screen change leaves no entry for Back to return to')
    assert.match(src, /replaceEntry\(\{ view(: viewRef\.current)? \}\)/, 'the entry the app opened on carries no screen')
  })

  test('on a phone the preset picker is a sheet, and the bar leaves the name its room', () => {
    /*
     * The popover under the bar filled a phone's screen with the slot list:
     * no room outside it to tap, no X, no swipe. A sheet has all three and
     * Back closes it. And the loaded preset's name was down to one letter
     * beside UNSAVED, a dot, Save, the phone chip and the gear.
     */
    assert.match(src, /const narrow = useAsks\('\(max-width: 620px\)'\)/, 'the bar no longer knows it is on a phone')
    assert.match(src, /menu=\{\s*\n\s*presetMenu && !narrow \? \(/, 'the popover still opens on a phone')
    const at = src.indexOf('title="Choose a preset"')
    assert.notEqual(at, -1, 'the phone has no preset sheet')
    const picker = src.slice(src.lastIndexOf('<Sheet', at), src.indexOf('</Sheet>', at))
    assert.match(picker, /open=\{presetMenu && narrow\}/)
    assert.match(picker, /\{presetPicker\}/, 'the sheet does not carry the same picker as the popover')
    assert.equal((src.match(/<PresetList\b/g) || []).length, 2, 'the picker is written more than once')
    /* And the colour panel a preset held or right-clicked opens is over the page, not in the menu: a click in it is not a click away. */
    assert.match(src, /useDismiss\(presetMenuRef, \(\) => setPresetMenu\(false\), \{ open: presetMenu && !narrow, ignore: '\.topbar-preset, \.colour-layer' \}\)/, 'the popover’s outside-tap listener runs under the sheet, or the menu no longer dismisses through the shared hook')
  })

  test('the bar’s preset line is one span inside the button', () => {
    const bar = readFileSync(new URL('../src/components/TopBar.jsx', import.meta.url), 'utf8')
    // "500" with no noun: the number is announced as a preset.
    assert.match(bar, /<span className="sr-only">Preset <\/span>/, 'the slot number has no accessible noun')
    /* The state word is the pill's first word since 3 November 2026, as on the phone, and nowhere else in the bar. */
    assert.ok(!/topbar-how/.test(bar), 'a state word is back beside the pill, saying what the pill already says')
    assert.match(bar, /<span className="topbar-unit-state" data-mark=\{pill\.mark\}>/, 'the pill’s word does not take its colour from the phone’s marks')
    const at = bar.indexOf('<span className="topbar-preset-line">')
    assert.notEqual(at, -1, 'the slot and the name are direct children of the button, which packs them to its top edge')
    const line = bar.slice(at, bar.indexOf('</span>\n            </span>', at))
    assert.match(line, /topbar-slot/)
    assert.match(line, /topbar-name/)
    assert.match(line, /topbar-caret/)
  })

  test('the demo keeps its names and its tuner is the mock’s, not a dice roll', () => {
    const forgefx = readFileSync(new URL('../src/lib/forgefx.js', import.meta.url), 'utf8')
    const events = forgefx.slice(forgefx.indexOf('export function subscribeEvents'), forgefx.indexOf('export function subscribeEvents') + 400)
    assert.match(events, /mock\.tunerStream\(\)/, 'the mock event stream rolls its own tuner again')
    assert.ok(!/Math\.random/.test(events), 'the tuner reading is random per tick')
    const mock = readFileSync(new URL('../src/lib/mockDevice.js', import.meta.url), 'utf8')
    /* Both keyed by the preset the names belong to — see demoMemory.js. */
    assert.match(mock, /keepSceneNames\(state\.presetNumber, state\.sceneNames\)/, 'a demo rename is not kept against its preset')
    assert.match(mock, /storedSceneNames\(number\) \|\|/, 'the demo does not read its kept names on load')
    assert.match(mock, /tunerStream: \(\) => createTunerStream\(\)/, 'the mock has no tuner of its own')
    const tuner = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    assert.match(tuner, /left: reading\?\.note \? `calc\(50% \+ \$\{offset\}%\)` : '50%'/, 'the needle keeps its last position when nothing is playing')
  })

  test('Escape leaves any popover, and the row it left gets its focus back', () => {
    /*
     * The link chip's popover closed on a tap outside and nothing else; the
     * scene-rename row closed on Enter and nothing else. One hook now owns
     * "tap outside or Escape, then focus goes back", and the two popovers
     * use it; the rename row, an inline thing and not an overlay, just
     * learned Escape. The save popover it would also have covered no longer
     * exists — its rules were orphans and are gone.
     */
    const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')
    const hook = read('lib/dismiss.js')
    assert.match(hook, /e\.key !== 'Escape'/, 'the hook does not listen for Escape')
    assert.match(hook, /addEventListener\('pointerdown', away\)/, 'the hook does not listen for a tap outside')
    assert.match(hook, /cameFrom\.focus\?\.\(\{ preventScroll: true \}\)/, 'focus does not return to where it was')
    const chip = read('components/LinkChip.jsx')
    assert.match(chip, /useDismiss\(wrap, \(\) => setOpen\(false\), \{ open, ignore: '\.phone-chip' \}\)/, 'the link chip does not dismiss through the shared hook')

    /*
     * "Make the connected button just a round green checkmark when it is
     * connected and a red X when it's not, the same size as the settings
     * gear." In the bar the chip is a mark; the sentence stays on the button
     * for a screen reader and in the popover for everyone.
     */
    /*
     * And then: "Change the circle connected button to just the word
     * connected (green), disconnected (red)." The word follows the same
     * three states the mark did, in the state's colour, and the button keeps
     * the gear's height so it is still something a thumb can hit.
     */
    /*
     * The four words moved out to shared/link-word.mjs when the phone was asked
     * for "this exact header" — one set of words, decided once, because a phone
     * saying DISCONNECTED beside a Mac saying CONNECTED about the same link is
     * a difference nobody can debug from a photograph. So the chip is checked
     * for using them, and the words themselves are checked where they live.
     */
    assert.match(chip, /import \{ linkTone, linkWord \} from '\.\.\/\.\.\/shared\/link-word\.mjs'/, 'the chip has its own copy of the words again')
    assert.match(chip, /const mark = linkTone\(said\.tone\)/, 'the chip decides the mark for itself')
    assert.match(chip, /const state = linkWord\(said\.tone, link\.role\)/, 'the chip decides the word for itself')
    assert.equal(linkTone('good'), 'ok')
    assert.equal(linkTone('busy'), 'wait')
    assert.equal(linkTone('bad'), 'no')
    assert.equal(linkTone('dim'), 'off')
    assert.equal(linkWord('bad', 'remote'), 'disconnected', 'the chip does not say disconnected')
    assert.equal(linkWord('good', 'remote'), 'connected', 'the chip does not say connected')
    assert.equal(linkWord('busy', 'remote'), 'connecting', 'a link on its way is called something else')
    /*
     * Quiet is not broken. A remote that is off, or never set up, was a red
     * DISCONNECTED beside the version number — in the demo, for good — and
     * read as the app having lost something. Grey, and it says what it is.
     */
    assert.equal(linkWord('dim', 'remote'), 'no computer', 'a remote nobody turned on is called disconnected')
    /* The remote can be a phone, a tablet or another computer's browser (shared/device-word.mjs). */
    assert.equal(linkWord('dim', 'mac'), 'no remote', 'a computer with no phone on it is called disconnected')
    /*
     * And the phone reads the same four states off its own link module, which
     * has no describeLink in it at all. This is the join between the two: if
     * the browser ever re-tones one of these states, the phone's bar is drawn
     * from the stale half and nothing else would notice.
     */
    for (const link of ['connected', 'joining', 'no-answer', 'signed-out']) {
      assert.equal(
        toneOfRemote(link),
        describeLink({ role: 'remote', link }).tone,
        `the phone and the browser disagree about a remote that is ${link}`
      )
    }
    const quiet = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(quiet, /\.phone-word\.off \{\s*color: var\(--silk-faint\)/, 'the quiet word is not grey')
    /*
     * And two words about two things never sit at opposite ends of one bar.
     * "The phone app says it has lost the unit, but also says it's connected
     * in the right hand corner." The left of that bar was the unit and this
     * was the computer, and read together they looked like the app
     * disagreeing with itself; this word said "computer connected" for a
     * while to tell them apart. Since 3 November 2026 the bar is the phone's
     * and its pill says both, so over the relay there is no chip at all. It
     * is drawn only in the computer's own window, outside the demo, where it
     * is the computer's switch for phones and nothing in the pill says that;
     * and on a narrow window it steps aside while Save is up, as the version
     * does, so the unit's name keeps its room.
     */
    const bar = readFileSync(new URL('../src/components/TopBar.jsx', import.meta.url), 'utf8')
    assert.match(
      bar,
      /const showSwitch = link\?\.role === 'mac' && !demo\b/,
      'the link’s word is back over the relay, at the other end of the bar from the pill that already says it'
    )
    assert.match(
      bar,
      /const showSwitch = link\?\.role === 'mac' && !demo && !\(narrow && saveUp\)\n/,
      'the switch for phones stays beside Save on a narrow window, and the unit’s name is cut to “Axe-F…” for it'
    )
    assert.match(
      bar,
      /\{showSwitch \? <LinkChip compact link=\{link\} onAction=\{onLinkAction\} \/> : null\}/,
      'the computer’s switch for phones is drawn by some other rule than showSwitch'
    )
    assert.equal((bar.match(/<LinkChip\b/g) || []).length, 1, 'the chip is drawn in the bar more than once')
    assert.ok(!/sayMac/.test(bar + chip), 'the chip is told to say “computer” in front of its word again, in a bar where it is only ever about phones')
    assert.match(chip, /compact \? \(\s*<span className=\{`phone-word \$\{mark\}`\} aria-hidden="true">\s*\{state\}/, 'the bar chip is a mark again, not the word')
    assert.match(chip, /aria-label=\{`\$\{said\.sentence\} — phone remote options`\}/, 'the chip has no sentence for a screen reader')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const wordCss = css.slice(css.lastIndexOf('And then a word again'))
    assert.match(wordCss, /button\.phone-chip\.compact \{[^}]*min-height: 44px/, 'the word is under the touch floor')
    assert.match(wordCss, /\.phone-word\.ok \{\s*color: var\(--ok\)/, 'connected is not green')
    assert.match(wordCss, /\.phone-word\.no \{\s*color: var\(--fault\)/, 'disconnected is not red')
    assert.ok(!/\.phone-mark \{/.test(css), 'the round mark still has styling, which will dress up whatever gets that class next')
    assert.ok(!/addEventListener\('pointerdown'/.test(chip), 'the link chip keeps a private outside-tap listener')
    const scenes = read('components/Scenes.jsx')
    assert.match(scenes, /e\.key === 'Escape'\) \{\s*e\.stopPropagation\(\)\s*setRenaming\(null\)/, 'Escape does not leave the rename row, or leaves the sheet with it')
    assert.ok(!/\.save-pop/.test(read('styles.css')), 'the orphaned save popover rules are back')
  })

  test('Save carries its state, and both grids know when they overflow', () => {
    const read = (f) => readFileSync(new URL('../src/components/' + f, import.meta.url), 'utf8')
    const save = read('SaveBar.jsx')
    assert.match(save, /data-dirty=\{dirty \? 'yes' : 'no'\}/, 'the save cluster does not say whether anything is unsaved')
    /*
     * "Saved" is claimed only once something actually was saved. `dirty`
     * answers "is anything unsaved", which is a different question — on a
     * preset freshly loaded, or generated and written to the unit but never
     * put in a slot, there is nothing pending and nothing saved either, and
     * the button used to claim the second. Both halves are required: without
     * the save itself it lies, without !dirty it hides pending changes.
     */
    assert.match(
      save,
      /if \(!working && !dirty && justSaved\) \{[\s\S]{0,300}?<span className="save-done" role="status">\s*✓ Saved/,
      'the bar says "Saved" about a preset that has never been saved'
    )
    /*
     * And it is a word, not a button. "'✓ Saved' never goes away" was the
     * Save button greyed out while the app re-read the unit after the save —
     * a disabled button saying Saved reads as a screen that has stuck.
     */
    assert.ok(
      !/'✓ Saved'/.test(save.replace(/\/\*[\s\S]*?\*\//g, ' ')),
      '"✓ Saved" is drawn on the Save button again, where a busy app greys it out'
    )
    /*
     * And a save in flight says SAVING, with something that moves.
     *
     * "It goes back to the gig screen and says Waiting — change that to say
     * Saving with a visual indicator it's working, then have it say saved
     * after it's completed." Waiting is what the app is doing; saving is what
     * is happening to the preset, and whether the Mac has picked the request
     * up yet is this app's problem rather than the player's.
     */
    /* Comments out: the word this replaced is quoted in the comment that says
       why it went, and a comment that can fail a test is unwritable. */
    assert.ok(
      !/Waiting/.test(save.replace(/\/\*[\s\S]*?\*\//g, ' ')),
      'the button is telling a player the app is waiting again'
    )
    assert.match(save, /const working = !!queued \|\| !!saving/, 'a queued save and a live one are two states again')
    assert.match(save, /className="save-spin"/, 'a save in flight shows nothing moving')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(css, /\.save-spin \{[^}]*animation: pulse/, 'the working dot does not move')
    assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.save-spin \{\s*animation: none/, 'the working dot ignores a player who asked for less motion')
    /*
     * And then it said "Save" instead, on a preset nobody had touched — the
     * same fault wearing the other word, a button offering to do a thing there
     * is no thing to do. So it is a presence now, not a label.
     */
    assert.match(
      save,
      /if \(!queued && !saving && !dirty && !justSaved\) return null/,
      'the Save button is back on a bar with nothing to save'
    )
    /*
     * "Saved" is the one state with no work behind it, so it is the one that
     * has to expire — and from a clock rather than a flag, or a component that
     * mounts an hour later starts its own timer and says it again.
     */
    const savedFor = read('../lib/savedFor.js')
    assert.match(savedFor, /now - savedAt < SAVED_FOR_MS/, '"Saved" never stops being said')
    assert.match(save, /const justSaved = saidSaved\(savedAt\)/, 'the bar decides "Saved" from something other than the clock')
    assert.match(save, /return whenSavedGoes\(savedAt, /, 'the bar arms its own timer again, the one that could fire early and stop')
    /*
     * Hiding it took away the only door to the save sheet, which is also how a
     * preset is put in a DIFFERENT slot with nothing edited. That door moved
     * rather than closing.
     */
    assert.match(
      read('../App.jsx'),
      /setSheet\('save'\)[\s\S]{0,120}Save to a slot/,
      'a preset with no edits can no longer be saved to another slot at all'
    )
    assert.ok(!/className="lamp"/.test(save), 'the cyan dot is back beside Save')
    assert.ok(!/topbar-dirty/.test(read('TopBar.jsx')), 'the separate UNSAVED word is back in the bar')
    /*
     * The chain editor's two sideways scrollers are gone with the 940px grid
     * they belonged to — it is a list down the page now, so there is nothing
     * to fade. The strip on the Console still scrolls and still says so.
     */
    const grid = read('GridEditor.jsx')
    assert.ok(!/useOverflow\(/.test(grid), 'the chain editor is scrolling sideways again')
    assert.ok(
      !/grid-scroll|className="grid(?:"| editable)|gridTemplateColumns/.test(grid),
      'the fixed-width grid canvas is back in the chain editor'
    )
    /* The two ends count too: a preset that gains an output block is a strip
       one tile wider, and the fade that says there is more to the right has to
       be told. And a strip drawn again after a preset's chain has arrived
       is a new strip, which the old observer never saw. */
    assert.match(
      read('Console.jsx'),
      /useOverflow\(strip, \[chain\.length, !!input, !!output, shown\.elsewhere\]\)/,
      'the chain strip keeps a private observer'
    )
  })

  test('the model picker says its name, and Modifiers says what it needs', () => {
    const read = (f) => readFileSync(new URL('../src/components/' + f, import.meta.url), 'utf8')
    const console_ = read('Console.jsx')
    assert.ok(!/\{m\.basedOn \? ` — \$\{m\.basedOn\}` : ''\}/.test(console_), 'the model option carries the whole "based on" sentence again')
    assert.match(console_, /className="hint pad based-on">\{gear\}/, 'what a model is based on is not shown under the picker')
    const mods = read('Modifiers.jsx')
    assert.match(mods, /id="mod-why" role="status"/, 'the disabled Attach button gives no reason')
    assert.match(mods, /aria-describedby=\{why \? 'mod-why' : undefined\}/)
    assert.ok(!/<span className="hint">\{model\.sourcesNote\}<\/span>\n\s*\) : null\}\n\s*<\/label>/.test(mods), 'the sources note is inside the Source label again, naming the select with a sentence')
    assert.match(mods, /id="mod-sources-note"/)
    /*
     * "The modifiers drop down also doesn't show anything." A unit that cannot
     * bind returned null, so the fold drew its header over blank space — which
     * reads as broken even though the panel was right to offer nothing.
     */
    assert.ok(
      !/bindingSupported === false\) return null/.test(mods),
      'a unit that cannot bind gets an empty fold again, with nothing to explain it'
    )
    assert.match(mods, /doesn.{1,8}t let an app attach a modifier/, 'nothing says why the panel is empty')
  })


  test('a sheet that opens as another closes is not closed by its pop', () => {
    /*
     * Closing a sheet pops the history entry it pushed, and that pop lands a
     * beat later — by which time a sheet opened in the same action has its own
     * popstate listener up and catches it. The symptom is a sheet that opens
     * and then closes on its own about a third of a second later, with nothing
     * in the code that says to close it. "Show the introduction" from inside
     * Settings did exactly that.
     *
     * The books live in lib/nav.js now, shared with the screens' own history
     * entries; the invariants are the same.
     */
    const nav = readFileSync(new URL('../src/lib/nav.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
    assert.match(nav, /let selfPops = 0/, 'nothing tracks the pops a sheet causes itself')
    assert.match(nav, /let listening = 0/, 'nothing tracks whether a pop will reach anyone')
    assert.match(
      nav,
      /if \(listening > 0\) selfPops\+\+\s*\n\s*win\(\)\.history\.back\(\)/,
      'the debt is owed unconditionally again — with no sheet left to pay it the next real back gesture is swallowed, and after three open-and-close cycles back stops closing sheets at all'
    )
    // Deferred a task: at teardown a handoff is indistinguishable from a plain close.
    assert.match(nav, /export function popSelf\(defer = \(fn\) => setTimeout\(fn, 0\)\) \{\s*\n\s*defer\(\(\) => \{/, 'the pop is no longer deferred')
    assert.match(nav, /if \(selfPops > 0\) \{\s*\n\s*selfPops--/, 'a pop another sheet caused is no longer told apart from a back gesture')
    // And the sheet puts its entry back when it swallows one.
    const sheet = readFileSync(new URL('../src/components/Sheet.jsx', import.meta.url), 'utf8')
    const swallow = sheet.slice(sheet.indexOf('if (swallowedPop())'))
    assert.match(swallow.slice(0, swallow.indexOf('return')), /mark\(\)/, 'a swallowed pop is not paid back with a fresh entry — the sheet survives with no history and the next back press leaves the app')
  })

  
  
  
  
  test('the demo is not a one-way door on a phone', () => {
    /*
     * Reported from a real phone: a sheet headed "Set up phone remote — once,
     * on this Mac", a Turn on button, and under it "Can't reach the Fractal app
     * on your Mac. Check that it is open." The Mac was open. The phone was in
     * the demo, which takes the Mac role on whatever device it runs on, and the
     * button's first act is a call to a helper on localhost that a phone can
     * never have. Tapping "Try the demo" once had made the door one-way, and
     * the way back was three taps deep in Setup.
     *
     * Three things hold it open, and each was a separate way to be stuck.
     */
    const link = readFileSync(new URL('../src/lib/link.js', import.meta.url), 'utf8')
    const chip = readFileSync(new URL('../src/components/LinkChip.jsx', import.meta.url), 'utf8')

    // The app has to be able to tell a Mac pretending from a phone pretending.
    assert.match(
      link,
      /canReachHelper\(\)[\s\S]{0,120}set\(\{ canHost/,
      'nothing asks whether this browser could host, so the demo cannot tell a computer from a phone'
    )

    /*
     * The bar's chip is the live path — Setup's panel already refuses in the
     * demo (`cloud?.demo`), and the reported screenshot came from tapping the
     * chip. It must not offer a setup that calls a helper this end cannot have.
     */
    assert.match(
      chip,
      /link\.canHost/,
      "the bar offers the computer's setup without asking whether this end could ever be one"
    )
    /*
     * And the ways out. The chip offered Connect here once, which left the
     * demo, to anybody; it is not drawn in the demo since 3 November 2026
     * (it is the computer's switch for phones, and in the demo no computer
     * is really there), as on the phone. So from the bar the ways out are
     * these, as the phone's are: Exit demo for somebody who has paid,
     * through the same leave-demo; Unlock for somebody who has not, whose
     * sign-in ends the demo; and the pill, whose Demo Unit page is one step
     * under Phone & computer and its Use real device, for anybody. The door
     * from the bar itself is open to somebody who has paid, not to everybody
     * as the chip's was.
     */
    assert.match(
      src,
      /onExitDemo=\{isDemo\(\) && paid\.unlocked \? \(\) => linkAction\('leave-demo'\) : null\}/,
      'the bar has no way out of the demo, which is how a phone got stuck wearing the computer’s screen'
    )
    assert.match(
      readFileSync(new URL('../src/components/TopBar.jsx', import.meta.url), 'utf8'),
      /const showSwitch = link\?\.role === 'mac' && !demo\b/,
      'the computer’s switch for phones is offered in the demo, about a computer that is not there'
    )
    /* Unlock's sign-in, the way out for somebody who has not paid: signing in from the demo ends it, and reloads to re-decide which end this is. */
    assert.match(src, /onUnlock=\{isDemo\(\) && paid\.checked && !paid\.unlocked \? openUnlock : null\}/, 'the bar has no way out of the demo for somebody who has not paid')
    const signedIn = src.slice(src.indexOf('const afterAccount = async'))
    assert.match(signedIn.slice(0, 1600), /if \(isDemo\(\)\) \{[\s\S]*setDemo\(false\)\s*\n\s*window\.location\.reload\(\)/, 'signing in from the demo leaves the demo running, so Unlock is no way out of it')
    /* And the pill's page in the demo is a step under Phone & computer, which has Use real device. */
    assert.match(src, /setSetupPage\(unitGoes === 'demo' \? 'demo' : 'link'\)/, 'the pill in the demo does not open the Demo Unit page')
    assert.match(src, /const SETUP_PARENT = \{ demo: 'link'/, 'the Demo Unit page is not a step under Phone & computer, where Use real device is')
    assert.match(
      readFileSync(new URL('../src/components/DeviceDetail.jsx', import.meta.url), 'utf8'),
      /<button onClick=\{toggleDemo\}>\{demo \? 'Use real device' : 'Demo mode'\}<\/button>/,
      'Phone & computer has no way out of the demo for somebody who has not paid'
    )
    assert.ok(!/'leave-demo'/.test(chip), 'the chip offers to leave a demo it is never drawn in')

    /*
     * And leaving it is the whole job. A reload is what re-decides which end
     * this is; without it the phone keeps the Mac's role until something else
     * happens to reload the page, which is the shape of the original bug.
     */
    const act = src.slice(src.indexOf("kind === 'leave-demo'"))
    assert.match(
      act.slice(0, 600),
      /setDemo\(false\)[\s\S]{0,200}location\.reload\(\)/,
      'leaving the demo does not reload, so the phone goes on believing it is the computer'
    )
  })

  
  
  
  
  
  
  /*
   * A stated count outranks a refusal.
   *
   * Learning a unit's size from its own complaint is how the app stops
   * offering slots that do not exist. Applied to a unit that HAS stated its
   * size, it becomes the more expensive mistake: one refusal quoting a
   * smaller unit's range would hide four hundred real slots from the person
   * who owns them. The unit's own answer wins, and this is the guard that
   * keeps it that way.
   */
  test('what the unit says about its own size beats what a refusal implies', () => {
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    assert.match(
      app,
      /slotCount\(device\?\.capabilities\) \? null : countFromRefusal\(err\.message\)/,
      'a refusal can now shrink a unit that already said how many presets it holds'
    )
    // And nothing anywhere invents the gen-3 count for a unit that never said.
    assert.ok(
      !/presets\?\.count \?\? 512|presets\.count \?\? 512/.test(app),
      'the invented 512 is back'
    )
  })

  /*
   * A button does not offer to fix what is not broken.
   *
   * "Says connected to Mac. But has a reconnect button. That shouldn't say
   * reconnect if already connected." The label was unconditional, so a live,
   * connected unit was offered a Reconnect — which reads as though the app
   * knows something the player does not.
   */
  test('Reconnect is only offered when something is disconnected', () => {
    const detail = readFileSync(
      new URL('../src/components/DeviceDetail.jsx', import.meta.url),
      'utf8'
    )
    assert.match(
      detail,
      /status === 'live' \? 'Read the unit again' : 'Reconnect'/,
      'the button says Reconnect at a unit that is connected'
    )
  })

  /*
   * Answering a question makes it go away.
   *
   * "This notification doesn't disappear after clicking one of the options."
   * Both buttons cleared the notice and then cleared the parked request, in
   * that order, with awaits between — and clearing the notice re-runs the
   * effect that watches for parked saves, which looks again immediately, finds
   * the request still there, and raises it a second time.
   *
   * And the copy said "the unit has moved since it asked" whatever the reason
   * was, so a request held up purely by its age announced itself as "it was on
   * 99 and is on 99 now" — a sentence that disproves itself as you read it.
   */
  test('a save request that has been answered cannot ask again', () => {
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

    // The decision is recorded before anything is awaited, and consulted.
    assert.match(app, /markHandled\(req\?\.id\)/, 'nothing records that a request was dealt with')
    assert.match(
      app,
      /handledSaves\.current\.includes\(req\.id\)/,
      'the watcher can raise a request that has already been answered'
    )
    /*
     * It is the FIRST thing carryOutSave does — after an await it is too late.
     * Measured with the comments stripped: the comment explaining this says
     * "before anything is awaited", and a guard that finds the word there
     * reads its own explanation as the defect.
     */
    const carry = app
      .slice(app.indexOf('const carryOutSave'), app.indexOf('const carryOutSave') + 2500)
      .replace(/\/\*[\s\S]*?\*\//g, '')
    const marked = carry.indexOf('markHandled')
    const firstAwait = carry.indexOf('await ')
    assert.ok(
      marked >= 0 && (firstAwait === -1 || marked < firstAwait),
      'the request is marked after the first await, which is the race this fixes'
    )

    /*
     * And the Mac is never the one asked.
     *
     * "Every time I open the Mac app it shows me 'the phone asked to save'. I
     * have dismissed this notification multiple times and it shows up every
     * time." Dismissing recorded the id in a ref, which a restart empties, so
     * the only durable record was a DELETE whose failure `deleteHostDoc`
     * swallows — one failed delete and the question returned at every launch
     * for ever.
     *
     * It was also the wrong question. Once the unit has moved on, the buffer
     * the phone edited is gone: there is nothing correct left to save, so the
     * only sound answer is no, and a notice whose only answer is no is a notice
     * that should not exist. The phone is told instead, where the person who
     * asked is standing.
     */
    assert.ok(
      !/The phone asked to save/.test(app),
      'the computer is being asked again — a question whose only right answer is no'
    )
    assert.ok(
      !/setAskedSave/.test(app),
      'the state behind that notice is back'
    )
    // Both dead ends report to the phone, and say which one it was.
    const watcher = app.slice(app.indexOf('const req = await takeParkedSave()'))
    assert.match(watcher, /reportSave\(\{/, 'a request the computer cannot carry out leaves the phone waiting for ever')
    assert.match(
      watcher,
      /error: sameBuffer\s*\n?\s*\?/,
      'both dead ends give the phone the same reason, and one of them is a lie'
    )
    /*
     * Marked before the delete rather than after: the delete is the part that
     * can fail silently, and a decision recorded only by a failed delete is no
     * decision at all.
     */
    const drop = watcher.slice(0, watcher.indexOf('reportSave'))
    assert.ok(
      drop.indexOf('handledSaves.current = [') < drop.indexOf('await clearParkedSave()'),
      'the request is recorded as handled only after the delete, so a failed delete raises it again'
    )
  })

  /*
   * "The app version number is listed only in settings. I like to always know
   * easily what version we are working on."
   *
   * On the bar, where it can be read without opening anything. It was kept
   * off a phone's bar to give the preset name the room, and then asked for
   * there too: "Add the app version number to the header." So it shows at
   * every width now.
   */
  test('the version is on the main screen, on a phone as well', () => {
    const bar = readFileSync(new URL('../src/components/TopBar.jsx', import.meta.url), 'utf8')
    assert.match(bar, /className="topbar-version mono"/, 'the version is only in Setup again')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const hidden = [...css.matchAll(/\.topbar-version \{[^}]*display: none/g)]
    assert.equal(hidden.length, 0, 'the version is hidden somewhere again — a phone is where it was asked for')
  })

  
  
  
  test('scene names are checked against the preset they were asked for', () => {
    /*
     * "On the Cowboys From Hell rig it's still showing the Distortion Rigs
     * scenes. Weirdly it's only happening on these two."
     *
     * Only these two because it sticks: the wrong answer was cached under the
     * slot it was not about, and on a phone the cache is the only source —
     * an AM4 cannot be dumped over the relay. So the check has to happen
     * before the write to the cache, on both routes that can answer.
     */
    const fx = readFileSync(new URL('../src/lib/forgefx.js', import.meta.url), 'utf8')
    const read = fx.slice(fx.indexOf('export async function readSceneNames'))
    const body = read.slice(0, read.indexOf('\nexport '))

    const summary = body.indexOf('wrongSlot(number, summary?.number)')
    const dump = body.indexOf('wrongSlot(number, dump?.location)')
    assert.ok(summary > 0, 'the summary route believes an answer about another preset')
    assert.ok(dump > 0, 'the dump route believes an answer about another preset — the one that bit')

    /* Before the cache, not after: a wrong answer that is rejected but kept is
       the same bug with an extra step. */
    for (const [what, at] of [['summary', summary], ['dump', dump]]) {
      const remembered = body.indexOf('rememberSceneNames', at)
      assert.ok(remembered > at, `the ${what} route caches before it checks`)
    }
  })

  test('the chain is corrected where it arrives, and Move is gone where it would lose the block', () => {
    /*
     * "It shows five blocks when there's only four... if you add one, it
     * actually saves it to the first block, but overwrites the one that is
     * listed as number two." And: "the move function doesn't work... let's just
     * remove the move button."
     */
    const fx = readFileSync(new URL('../src/lib/forgefx.js', import.meta.url), 'utf8')

    /*
     * One place, not four. The columns were used by the editor's slot list, its
     * gap list, its labels and its writes, and correcting them at each use
     * leaves the next use wrong. This is the boundary the file already says it
     * converts at.
     */
    const blocks = fx.slice(fx.indexOf('export const presetBlocks'), fx.indexOf('export const blockParams'))
    assert.match(blocks, /zeroBasedChain\(/, 'a one-based chain reaches the app uncorrected')
    assert.match(fx, /lastCaps = res\?\.capabilities/, 'nothing remembers whether this unit counts from one')

    /*
     * And the correction happens on the way in rather than on the way out — the
     * write side already adds the wire's one, and doing it in both places is
     * how the chain ended up off by one to begin with.
     */
    /*
     * The boundary moved to shared/grid-plan, because the phone places blocks
     * now too and a second copy of "which end counts from one" is how this went
     * wrong the first time. Run rather than read, so a rewrite that still types
     * correctly but counts differently fails here.
     */
    assert.match(fx, /toWireCell/, 'nothing converts to the wire\'s column numbering any more')
    assert.match(
      fx,
      /from '\.\.\/\.\.\/shared\/grid-plan\.mjs'/,
      'the browser has its own wire boundary again, so the two apps can drift'
    )
    /* Rows shift with columns: the dump counts both from zero and the wire
       counts both from one. A row written unshifted went to the top row. */
    assert.deepEqual(
      wireCell(1, 0),
      { row: 2, col: 1 },
      'the wire boundary changed; the chain may now be corrected twice or not at all'
    )

    /*
     * Move, only where a move keeps the block. On a grid unit a block carries
     * its own settings; on the AM4 they live in the slot, so "move" is clear
     * one and create a fresh one — same name, every knob at its default.
     */
    const grid = readFileSync(new URL('../src/components/GridEditor.jsx', import.meta.url), 'utf8')
    const bare = grid.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    const move = bare.slice(bare.indexOf('{linear ? null : ('), bare.indexOf('Replace', bare.indexOf('{linear ? null : (')))
    assert.ok(move.length > 20, 'Move is offered on every unit again')
    assert.match(move, /Move/, 'the guarded control is no longer Move')
    /* Remove and Replace stay — they are honest about creating a new block. */
    assert.match(bare, /'Replace'/, 'Replace went with it')
  })

  test('a block is held for its channels, and the hold does not also switch it off', () => {
    /*
     * "If you can hold one of the effects for a few seconds, it would be cool
     * to have a pop-up where you can quickly switch channels from ABCD... On
     * the Mac version, maybe we can do a right click."
     *
     * The channels were reachable already — on Edit, three taps into a sheet.
     * That is the right place to study a block and the wrong one to change it
     * between two bars, which is what the stage screen is for.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const bare = gig.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    assert.match(bare, /useLongPress\(/, 'the stage tiles cannot be held')
    assert.match(bare, /gig-chan-btn/, 'there is nothing to pick once one is held')

    /*
     * "It's tiny right now. Maybe pull up a slide-up menu when you hold the
     * button down?" The pick is a sheet — the app's own, portalled out of the
     * swipe surface — with one big button per channel, not four pills inside
     * the tile. One sheet for the grid, owned by Gig, fed the block held.
     */
    assert.match(bare, /import Sheet from '\.\/Sheet'/, 'the channel pick is not the app\u2019s sheet')
    const chanSheet = bare.slice(bare.indexOf('function ChannelSheet('))
    assert.match(chanSheet, /<Sheet open=\{!!block\} onClose=\{onClose\} title=\{name\} note="Channel">/, 'the channel sheet does not slide up under the block\u2019s name')
    /* With its deadline from the press, since 13 October 2026. */
    assert.match(chanSheet, /await setChannel\(block\.effectId, ch, \{ deadline \}\)\s*\n\s*onClose\(\)/, 'the sheet does not go down once the channel is written')
    assert.match(bare, /onHold=\{\(\) => setChanEid\(block\.effectId\)\}/, 'a held tile no longer opens the sheet')
    /* One channel sheet; the looper's buttons are the other sheet Play owns. */
    assert.equal((bare.match(/<Sheet\b/g) || []).length, 2, 'more than one channel sheet — one per tile again')
    assert.equal((bare.match(/<Sheet open=\{looping && /g) || []).length, 1, 'the second sheet on Play is not the looper\u2019s')
    const chanCss = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const pill = chanCss.match(/button\.gig-chan-btn \{([^}]*)\}/)?.[1] || ''
    assert.match(pill, /min-height: 88px/, 'a channel button is thin again')
    assert.ok(!/\.gig-chan \{[^}]*position: absolute/.test(chanCss), 'the channels are back inside the tile')

    /*
     * The failure that matters, and it is not a cosmetic one.
     *
     * A press produces a click afterwards. Without swallowing it, the tile
     * somebody held to change a channel also toggles the block — silence, mid
     * song, from a gesture meant to be safe. It is held in the hook so that
     * every future caller gets it rather than remembering to.
     */
    const press = readFileSync(new URL('../src/lib/longPress.js', import.meta.url), 'utf8')
    const bareP = press.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
    assert.match(bareP, /onClickCapture/, 'the click after a hold still reaches the button under it')
    const click = bareP.slice(bareP.indexOf('onClickCapture'))
    assert.match(click, /preventDefault\(\)/, 'a held block is also switched off')
    assert.match(click, /stopPropagation\(\)/, 'a held block is also switched off')

    /*
     * And the menu only opens where there is a choice. A block with one channel
     * — or none — opens an empty menu, which is worse than a gesture that does
     * nothing at all.
     */
    assert.match(bare, /channels\?\.length \|\| 0\) > 1/, 'a block with no channels opens an empty menu')

    /*
     * iOS answers a long press with its own callout over the top of the page,
     * and sends no contextmenu event, so CSS is the only place it can be
     * stopped. Android's own menu is cancelled in the handler, where the event
     * exists.
     */
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const tile = css.slice(css.indexOf('button.gig-block {'), css.indexOf('}', css.indexOf('button.gig-block {')))
    assert.match(tile, /-webkit-touch-callout: none/, 'iOS puts its own menu over the channels')
    assert.match(bareP, /onContextMenu/, 'right-click does nothing, and Android shows its own menu instead')

    /*
     * Pointer events, not a fourth touchstart. The three surfaces that bind one
     * each carry a paragraph explaining why, and touch.mjs makes a fourth a
     * decision rather than a paste — a hold never needs to cancel the gesture,
     * so it has no business in that list.
     */
    assert.ok(!/addEventListener\('touchstart'/.test(press), 'the hold went around React and into the passive-listener trap')
  })

  test('the tuner says the true reason it is not moving, and names a route that works', () => {
    /*
     * "On the AM4, hitting the tuner doesn't turn the tuner on the device...
     * but previously it was still reading the tuning back to the phone. On the
     * FM3 it works fine."
     *
     * Two different things, and only one of them was a fault.
     *
     * The unit's screen not changing is correct: the device server sends a
     * gen-3 unit a tuner-page open, which is why an FM3 lights up, and the
     * AM4's tuner block is always live so it is polled without ever switching
     * the unit into tuner mode. Nothing was there to say so, and from the
     * outside it looks like a button that missed.
     *
     * The readings were the fault, and this sentence has now been wrong twice,
     * in opposite directions. First "only the app at the Mac. Tune there." —
     * false, a phone on the same wifi always worked. Then "readings don't cross
     * the phone-remote link" — true when written, and no longer: the host
     * bridges them now, throttled to one every 80 ms.
     *
     * So what this holds is that the message never again names a cause it
     * cannot see. It may say what to try; it may not diagnose the link or the
     * unit as though it had looked.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const bare = gig.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')

    /* The unit's own screen, explained only where it is true. */
    assert.match(bare, /device\.gen !== 3/, 'every unit is told its screen will not change, including the ones where it does')
    assert.match(bare, /switching the unit into tuner mode/, 'nothing explains a unit whose screen stays put')

    // Whitespace-flattened: JSX wraps a sentence wherever the line ran out, so
    // matching raw source tests the formatter rather than the words.
    const stall = bare
      .slice(bare.indexOf('remoteActive() ? ('), bare.indexOf('gig-scenes'))
      .replace(/\s+/g, ' ')
    assert.ok(stall.length > 40, 'the remote explanation is gone')

    /* Neither of the two sentences that turned out to be false. */
    assert.ok(
      !/Tune there|only the app at the computer/.test(bare),
      'the tuner still says a phone cannot do this, which is only true of one of its two routes'
    )
    assert.ok(
      !/don.{1,8}t cross the phone-remote link|carries changes, not/.test(bare),
      'the tuner still says readings cannot cross the link, which the host now bridges'
    )

    /* What is left is the two things still worth trying, and no diagnosis. */
    assert.match(stall, /this version of the app/, 'nothing names the computer being on an older version')
    assert.match(stall, /same wifi/, 'the route that works whatever the computer is running is not mentioned')
    assert.match(
      stall,
      /footswitch/,
      'nothing suggests engaging the tuner on the unit, which is how an AM4 is put into it'
    )
  })

  
  
  /*
   * An update you can see, and ask for.
   *
   * "I quit the app and restarted, I'm on 7.50.0, no update notification. In
   * addition to a notification that pops up can we add a check for update
   * button in settings?"
   *
   * There was nothing to see and no way to ask. The window loads the web app
   * over http with context isolation on and no preload at all, so the page and
   * the updater had never had a channel between them — everything the updater
   * knew went to the menu-bar menu and nowhere else.
   */
  test('the page can be told about an update, and ask for one', () => {
    const main = readFileSync(new URL('../desktop/main.js', import.meta.url), 'utf8')
    const preload = readFileSync(new URL('../desktop/preload.js', import.meta.url), 'utf8')

    assert.match(main, /preload: join\(__dirname, 'preload\.js'\)/, 'the window has no bridge again')
    // Context isolation stays on and node stays out: the bridge is the whole
    // surface, and it carries one subject.
    assert.match(main, /contextIsolation: true/, 'context isolation was turned off to do this')
    assert.match(main, /nodeIntegration: false/, 'node was let into the page to do this')
    assert.match(main, /answerOwnPage\('updates:check'/, 'nothing can ask for a check')
    assert.match(main, /win\.webContents\.send\('updates:state'/, 'the window is never told anything')

    /*
     * The wording is built once, in the main process. Two copies of it drift,
     * and a menu and a window disagreeing about the same download is worse
     * than either one alone.
     */
    /* Changed on purpose, 17 November 2026 (1.92.0): the line is asked with how this computer puts an update in (a Pi by itself), still built here. */
    assert.match(main, /line: updateLine\(state, lineOptions\(\)\)/, 'the window builds its own wording')
    assert.ok(
      !/updateLine|Downloading an update/.test(
        readFileSync(new URL('../src/lib/desktop.js', import.meta.url), 'utf8')
      ),
      'the page has its own copy of the update wording'
    )

    /*
     * And the bridge exposes updates and nothing else — read with the prose
     * stripped, because the comment above it says "the Mac app." and a guard
     * that finds its own explanation is a guard that can never pass. Third
     * time that has caught me in this file.
     */
    const bridge = preload.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    assert.ok(
      !/require\('node:|shell\.|dialog\.|\bapp\.(quit|relaunch|exit)/.test(bridge),
      'the preload reaches past updates into the rest of the app'
    )
    assert.match(bridge, /exposeInMainWorld\('fractalDesktop'/, 'the bridge is not exposed')
  })

  test('the computer shows its wifi address as a code a phone camera opens', () => {
    /*
     * "Yes add the QR code to the computer." The no-internet route is the
     * phone's browser on the computer's own page, and a phone's own camera
     * opens a QR code in that browser — so nothing in the phone app needs a
     * camera for it.
     */
    const main = readFileSync(new URL('../desktop/main.js', import.meta.url), 'utf8')
    const preload = readFileSync(new URL('../desktop/preload.js', import.meta.url), 'utf8')
    assert.match(main, /answerOwnPage\('host:wifi'/, 'the app never answers the page about its address')
    assert.match(main, /addresses\(\{ \.\.\.hostAt, ip: lanAddress\(\) \}\)/, 'the address is not asked afresh, so a laptop that moved networks shows a dead code')
    assert.match(preload, /wifi: \(\) => ipcRenderer\.invoke\('host:wifi'\)/, 'the page cannot ask for the address')
    const qr = readFileSync(new URL('../src/components/WifiQr.jsx', import.meta.url), 'utf8')
    assert.match(qr, /QRCode\.toDataURL\(where\.lan/, 'the code is not the wifi address')
    assert.match(qr, /not the\s+Fractal Remote app/, 'the page does not say the code opens in the browser rather than the app')
    assert.match(src.replace(/\s+/g, ' '), /\{inDesktopApp\(\) \? \( <Section key="no-internet"/, 'the code is drawn somewhere that does not know the address')
    const phone = readFileSync(new URL('../mobile/src/screens/Settings.js', import.meta.url), 'utf8')
    assert.match(phone, /point\s+the \$\{deviceNoun\(\)\}(&rsquo;|’)s camera at the code there/i, 'the phone never tells anyone the code is there')
  })

  test('a channel is written where the scene that plays it can keep it', () => {
    const forgefx = readFileSync(new URL('../src/lib/forgefx.js', import.meta.url), 'utf8')

    // The scene pass: standing in the scene, because that is what remembers it.
    const scenes = forgefx.slice(
      forgefx.indexOf('export async function applyScenes'),
      forgefx.indexOf('export const selectPreset')
    )
    assert.match(
      scenes,
      /await setChannel\(block\.eid, block\.channel\)/,
      'the scene pass writes the bypass and drops the channel, so half of every scene is thrown away'
    )

    /*
     * The block pass: the channel first. A value belongs to a channel, so
     * writing values before selecting one puts the lead settings on top of the
     * rhythm ones — and a channel is free to be on a different model, so the
     * ranges have to be re-read after the move exactly as they are after a
     * model swap.
     */
    const changes = forgefx.slice(
      forgefx.indexOf('export async function applyChanges'),
      forgefx.indexOf('export async function applyScenes')
    )
    const at = (re) => changes.search(re)
    assert.ok(at(/await setChannel\(change\.eid/) !== -1, 'a change carrying a channel never selects it')
    assert.ok(
      at(/await setChannel\(change\.eid/) < at(/await setType\(change\.eid/),
      'the model is written before the channel it belongs to'
    )
    assert.ok(
      at(/await setType\(change\.eid/) < at(/await blockParams\(change\.eid/),
      'the ranges are re-read before the writes that move them'
    )
    assert.ok(
      at(/await blockParams\(change\.eid/) < at(/setParamConfirmed/),
      'values are written against ranges read before the channel and model moved'
    )
  })

  
  
  
  
  
  /*
   * "The edit chain doesn't seem to be functioning correctly at all, delete
   * block works, but the rest you can't really add anything or change
   * anything."
   *
   * Delete was the one that worked because delete was the one that did not
   * check `ok:false`. This repo documents twice that this unit family answers
   * `ok:false` to writes that landed — so a move was written, reported refused,
   * and then actively rolled back, and a placement threw over a block that was
   * sitting there. Nothing in the chain editor may treat that answer as a
   * failure again.
   */
  test('the chain editor does not undo writes the unit said it refused', () => {
    const grid = readFileSync(new URL('../src/components/GridEditor.jsx', import.meta.url), 'utf8')
    assert.ok(
      !/res\?\.ok === false\) throw|if \(res\?\.ok === false\) \{\s*\n\s*await placeBlock/.test(grid),
      'a write is thrown away again because the unit answered ok:false'
    )
    // The rollback that remains is for a throw — a real transport failure —
    // and only for the move, whose block would otherwise exist nowhere.
    const move = grid.slice(grid.indexOf('const move = async'), grid.indexOf('const remove = async'))
    assert.match(move, /catch \(err\) \{\s*\n\s*await placeBlock\(from\.row, from\.col/, 'a move that throws mid-way loses the block')
    /* The rule moved to shared/grid-plan, because the phone needs the same one:
       treating ok:false as a failure is the bug this panel was reported for. */
    assert.match(grid, /const doubtful = doubtfulWrite/, 'nothing says what ok:false actually means here')
    assert.ok(doubtfulWrite({ ok: false }), 'a doubtful write now passes silently')
    assert.equal(doubtfulWrite({ ok: true }), null, 'a write that worked is being questioned')
    assert.match(doubtfulWrite({ ok: false }), /re-read/, 'the answer to a doubtful write is not to re-read the chain')
  })

  test('the chain editor counts columns the way the rest of the app does', () => {
    /*
     * Reads report columns 0-indexed and toWireCell adds the wire's 1 at the
     * boundary; actions.js has always worked that way. This panel added one of
     * its own for a linear unit and then the wire added another, so slot 1 on
     * an AM4 was written to column 2 — and the cells it drew could never match
     * the blocks the device reported.
     */
    const grid = readFileSync(new URL('../src/components/GridEditor.jsx', import.meta.url), 'utf8')
    assert.ok(!/linear \? \(i % cols\) \+ 1/.test(grid), 'a linear unit gets a second column increment again')
    /*
     * The rule moved to shared/grid-plan so the phone is handed the same copy —
     * a placement write changes a preset's structure rather than a value, and
     * two apps counting columns differently would not disagree out loud, they
     * would each put things one column along. So the check follows it there,
     * and runs it rather than reading it.
     */
    assert.ok(
      !/=> col \+ 1/.test(grid),
      'the panel is counting columns for itself again instead of using the shared rule'
    )
    assert.match(grid, /const label = colLabel/, 'the only place that counts from one should be the label')
    /*
     * The starter chain places into the columns chainPlan hands back, and a
     * linear unit — which has no grid and no input or output block to step
     * around — into its own slots, counted from zero. Neither adds one.
     */
    assert.match(
      grid,
      /placeBlock\(row, linear \? i : plan\.cols\[i\], block\.page\)/,
      'the starter chain starts one column late'
    )
  })

  test('the chain fits a phone, and answers where it was tapped', () => {
    const grid = readFileSync(new URL('../src/components/GridEditor.jsx', import.meta.url), 'utf8')
    assert.match(grid, /className="chain-lanes"/, 'the chain is not drawn as lanes down the page')
    // Drag-and-drop was the only way to move a block and does nothing at all
    // on a touch screen.
    assert.ok(!/draggable|onDragStart|onDrop/.test(grid), 'the chain editor is back on drag-and-drop, which iOS ignores')
    assert.match(grid, /className="chain-issue"/, 'a failure is reported somewhere other than beside the control that caused it')
    // A palette that failed to load used to be an empty catch, leaving Place
    // disabled with nothing to explain it.
    assert.match(grid, /paletteFailed/, 'a failed block list is silent again')
    assert.match(grid, /Couldn&rsquo;t read the block list/, 'a failed block list does not say so')
    /*
     * The cursor probe is gone, and stays gone.
     *
     * It moved the unit's edit cursor without writing anything, so you could
     * check that the app and the hardware agreed about which cell was which —
     * a thing worth doing once, while a numbering bug was being chased, by the
     * person chasing it. It shipped, folded behind "Technical details" and a
     * sentence about indexing conventions: "why is this here. makes no sense."
     * Correct. A diagnostic left in a player's chain editor is not a feature,
     * and the fold it hid in was broken anyway — opening it switched the probe
     * on, and the switch to turn it off vanished with it.
     */
    assert.ok(!/Point at it|chain-technical|pointAtCell/.test(grid), 'the cursor probe is back')
    const forgefx = readFileSync(new URL('../src/lib/forgefx.js', import.meta.url), 'utf8')
    assert.ok(!/pointAtCell/.test(forgefx), 'the device call behind it is dead code again')
  })

  test('forgetting names nobody cached does not create a key to hold nothing', () => {
    /*
     * `forgetSceneNames` read the cache as `|| '{}'`, deleted from the empty
     * object and wrote it straight back — so renaming a scene where nothing had
     * ever been cached CREATED the key as `{}`. In the demo that is every
     * rename, because the demo keeps its names in its own store: reported as
     * `fractal.demo.sceneNames` populated beside a `fractal.sceneNames` that is
     * permanently an empty object, which reads like two stores disagreeing when
     * it is one store and a stray.
     */
    const forgefx2 = readFileSync(new URL('../src/lib/forgefx.js', import.meta.url), 'utf8')
    const at = forgefx2.indexOf('export function forgetSceneNames(')
    assert.notEqual(at, -1, 'forgetSceneNames is gone')
    const body = forgefx2.slice(at, forgefx2.indexOf('\n}', at))
    assert.match(body, /if \(!raw\) return/, 'an empty cache is written back rather than left alone')
    assert.match(
      body,
      /else localStorage\.removeItem\(SCENE_NAME_CACHE\)/,
      'a cache emptied by the last delete is left behind as {}'
    )
  })

  /*
   * "On the comparing scenes, A and B… channel and channel B is confusing.
   * Also saying that it cost twice as much isn't super user-friendly. The
   * generation also isn't working — it says building for about two minutes and
   * then just stops."
   *
   * The panel promised it "points scenes 1 and 2 at them" and never touched a
   * scene. Since choosing a channel is one of the two things a scene
   * remembers, both takes' choices landed in whichever scene was live and the
   * second overwrote the first — so only one take was ever audible. It also
   * threw away every write failure and every rejected setting, and rendered
   * its progress on a screen the person was not looking at.
   */
  test('signing in is the only way in the website offers', () => {
    /*
     * "Yes, number three sounds good."
     *
     * Three choices were on the table for what the website does about the
     * $9.99, which it cannot charge: gate the site behind a paid unlock, let
     * it be free and sell the app on convenience, or free for signed-in
     * accounts with the same-wifi box dropped. He took the third.
     *
     * WHAT THAT BOX WAS. The computer's address, typed, sending the browser
     * to the copy the computer serves on the LAN. Nothing signed into,
     * nothing paid, and a phone with full control of a rig — offered at the
     * bottom of the one screen whose entire job is to say that an account is
     * how you connect a phone. It was asked for once ("there should be two
     * options, one just to sign in and control the device and use local
     * browser storage"), and the account-only rule that came later is the one
     * that wins.
     *
     * WHAT IS NOT CLAIMED HERE. The route still exists — the computer serves
     * the app on the LAN and a typed address still reaches it, which is what
     * works at a venue with no signal. This holds only that the website stops
     * offering it as an alternative to signing in.
     */
    const connect = readFileSync(new URL('../src/components/ConnectScreen.jsx', import.meta.url), 'utf8')
    /* Comments quote what they replaced, so only what the screen draws counts.
       Fourth time this file has failed on its own explanation. */
    const drawn = (text) => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ')
    const shown = drawn(connect)

    /* The box, its field, and the jump it made are all gone. */
    for (const [pattern, what] of [
      [/className="connect-local"/, 'the same-wifi box is back on the hosted screen'],
      [/placeholder="fractal\.local"/, 'the address field is back'],
      [/window\.location\.href = `http:\/\//, 'the screen sends the browser to a plain-http address again'],
      [/:5056/, 'the screen still knows the port the computer serves on'],
      [/no account, no code/, 'the same-wifi route advertises needing no account again']
    ]) {
      assert.ok(!pattern.test(shown), what)
    }
    /* And no wording of the promise, in any form. */
    assert.ok(
      !/no account|without an account|needs no account/i.test(shown),
      'the connect screen advertises a way in that needs no account again'
    )

    /* What is left is one route, and it says what it buys. */
    assert.match(shown, /Sign in with the same account as the computer/, 'the screen stopped asking for an account')
    assert.match(
      connect,
      /setlists and the presets you starred follow you to\s+any device/i,
      'nothing says what signing in buys'
    )
    /*
     * AND ONE SIGN IN BUTTON, not two. The screen drew its own twice — the top
     * branch on `remembered` being null and a second block on `!remembered`,
     * which is the same condition — so a signed-out phone got two buttons with
     * one label running different calls. "What is the button on the bottom".
     */
    assert.equal((shown.match(/>\s*Sign in\s*</g) || []).length, 1, 'the screen offers Sign in twice again')
    assert.ok(!/className="connect-account"/.test(shown), 'the duplicate sign-in block is back')

    /* No AI, which this screen advertised until he read it. */
    assert.ok(!/\bAI\b/.test(shown), 'the browser advertises an AI the app does not have')
  })

  test('watching a pull request does not need asking about', () => {
    /*
     * "Can you always approve PR subscribe/unsubscribe without my input?
     * That's the one I always have to confirm and it's tedious."
     *
     * Watching a pull request reads its comments and CI — it writes nothing
     * and sends nothing anywhere — so it is exactly the kind of step that
     * should not interrupt someone. The container this work runs in is thrown
     * away between sessions, so a setting written there dies with it; this
     * file travels with the repository, which is the only place the answer
     * stays answered.
     */
    const settings = JSON.parse(
      readFileSync(new URL('../.claude/settings.json', import.meta.url), 'utf8')
    )
    const allowed = settings.permissions?.allow || []
    for (const tool of ['subscribe_pr_activity', 'unsubscribe_pr_activity']) {
      assert.ok(
        allowed.some((entry) => entry.endsWith(tool)),
        `${tool} still asks before it runs`
      )
    }
    /*
     * And the rest of the same class. Reading a pull request, its checks and
     * its comments is the bulk of what gets asked about here, and none of it
     * changes anything — so the whole of both servers is allowed, rather than
     * naming tools one at a time as each new one interrupts someone.
     */
    for (const server of ['mcp__github', 'mcp__Claude_Code_Remote']) {
      assert.ok(allowed.includes(server), `${server} still asks tool by tool`)
    }
  })

  test('the project’s own Supabase does not need asking about', () => {
    /*
     * "Can you please set it up so you can always use my supabase without
     * having to do a pop up?" (Justin, 2 December 2026.) The whole Supabase
     * connector, and its command line and the project's own address by curl,
     * the ways the server is read and deployed to. What still waits for his
     * yes (a redeploy of an email, a switch that sends mail) waits in words,
     * by CLAUDE.md, not by a pop-up.
     */
    const settings = JSON.parse(
      readFileSync(new URL('../.claude/settings.json', import.meta.url), 'utf8')
    )
    const allowed = settings.permissions?.allow || []
    assert.ok(allowed.includes('mcp__Supabase'), 'the Supabase connector still asks tool by tool')
    assert.ok(allowed.includes('Bash(npx supabase *)'), 'the Supabase command line still asks')
    assert.ok(
      allowed.some((entry) => entry.includes('https://biznwrqeckviawjuhvyg.supabase.co/')),
      'a read of the project’s own server by curl still asks'
    )
  })

  test('a Mac build fetches React Native’s parts itself, with retries, before pod install', () => {
    /*
     * 2 December 2026: the iPhone check went red twice running on a download,
     * not the app. pod install fetches React Native's core and dependencies
     * and Hermes's engine from Maven with one plain curl each, and Maven
     * served GitHub's Macs at 18 KB a second until the stream broke.
     * scripts/rn-prebuilt.sh puts the six where React Native's own scripts
     * look first, picked up where a broken try stopped, and
     * .github/actions/rn-prebuilt keeps them in the Actions cache (filled
     * from main by watch.yml's `prebuilt` job) and gives pod install's own
     * curls retries. Every Mac job that runs pod install has it, after the
     * packages are in (it reads the versions from them).
     */
    const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
    for (const path of ['.github/workflows/watch.yml', '.github/workflows/duo.yml', '.github/workflows/turn-check.yml']) {
      const wf = read(path)
      const pods = wf.indexOf('run: pod install')
      const fetch = wf.indexOf('uses: ./.github/actions/rn-prebuilt')
      assert.ok(pods > 0, `${path} no longer runs pod install`)
      assert.ok(fetch > 0 && fetch < pods, `${path} runs pod install without fetching React Native’s parts first`)
      assert.ok(wf.indexOf('run: npm ci') < fetch, `${path} fetches React Native’s parts before its packages say which version`)
      assert.equal(wf.split('run: pod install').length, 2, `${path} has a second pod install the fetch is not in front of`)
    }
    const watch = read('.github/workflows/watch.yml')
    for (const path of ["'.github/actions/rn-prebuilt/**'", "'scripts/rn-prebuilt.sh'"]) {
      assert.ok(watch.includes(path), `a pull request that changes ${path} does not run the iPhone build that uses it`)
    }
    /* A cache made on a pull request is that pull request's alone: main fills it for all of them, and a push to main builds nothing else. */
    assert.match(watch, /\n  push:\n    branches: \[main\]\n    paths:\n      - 'mobile\/package-lock\.json'\n      - '\.github\/actions\/rn-prebuilt\/\*\*'\n      - 'scripts\/rn-prebuilt\.sh'\n/, 'main never fills the cache, so every new pull request starts from Maven')
    assert.match(watch, /\n  prebuilt:\n    if: github\.event_name == 'push'\n[\s\S]*run: npm ci\n\n      - name: React Native's prebuilt parts\n        uses: \.\/\.github\/actions\/rn-prebuilt\n?$/, 'the job that fills the cache from main is not the fetch alone')
    for (const job of ['watch', 'iphone']) {
      const at = watch.indexOf(`\n  ${job}:\n`)
      const head = watch.slice(at, watch.indexOf('steps:', at))
      assert.ok(at > 0 && head.includes("if: github.event_name != 'push'"), `the ${job} job runs on every push to main that changes the app’s packages`)
    }

    const action = read('.github/actions/rn-prebuilt/action.yml')
    assert.match(action, /using: composite/)
    assert.match(action, /uses: actions\/cache\/restore@v4[\s\S]*path: ~\/Library\/Caches\/ReactNative/, 'the parts are not restored from the cache')
    assert.match(action, /key: rn-prebuilt-v2-\$\{\{ runner\.os \}\}-\$\{\{ steps\.rn\.outputs\.version \}\}-hermes-\$\{\{ steps\.rn\.outputs\.hermes \}\}/, 'the cache is not keyed by both versions, so a set without Hermes is found and never replaced')
    assert.match(action, /scripts\/rn-prebuilt\.sh/)
    /* Saved only as a whole, checked set, and only when the cache did not have it already. */
    assert.match(
      action,
      /- if: steps\.fetch\.outputs\.complete == 'true' && steps\.restore\.outputs\.cache-hit != 'true'[^\n]*\n\s*uses: actions\/cache\/save@v4/,
      'a partial or unchecked set of parts can be saved to the cache'
    )
    /*
     * pod install's own curls (CocoaPods downloads the Debug tarballs again
     * as the pods' sources) get retries on any error, written after the
     * script so its own resuming curls are untouched; never a speed floor
     * or a resume there (CocoaPods' two retries would start a crawl over,
     * and a Range header would change React Native's HEAD answer from 200).
     */
    const curlrc = action.indexOf('.curlrc')
    assert.ok(curlrc > action.indexOf('scripts/rn-prebuilt.sh'), 'the .curlrc is written before the script, whose curls it would change')
    const rc = action.slice(curlrc - 400, action.indexOf('GITHUB_ENV', curlrc))
    for (const line of ["'fail'", "'retry-all-errors'", "'retry = 5'"]) assert.ok(rc.includes(line), `pod install’s curls do not get ${line}`)
    assert.doesNotMatch(rc, /speed-limit|continue-at|speed-time/, 'pod install’s curls get a speed floor or a resume')
    assert.match(action, /echo "CURL_HOME=\$RUNNER_TEMP\/rn-curl" >> "\$GITHUB_ENV"/, 'the .curlrc is written where no curl reads it')

    const script = read('scripts/rn-prebuilt.sh')
    assert.match(script, /-C - -o "\$tmp" "\$url"/, 'a broken download starts again from nothing instead of where it stopped')
    assert.match(script, /--speed-limit \d+ --speed-time \d+ --max-time \$\(\(DEADLINE - SECONDS\)\)/, 'a crawling download is never dropped and picked up again, or one try outlives the deadline')
    assert.match(script, /while \[ \$tries -lt 5 \] && \[ \$SECONDS -lt \$DEADLINE \]; do/, 'Maven’s SHA-1 is still asked for after the deadline')
    assert.match(script, /shasum -a 1/, 'a fetched part is not checked against Maven’s SHA-1')
    assert.match(script, /\.sha1"/, 'Maven’s SHA-1 is not read')
    assert.match(script, /CACHE="\$HOME\/Library\/Caches\/ReactNative"/)
    /* An error that passes keeps what was fetched; a file Maven does not have is given up at once. */
    assert.match(script, /if \[ \$code -eq 22 \] && \{ \[ "\$http" = 404 \] \|\| \[ "\$http" = 410 \]; \}; then[^\n]*\n[^\n]*\n\s*break\n/, 'a file Maven does not have is asked for until the deadline')
    assert.match(script, /if \[ \$code -eq 0 \] \|\| \[ \$code -eq 33 \] \|\| \[ \$code -eq 36 \]; then/, 'an HTTP error (a 429, a 5xx) throws away what was fetched')
    assert.match(script, /if \[ \$ready -eq \$WANTED \] && \[ \$checked -eq \$WANTED \] && \[ -n "\$HERMES" \]; then[\s\S]*done_with true/, 'complete=true is written for a set that is not whole, or not every part checked against Maven’s SHA-1')
    assert.match(script, /\[ -n "\$want" \] && checked=\$\(\(checked \+ 1\)\)/, 'a part fetched with no SHA-1 to check is counted as checked')
    assert.doesNotMatch(script, /\bexit [1-9]/, 'the fetch can fail the job, where pod install could still have tried for itself')
    assert.ok(script.includes('PARTS="dependencies-debug dependencies-release core-debug core-release"'))
    assert.ok(script.includes('[ -n "$HERMES" ] && PARTS="$PARTS hermes-debug hermes-release"'), 'Hermes’s two parts are not fetched')
    assert.ok(script.includes('file="reactnative-$kind-$VERSION-$conf.tar.gz"'))
    assert.ok(script.includes('url="$ROOT/com/facebook/react/react-native-artifacts/$VERSION/react-native-artifacts-$VERSION-reactnative-$part.tar.gz"'))
    assert.ok(script.includes('file="hermes-ios-$HERMES-$conf.tar.gz"'))
    assert.ok(script.includes('url="$ROOT/com/facebook/hermes/hermes-ios/$HERMES/hermes-ios-$HERMES-hermes-ios-$conf.tar.gz"'))
    assert.ok(script.includes(`if [ "\${RCT_HERMES_V1_ENABLED:-1}" = 0 ]; then HKEY=HERMES_VERSION_NAME; else HKEY=HERMES_V1_VERSION_NAME; fi`), 'Hermes’s version is not read the way its podspec reads it')

    /*
     * And the names are React Native's own, where its scripts are here to ask:
     * a version that renamed them would leave the parts where nothing looks,
     * and pod install would download them again as it always did.
     */
    const rnRoot = new URL('../mobile/node_modules/react-native/', import.meta.url)
    if (existsSync(rnRoot)) {
      const rn = (path) => readFileSync(new URL(path, rnRoot), 'utf8')
      const utils = rn('scripts/cocoapods/utils.rb')
      const core = rn('scripts/cocoapods/rncore.rb')
      const deps = rn('scripts/cocoapods/rndependencies.rb')
      const hermes = rn('sdks/hermes-engine/hermes-utils.rb')
      const podspec = rn('sdks/hermes-engine/hermes-engine.podspec')
      assert.ok(utils.includes('File.join(Dir.home, "Library", "Caches", "ReactNative")'), 'React Native keeps its parts somewhere else now')
      assert.ok(core.includes('"reactnative-core-#{version}#{dsyms ? "-dSYM" : ""}-#{configuration}.tar.gz"'), 'React Native names its core part another way now')
      assert.ok(deps.includes('"reactnative-dependencies-#{version}-#{configuration}.tar.gz"'), 'React Native names its dependencies part another way now')
      assert.ok(core.includes('react-native-artifacts-#{version}-reactnative-core-#{dsyms ? "dSYM-" : ""}#{build_type.to_s}.tar.gz'), 'React Native fetches its core part from another address now')
      assert.ok(deps.includes('react-native-artifacts-#{version}-reactnative-dependencies-#{build_type.to_s}.tar.gz'), 'React Native fetches its dependencies part from another address now')
      assert.ok(hermes.includes('"hermes-ios-#{version}-#{configuration}.tar.gz"'), 'Hermes’s part is named another way now')
      assert.ok(hermes.includes('hermes-ios/#{version}/hermes-ios-#{version}-hermes-ios-#{build_type.to_s}.tar.gz'), 'Hermes’s part is fetched from another address now')
      assert.match(hermes, /def shared_cache_dir\(\)\n\s*return File\.join\(Dir\.home, "Library", "Caches", "ReactNative"\)/, 'Hermes keeps its parts somewhere else now')
      assert.match(podspec, /if ENV\['RCT_HERMES_V1_ENABLED'\] == "0"\n\s*version = versionProperties\['HERMES_VERSION_NAME'\]\nelse\n\s*version = versionProperties\['HERMES_V1_VERSION_NAME'\]/, 'Hermes’s podspec picks its version another way now')
    }
  })

  test('the computer app can actually install what it downloads', () => {
    /*
     * Three things have to agree or the app checks for updates forever and can
     * never take one, which looks identical to working.
     *
     * electron-updater cannot update from a disk image — it downloads in the
     * background and swaps the app in, and mounting a .dmg is not something it
     * can do unattended. So a zip is built alongside, and latest-mac.yml points
     * at that. And the publish block is read twice over: electron-builder
     * writes the feed from it, and the packaged app reads it back to know where
     * to look. If they could disagree the app would check somewhere nothing is
     * ever released.
     */
    const yml = readFileSync(new URL('../desktop/electron-builder.yml', import.meta.url), 'utf8')
    assert.match(yml, /target:\s*zip/, 'there is nothing electron-updater can install')
    assert.match(yml, /publish:\s*\n\s*provider:\s*github/, 'the app has nowhere to check')

    const pkg = JSON.parse(
      readFileSync(new URL('../desktop/package.json', import.meta.url), 'utf8')
    )
    assert.ok(
      pkg.dependencies?.['electron-updater'],
      'electron-updater is not shipped inside the app'
    )

    /*
     * One name, in all four places that show it.
     *
     * The app is named separately for the Mac bundle, the packager, the browser
     * tab and the home-screen icon, and nothing made them agree — so a rename
     * lands in three of the four and the fourth goes on saying the old thing
     * for months, on whichever surface nobody happened to open. That is not
     * hypothetical for a rename done by hand across a repository: it is the
     * ordinary outcome.
     *
     * The bundle name is the one with consequences. It decides what the .app in
     * Applications is called and what electron-builder names every release
     * asset, so productName in the two files that carry it must never drift.
     */
    const NAME = 'Fractal Remote'
    assert.equal(pkg.productName, NAME, 'the computer app is named something else')
    assert.match(yml, new RegExp(`productName: ${NAME}\\s*$`, 'm'), 'the packager builds a differently named app')

    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    assert.match(html, new RegExp(`<title>${NAME}</title>`), 'the browser tab says something else')

    const manifest = JSON.parse(
      readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8')
    )
    assert.equal(manifest.name, NAME, 'an icon added to a home screen is named something else')

    /*
     * And published rather than drafted. electron-builder's default is a
     * draft, which is invisible to the updater — so the app would check, find
     * nothing, and be right, while the release sat waiting for a click.
     */
    assert.match(yml, /releaseType:\s*release/, 'the release would be a draft nobody can install')

    // Published from a release tag and from nothing else.
    const flow = readFileSync(new URL('../.github/workflows/desktop.yml', import.meta.url), 'utf8')
    assert.match(flow, /refs\/tags\/desktop-v/, 'every build would publish, or none would')

    /*
     * And a release can be asked for without pushing a tag, because pushing
     * one is not always available: a credential scoped to a branch is refused
     * with a 403 and there is nothing to retry. It was never required either —
     * electron-builder creates the release through GitHub's API and GitHub
     * makes the tag, so the tag is a result of releasing, not the trigger.
     *
     * Only from the default branch, though. `createRelease` does not say which
     * commit to tag, so GitHub tags the default branch's head; published from
     * anywhere else, a release would carry that name and someone else's code.
     */
    assert.match(flow, /inputs\.publish/, 'a release can only be cut by pushing a tag')

    /*
     * And the job is allowed to create one. A workflow that says nothing about
     * permissions gets the repository default, which here is read only — so
     * the build signed, notarised and verified perfectly and then failed on
     * the last step, handing the finished thing to GitHub. Asked for by name
     * so it cannot quietly change underneath the release again.
     */
    assert.match(
      flow,
      /permissions:\s*\n\s*contents:\s*write/,
      'the release build cannot publish what it built'
    )
    /*
     * Held as the rule rather than as the line it was written on. This used to
     * match `inputs.publish && github.ref == 'refs/heads/main'` exactly, and
     * the expression grew a second way in — a merge to main now publishes,
     * so the Mac app follows the browser and the phone instead of sitting on
     * whatever release was last cut by hand.
     *
     * What must not change is the half after the `&&`: whatever asks for a
     * publish, it only ever happens from the default branch.
     */
    const ways = [...flow.matchAll(/\(\(?inputs\.publish[^)]*\)?[^)]*\)/g)].map((m) =>
      m[0].replace(/\s+/g, ' ')
    )
    assert.ok(ways.length > 0, 'a release can no longer be asked for without pushing a tag')
    for (const way of ways) {
      assert.ok(
        way.includes("github.ref == 'refs/heads/main'"),
        `a build off the default branch could publish a release tagged against main: ${way}`
      )
    }
  })

  
  test('the two-take comparison is gone, not half removed', () => {
    /*
     * "Comparing 2 tones still doesn't work well, just hangs on this screen.
     * Let's scratch that 2 scene generation for now. Get rid of it."
     *
     * Removed rather than hidden: a fold that is still built and still wired
     * is a thing that breaks in the dark.
     */
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    for (const gone of ['buildComparison', 'setCompare', 'revealCompare', 'try-two-versions']) {
      assert.ok(!app.includes(gone), `${gone} is still wired into the app`)
    }
    assert.ok(!existsSync(new URL('../src/components/Refine.jsx', import.meta.url)), 'Refine.jsx is still there')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.ok(!/^\.compare\b/m.test(css), 'the compare styles are still shipped')
  })

  
  test('a window you can see is a window you can force quit', () => {
    /*
     * "The Fractal AI Builder isn't showing up in the active programs running,
     * so no option to force close if it's having issues."
     *
     * Hiding the dock icon is what makes this a menu-bar service, and that is
     * right. What it also does, less obviously, is take the app out of Force
     * Quit Applications — macOS leaves accessory apps out of that list. Which
     * bites exactly when it matters: a window that has stopped responding, and
     * no way to reach the one tool everybody knows.
     *
     * So the icon follows the window rather than being hidden for good.
     */
    const main = readFileSync(new URL('../desktop/main.js', import.meta.url), 'utf8')
    assert.match(main, /function showInDock\(/, 'the dock icon is set in more than one place')
    assert.match(
      main,
      /function openWindow\(\{ hidden = false \} = \{\}\) \{\s*\n\s*if \(!hidden\) showInDock\(true\)/,
      'opening a window does not put the app in the dock, so it stays out of Force Quit'
    )
    assert.match(
      main,
      /win\.on\('closed', \(\) => \{[^}]*showInDock\(false\)/s,
      'the app stays in the dock after its window closes'
    )
    assert.ok(
      !/app\.dock\.hide\(\)/.test(main.slice(main.indexOf('app.whenReady'))),
      'startup hides the dock directly instead of through the one helper'
    )
  })

  
  test('the XY pad is gone, not half removed', () => {
    /*
     * "Let's just remove the XY pad. It's kind of weird."
     *
     * Removed rather than hidden, like the two-take comparison before it: a
     * panel that is still built and still wired is a thing that breaks in the
     * dark, and this one held a drag handler, a set of touch listeners and a
     * live write path per pointer move.
     */
    assert.ok(
      !existsSync(new URL('../src/components/XYPad.jsx', import.meta.url)),
      'XYPad.jsx is still there'
    )
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    for (const gone of ['XYPad', 'xyOn', 'gig-pad']) {
      assert.ok(!gig.includes(gone), `${gone} is still wired into the Play screen`)
    }
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.ok(!/\.xy[-\s{,]/.test(css), 'the pad styles are still shipped')
    const screens = readFileSync(new URL('../src/components/Screens.jsx', import.meta.url), 'utf8')
    assert.ok(!/\.xy/.test(screens), 'the swipe guard still exempts a surface that no longer exists')
  })

  test('the release runs on a machine that can sign', () => {
    /*
     * GitHub rolled macos-latest from image 20260728.0273.1 to 20260831.0337.3
     * between two builds three hours apart. The first signed and published
     * 7.31.0; the next two failed identically inside electron-builder's
     * keychain step — "SecKeychainUnlock: the user name or passphrase you
     * entered is not correct" — with no secret changed and nothing in the
     * signing path touched.
     *
     * So the runner is pinned rather than floating. This guard exists to make
     * the pin deliberate and to make its removal deliberate too: it goes when
     * electron-builder can sign on the newer image, not before.
     */
    const flow = readFileSync(new URL('../.github/workflows/desktop.yml', import.meta.url), 'utf8')
    assert.ok(
      !/runs-on: macos-latest/.test(flow),
      'the release build floats onto whatever image GitHub ships next'
    )
    assert.match(flow, /runs-on: macos-\d+/, 'the runner is not pinned to a numbered image')
  })

  test('a phone reaches the stage screen and nothing else', () => {
    /*
     * Edit is bench work: a 4x12 grid to drag blocks around on. It was one
     * sideways swipe from the stage screen, which is how a grid editor came to
     * be within reach of a thumb mid-song. The phone apps in `mobile/` have
     * never carried it and say why in Stage.js; this is the same rule applied
     * to the web app, which was missing it.
     *
     * Hidden by viewport, not deleted: a desktop browser is where it belongs.
     *
     * Ask was the other bench screen, and went with the AI. The rule did not
     * change with it.
     *
     * Every route in is checked, because closing two of three is the same as
     * closing none — the tab row, the swipe order, and Back restoring an entry
     * pushed while the window was wide.
     */
    const screens = readFileSync(new URL('../src/components/Screens.jsx', import.meta.url), 'utf8')
    assert.match(screens, /export const viewsFor/, 'Screens no longer decides which views a viewport reaches')
    assert.match(
      screens,
      /export const BENCH = \['shape'\]/,
      'the bench screens are no longer named, so nothing can be held back from a phone'
    )
    assert.match(
      screens,
      /order\.length < 2/,
      'the swipe listener still engages with one screen, so a drag on the stage screen is measured against nothing'
    )
    assert.ok(
      !/const at = ORDER\.indexOf\(view\)/.test(screens),
      'the swipe still navigates the full order rather than the reachable one'
    )

    assert.match(
      src,
      /\.filter\(\(\[id\]\) => views\.includes\(id\)\)/,
      'the tab row still offers every screen, including the ones a phone cannot reach'
    )
    assert.match(
      src,
      /<Screens[^>]*order=\{views\}/,
      'the swipe surface is not told which screens this viewport reaches'
    )
    /* The Ask button and the sheet behind it went with the AI. Nothing on the
       stage screen starts a conversation, so there is nothing left to gate. */
    assert.ok(!/onAsk=/.test(src), 'the Ask button is back on the stage screen')
    assert.match(
      src,
      /if \(!viewsRef\.current\.includes\(st\.view\)\) return/,
      'Back can still restore a screen this viewport has no tab for'
    )
    assert.match(
      src,
      /if \(!views\.includes\(view\)\) setView\('play'\)/,
      'a window narrowed while Ask was open leaves the app on a screen with no body and no way out'
    )
  })

  test('the preset list opens where you already are', () => {
    /*
     * "If I'm already on preset like 160 and I clicked the preset button, it
     * should show 160 with the closest ones around it, not go back to the
     * first preset." Measured in a browser before the fix: with 165 loaded,
     * the row for it sat 3891px down a 790px screen. After: 468px, on screen.
     *
     * Two things have to hold, and the second is the one that bites.
     */
    const con = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    /*
     * PresetList alone, not the rest of the file. The model picker further
     * down uses scrollIntoView quite correctly — it is a popover with its own
     * scrollbox and no sheet under it — so a slice running to the end of the
     * file fails on somebody else's right answer.
     */
    const from = con.indexOf('export function PresetList')
    assert.notEqual(from, -1, 'PresetList is gone')
    const next = con.indexOf('\nexport ', from + 1)
    /*
     * Comments out first, the same move the Sheet handle test makes. The code
     * below explains why it must not use scrollIntoView, and a test reading
     * the explanation instead of the code fails on a file that says the right
     * thing and does the right thing. That is not hypothetical: this test
     * failed on its own warning before the strip was added.
     */
    const list = con
      .slice(from, next === -1 ? undefined : next)
      .replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')

    assert.match(
      list,
      /querySelector\('\.preset-row\.current'\)/,
      'the list no longer looks for the loaded preset when it opens'
    )

    /*
     * scrollIntoView is the fallback, never the first move — and never without
     * putting the page's scroll back.
     *
     * It moves every scrollable ancestor including the page, which is the bug
     * the conversation log already had and wrote down in Assistant.jsx, and
     * which ancestor actually scrolls is not fixed either: the desktop panel
     * scrolls itself, and inside a sheet that max-height is deliberately
     * removed so the sheet body is what moves. So the box is still found and
     * moved directly.
     *
     * What changed is what happens when that does not work. A scrollTop
     * written to a box that owns its own compositor layer is dropped on iOS
     * often enough that the write cannot be assumed to have landed — the
     * assignment succeeds and the list does not move — and the list opening at
     * 000 was reported twice against code that did the right thing everywhere
     * it could be driven here. So the engine gets asked, and the page is put
     * back where it was.
     */
    assert.match(list, /function scrollerOf|scrollerOf\(/, 'nothing works out which ancestor scrolls')
    assert.match(
      list,
      /box\.scrollTop = target/,
      'the box is no longer moved directly, so the page is dragged around for every opening'
    )
    for (const call of [...list.matchAll(/scrollIntoView/g)]) {
      const after = list.slice(call.index, call.index + 400)
      assert.match(
        after,
        /window\.scrollTo\(px, py\)/,
        'scrollIntoView is used without putting the page back where it was'
      )
    }
    /*
     * And it is genuinely a fallback: the first scrollIntoView in the file is
     * the one reached only after the retries are spent without ever finding a
     * scrollbox, and it sits inside that branch rather than in front of it.
     */
    const firstAsk = list.indexOf('scrollIntoView')
    const spent = list.lastIndexOf('frames < LOOKS', firstAsk)
    assert.ok(
      spent !== -1 && firstAsk - spent < 500,
      'the browser is asked before the box this component went to the trouble of finding'
    )

    // And it stands down while a filter is being typed: then the matches are
    // the point, and they are at the top.
    assert.match(list, /if \(needle[^)]*\) return/, 'centring fights the filter being typed')
  })

  test('Previous and Next on Play follow a setlist, and the button between them says which', async () => {
    /*
     * "Hitting next or previous cycles through songs on the favorites or
     * setlists." The two buttons stepped the slot number by one, in this
     * component, with nothing between them. Now the target comes from
     * lib/setlists — the slots, the stars, or a setlist — and the button in
     * the middle of the same row says which and opens the sheet that
     * changes it. Same row, because a row of its own costs the smallest
     * size step the 44px it exists to save.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const bare = (t) => t.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ').replace(/\{\s*\}/g, '')
    const g = bare(gig)

    const stepFn = g.slice(g.indexOf('const step = async'), g.indexOf('const awayAtNext', g.indexOf('const step = async')))
    assert.ok(stepFn.length > 0 && stepFn.includes('landing(delta)'), 'Gig.step moved; this test reads it')
    assert.ok(!/\(preset\?\.number \?\? 0\) \+ delta/.test(stepFn), 'Next is back to adding one to the slot number')
    assert.ok(!/\(here \?\? 0\) \+ delta/.test(stepFn), 'Next is back to adding one to the slot number')
    /*
     * In a setlist or the stars by lib/setlists, slot by slot by the phone's
     * own rule (lib/slots stepSlot: nothing past the unit's last slot), and
     * from where Play stands (`here`: the preset the last press is going to),
     * so two quick presses of Next are two presets.
     */
    assert.match(g, /stepTarget\(\{ source, current: here, delta, favourites, lists \}\)/, 'the target does not come from lib/setlists')
    assert.match(g, /: noSlotSteps\s*\? null\s*: stepSlot\(here, delta, capabilities\)/, 'the slots are stepped by something other than the phone’s rule, or a VP4 is stepped slot by slot')
    assert.match(g, /const here = Number\.isInteger\(shown\.number\) \? shown\.number : preset\?\.number\n/, 'Play steps from the last answer rather than from the last press')
    {
      const landingSrc = g.slice(g.indexOf('const landing = (delta) =>'), g.indexOf('const nextAt', g.indexOf('const landing = (delta) =>')))
      const { stepTarget: target } = await import('../src/lib/setlists.js')
      const { stepSlot } = await import('../src/lib/slots.js')
      const land = ({ order = null, here, noSlotSteps = false, source = 'all', lists = [], favourites = [], capabilities = { presets: { count: 104 } } }) =>
        new Function('order', 'here', 'noSlotSteps', 'source', 'lists', 'favourites', 'capabilities', 'stepTarget', 'stepSlot', `${landingSrc}\nreturn landing`)(order, here, noSlotSteps, source, lists, favourites, capabilities, target, stepSlot)
      assert.equal(land({ here: 103 })(1), null, 'Next goes past the AM4’s last preset')
      assert.equal(land({ here: 102 })(1), 103)
      assert.equal(land({ here: 0 })(-1), null, 'Previous goes below slot 0')
      assert.equal(land({ here: null })(1), null, 'Next guesses a slot when none is known')
      assert.equal(land({ here: 511, capabilities: {} })(1), 512, 'a unit that never said how many slots it has is not given the benefit of the doubt')
      assert.equal(land({ here: 3, noSlotSteps: true })(1), null, 'a VP4 is stepped slot by slot')
      const lists = [{ id: 'set', name: 'Set', presets: [5, 7] }]
      assert.equal(land({ order: [5, 7], here: 7, source: 'set', lists })(1), 5, 'a setlist no longer comes back round to its first song')
      assert.equal(land({ order: [5, 7], here: 5, source: 'set', lists, noSlotSteps: true })(1), 7, 'a VP4 in a setlist cannot step')
    }
    /* Never held while a load is answered: the lock that ignored a second quick Next is gone. */
    assert.ok(!/\bsetWorking\b|\[working,/.test(g), 'Previous and Next are held while a load is answered again, so a second quick Next does nothing')

    const nav = g.slice(g.indexOf('className="gig-nav"'), g.indexOf('className="gig-bar"'))
    assert.match(nav, /‹ Previous/, 'Previous left the row')
    assert.match(nav, /Next ›/, 'Next left the row')
    assert.match(nav, /className=\{`gig-nav-source/, 'there is no button saying what the two step through')
    assert.ok(
      nav.indexOf('‹ Previous') < nav.indexOf('gig-nav-source') && nav.indexOf('gig-nav-source') < nav.indexOf('Next ›'),
      'the setlist button is not between Previous and Next'
    )
    /* Greyed by the rule it steps by. On a real VP4 with no setlist the press
       stays live only to say why it cannot step (shared/vp4-safety.mjs
       VP4_NO_STEP): landing() is still the one rule for where it goes. */
    assert.match(nav, /disabled=\{landing\(-1\) === null && !\(noSlotSteps && !order\)\}/, 'Previous no longer goes dead where the list ends')
    assert.match(nav, /disabled=\{landing\(1\) === null && !\(noSlotSteps && !order\)\}/, 'Next no longer goes dead on an empty list, or past the unit’s last preset')
    assert.match(g, /<Setlists\b/, 'the sheet that builds a setlist is not on Play')

    // Three across, in the one row.
    const navCss = css.slice(css.indexOf('.gig-nav {'), css.indexOf('}', css.indexOf('.gig-nav {')))
    assert.match(navCss, /grid-template-columns: 1fr minmax\(\d+px, [\d.]+fr\) 1fr/, 'the nav row is not three across')

    // Both files are read back when either changes: the star is pressed in
    // the picker, over this screen.
    assert.match(g, /addEventListener\(MARKS_CHANGED/, 'a star pressed in the picker never reaches the count on the button')
    assert.match(g, /addEventListener\(SETLISTS_CHANGED/, 'a setlist edited on the sheet never reaches the buttons')

    // Per unit, with names: App hands Play the same key and list the picker gets.
    const play = app.slice(app.indexOf('<Gig'), app.indexOf('/>', app.indexOf('<Gig')))
    assert.match(play, /deviceKey=\{currentDeviceSlug\(\)\}/, 'Play does not know which unit the setlists are for')
    assert.match(play, /slots=\{allSlots\}/, 'the setlist sheet has no preset names to show')
  })

  test('the line under Next on Play names what Next loads, from the preset list, and the button stays its height', async () => {
    /*
     * "'Next: song name' under the Next button. You see what's coming before
     * the count-in, so a wrong running order gets caught in time." The
     * phone's line, by the phone's rule (lib/setlists nextWords), out of the
     * names App already hands Play: the picker's own list.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const g = gig.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')

    // Worked out for where Next lands, the same landing(1) it steps by and is greyed by.
    const lift = (start, stop = '\n') => {
      const from = g.indexOf(start)
      assert.ok(from > 0, `Gig.jsx moved; this test reads ${start}`)
      return g.slice(from, g.indexOf(stop, from))
    }
    assert.match(g, /const nextAt = landing\(1\)\n/)
    const lookup = lift('const slotNames = useMemo(')
    const ahead = lift('const ahead = nextWords(')
    assert.equal(ahead.trim(), 'const ahead = nextWords({ order, current: here, next: nextAt, nameOf: (n) => slotNames.get(n) })', 'the line is worked out from something other than where Next lands')
    /* The list Play is handed (App's allSlots, the picker's), looked up by slot number, and nothing else. */
    assert.equal(lookup.trim(), 'const slotNames = useMemo(() => new Map((slots || []).map((s) => [s.number, s.name])), [slots])', 'the line takes its names from somewhere other than the preset list')
    assert.ok(!/\b(lookUpName|rememberedName|learnName|scanNames|presetName|knowsName|importHostNames|cachedPresetNames|storedName)\(/.test(g), 'Play asks for a name to put under Next')

    // Run it: the name of the slot Next loads, "Starts over" at the end, blank when not known.
    const { nextWords, stepTarget, NEXT_WRAPS } = await import('../src/lib/setlists.js')
    const slots = [{ number: 40, name: 'Opener' }, { number: 7, name: 'Schism' }, { number: 45, name: 'Plexi' }, { number: 46, name: '' }, { number: 47 }]
    const run = (order, current, source, lists) => {
      const nextAt = stepTarget({ source, current, delta: 1, favourites: [], lists })
      return new Function('slots', 'useMemo', 'order', 'preset', 'here', 'nextAt', 'nextWords', `${lookup}\n${ahead}\nreturn ahead`)(slots, (fn) => fn(), order, { number: current }, current, nextAt, nextWords)
    }
    const lists = [{ id: 'sat', name: 'Saturday', presets: [40, 7, 200] }]
    assert.equal(run([40, 7, 200], 40, 'sat', lists).shown, 'Schism')
    assert.equal(run([40, 7, 200], 7, 'sat', lists).shown, '', 'a slot with no name in the list is given one under Next')
    assert.equal(run([40, 7, 200], 200, 'sat', lists).shown, NEXT_WRAPS, 'the end of the setlist does not say the set starts over')
    assert.equal(run([40, 7, 200], 200, 'sat', lists).said, 'Next, starts over, Opener')
    assert.equal(run(null, 44, 'all', []).shown, 'Plexi')
    assert.equal(run(null, 45, 'all', []).shown, '', 'a slot the list calls empty has a name under Next')
    assert.equal(run(null, 46, 'all', []).shown, '', 'a slot the list has not named has a guess under Next')
    assert.equal(run(null, 47, 'all', []).shown, '', 'past the names known, the line guesses')

    // And under Previous: the same list, for where Previous lands (landing(-1)), "To the end" on song 1.
    assert.match(g, /const lastAt = landing\(-1\)\n/)
    const behind = lift('const behind = previousWords(')
    assert.equal(behind.trim(), 'const behind = previousWords({ order, current: here, previous: lastAt, nameOf: (n) => slotNames.get(n) })', 'the line is worked out from something other than where Previous lands')
    const { previousWords, PREVIOUS_WRAPS } = await import('../src/lib/setlists.js')
    const back = (order, current, source, lists) => {
      const lastAt = stepTarget({ source, current, delta: -1, favourites: [], lists })
      return new Function('slots', 'useMemo', 'order', 'preset', 'here', 'lastAt', 'previousWords', `${lookup}\n${behind}\nreturn behind`)(slots, (fn) => fn(), order, { number: current }, current, lastAt, previousWords)
    }
    assert.equal(back([40, 7, 200], 200, 'sat', lists).shown, 'Schism')
    assert.equal(back([40, 7, 200], 7, 'sat', lists).shown, 'Opener')
    assert.equal(back([40, 7, 200], 40, 'sat', lists).shown, PREVIOUS_WRAPS, 'song 1 does not say Previous goes to the end')
    assert.equal(back([40, 7, 200], 40, 'sat', lists).said, 'Previous, to the end')
    assert.equal(back([200, 7, 40], 200, 'sat', [{ id: 'sat', name: 'Saturday', presets: [200, 7, 40] }]).said, 'Previous, to the end, Opener')
    assert.equal(back([40, 46, 200], 200, 'sat', [{ id: 'sat', name: 'Saturday', presets: [40, 46, 200] }]).shown, '', 'a slot the list calls empty has a name under Previous')
    assert.equal(back(null, 46, 'all', []).shown, 'Plexi')
    assert.equal(back(null, 47, 'all', []).shown, '', 'a slot the list calls empty has a name under Previous')
    assert.equal(back(null, 48, 'all', []).shown, '', 'a slot the list has not named has a guess under Previous')
    assert.equal(back(null, 49, 'all', []).shown, '', 'past the names known, the line under Previous guesses')
    assert.equal(back(null, 0, 'all', []).shown, '', 'Previous below slot 0 has a line')

    // The markup: both buttons in the order the nav test holds, Next saying where it goes.
    const nav = g.slice(g.indexOf('className="gig-nav"'), g.indexOf('className="gig-bar"'))
    const previous = nav.slice(nav.indexOf('<button'), nav.indexOf('</button>') + 9)
    const next = nav.slice(nav.lastIndexOf('<button'), nav.lastIndexOf('</button>') + 9)
    assert.match(previous, /‹ Previous/)
    assert.match(next, /Next ›/)
    for (const b of [previous, next]) assert.match(b, /className="gig-nav-step"/, 'a step button has no room kept for the line')
    assert.match(previous, /<span className="gig-nav-ahead" aria-hidden="true"[^>]*>\s*\{behind\.shown\}\s*<\/span>/, 'Previous has no line under it, so it and Next do not sit level')
    assert.match(previous, /aria-label=\{behind\.said\}/, 'a screen reader is not told where Previous goes')
    assert.match(previous, /disabled=\{landing\(-1\) === null && !\(noSlotSteps && !order\)\}/)
    assert.match(previous, /onClick=\{\(\) => step\(-1\)\}/)
    assert.match(next, /<span className="gig-nav-ahead" aria-hidden="true"[^>]*>\s*\{ahead\.shown\}\s*<\/span>/, 'Next has no line under it, or it is drawn only once there are words')
    assert.match(next, /aria-label=\{ahead\.said\}/, 'a screen reader is not told where Next goes')
    /* Greyed by where it lands, except on a real VP4 with no setlist, whose press stays live to say why (the nav test above). */
    assert.match(next, /disabled=\{landing\(1\) === null && !\(noSlotSteps && !order\)\}/)
    assert.match(next, /onClick=\{\(\) => step\(1\)\}/)

    // The height: the line is paid for out of the padding, to the pixel, at both sizes.
    const block = (sel) => {
      const at = css.indexOf(`${sel} {`)
      assert.ok(at !== -1, `${sel} is gone from the stylesheet`)
      return css.slice(at, css.indexOf('}', at))
    }
    const token = (name) => Number(css.match(new RegExp(`--${name}: (\\d+)px;`))[1])
    const base = block('.gig-nav button')
    const step = block('.gig-nav button.gig-nav-step')
    const line = block('.gig-nav-ahead')
    assert.match(base, /padding: var\(--s-4\);/, 'the step buttons’ padding moved; the sum below is about it')
    assert.match(step, /padding: var\(--s-2\) var\(--s-4\);/)
    /* The line counts for nothing when the columns are shared out, then fills its button: a long name cannot widen Next. */
    assert.match(line, /\n\s*width: 0;/, 'a long name widens Next and squeezes the Setlists button')
    assert.match(line, /\n\s*min-width: calc\(100% \+ 2 \* var\(--ahead-reach, 0px\)\);/, 'the line under Next is no wider than nothing, so the name is never shown, or it does not reach into the padding')
    assert.match(line, /\n\s*margin-inline: calc\(-1 \* var\(--ahead-reach, 0px\)\);/, 'the line under Next does not reach into the side padding')
    /* To 4px from each edge, at both sizes: the padding less the reach. */
    assert.match(step, /--ahead-reach: calc\(var\(--s-4\) - var\(--s-1\)\);/, 'the line under Next does not stop 4px from the edge')
    /* And the buttons keep their own smallest width, so they sit where they always did (min-width: 0 moved all three 3px at 320 wide). */
    assert.ok(!/min-width/.test(step), 'the step buttons can shrink past their own words, which moves every button in the row')
    for (const rule of [/display: block;/, /\n\s*height: var\(--s-4\);/, /line-height: var\(--s-4\);/, /white-space: nowrap;/, /overflow: hidden;/, /text-overflow: ellipsis;/]) {
      assert.match(line, rule, `the line under Next: ${rule.source} is missing, so it can wrap or move`)
    }
    assert.equal(2 * (token('s-4') - token('s-2')), token('s-4'), 'the padding given up is not the height of the line, so the button changed height')
    const compact = block('.gig[data-compact] .gig-nav button')
    const compactStep = block('.gig[data-compact] .gig-nav button.gig-nav-step')
    assert.match(compact, /padding: var\(--s-2\);/)
    assert.match(compactStep, /padding: var\(--s-1\) var\(--s-2\);/)
    assert.match(compactStep, /--ahead-reach: calc\(var\(--s-2\) - var\(--s-1\)\);/, 'at the compact size the line under Next does not stop 4px from the edge')
    const floor = Number(compact.match(/min-height: (\d+)px/)[1])
    const labelLine = Math.ceil(token('f-3') * 1.25)
    const before = 2 * token('s-2') + labelLine + 2
    const after = 2 * token('s-1') + labelLine + token('s-4') + 2
    assert.ok(before <= floor && after <= floor, `at the compact size Next was ${Math.max(before, floor)}px and is now ${Math.max(after, floor)}px`)
  })

  
  
  test('the stage screen is the layout he picked, not the one it grew into', async () => {
    /*
     * From a screenshot, with "like this": scenes two across in colour, the
     * effects four across in three letters, tuner and tap in a bar along the
     * bottom, and the size control beside the preset name.
     *
     * Each of those replaces something that had drifted. The tuner had a
     * full-width row in the MIDDLE of the screen — prime thumb space for
     * something you press between songs. Tap tempo had no button at all, while
     * forgefx.js carried tapTempo() with nothing calling it. And the size
     * control sat in the tab row, a different strip of the app from the screen
     * it sizes.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    const bare = (t) => t.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
    const g = bare(gig)
    /* Tap is its own component now — Play's bar and Edit's scene row both draw it. */
    const t = bare(readFileSync(new URL('../src/components/TapTempo.jsx', import.meta.url), 'utf8'))

    // The bar, and both things in it.
    /* The bar's own markup, to its closing tag after Tap: never a fixed window that a longer button pushes Tap out of. */
    const barAt = g.indexOf('className="gig-bar"')
    const bar = g.slice(barAt, g.indexOf('</div>', g.indexOf('<TapTempo', barAt)))
    assert.ok(barAt > 0 && bar.length > 0, 'the tuner and tap bar is gone')
    /* The tuner by its button, not the word: the row's own label says Tuner too. */
    const tunerAt = bar.indexOf('onClick={toggleTuner}')
    assert.ok(tunerAt > 0, 'the tuner left the bar')
    assert.match(bar, /<TapTempo\b/, 'tap tempo left the bar')
    /*
     * In the phone's order, Tuner, Edit, Tap, with Tap on the right where the
     * thumb is ("move the edit button to the center and the tap tempo button
     * to the right", his ask of the phone), each with the phone's own
     * picture beside its word.
     */
    assert.ok(tunerAt < bar.indexOf('className="gig-bar-btn gig-edit"'), 'Edit is before the tuner in the bar')
    assert.ok(bar.indexOf('className="gig-bar-btn gig-edit"') > 0 && bar.indexOf('className="gig-bar-btn gig-edit"') < bar.indexOf('<TapTempo'), 'Tap is not on the right of the bar')
    assert.match(bar, /<Picture src=\{tunerIcon\} className="gig-bar-icon" \/>\s*(?:\{\s*\}\s*)*<span className="gig-bar-word">\{tunerOn \? 'Stop tuner' : 'Tuner'\}<\/span>/, 'the tuner lost the phone’s picture or its words')
    assert.match(bar, /<Picture src=\{editIcon\} className="gig-bar-icon" \/>\s*(?:\{\s*\}\s*)*<span>Edit<\/span>/, 'Edit lost the phone’s picture')
    assert.match(t, /\{where === 'row' \? null : <Picture src=\{tempoIcon\} className="gig-bar-icon" \/>\}\s*(?:\{\s*\}\s*)*<span>Tap<\/span>/, 'Tap on Play lost the phone’s picture, or Edit’s chip grew one')
    for (const [name, file, src] of [['tunerIcon', 'tuner', g], ['editIcon', 'edit', g], ['tempoIcon', 'tempo', t], ['chevronIcon', 'chevron', g], ['chainIcon', 'chain', g]]) {
      assert.match(src, new RegExp(`import ${name} from '\\.\\./\\.\\./mobile/assets/icons/${file}\\.png'`), `${name} is not the phone’s own picture`)
    }
    /* The look, the one line to change between the website's short buttons and the phone app's tall ones (styles.css .gig-bar[data-look='tall']). */
    assert.match(g, /^const BAR_LOOK = 'tall'$/m, 'the bar’s look is not one line to change, or it changed without asking (Justin picked the phone app’s tall buttons, 4 November 2026)')
    assert.match(g, /<div className="gig-bar" data-look=\{BAR_LOOK\} role="group" aria-label=\{barSays\}>/, 'the bar does not take its look from BAR_LOOK')
    /* Named by the buttons drawn: Tuner only where the unit has one, Edit only where it opens. */
    assert.match(g, /const barParts = \[tunerHere \? 'Tuner' : null, onChain \? 'Edit' : null, 'Tap'\]\.filter\(Boolean\)/, 'the row is called Tuner, Edit and Tap whatever is in it')
    assert.match(g, /\{tunerHere \? \(\s*<button className=\{`gig-bar-btn \$\{tunerOn \? 'on' : ''\}`\} onClick=\{toggleTuner\}>/, 'the tuner is drawn on another condition than the one the row is named by')
    assert.ok(!/className="gig-modes"/.test(g), 'the tuner is back in a row of its own mid-screen')
    /*
     * The button sends a NUMBER, not a tap. Forwarding the presses let the
     * network decide the rhythm — see shared/tempo.mjs — so what goes over
     * is the tempo this end worked out.
     */
    assert.match(t, /sender\.current\.push\(guess\)/, 'nothing taps, so the button does nothing')
    assert.ok(!/tapBeat\(\)/.test(t) && !/tapBeat\(\)/.test(g), 'the taps are being forwarded again, so the wifi decides the tempo')

    /*
     * And the tempo is ON the button that sets it.
     *
     * A tap button with no readout is a control you have to trust: you tap
     * four times and find out whether it took by listening to the delay.
     *
     * The read-back is separate from the tap on purpose — deviceState.tapBeat
     * records why the two must not be folded together, and the same reasoning
     * runs the other way: a read taken mid-burst returns the tempo of the taps
     * BEFORE this one, so it waits for the burst to end. If that timer ever
     * collapses into the tap itself, the number on the button starts lying.
     */
    assert.match(t, /className="gig-tap-bpm mono"/, 'the tap button lost its tempo readout')
    /* The HANDLER only. Sliced to `const step` it ran on past the unmount
       cleanup, which clears the same timer — so deleting the debounce from the
       handler still found a clearTimeout and the test passed. It does not now. */
    const tapFn = t.slice(t.indexOf('const tap = async'), t.indexOf('useEffect(() => () => clearTimeout'))
    assert.ok(tapFn.length > 0, 'the tap handler is not where this test reads it')
    assert.match(tapFn, /clearTimeout\(reread\.current\)/, 'a second tap no longer cancels the pending read')
    assert.match(tapFn, /refreshTempo\(\)/, 'the tempo is never re-read, so the number goes stale')
    assert.ok(
      tapFn.indexOf('await tapBeat()') < tapFn.indexOf('setTimeout'),
      'the read is scheduled before the tap is sent'
    )

    /*
     * AND THE NUMBER MOVES ON THE TAP, not on the read that follows it.
     *
     * "It should change the tempo based on the tap and change the number
     * immediately and then read the device … right now it takes a few seconds
     * after doing the tap, so you can't even tell the tempo you're tapping
     * at." The readout used to come only from the unit, and the unit cannot be
     * asked until the burst ends — which is the paragraph above — so the
     * figure lagged the last press by nearly a second. Tapping is how you find
     * a tempo; one you cannot see while tapping is one you cannot aim.
     *
     * Both halves are held: the arithmetic happens before anything crosses
     * the network, and it is cleared when the unit answers so the two never
     * disagree on screen.
     *
     * The arithmetic is also now the ONLY thing that decides the tempo. What
     * goes over is the number it produced, so "read the device" can only ever
     * hand back what was sent.
     */
    assert.match(tapFn, /tappedBpm\(/, 'the taps are no longer turned into a tempo on this end')
    assert.ok(
      tapFn.indexOf('setTapped(guess)') < tapFn.indexOf('sender.current.push(guess)'),
      'the number waits for the request, so it still lags the tap'
    )
    assert.ok(
      !/await (setTempo|tapBeat|selectPreset)\(/.test(tapFn),
      'a tap waits on the network before it returns, which makes the next tap late and the rhythm wrong'
    )
    assert.match(tapFn, /setTapped\(null\)/, 'our own figure is never cleared, so the unit can never correct it')

    /*
     * The size control lives in Setup now, and Play carries none of it.
     *
     * "Let's move the sizing to the Settings menu so this one just shows
     * the preset." It had moved once already — from the tab row to beside
     * the preset name — and the preset name is the one row on Play that
     * was already fighting for width.
     */
    const preset = g.slice(g.indexOf('className="gig-preset"'), g.indexOf('className="gig-signal"'))
    assert.ok(!/gig-size|onSize/.test(g), 'the size control is back on the Play screen')
    const setup = sheet('Settings')
    /* "Stage tiles" now, the same words the phone uses for the same control,
       and it is not behind a fold — see the Settings list test for why. */
    assert.match(setup, />Stage tiles</, 'Settings has no Stage tiles section')
    assert.match(setup, /className="size-steps"/, 'the size steps are not in Settings')
    assert.match(setup, /aria-label="Smaller buttons"[\s\S]*?aria-label="Bigger buttons"/, 'Settings has lost a size step')
    assert.ok(!/onSize=/.test(bare(app)), 'App still hands Play a size control')

    /*
     * And the preset is a tile with its name, under the phone's line: "PRESET
     * 000 A01 OF 104". "Add the preset number to it as well as the name",
     * then "put the number inline with the name": the number is in the line
     * directly over the name now, as on the phone, and said once. Worked out
     * from where Play stands (`here`), so a press of Next moves it at once.
     * Under the name "Tap for all presets", and the phone's arrow.
     */
    assert.match(preset, /<p className="gig-preset-line">\s*\{presetLine\(Number\.isInteger\(here\) \? slotLabel\(here, capabilities\?\.presets\?\.addressing\) : null, slotCount\(capabilities\)\)\}\s*<\/p>/, 'the preset tile has no slot number over it, in the phone’s words')
    assert.ok(preset.indexOf('gig-preset-line') < preset.indexOf('className="gig-name"'), 'the PRESET line is not over the button')
    const tile = preset.slice(preset.indexOf('className="gig-name"'), preset.indexOf('</button>'))
    assert.match(tile, /className="gig-name-word">\{nameShown\}/, 'the preset tile has no name')
    assert.match(tile, /className="gig-name-sub">\{ALL_PRESETS\}/, 'the preset tile does not say it opens every preset')
    assert.match(tile, /<Picture src=\{chevronIcon\} className="gig-name-chevron" \/>/, 'the preset tile has no arrow')
    assert.ok(tile.indexOf('gig-name-word') < tile.indexOf('gig-name-sub') && tile.indexOf('gig-name-sub') < tile.indexOf('gig-name-chevron'), 'the name, the line under it and the arrow are out of the phone’s order')
    assert.match(tile, /aria-label=\{`Preset \$\{Number\.isInteger\(here\) \? here : '--'\} — \$\{nameShown\} — choose another preset`\}/, 'a screen reader is told another preset than the one on screen')
    assert.ok(!/gig-name-num|gig-name-caret/.test(gig), 'the slot number is said twice, beside the name and over it')
    {
      const w = await import('../shared/play-words.mjs')
      const { slotLabel } = await import('../src/lib/slots.js')
      assert.equal(w.presetLine(slotLabel(0, 'bankLetter'), 104), 'PRESET 000 A01 OF 104', 'a real AM4’s line is not the phone’s')
      assert.equal(w.presetLine(slotLabel(511), 512), 'PRESET 511 OF 512')
      assert.equal(w.presetLine(null, 104), 'PRESET — OF 104', 'no slot known is a guess')
      assert.equal(w.presetLine('000', null), 'PRESET 000', 'a unit that never said its count is given one')
      assert.equal(w.ALL_PRESETS, 'Tap for all presets')
    }
    /*
     * And the name, as the phone puts it up on the tap (rig.loadPreset): the
     * preset's own, or for one on its way the preset list's name for that
     * slot, and "…" only where the list does not know it. Run here.
     */
    {
      const gb = gig.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
      const line = (start) => gb.slice(gb.indexOf(start), gb.indexOf('\n', gb.indexOf(start)))
      assert.equal(line('const naming = '), 'const naming = Number.isInteger(here) && here !== preset?.number', 'a preset on its way is told apart from the one on screen by something else')
      const named = new Function('here', 'preset', 'slotNames', 'presetLabel', `${line('const naming = ')}\n${line('const goingName = ')}\n${line('const nameShown = ')}\nreturn nameShown`)
      const { presetLabel } = await import('../src/lib/presetName.js')
      const list = new Map([[12, 'Schism'], [13, '']])
      assert.equal(named(11, { number: 11, name: 'Lead' }, list, presetLabel), 'Lead', 'nothing in the air, and the name is not the preset’s')
      assert.equal(named(12, { number: 11, name: 'Lead' }, list, presetLabel), 'Schism', 'a preset on its way is not named from the preset list')
      assert.equal(named(14, { number: 11, name: 'Lead' }, list, presetLabel), '…', 'a preset on its way that the list does not know is given a guess')
      assert.equal(named(13, { number: 11, name: 'Lead' }, list, presetLabel), presetLabel({ number: 13, name: '' }), 'a slot the list calls empty is not said as the list says it')
      assert.equal(named(undefined, null, list, presetLabel), presetLabel(null), 'no preset at all is said as something other than before')
    }
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const tileCss = css.match(/button\.gig-name \{([^}]*)\}/)?.[1] || ''
    /*
     * And it is the touch floor, not a scene tile's height.
     *
     * "Make the preset button a little smaller, so that an extra row of
     * effects can fit on the screen — right now they're being cut off." It was
     * sized to a scene because it used to be shaped like one, a number stacked
     * over a name; the number moved onto the name's line and the second line
     * went with it, leaving one line of text in a 62px box. 44px is what every
     * pressable thing gets, and the eighteen pixels went to the effects.
     */
    assert.match(tileCss, /min-height: 44px/, 'the preset tile is back to a scene tile\'s height')
    /*
     * The rest of the stack gave up a step each for the same reason. Held as
     * tokens rather than numbers: a literal here is how 10px, 12px and 18px
     * ended up in three rules that were meant to be the same gap.
     */
    const rule = (sel) => css.match(new RegExp(sel.replace('.', '\\.') + ' \\{([^}]*)\\}'))?.[1] || ''
    assert.match(rule('.gig-signal'), /margin-top: var\(--s-2\)/, 'the meter has its old 10px back')
    assert.match(rule('.gig-scenes'), /margin-top: var\(--s-2\)/, 'the scenes have their old 12px back')
    /* The pedals 8 under CHAIN, as the scenes are under SCENES (the phone's space.sm); the step between the two grids is above the heading now, 16 and 12 at the compact size, the phone's. */
    assert.match(rule('.gig-blocks'), /margin-top: var\(--s-2\)/, 'the effects have their old 18px back, or CHAIN sits nearer the scenes than its own pedals')
    assert.match(css, /\n\.gig-head\[data-for='chain'\] \{\s*margin-top: var\(--s-4\);/, 'the step between the scenes and the pedals is not above CHAIN')
    assert.match(css, /\.gig\[data-compact\] \.gig-head,\s*\.gig\[data-compact\] \.gig-head\[data-for='chain'\] \{\s*margin-top: var\(--s-3\);/, 'the headings at the compact size are not 12 under what is above them')
    assert.match(css, /\.gig\[data-compact\] \.gig-blocks \{\s*margin-top: var\(--s-2\);/, 'at the compact size CHAIN sits nearer the scenes than its own pedals')
    assert.match(rule('.gig-foot'), /margin-top: var\(--s-2\)/, 'the foot has its old gap back')
    /* The arrow beside the pair, as on the phone: the button's row is the name with its line, then the arrow. */
    assert.match(tileCss, /flex-direction: row/, 'the arrow is stacked under the name')
    assert.match(tileCss, /padding: var\(--s-1\) var\(--s-4\)/, 'the two lines in the tile take a step more of padding than they need')
    const lineCss = css.match(/\.gig-preset-line \{([^}]*)\}/)?.[1] || ''
    const subCss = css.match(/\.gig-name-sub \{([^}]*)\}/)?.[1] || ''
    const nameCss = css.match(/\.gig-name-word \{([^}]*)\}/)?.[1] || ''
    const sceneCss = css.match(/button\.gig-scene\.named \.gig-scene-name \{([^}]*)\}/)?.[1] || ''
    /* A scene's name grows with its tile since 25 October 2026 ("the text is bigger on screens that allow it"); its floor is the size it had, and that is what the preset name is held one step above. */
    const size = (r) => r.match(/font-size: (?:var\(--name-size, )?(var\(--f-\d\))/)?.[1]
    assert.ok(size(sceneCss), 'a named scene no longer sets its size')
    /* "Make the preset name a little bit bigger": one step above a scene's
       name. The line over it and the line under it are the phone's micro. */
    const step = (v) => Number(v?.match(/--f-(\d)/)?.[1])
    assert.equal(step(size(nameCss)), step(size(sceneCss)) + 1, 'the preset name is not one step above a scene name')
    assert.equal(size(lineCss), 'var(--f-1)', 'the PRESET line is not the phone’s small line')
    assert.equal(size(subCss), 'var(--f-1)', 'the line under the name is not the phone’s small line')
    assert.match(lineCss, /color: var\(--silk-faint\)/, 'the PRESET line is not the phone’s faint')
    assert.match(subCss, /color: var\(--silk-dim\)/, 'the line under the name is not the phone’s dim')
    assert.match(css, /button\.gig-name:disabled \.gig-name-sub,\nbutton\.gig-name:disabled \.gig-name-chevron \{\n  display: none;/, 'a preset tile that cannot open still says it opens every preset')
    assert.ok(!/clamp\(30px, 9vw, 52px\)/.test(css), 'the preset name is a headline again')

    /*
     * And no tab row when there is one screen.
     *
     * A phone reaches Play and nothing else — Ask and Edit are bench work and
     * were taken off it on purpose. What was left was a row containing the word
     * "Play", underlined, which cannot be pressed to any effect and cannot be
     * left: "an entire row with no buttons that can even be changed". It earned
     * its keep while it also held the size control; that moved to the preset
     * row, and this had nothing.
     */
    const a = bare(app)
    assert.match(
      a,
      /const tabsWorthShowing = status === 'live' && views\.length > 1/,
      'the tab row is drawn whenever the app is live, so a phone gets a row holding one unpressable word'
    )
    assert.match(a, /\{tabsWorthShowing \? \(\s*<nav className="views"/, 'the tab row no longer reads that condition')

    // A scene carries its own colour; an effect carries both its names.
    assert.match(g, /--scene-fill/, 'scenes are back to eight identical panels')
    assert.match(g, /shortBlock\(block\)/, 'the effect tiles lost their three-letter name')
    assert.match(g, /gig-block-full/, 'the full effect name is gone, so nothing reads it aloud')
  })

  test('the range jumps carry you there without loading anything', () => {
    /*
     * 512 rows is about forty screens, and opening at the one you are on does
     * nothing for going somewhere else — which on a unit this size is most of
     * what the list is for.
     *
     * The property worth guarding is not that they exist. It is that they
     * SCROLL: tapping 300 mid-set must not change what is coming out of the
     * amp. Loading stays where it was, on the row you choose deliberately.
     */
    const con = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    const from = con.indexOf('export function PresetList')
    const next = con.indexOf('\nexport ', from + 1)
    // Comments out, for the reason the test above this one records.
    const list = con
      .slice(from, next === -1 ? undefined : next)
      .replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')

    const jump = list.slice(list.indexOf('const jumpTo'), list.indexOf('useEffect'))
    assert.ok(jump.length > 0, 'the range jumps are gone')
    assert.ok(
      !/onSelect/.test(jump),
      'a range jump loads a preset — tapping 300 must not change the sound mid-set'
    )
    assert.match(jump, /scrollTop/, 'the range jump no longer scrolls')

    // Offered against the unit's own size, so a smaller Fractal is not given
    // buttons for slots it does not have — and an AM4's 104 presets get
    // twenties rather than one lonely hundred. The step lives in presetJumps.
    assert.match(
      list,
      /const jumps = jumpsFor\(total, unit\)/,
      'the jumps are a fixed list rather than what this unit actually holds, or not asked with the unit'
    )
    // The unit is the slug, never the stage key (which is 'fm3:demo' in the
    // demo): handed in at both places the list is drawn.
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    const lists = app.split('<PresetList').slice(1).map((s) => s.slice(0, s.indexOf('/>')))
    assert.equal(lists.length, 2, 'the browser draws its preset list somewhere new')
    for (const one of lists) assert.match(one, /\bunit=\{slugOfUnit\(device\)\}/, 'a preset list is not told its unit, so it jumps by the round numbers')
    // And the Save sheet's own "Or pick a slot" list, handed the unit by App.
    const sheet = readFileSync(new URL('../src/components/SaveSheet.jsx', import.meta.url), 'utf8')
    const sheetLists = sheet.split('<PresetList').slice(1).map((s) => s.slice(0, s.indexOf('/>')))
    assert.equal(sheetLists.length, 1, 'the Save sheet draws its preset list somewhere new')
    assert.match(sheetLists[0], /\bunit=\{unit\}/, 'the Save sheet’s slot list jumps by the round numbers')
    const saveSheet = app.slice(app.indexOf('<SaveSheet'), app.indexOf('/>', app.indexOf('<SaveSheet')))
    assert.match(saveSheet, /\bunit=\{slugOfUnit\(device\)\}/, 'the Save sheet is not told its unit')
    // No other file draws a preset list without being looked at here.
    const drawers = readdirSync(new URL('../src/components/', import.meta.url)).filter((f) => /\.jsx?$/.test(f) && readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8').includes('<PresetList'))
    assert.deepEqual(drawers.sort(), ['SaveSheet.jsx'], 'a new component draws a preset list without its unit being checked')

    // They sit in the heading beside the word Presets, which is where he asked
    // for them and a row closer to the thumb than under the filter box.
    const head = list.slice(list.indexOf('panel-head'), list.indexOf('preset-filter'))
    assert.match(head, /preset-jumps/, 'the jumps left the heading')

    // And the row knows its own number, so a jump never parses a label to
    // work out where it is going.
    assert.match(list, /data-slot=\{slot\.number\}/, 'rows no longer carry their slot number')
  })

  test('a chain read on the Play screen does not take the first no', () => {
    /*
     * "Now I'm switching seems I keep getting this error message. Couldn't
     * read the chain from the phone, so there's nothing to switch here yet.
     * Hitting the try again button always fixes it, but it really shouldn't
     * happen."
     *
     * The read runs straight after a preset change, which is exactly when the
     * unit is still loading that preset and its port is busy. One empty answer
     * became an error and a button whose only job was to ask again. The
     * presence check has been hardened against this for months; this read had
     * never been.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const g = gig.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
    /* From the read's own position: there are useEffects above it, and
       indexOf from zero would have sliced backwards to nothing. */
    const at = g.indexOf('const refreshBlocks = async')
    assert.ok(at > 0, 'the chain read is gone from the Play screen')
    const fn = g.slice(at, g.indexOf('useEffect(() => {', at))
    assert.match(fn, /confirmedChain\(/, 'one empty chain read is a verdict again — the Try again bug is back')
    assert.ok(
      !/setChain\(\(await reReadChain\(\)\)/.test(fn),
      'the chain read still decides on a single ask'
    )
    /* And the phone gets the longer allowance, for the same reason the
       presence check does: the read travels a relay to a busy Mac. */
    assert.match(fn, /remote: remoteActive\(\)/, 'the phone reads the chain on the computer\u2019s shorter allowance')
  })

  

  test('an account is the only way to join a phone to a computer', () => {
    /*
     * "I want the QR code gone and the scanner gone. It has never worked
     * once. Every time I've ever tried it, you tell me something different…
     * to use this app and connect it to your computer, you have to sign up.
     * That's the way we're doing it."
     *
     * This test used to hold the opposite. There were two routes: a pairing
     * code — made at the computer, shown as a QR code, scanned or typed at
     * the phone, needing no account — and signing in, offered third for what
     * it bought. The code route is gone entirely: the code, the QR code, the
     * camera, and every box for typing one.
     *
     * WHAT STILL NEEDS NO ACCOUNT, because it would be easy to over-correct:
     * the demo, and a phone on the same wifi reaching the computer directly.
     * Only joining a phone to a computer from anywhere needs one.
     */
    const gone = [
      ['../src/components/PhoneQr.jsx', 'the computer’s QR code component'],
      ['../mobile/src/components/ScanCode.js', 'the phone’s camera scanner']
    ]
    for (const [rel, what] of gone) {
      assert.ok(!existsSync(new URL(rel, import.meta.url)), `${what} is back`)
    }

    /* No code anywhere: not made, not read, not typed. */
    const link = readFileSync(new URL('../src/lib/link.js', import.meta.url), 'utf8')
    for (const [pattern, what] of [
      [/export async function pairMac\(/, 'the computer can make a pairing code again'],
      [/export async function pairPhone\(/, 'the phone can be paired with a code again'],
      [/pairCodeFromUrl\(/, 'a #pair= link is read out of the address again'],
      [/makePairCode/, 'a pairing code can be minted again']
    ]) {
      assert.ok(!pattern.test(link), what)
    }
    /* Except the one that tells an ALREADY paired account apart, because
       those sessions are still perfectly good and still signed in. */
    assert.match(link, /import \{ isPairAccount \}/, 'a computer paired the old way now reads as signed out')

    const connect = readFileSync(new URL('../src/components/ConnectScreen.jsx', import.meta.url), 'utf8')
    assert.ok(!/connect-code-row/.test(connect), 'the phone has a code box again')
    assert.ok(!/one-time-code/.test(connect), 'the phone still offers a code to the keyboard')
    assert.match(connect, /onClick=\{onSwitchAccount\}[\s\S]{0,120}Sign in/, 'the phone’s way in is not signing in')
    /*
     * AND THE SAME-WIFI ROUTE NO LONGER ADVERTISES ITSELF AS NEEDING NO
     * ACCOUNT. It used to, and this test used to require it. He sent the
     * screen back: "it says no account no code need to remove that
     * terminology". It is a shortcut to the page the computer already serves,
     * not a second way to pair, and the heading says that now.
     */
    /*
     * COMMENTS QUOTE THE SENTENCE THEY REPLACED, which is the trap this file
     * falls into about once a quarter: the note above the new heading says
     * what the old one was, so a raw search for the old wording finds it and
     * the test fails on its own explanation. Only what the screen draws is
     * read.
     */
    const drawn = (text) => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ')
    assert.ok(!/no account, no code/.test(drawn(connect)), 'the same-wifi route advertises needing no account again')

    const panel = readFileSync(new URL('../src/components/PhoneRemote.jsx', import.meta.url), 'utf8')
    assert.ok(!/PairCard|AccountCard|PhoneQr/.test(panel), 'the computer draws a QR code again')
    assert.match(panel, /onAction\('mac-setup'\)[\s\S]{0,140}Sign in to set up the phone remote/, 'the computer’s one button is not signing in')
    assert.ok(!/onAction\('mac-pair'\)/.test(panel), 'the computer can pair without an account again')

    assert.ok(!/kind === 'mac-pair'/.test(src), 'the computer’s pair action is back')
    assert.ok(!/pairFromCode|await pairPhone\(/.test(src), 'a typed code is wired up again')

    /*
     * AN ACCOUNT CAN BE MADE WHERE THE UNLOCK CAN BE BOUGHT.
     *
     * It was the phone only, after the unlock: "do not allow an account to be
     * created on any of the desktop or the web app version, only sign-ins."
     * Then the browser and the computer app started selling the unlock, and a
     * purchase has to belong to an account: "That was old info before we
     * decided to do purchases on the web, so yes, somebody should be able to
     * create an account on the web and desktops, and make purchases as well."
     *
     * The form offers it only to a caller that hands it `onCreate`, and every
     * sign-in hands it now. It was on the unlock's sign-in only, and the
     * website's first screen had no way to make one: "Where is the sign-up
     * button?" So the connect screen has a Create Account of its own, beside
     * Sign in, and it opens the form already on making one.
     */
    const webForm = readFileSync(new URL('../src/components/SignIn.jsx', import.meta.url), 'utf8')
    assert.ok(!/remoteSignUp/.test(webForm), 'the form makes accounts itself rather than through its caller')
    assert.match(webForm, /mode === 'in' && onCreate \? \(/, 'the browser offers to make an account to a caller with nothing to sell')
    assert.match(webForm, /Forgot password\?/, 'the browser lost the reset it still needs')
    const sheet = readFileSync(new URL('../src/components/SignInSheet.jsx', import.meta.url), 'utf8')
    assert.equal((sheet.match(/onCreate=\{onCreate\}/g) || []).length, 2, 'one of the sign-ins cannot make an account')
    const connectScreen = readFileSync(new URL('../src/components/ConnectScreen.jsx', import.meta.url), 'utf8')
    assert.match(connectScreen, /onClick=\{onCreateAccount\}[^>]*>\s*Create Account\s*</, 'the website’s first screen has no sign-up button')
    assert.match(src, /onCreateAccount=\{\(\) => \{\s*setSignInStart\('up'\)/, 'Create Account opens the form on signing in instead')
    assert.match(webForm, /useState\(onCreate && startIn === 'up' \? 'up' : 'in'\)/, 'the form ignores which button opened it')
    /*
     * A first-timer's way in is the big one. "When it says create account,
     * it's in a very tiny font underneath where it says sign in. Most people
     * coming here for the first time are going to be creating an account."
     * And making one is answered on a screen of its own: "it didn't give me
     * any confirmation that I need to check my email or that account was
     * created."
     */
    assert.match(connectScreen, /<button className="primary" onClick=\{onCreateAccount\}/, 'Create Account is not the big button on the first screen')
    assert.match(webForm, /className="chip signin-wide" onClick=\{\(\) => setMode\('up'\)\}/, 'the form’s Create Account is link-sized again')
    assert.match(webForm, /if \(needsConfirmation\) \{\s*setUnconfirmed\(address\)\s*setMode\('sent'\)/, 'a new account is told to check its email in a line under the buttons again, or its screen forgets which address the code is for')
    assert.match(webForm, /if \(mode === 'sent'\) \{[\s\S]{0,400}Account made\.[\s\S]{0,200}Type the code from the email we just sent in the box below\./, 'the check-your-email screen lost the phone’s words')
    assert.match(sheet, /title=\{making \? 'Create Account' : 'Sign in'\}/, 'the sheet says Sign in over a form making an account')
    /* Create Account pressed by somebody who already has one signs them in —
       never "Account made, check your email" for an email that will not come. */
    const remoteLib = readFileSync(new URL('../src/lib/remote.js', import.meta.url), 'utf8')
    const linkLib = readFileSync(new URL('../src/lib/link.js', import.meta.url), 'utf8')
    assert.match(remoteLib, /const existing = Array\.isArray\(data\?\.user\?\.identities\) && data\.user\.identities\.length === 0/, 'an address that already has an account reads as a new one')
    assert.match(linkLib, /if \(existing\) \{\s*try \{\s*await signInAccount\(\{ email, password \}\)/, 'Create Account with an existing account’s details does not sign them in')
    assert.match(src, /onCreate=\{async \(details\) => \{\s*const out = await createAccount\(details\)/, 'the browser cannot make an account on the way to the unlock')
    /* And the phone, now that anybody can press its Create account: a tester
       told twice to "make an account" is the likeliest person to have one. */
    const phoneRelay = readFileSync(new URL('../mobile/src/lib/relay.js', import.meta.url), 'utf8')
    assert.match(phoneRelay, /if \(Array\.isArray\(data\?\.user\?\.identities\) && data\.user\.identities\.length === 0\) \{\s*try \{\s*return \{ needsConfirmation: false, userId: await signIn\(\{ email, password \}\) \}/, 'Create account on the phone, with an existing account’s details, says to check an email that never comes')
    assert.match(phoneRelay, /That email already has an account\. Sign in with it, or reset the password\./, 'the phone and the browser say different things about a taken address')

    const native = readFileSync(new URL('../mobile/src/screens/SignIn.js', import.meta.url), 'utf8')
    assert.ok(!/useState\('code'\)/.test(native), 'the phone leads with a code box again')
    assert.ok(!/pairCredentials/.test(native), 'the phone signs in with a code again')
    /*
     * His mockup shows Create account to everybody, and it now makes one for
     * everybody: "I still wanna recruit some testers sometimes and give them
     * access, and I don't wanna make it difficult for them." The unlock still
     * guards the app itself, at the purchase page an unpaid account signs in to.
     */
    assert.ok(!/canMakeAccount/.test(native), 'the phone hides Create account until the unlock again')
    assert.match(native, /onPress=\{\(\) =>\s*switchTo\(mode === 'up' \? 'in' : 'up'\)\s*\}/, 'Create account does something other than open the form')
    /*
     * It opens on the side it is told to, once, and is its own after that:
     * Create account straight after somebody bought with nobody signed in
     * (App.js, boughtAlone) — "the user should be required to either sign in
     * if they already have a sign in or sign up right after they unlock it" —
     * and Sign in otherwise. Nothing moves it later.
     */
    /* 'trial', since 7 November 2026, is Create account too: the free trial tapped with nobody signed in (App.js toTrialAccount). */
    assert.match(native, /const \[mode, setMode\] = useState\(start === 'up' \|\| start === 'trial' \? 'up' : 'in'\)/, 'the form is held on something other than its own choice again')
    assert.ok(!/useEffect/.test(native), 'the form watches something and can change sides by itself again')
    /* Nothing on this screen can unlock, so it has no business watching the
       purchase: the last time it did, a restore landing late told somebody
       with an account to go and make one. */
    assert.ok(!/usePurchase|mayDrive/.test(native), 'the sign-in form reads the purchase again')
  })

  test('nothing promises that joining a phone needs no account', () => {
    /*
     * "Go through all code, change anything that says no account needed. You
     * can use the demo for free without an account. You can use the computer
     * app for free without an account, but to connect your phone, you must
     * create an account, even if the app is unlocked."
     *
     * So the claim is not banned outright — it is still true of two things,
     * and saying so is the reason anybody tries them. What it may no longer
     * be attached to is PAIRING.
     */
    const shown = (text) =>
      text
        /* Comments quote the sentences they replaced — the fifth time that
           trap has come up — so only the strings and the JSX text are read. */
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/^\s*\/\/.*$/gm, ' ')

    const files = [
      'src/components/ConnectScreen.jsx',
      'src/components/PhoneRemote.jsx',
      'src/components/PhoneApp.jsx',
      'src/components/SignIn.jsx',
      'src/components/SignInSheet.jsx',
      'shared/onboarding.mjs',
      'shared/ways-in.mjs',
      'mobile/src/screens/SignIn.js',
      'mobile/src/screens/Onboarding.js'
    ]

    /* And the screen that used to make the promise does not make it anywhere,
       in any wording: not in the heading, not in the paragraph under it. */
    const wifi = shown(readFileSync(new URL('../src/components/ConnectScreen.jsx', import.meta.url), 'utf8'))
    assert.ok(!/no account|without an account|needs no account/i.test(wifi),
      'the connect screen advertises a way in that needs no account again')

    /* And nowhere is it made about pairing. Every sentence carrying the claim
       has to be about the demo or about the same-wifi route. */
    const allowed = /demo|same wifi|on this phone|stays on this phone|no account details/i
    const offenders = []
    for (const rel of files) {
      const text = shown(readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8'))
      for (const m of text.matchAll(/[^.!?\n]*\b(no account|No account|without an account|needs no account)\b[^.!?\n]*/g)) {
        const sentence = m[0].replace(/\s+/g, ' ').trim()
        if (!allowed.test(sentence)) offenders.push(`${rel}: ${sentence}`)
      }
    }
    assert.deepEqual(offenders, [], `pairing is still advertised as needing no account:\n${offenders.join('\n')}`)
  })

  test('the save button is under your thumb, not above five hundred rows', () => {
    /*
     * "Clicking on a preset does absolutely nothing and nothing saves." It
     * did something — it chose the slot — but the button that saves was at the
     * top of the sheet, and picking a slot means scrolling into a list of 512,
     * so by the time a row was tapped the button was two screens up. The
     * sheet's footer does not scroll; that is where the button lives now.
     */
    const sheet = readFileSync(new URL('../src/components/SaveSheet.jsx', import.meta.url), 'utf8')
    const body = sheet.slice(sheet.indexOf('export default function SaveSheet'))
    assert.ok(!/save-confirm/.test(body), 'the save button is back in the scrolling body of the sheet')
    assert.match(sheet, /export function SaveFooter/, 'there is no footer to hold the save button')
    const foot = sheet.slice(sheet.indexOf('export function SaveFooter'), sheet.indexOf('export default function SaveSheet'))
    assert.match(foot, /className="primary save-confirm"/, 'the footer has no save button')
    assert.match(foot, /Replaces <strong>/, 'the footer does not say what the picked slot holds')
    assert.match(src, /title="Save"[\s\S]*?footer=\{\s*<SaveFooter/, 'the Save sheet is not given the footer')
    assert.match(src, /<SaveFooter[\s\S]*?slots=\{allSlots\}/, 'the footer cannot name what the slot holds')
  })

  
  test('the version check compares against the commit the pull request was based on', () => {
    /*
     * "I keep getting a failed notification from GitHub every time you push."
     * The job fetched the base branch as it stood when the job RAN. Pull
     * requests here merge within seconds of the push, so the base already had
     * the new version and the job called the change "still the same". The
     * base SHA is fixed at the push and cannot be overtaken.
     */
    const web = readFileSync(new URL('../.github/workflows/web.yml', import.meta.url), 'utf8')
    const job = web.slice(web.indexOf('  version:'))
    assert.match(job, /BASE_SHA: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/, 'the job has no fixed point to compare against')
    assert.match(job, /git fetch --no-tags --depth=1 origin "\$BASE_SHA"/, 'the job still fetches the moving base branch')
    assert.match(job, /git show "\$BASE_SHA":package\.json/, 'the comparison still reads the base branch tip')
    assert.ok(!/git show FETCH_HEAD:package\.json/.test(job), 'the comparison against the moving tip is back')
  })

  test('the volume is behind the speaker in the bar, and moves the Output level the way the port can take', () => {
    /*
     * "Can we set that to be a slide-up menu? Put a sound button that looks
     * like a speaker in the header, and when it's tapped you can slide the
     * volume left or right or do the plus minus thing that's already set up,
     * but it's not there on the main screen."
     *
     * It was a permanent row across the top of Play — a strip of the one
     * screen whose currency is scene buttons you can hit without looking, held
     * open all night for a control wanted twice. So: a speaker in the bar, the
     * same control on a sheet behind it, and nothing on the stage screen.
     *
     * The other half is unchanged and still holds: Volume writes through the
     * coalescing writer rather than straight to setParam on every pixel — the
     * port takes one request at a time, and a drag that queued sixty writes a
     * second would land long after the thumb stopped and block the next scene
     * behind it.
     */
    const bare = (x) => x.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
    const gig = bare(readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8'))
    assert.ok(!/<Volume /.test(gig), 'the volume row is back across the top of the stage screen')
    assert.ok(!/import Volume/.test(gig), 'Play still pulls in the slider it no longer draws')

    const bareApp = bare(src)
    assert.match(bareApp, /import Volume from '\.\/components\/Volume'/, 'nothing renders the slider any more')
    assert.match(
      bareApp,
      /<Volume eid=\{outputEid\} preset=\{preset\} onError=\{setError\} \/>/,
      'the slider is not bound to the Output block'
    )
    assert.match(bareApp, /open=\{sheet === 'volume'\}/, 'the volume has no sheet to open into')
    assert.match(
      bareApp,
      /onOpenVolume=\{status === 'live' && outputEid !== null \? \(\) => setSheet\('volume'\) : null\}/,
      'the speaker is offered on a preset with no output level to move'
    )
    const barSrc = bare(readFileSync(new URL('../src/components/TopBar.jsx', import.meta.url), 'utf8'))
    assert.match(barSrc, /className="topbar-volume"/, 'there is no speaker in the bar')
    assert.match(barSrc, /aria-label="Volume"/, 'the speaker says nothing to a screen reader')
    assert.match(barSrc, /<svg viewBox="0 0 24 24"/, 'the speaker is not drawn')
    const barCss = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(barCss, /button\.topbar-volume \{[^}]*min-height: 44px/, 'the speaker is under the touch floor')

    const nav = gig.indexOf('className="gig-nav"')
    /* "Move Previous / Next directly above the bottom tap bar." The nav sits
       in the sticky foot with the bar, after the block grid — never back
       between the preset tile and the scenes. */
    const foot = gig.indexOf('className="gig-foot"')
    const barAt = gig.indexOf('className="gig-bar"')
    const grid = gig.indexOf('className="gig-blocks"')
    assert.ok(foot !== -1 && grid < foot && foot < nav && nav < barAt, 'Previous / Next is not directly above the bar in the sticky foot')
    const footCss = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(footCss, /\.gig-foot \{[^}]*position: sticky;\s*bottom: 0/, 'the foot no longer sticks to the bottom')
    assert.ok(!/\.gig-bar \{[^}]*position: sticky/.test(footCss), 'the bar sticks on its own, leaving Previous / Next to scroll away')

    const vol = bare(readFileSync(new URL('../src/components/Volume.jsx', import.meta.url), 'utf8'))
    assert.match(vol, /latestWriter\(\(v\) => setParam\(eid, param\.id, v, param\)\)/, 'the slider writes without coalescing')
    assert.ok(!/setParamConfirmed/.test(vol), 'every drag value is a confirmed write — three round trips per pixel')
    assert.match(vol, /writer\.send\(v\)/, 'the drag does not go through the writer')
    assert.match(vol, /await writer\.settled\(\)[\s\S]*?blockParams\(eid\)/, 'the release does not read back what the unit holds')
    /* And nothing deleted first: DELETE /device/cache clears no copy of the
       level, it deletes the computer's saved profile of the FM3. */
    assert.ok(!/clearDeviceCache/.test(vol), 'letting go of the slider deletes the computer’s profile of the unit again')
    assert.match(vol, /outputLevelParam\(res\?\.named\)/, 'the slider does not pick the Level by the shared rule')
    assert.match(vol, /if \(!param\) return null/, 'a unit with no reachable level still gets a slider')
    assert.match(vol, /type="range"/, 'the control is not a slider')
    assert.match(vol, /aria-labelledby="gig-volume-word"/, 'the slider has no accessible name')
    // "Add the word volume somewhere on the volume slider bar." Over the
    // figure at the right, and never hidden on a phone.
    assert.match(vol, /className="gig-volume-read">\s*<span className="silk-label gig-volume-word"/, 'the word Volume is not over the figure')
    const volCss = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.ok(!/\.gig-volume-word \{\s*display: none/.test(volCss), 'the word Volume is hidden on a phone again')
    assert.match(vol, /aria-valuetext=\{label\}/, 'read aloud the slider is a bare number with no unit')
    assert.match(vol, /if \(stop \|\| dragging\.current\) return/, 'a read landing mid-drag yanks the thumb back')

    /*
     * "Do a plus minus on the sides of the volume slider that does 1 dB at a
     * time." One button before the track and one after it, each a whole dB,
     * through the same writer and the same read-back as the drag.
     */
    const track = vol.indexOf('type="range"')
    const minus = vol.indexOf('onClick={() => nudge(-by)}')
    const plus = vol.indexOf('onClick={() => nudge(by)}')
    assert.ok(minus !== -1 && plus !== -1, 'the − and + beside the slider are gone')
    assert.ok(minus < track && track < plus, 'the − and + are not either side of the track')
    assert.match(vol, /const by = volumeNudge\(param\)/, 'the buttons do not step by the shared rule')
    assert.match(vol, /const next = nudged\(value \?\? param\.value, param, delta\)/, 'a press is not clamped to the range')
    assert.match(vol, /writer\.send\(next\)\s*\n\s*release\(\)/, 'a press does not go through the writer and the read-back')
    assert.match(vol, /disabled=\{typeof now === 'number' && now <= param\.min\}/, 'the − does not stop at the bottom')
    assert.match(vol, /disabled=\{typeof now === 'number' && now >= param\.max\}/, 'the + does not stop at the top')
    assert.match(vol, /aria-label=\{`Volume down \$\{by\}\$\{unit\}`\}/, 'the − does not say what it does')

    // Every prop the call site passes is one the component declares.
    const sig = vol.match(/export default function Volume\(\{([^}]*)\}/)?.[1] || ''
    for (const prop of ['eid', 'preset', 'onError']) {
      assert.ok(sig.includes(prop), `Volume does not declare ${prop}`)
    }

    // And the slider is a touch target, drawn from the app's own tokens.
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    const rule = css.match(/input\.gig-volume-slider \{([^}]*)\}/)?.[1] || ''
    assert.match(rule, /min-height: 44px/, 'the slider is under the touch floor')
    assert.match(rule, /touch-action: pan-y/, 'a finger on the slider cannot scroll the page, or scrolls it instead of sliding')
    const step = css.match(/button\.gig-volume-step \{([^}]*)\}/)?.[1] || ''
    assert.match(step, /min-height: 44px/, 'the − and + are under the touch floor')

    // "Make the bottom tab bar buttons smaller." The bar is the touch floor
    // and no more, and Tap is one line: the tempo beside the word.
    const bar = css.match(/button\.gig-bar-btn \{([^}]*)\}/)?.[1] || ''
    assert.match(bar, /min-height: 44px/, 'the bar buttons are taller than the touch floor again')
    const tap = css.match(/button\.gig-tap \{([^}]*)\}/)?.[1] || ''
    assert.match(tap, /flex-direction: row/, 'the tempo is stacked under Tap again, which is what made the bar tall')

    // "Let's make all these buttons rounded like iOS." Every pressable thing
    // on Play takes the furniture radius; the rest of the app keeps its edge.
    const round = css.slice(css.lastIndexOf('rounded like iOS'))
    const corner = round.match(/\.gig \.gig-preset,[\s\S]*?\{([^}]*)\}/)
    assert.ok(corner, 'the Play screen has lost its rounded corners')
    assert.match(corner[1], /border-radius: var\(--r-2\)/, 'the Play controls are back on the hardware corner')
    const selectors = round.slice(0, round.indexOf('{'))
    for (const s of ['button.gig-scene', 'button.gig-block', 'button.gig-bar-btn', '.gig-nav button', 'button.gig-volume-step', 'button.gig-name']) {
      assert.ok(selectors.includes(s), `${s} is square again`)
    }
    const screens = readFileSync(new URL('../src/components/Screens.jsx', import.meta.url), 'utf8')
    const yields = screens.match(/YIELDS =\s*'([^']+)'/)?.[1] || ''
    assert.ok(yields.split(',').map((s) => s.trim()).includes('input'), 'a drag along the slider turns the page')
  })

  
  test('Setup can ask the unit why a preset makes no sound', () => {
    /*
     * "Can we set up a way to read the parameters of the current scene to
     * investigate why there is no sound on any of the scenes in this preset?"
     *
     * Above the debug log, not inside it: the log is what the app did, this is
     * what the unit holds. It reads on a tap because it is a dozen round trips
     * down the port that is carrying the audio, and it copies the same three
     * ways the log does, because a phone's clipboard can say no.
     */
    const setup = sheet('Settings')
    assert.match(setup, /<PresetReport device=\{device\} link=\{link\} \/>/, 'Setup cannot read the preset')
    /* Above the debug log, which is the thing it must not be buried under.
       This used to measure against a "Developer" section holding the AI's
       trace; that went with the AI, and the log is the honest anchor — it is
       what this panel has always had to come before. */
    assert.ok(
      setup.indexOf('<PresetReport') < setup.indexOf('title="Debug log"'),
      'the preset read is buried at the bottom of the sheet again'
    )

    const panel = readFileSync(new URL('../src/components/PresetReport.jsx', import.meta.url), 'utf8')
    for (const call of ['presetBlocks()', 'readGrid()', 'blockParams(', 'getScene()']) {
      assert.ok(panel.includes(call), `the report never asks the unit for ${call}`)
    }
    assert.match(panel, /onClick=\{read\}/, 'the report reads on a timer rather than on a tap')
    assert.match(panel, /navigator\.share/, 'the copy has no fallback for a phone that refuses the clipboard')
    assert.match(panel, /silenceFaults\(/, 'the report is a dump with no answer in it')
  })

  test('a phone is not told three times which computer it is talking to', () => {
    /*
     * "Remove where it says 'through your Mac'."
     *
     * On a phone that line was the third thing in the Setup sheet saying one
     * fact: the header says CONNECTED, and Phone remote underneath names the
     * Mac. The address stays where it means something — on the machine with
     * the cable, where it is the thing you change — and the demo still says
     * out loud that it is a simulation.
     */
    const detail = readFileSync(new URL('../src/components/DeviceDetail.jsx', import.meta.url), 'utf8')
    /* Comments out first: the line this removed is quoted in the comment that
       explains why it went, and a comment that can fail a test is a comment
       nobody can write. */
    const code = detail.replace(/\/\*[\s\S]*?\*\//g, ' ')
    const markup = code.slice(code.indexOf('return ('))
    assert.ok(!markup.includes("'through your computer'"), 'the phone is told what it is connected through again')
    assert.match(markup, /\{demo \|\| !remote \?/, 'the address line no longer decides whether it has anything to say')
    assert.match(markup, /demo \? 'simulated' : getHost\(\)/, 'the demo no longer says it is a simulation, or the computer has lost its address')
  })

  test('setlists and stars follow the account when there is one', () => {
    /*
     * "This says that setlists stay in this browser. Can we set that up to
     * save to the database across the cloud if user is signed in?"
     *
     * One row per person, like chats, holding every unit's lists, stars,
     * chosen source and the deletes still worth remembering. Pulled once when
     * the account arrives and pushed two seconds after any change here — both
     * local stores already announce their own writes, which is what the stage
     * screen listens to.
     */
    assert.match(src, /import \{ syncSetlists, setlistCloudReady \} from '\.\/lib\/cloudSetlists'/, 'nothing syncs the setlists')
    const wiring = src.slice(src.indexOf('const syncedLists = useRef'), src.indexOf('const linkAction'))
    assert.ok(wiring, 'the setlist sync is gone from App')
    assert.match(wiring, /if \(!link\.account \|\| !setlistCloudReady\(\)\) return undefined/, 'a signed-out browser is asked to sync anyway')
    assert.match(wiring, /addEventListener\(SETLISTS_CHANGED, later\)/, 'a setlist built here is never pushed up')
    assert.match(wiring, /addEventListener\(MARKS_CHANGED, later\)/, 'a star tapped here is never pushed up')
    assert.match(wiring, /setTimeout\(pull, 2000\)/, 'every drag through a running order is its own round trip')
    assert.match(wiring, /Picked up \$\{parts\.join\(' and '\)\} from/, 'what arrived from the other device is not said')

    /* Recent stays local on purpose: which presets this phone played tonight
       is about the phone. */
    const cloud = readFileSync(new URL('../src/lib/cloudSetlists.js', import.meta.url), 'utf8')
    assert.ok(!/\brecent\b\s*[:,]/.test(cloud), 'the recent list is being synced between devices')

    /* And the sheet says which of the two is true, rather than the old
       promise that it stays on the phone. */
    const sheet = readFileSync(new URL('../src/components/Setlists.jsx', import.meta.url), 'utf8')
    assert.match(sheet, /synced\s*\?\s*\n?\s*'Setlists and stars are kept with your account/, 'the sheet still says setlists stay in this browser when they do not')
    assert.match(sheet, /Sign in and they follow your account/, 'a signed-out phone is not told what signing in would do')

    /* The table it writes to is in the repo, not only in somebody's dashboard. */
    const sql = readFileSync(
      new URL('../supabase/migrations/20260910_stage_lists.sql', import.meta.url),
      'utf8'
    )
    assert.match(sql, /create table if not exists public\.stage_lists/)
    assert.match(sql, /enable row level security/, 'the table is readable by anyone with a key')
    assert.equal((sql.match(/auth\.uid\(\)/g) || []).length >= 4, true, 'a policy is not keyed to the account')
  })

  
  
  
  test('the backup panel declares the prop it reads', () => {
    /*
     * `deviceSlots` was read in DeviceBackup's markup and never declared or
     * passed, so the panel threw on render and the Backups section of the
     * Presets sheet was an error boundary's apology. Found one panel below the
     * reload button that started all this.
     */
    const versions = readFileSync(new URL('../src/components/Versions.jsx', import.meta.url), 'utf8')
    const sig = versions.match(/export function DeviceBackup\(\{([^}]*)\}/)?.[1] || ''
    assert.ok(sig.includes('deviceSlots'), 'DeviceBackup reads deviceSlots without declaring it')
    const call = src.slice(src.indexOf('<DeviceBackup'), src.indexOf('/>', src.indexOf('<DeviceBackup')))
    assert.match(call, /deviceSlots=\{/, 'DeviceBackup is rendered without the prop it reads')
  })

  test('a missing output block is said out loud, not shown as a missing slider', () => {
    /*
     * "The volume slider disappeared and no presets have sound."
     *
     * One fact, not two: the slider moves the output block's level, and a
     * preset built over its own output block has neither a level to move nor
     * anything reaching the jack. The slider going quiet was the only symptom
     * on screen, and a control that vanishes without a word reads as a bug in
     * the app rather than as the preset being broken.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const at = gig.indexOf("meterEid === null && chain === 'ok'")
    assert.notEqual(at, -1, 'a preset with no output block says nothing about it')
    const after = gig.slice(at, at + 700)
    assert.match(after, /no Output block/, 'the reason is missing or written in jargon')
    assert.match(after, /speaker is missing from the bar/, 'nothing connects it to the control that is not there')
    assert.match(after, /slotModel !== 'linear'/, 'a unit whose outputs are not a grid block is accused of missing one')
  })

  test('a read that could not be made is not called a failed write, and no check deletes the unit’s profile', () => {
    /*
     * A log from an iPhone has five parameters in a row reported as not
     * landing, every one of which had. So a check that could not read the
     * value back says "not checked", never "did not land".
     *
     * And no check sends DELETE /device/cache any more. It went before every
     * checked write to "clear the parameter cache"; on the pinned device
     * server a block's values are read off the unit every time, and that
     * route deletes the computer's saved profile of the FM3 instead.
     */
    const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    const fx = readFileSync(new URL('../src/lib/forgefx.js', import.meta.url), 'utf8')
    const check = code(fx.slice(fx.indexOf('async function landed('), fx.indexOf('const wireLog')))
    assert.ok(check.length > 100, 'the check moved; retarget this test')
    assert.ok(!/device\/cache|clearDeviceCache/.test(check), 'a checked write deletes the computer’s profile of the unit again')
    assert.match(check, /if \(typeof actual !== 'number'\) return \{ ok: false, actual: null, stale: true \}/, 'a read that came back empty is called a failed write')
    assert.match(check, /if \(err\?\.linkDown\) throw err/, 'a dropped relay is reported as one unchecked value after another instead of stopping')
    assert.match(fx, /NOT CHECKED/, 'the debug log still calls an unverifiable read a write that did not land')
    assert.match(fx, /unverified: checkB\.stale/, 'a write nobody could check is reported as one the device ignored')
    assert.match(fx, /sent, but \$\{UNREAD\}/, 'the failure line still blames the device for a read it could not take')
    assert.ok(!/clearDeviceCache|resetCacheClear|CACHE_IS_LOCAL|'\/device\/cache'/.test(code(fx)), 'the cache clear is still in the client')
    for (const f of ['App.jsx', 'components/Volume.jsx', 'components/PresetReport.jsx', 'components/GridEditor.jsx']) {
      const src = code(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'))
      assert.ok(!/clearDeviceCache\(|resetCacheClear\(/.test(src), `${f} deletes the computer’s profile of the unit again`)
    }

    const diag = readFileSync(new URL('../src/components/Diagnostics.jsx', import.meta.url), 'utf8')
    assert.equal(
      (diag.match(/c\.stale \? 'not checked'/g) || []).length,
      2,
      'the verification table and the copied report disagree about unchecked reads'
    )
  })

  
  
  
  
  test('the way to Edit on a phone is called Edit', () => {
    /*
     * "PLAY/ASK/EDIT tabs drop on phone; EDIT is easy to miss." The bar button
     * that opens the chain was called Chain, which is the thing it shows and
     * not the tab it stands in for.
     */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const chain = gig.slice(gig.indexOf('{onChain ? ('), gig.indexOf('{onChain ? (') + 400)
    assert.match(chain, /className="gig-bar-btn gig-edit"/, 'the chain button lost its name')
    assert.match(chain, /<span>Edit<\/span>/, 'the way to the chain does not say Edit')
    assert.match(chain, /aria-label="Edit — see the chain and its controls"/, 'read aloud, the button no longer says Edit')
  })

  
  test('the Setup line about the unit is two lines that break between facts', () => {
    /*
     * "8 scenes · 512 slots wraps awkwardly" — one line broke wherever the
     * rail cut it. Now the app is one line and the unit is another, and each
     * fact is one unbreakable piece.
     */
    const detail = readFileSync(new URL('../src/components/DeviceDetail.jsx', import.meta.url), 'utf8')
    assert.equal((detail.match(/className="device-meta-line"/g) || []).length, 2, 'the meta is not two lines')
    for (const fact of ['{FULL}', 'gen {device.gen}', '{device.capabilities?.sceneCount} scenes', '{device.capabilities?.presets?.count} slots']) {
      assert.ok(detail.includes(`<span className="device-meta-fact">${fact}</span>`), `${fact} is not one unbreakable fact`)
    }
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(css, /\.device-meta-fact \{\s*white-space: nowrap;/, 'a fact can break in the middle')
    assert.match(css, /\.device-meta-fact \+ \.device-meta-fact::before \{\s*content: ' · ';/, 'the facts on a line are not joined by dots')
  })

  
  test('no test is registered from inside another test', () => {
    /*
     * A `})` went missing once and two `test(...)` calls ended up INSIDE
     * another test's body. They still ran and still passed, so nothing looked
     * wrong — but they registered while the queue was draining rather than
     * while this file was being read, which put one of them past the point
     * where run.mjs counts the score.
     *
     * Two things came of that. The tally printed "808 passed" on a run whose
     * 809th test had FAILED, with the failure below the line a person reads —
     * exactly what the summary was rewritten to prevent. And the count moved
     * with the Node version, because whether the straggler beat the summary
     * depended on how the runtime drains its microtasks: 809 on Node 22, 808
     * on Node 20 and 24. An upgrade looked like it had eaten a test.
     *
     * settle() re-awaits until the chain stops growing, so a stray brace can
     * no longer hide a result. This says it should not happen in the first
     * place, and says WHERE, which a count never did.
     *
     * A `test(` inside a plain block or a loop is fine and is not what this
     * looks for — those still register while the file is being read. Only a
     * registration inside another test's own callback is the fault.
     */
    const files = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.mjs'))
    assert.ok(files.length >= 6, 'the test directory reads as empty; this check would pass on nothing')

    const strays = []
    for (const file of files) {
      const code = readFileSync(new URL(file, import.meta.url), 'utf8')
      const ast = parse(code, { sourceType: 'module', plugins: ['jsx'], allowAwaitOutsideFunction: true })

      traverse(ast, {
        CallExpression(path) {
          if (path.node.callee?.name !== 'test') return
          /* Is any enclosing function the callback of another `test(...)`? */
          const outer = path.findParent(
            (p) =>
              p.isFunction() &&
              p.parentPath?.isCallExpression() &&
              p.parentPath.node.callee?.name === 'test'
          )
          if (outer) {
            const name = path.node.arguments?.[0]?.value ?? '(unnamed)'
            strays.push(`${file}:${path.node.loc?.start.line} — ${name}`)
          }
        }
      })
    }

    assert.deepEqual(
      strays,
      [],
      `these tests register from inside another test, so the runner counts them late:\n  ${strays.join('\n  ')}`
    )
  })

  test('nothing in the app reaches for a name that does not exist', () => {
    /*
     * "The new mac app. Broke it" — a white window reading
     *
     *   The app couldn't draw — loadPlayMode is not defined.
     *
     * THE WEB APP HAD BEEN BROKEN SINCE 7.336.0 AND NOTHING SAID SO. That
     * version removed the AI tone builder and play mode, and three call sites
     * survived their definitions: `loadPlayMode` in a useState, and
     * `worthKeeping` and `newChatId` inside an effect that shelved a
     * conversation. Every one of them is a free variable — perfectly valid
     * JavaScript that throws the first time it is evaluated.
     *
     * Nothing in this repository could see it. The bundler does not resolve free
     * variables, because a browser global is also a free variable and it has no
     * way to tell them apart. The test suite reads App.jsx as TEXT — this file
     * says so in its own opening paragraph, "these read the source rather than
     * mount it", and gives the honest reason: App.jsx cannot be imported by
     * node. And it went unnoticed for three weeks because the testing happened
     * on the phone, which is a different codebase, and on a Mac app built before
     * the break.
     *
     * So: parse it and ask the scope. Babel resolves every reference against the
     * bindings actually in scope and hands back the ones that resolve to
     * nothing. That is the same question a browser asks at runtime, answered
     * without a browser — which is the gap the paragraph at the top of this file
     * admits to and could not previously close.
     */
    const KNOWN = new Set([
      /* The language. */
      'Array', 'ArrayBuffer', 'BigInt', 'Boolean', 'DataView', 'Date', 'Error', 'Float32Array',
      'Float64Array', 'Infinity', 'Int8Array', 'Intl', 'JSON', 'Map', 'Math', 'NaN', 'Number',
      'Object', 'Promise', 'Proxy', 'Reflect', 'RegExp', 'Set', 'String', 'Symbol', 'Uint16Array',
      'Uint32Array', 'Uint8Array', 'WeakMap', 'WeakSet', 'globalThis', 'undefined',
      'parseInt', 'parseFloat', 'isNaN', 'isFinite',
      'encodeURI', 'encodeURIComponent', 'decodeURI', 'decodeURIComponent',
      /* The browser. Only the ones this app actually uses — a permissive list
         would let the next `loadPlayMode` through as easily as the bundler did. */
      'AbortController', 'AbortSignal', 'Blob', 'DecompressionStream', 'DOMParser', 'Event',
      'EventSource', 'EventTarget', 'File', 'FileReader', 'FormData', 'Headers', 'Image',
      'IntersectionObserver', 'MutationObserver', 'Request', 'Response', 'ResizeObserver',
      'TextDecoder', 'TextEncoder', 'URL', 'URLSearchParams', 'WebSocket', 'XMLHttpRequest',
      'atob', 'btoa', 'cancelAnimationFrame', 'clearInterval', 'clearTimeout', 'console',
      'crypto', 'document', 'fetch', 'getComputedStyle', 'history', 'indexedDB', 'localStorage',
      'location', 'matchMedia', 'navigator', 'performance', 'queueMicrotask',
      'requestAnimationFrame', 'screen', 'sessionStorage', 'setInterval', 'setTimeout',
      'structuredClone', 'window',
      /* Replaced by Vite at build time — see `define` in vite.config.js. Free
         variables on purpose, and the only ones that are. */
      '__APP_VERSION__', '__COMMIT__', '__BUILT_AT__',
      /* React Native, for the phone's own files. */
      'process', 'global', '__DEV__', 'requestIdleCallback', 'cancelIdleCallback', 'alert'
    ])

    /*
     * Walked as URLs and normalised to forward slashes, which this repository
     * has now learned twice. `new URL(...).pathname` on Windows is
     * `/D:/a/...` — a leading slash in front of the drive letter, which
     * readdirSync refuses outright. And a short name built by slicing on the
     * repository's own folder name finds the wrong occurrence on a runner,
     * where the checkout is `D:/a/fractal-remote/fractal-remote`.
     * Both of those failed here before this comment existed.
     */
    const root = fileURLToPath(new URL('../', import.meta.url)).replaceAll('\\', '/')
    const files = []
    const walk = (dir) => {
      for (const entry of readdirSync(fileURLToPath(dir))) {
        const full = fileURLToPath(new URL(entry, dir))
        if (statSync(full).isDirectory()) walk(new URL(`${entry}/`, dir))
        else if (/\.(jsx?|mjs)$/.test(entry)) files.push(full.replaceAll('\\', '/'))
      }
    }
    for (const dir of ['src/', 'shared/', 'mobile/src/']) walk(new URL(`../${dir}`, import.meta.url))
    assert.ok(files.length > 50, `only found ${files.length} source files to check`)

    /*
     * ONE FILE MAY SAY `require`, AND ONLY THAT FILE. On the phone,
     * `require('a-name')` is not a name looked up when the line runs: the
     * phone's bundler rewrites each one, when the app is bundled, into a call
     * of its own loader. mobile/src/lib/tone3000Parts.js asks for three native
     * packages that way, each inside a `try`, because a package that is not
     * installed cannot be imported at all (test/tone3000-page.mjs holds it to
     * three of them, each a name in quotes, each in a try of its own).
     * Everywhere else `require` is still a name that does not exist: the
     * browser has none, and a phone file that used it as anything but that
     * call would throw.
     */
    const MAY_REQUIRE = 'mobile/src/lib/tone3000Parts.js'
    const broken = []
    for (const file of files) {
      const code = readFileSync(file, 'utf8')
      let ast
      try {
        ast = parse(code, { sourceType: 'module', plugins: ['jsx'] })
      } catch (err) {
        broken.push(`${file}: will not parse — ${err.message}`)
        continue
      }
      let globals = []
      traverse(ast, {
        Program(path) {
          globals = Object.keys(path.scope.globals)
        }
      })
      const short = file.startsWith(root) ? file.slice(root.length) : file
      const unknown = globals.filter((name) => !KNOWN.has(name) && !(name === 'require' && short === MAY_REQUIRE)).sort()
      if (unknown.length) {
        broken.push(`${short} uses ${unknown.join(', ')} — defined nowhere, so it throws when that line runs`)
      }
    }

    assert.deepEqual(broken, [], `\n${broken.join('\n')}\n`)
  })
  test('one repository name, everywhere it decides where something goes', async () => {
    /*
     * "Rename the repo fractal-remote instead of fractal-AI-builder and update
     * anything that requires knowing that repo name."
     *
     * Most of what knew the old name was prose. THREE places are not, and each
     * one sends somebody or something to a URL:
     *
     *   - electron-builder's publish block, which is BOTH where a release
     *     build uploads and where an installed Mac app looks for the next
     *     version. Those two cannot be allowed to disagree.
     *   - the list the download page reads (public/downloads.html), which is
     *     where the browser's download buttons for the computer app go.
     *   - the same link in the Mac app's own menu.
     *
     * THE NAME THEY CARRY IS THE ONE THAT EXISTS TODAY, and this check learned
     * that the expensive way. All three were pointed at `fractal-remote`
     * before the rename had actually happened on GitHub, on the reasoning that
     * GitHub redirects the old name. It does — the OLD one. A name that has
     * never existed does not redirect, it 404s. So every desktop build failed
     * at the publish step, on all four platforms, and the Download link the
     * apps offered went nowhere.
     *
     * Hence one constant and a check that the other two match it, rather than
     * three strings and a hope. On the day of the rename: change REPO, change
     * `repo:` in electron-builder.yml, run the sync, and this passes again.
     */
    const { REPO } = await import('../shared/ways-in.mjs')
    assert.match(REPO, /^[\w.-]+\/[\w.-]+$/, `REPO is not owner/name: ${REPO}`)
    const [owner, name] = REPO.split('/')

    const yml = readFileSync(new URL('../desktop/electron-builder.yml', import.meta.url), 'utf8')
    assert.match(yml, new RegExp(`^\\s*owner: ${owner}$`, 'm'), 'the publish block names another owner')
    assert.match(yml, new RegExp(`^\\s*repo: ${name}$`, 'm'), `the Mac app publishes to, and updates from, a repository that is not ${REPO}`)

    /* The download buttons go to the download page, not GitHub's list (see
       DOWNLOADS in shared/ways-in.mjs), so it is the page's own name for the
       repository that has to agree. */
    const page = readFileSync(new URL('../public/downloads.html', import.meta.url), 'utf8')
    assert.ok(page.includes(`var REPO = '${REPO}'`), 'the download page reads the releases of another repository')

    const main = readFileSync(new URL('../desktop/main.js', import.meta.url), 'utf8')
    assert.match(main, new RegExp(`github\\.com/${REPO}/releases`), 'the Mac app menu points at another repository')

    /* And the phone's generated copy carries the same link, or a phone sends
       somebody somewhere the browser does not. */
    const phone = readFileSync(new URL('../mobile/src/lib/ways-in.js', import.meta.url), 'utf8')
    assert.ok(phone.includes(REPO), 'the phone offers a download from a different repository')
  })

  test('no screen shows anybody the account service\u2019s settings', () => {
    /*
     * "There is only 3 ways to connect. Mac, Windows or Linux. We removed the
     * terminal. There is no reason a user should be seeing supabase developer
     * jargon."
     *
     * Link details used to print three environment variables — the account
     * service's URL and its publishable key — to paste into a server's .env.
     * The first attempt at this only MOVED them: hidden from phones, folded
     * away at the computer, on the reasoning that running ForgeFX by hand was
     * one of the ways in and needed them.
     *
     * That route was taken out in 7.352.0: "I think that we should just drop
     * the helpers completely, nobody wants to deal with that kind of stuff in
     * order for it to work." All three that remain are applications that start
     * the device server themselves and set those values without being asked.
     * So the block had no audience at all, at either end.
     *
     * Nothing was leaked — the key is the publishable one and a signed-in user
     * can only reach their own channel — but a person who cannot act on
     * something should not be shown it, least of all on the screen they open
     * when the link is broken.
     */
    const files = [
      '../src/components/LinkDetails.jsx',
      '../src/App.jsx',
      '../src/components/PhoneRemote.jsx',
      '../mobile/src/screens/Settings.js',
      '../mobile/src/screens/Connect.js'
    ]
    /*
     * Comments stripped first. This file has been here before: an assertion
     * that reads a source for a word finds the word in the paragraph
     * EXPLAINING why the word is not there any more, and fails on its own
     * documentation. What is on a screen is what is outside a comment.
     */
    const bare = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const file of files) {
      const text = bare(readFileSync(new URL(file, import.meta.url), 'utf8'))
      for (const jargon of ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'AXIS_CLOUD', '.env']) {
        assert.ok(!text.includes(jargon), `${file} puts "${jargon}" on a screen`)
      }
    }

    /* What is left is the one thing here anybody can act on: a step-by-step
       test of THIS device's own connection, stopping at the first fault. */
    const src = readFileSync(new URL('../src/components/LinkDetails.jsx', import.meta.url), 'utf8')
    assert.match(src, /Test the link/, 'the link test went with the jargon')
    assert.ok(!/DEFAULT_PROJECT/.test(src), 'the panel still reaches for the project settings')

    /*
     * And the count is counted, not typed. Both apps said "Four ways" for
     * weeks after the fourth was removed, because a number written into prose
     * cannot notice that the list under it changed.
     */
    const ways = readFileSync(new URL('../shared/ways-in.mjs', import.meta.url), 'utf8')
    const ids = [...ways.matchAll(/^\s{4}id: '([^']+)'/gm)].map((m) => m[1])
    assert.deepEqual(ids, ['mac-app', 'windows-app', 'linux-app'], `the ways in are now ${ids.join(', ')}`)
    /*
     * The browser only. The phone's version of this screen no longer lists
     * the routes at all — "a phone can't download desktop software, it also
     * isn't suppose to go to GitHub directly" — so there is no count on it to
     * get wrong. See mobile/src/screens/Connect.js.
     */
    for (const file of ['../src/App.jsx']) {
      const text = bare(readFileSync(new URL(file, import.meta.url), 'utf8'))
      assert.match(text, /waysWord\(\)/, `${file} types the number of ways rather than counting them`)
      assert.ok(!/Four ways/.test(text), `${file} still says there are four ways in`)
    }
  })

  test('the ways to connect a computer start level with each other', () => {
    /*
     * "When opening the connect a computer menu the Mac app is expanded by
     * default. Have it collapsed like the windows and Linux apps."
     *
     * The first route used to open itself, on the reasoning that waysFor puts
     * the one for YOUR computer first. What that produced was a page where
     * one route is a wall of steps and the rest are a line each, which reads
     * as one answer with footnotes rather than a choice. The summaries say
     * what each one costs; the steps are for after somebody has picked.
     */
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    const ways = app.slice(app.indexOf('<div className="ways">'), app.indexOf('</div>', app.indexOf('<div className="ways">')))
    assert.ok(ways.length > 100, 'the ways list moved; this check reads it')
    assert.match(ways, /<details key=\{way\.id\} className="way" data-status=\{way\.status\}>/, 'the routes are no longer folds')
    assert.ok(!/open=/.test(ways), 'one of the routes opens itself again')
  })

  test('the demo holds the factory bank the unit really ships with', async () => {
    /*
     * "Here are all the preset names and scene names for all of the current
     * fractal units for you to put in the demos."
     *
     * The demo was twelve hand-built presets and 500 blank slots. Good
     * presets — real amps, real cabs, scenes that differ — but not what
     * anybody's unit says when they switch it on, and somebody trying the
     * demo is holding it against the rig on their desk.
     */
    const { UNITS, presetsFor, nameFor, scenesFor, namedCount } = await import('../src/lib/factoryPresets.js')
    const { SLOTS, SCENES, build, splitRow } = await import('../scripts/factory-presets.mjs')

    assert.deepEqual([...UNITS].sort(), ['am4', 'axefx3', 'fm3', 'fm9', 'vp4'], `the catalog covers ${UNITS.join(', ')}`)

    for (const unit of UNITS) {
      const list = presetsFor(unit)
      assert.equal(list.length, SLOTS[unit], `${unit} has ${list.length} slots, not ${SLOTS[unit]}`)
      /* Slot numbers are the index, or a preset list would draw the right
         names against the wrong numbers — which is how somebody ends up on
         the wrong song. */
      list.forEach((p, i) => assert.equal(p.number, i, `${unit} slot ${i} says it is ${p.number}`))
    }

    /* The counts the source itself states: 384 on the big three, and the AM4
       and VP4 ship part-full on purpose. */
    assert.equal(namedCount('axefx3'), 384)
    assert.equal(namedCount('fm9'), 384)
    assert.equal(namedCount('fm3'), 384)
    assert.equal(namedCount('am4'), 88, 'the AM4 ships 88 presets in 104 slots; W1-Z4 are yours')
    assert.equal(namedCount('vp4'), 80, 'the VP4 ships 80')

    /*
     * AN EMPTY SLOT IS EMPTY, and has no scenes. "Generic names likely scene
     * 1, scene 2 or empty are accurate and should reflect that way." A demo
     * that fills those teaches that they come full.
     */
    assert.equal(nameFor('am4', 103), '', 'the AM4\u2019s last user slot was given something')
    assert.equal(scenesFor('am4', 103), null, 'an empty slot is offering scenes')

    /*
     * AN UNNAMED SCENE IS CALLED "Scene 5", because that is what the unit
     * shows. Not a blank tile, and not something invented to fill it.
     */
    for (const unit of UNITS) {
      for (const preset of presetsFor(unit)) {
        if (!preset.name) continue
        assert.equal(preset.scenes.length, SCENES[unit], `${unit} "${preset.name}" has ${preset.scenes.length} scenes`)
        preset.scenes.forEach((name, i) => {
          assert.ok(name, `${unit} "${preset.name}" scene ${i + 1} is blank`)
        })
      }
    }
    assert.equal(scenesFor('fm3', 2)[6], 'Scene 7', 'an unnamed scene is not called what the unit calls it')

    /* The units really do differ where the documentation says they differ:
       the FM3 rewrites the Rotary scene on 59 Bassguy because it has not the
       CPU for it. That the two are not copies of each other is the point of
       holding five lists rather than one. */
    assert.equal(nameFor('fm3', 0), nameFor('axefx3', 0), 'slot 0 is a different preset on the two units')
    assert.notEqual(
      scenesFor('fm3', 0)[4],
      scenesFor('axefx3', 0)[4],
      'the FM3 and the Axe-Fx III are being given identical scenes, so one of them is wrong'
    )

    /* Generated, not hand-edited: regenerate from the CSV and it must match. */
    const csv = readFileSync(new URL('../data/factory-presets.csv', import.meta.url), 'utf8')
    const fresh = build(csv)
    const onDisk = JSON.parse(readFileSync(new URL('../src/data/factory-presets.json', import.meta.url), 'utf8'))
    assert.deepEqual(onDisk, fresh, 'src/data/factory-presets.json is stale — run scripts/factory-presets.mjs')

    /* A preset name with a comma in it must not shift every scene along one. */
    assert.deepEqual(splitRow('fm3,7,"Sunday, Morning",A,B'), ['fm3', '7', 'Sunday, Morning', 'A', 'B'])

    /* And the demo actually serves them, at both ends. */
    for (const file of ['../src/lib/mockDevice.js', '../mobile/src/lib/mockDevice.js']) {
      const mock = readFileSync(new URL(file, import.meta.url), 'utf8')
      assert.match(mock, /presetsFor\(UNIT\)/, `${file} still shows twelve presets and 500 blanks`)
      assert.match(mock, /scenesFor\(UNIT, number\)/, `${file} does not use the factory scene names`)
    }
  })

  test('the demo can be any of the five units, and each is itself', async () => {
    /*
     * "Demo for all Fractal units with real default presets and scenes."
     *
     * It was an FM3 and only an FM3, which is the wrong shape of answer for
     * somebody deciding whether to buy this. An AM4 owner opening it saw
     * eight scene tiles their unit has not got, five hundred slots it has
     * not got, and a preset list sharing no names with theirs.
     */
    const { UNITS, unitByKey, DEFAULT_UNIT } = await import('../src/lib/demoUnits.js')
    const { createMockDevice } = await import('../src/lib/mockDevice.js')
    const { namedCount } = await import('../src/lib/factoryPresets.js')

    assert.deepEqual(UNITS.map((u) => u.key), ['fm3', 'fm9', 'axefx3', 'am4', 'vp4'])

    for (const unit of UNITS) {
      const mock = createMockDevice(unit.key)
      const caps = mock.detect().capabilities

      /* The counts are the unit's own. Eight scene tiles on a four-scene unit
         is the demo teaching something untrue about hardware. */
      assert.equal(caps.sceneCount, unit.scenes, `${unit.key} offers ${caps.sceneCount} scenes`)
      assert.equal(caps.presets.count, unit.slots, `${unit.key} offers ${caps.presets.count} slots`)
      assert.equal(mock.detect().short, unit.name)

      /*
       * An AM4 and a VP4 are a chain of four blocks and report NO GRID, which
       * is what a real one does — the app draws "grid ×" otherwise, and that
       * is not a fact about the unit.
       */
      if (unit.grid) assert.deepEqual(caps.grid, unit.grid, `${unit.key} lost its layout`)
      else assert.ok(!('grid' in caps), `${unit.key} claims a grid it has not got`)
      /*
       * 'linear' is the word, and it is not a free choice: gridShape, both
       * copies of isLinearChain and the play screen's meter all test for it.
       * The mock said 'chain', which matches none of them, so every one of
       * them answered "grid" and a VP4 drew as a 4x12 with ROW 2, COLUMN 1
       * under it. A bare assert.equal is how that survived — it asserted the
       * mock against itself and never said what the word is for.
       */
      assert.equal(
        caps.slotModel,
        unit.grid ? 'grid' : 'linear',
        `${unit.key} reports a slotModel the app does not read`
      )

      /* No cab block on a VP4, so no impulse responses to offer. */
      assert.equal(caps.cabIrs, unit.amps, `${unit.key} offers the wrong cab support`)

      /* And it is holding ITS OWN factory bank. */
      const first = mock.presetSummary(0).name
      assert.ok(first, `${unit.key} slot 0 is empty`)
      assert.ok(namedCount(unit.key) > 0, `${unit.key} has no factory bank behind it`)
    }

    /*
     * THE TWELVE HAND-BUILT PRESETS ARE FM3 PRESETS and appear only there.
     * They are an FM3 chain with FM3 amp numbers in it, and "Drop D Chug" is
     * not a name any AM4 has ever shown.
     *
     * AND THEY NO LONGER SIT ON THE FACTORY BANK. They used to hold slots
     * 0-11, which is where the FM3 keeps 59 Bassguy, 65 Bassguy, Vibrato Lux
     * and nine more — so the one unit with hand-built content was the one
     * unit whose bank you could not check against the thing on your desk.
     *
     * "With the FM3, they are not the actual default presets. One of them
     * says Papa's Roach, which definitely is not a preset that should be in
     * the demo. It should have the real factory presets like all the others
     * do."
     *
     * They start after the bank now, where a player's own presets live.
     */
    const { presetsFor, nameFor } = await import('../src/lib/factoryPresets.js')
    const fm3 = createMockDevice('fm3')

    /* Every factory slot reads the way the unit does — checked across the
       whole bank rather than at slot 0, which is where this last slipped. */
    for (const p of presetsFor('fm3').filter((x) => x.name)) {
      assert.equal(
        fm3.presetSummary(p.number).name,
        p.name,
        `fm3 slot ${p.number} reads "${fm3.presetSummary(p.number).name}" where the unit ships "${p.name}"`
      )
    }
    assert.equal(fm3.presetSummary(0).name, nameFor('fm3', 0), 'the FM3 demo does not open on its own first preset')

    /* The hand-built rigs are still there, past the bank. */
    assert.equal(fm3.presetSummary(386).name, "Papa's Roach", 'the hand-built rigs are gone entirely')
    assert.ok(
      presetsFor('fm3').every((x) => x.number < 384),
      'the FM3 factory bank now reaches past 384, so the hand-built rigs are back on top of it'
    )

    for (const key of ['fm9', 'axefx3', 'am4', 'vp4']) {
      assert.notEqual(
        createMockDevice(key).presetSummary(386).name,
        "Papa's Roach",
        `the FM3's hand-built presets leaked onto the ${key}`
      )
    }
    /* The AM4 and the VP4 really are different banks from each other. */
    assert.notEqual(createMockDevice('am4').presetSummary(0).name, createMockDevice('vp4').presetSummary(0).name)

    /* An unreadable saved choice is the FM3, not a crash: a demo that refuses
       to start is worse than one that starts as the wrong unit. */
    assert.equal(unitByKey('nonsense').key, DEFAULT_UNIT)
    assert.equal(unitByKey(undefined).key, DEFAULT_UNIT)

    /* And both ends offer the choice, only while the demo is on. */
    const detail = readFileSync(new URL('../src/components/DeviceDetail.jsx', import.meta.url), 'utf8')
    assert.match(detail, /\{demo \? \(\s*<div className="demo-units"/, 'the browser offers no unit picker')
    assert.match(detail, /setDemoUnit\(key\)/, 'the browser picker changes nothing')
    const settings = readFileSync(new URL('../mobile/src/screens/Settings.js', import.meta.url), 'utf8')
    assert.match(settings, /onPress=\{\(\) => setDemoUnit\(u\.key\)\}/, 'the phone offers no unit picker')
  })



  test('a failed pairing says so where the button is, and the way back in is on the Settings list', () => {
    /*
     * "Setup phone button does nothing on mac. Also no way to replay tutorial
     * set up??"
     *
     * Neither was true, and both were as good as true.
     *
     * THE BUTTON worked. It asked the account service for the hidden account
     * behind a pairing code, got back "email rate limit exceeded", and put
     * that in the error bar in the far top-left of the window — while the
     * button that failed is in a panel down the right-hand side. On a wide
     * screen they are a foot apart, and the words were the service's own:
     * a limit nobody set, with nothing to do about it.
     *
     * THE WALKTHROUGH was there too, as a Section on the About page, under
     * the version number and the build date. The last screen of it promises
     * "Settings → Show the walkthrough", which reads as a row on that list,
     * and that list is where somebody goes after reading the sentence.
     */
    const panel = readFileSync(new URL('../src/components/PhoneRemote.jsx', import.meta.url), 'utf8')
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

    /* The same sentence a second time, where the press happened. */
    assert.match(app, /<PhoneRemote link=\{link\} onAction=\{linkAction\} onError=\{setError\} error=\{error\} busy=\{busy\} \/>/, 'the panel is not told what went wrong, so only the far corner of the window says it')
    assert.match(panel, /function MacSide\(\{ link, email, onAction, busy, error \}\)/, 'the computer half of the panel cannot show a fault')
    assert.match(panel, /\{error \? <p className="hint tone-bad">\{String\(error\)\}<\/p> : null\}/, 'a failed pairing still only speaks from the top-left corner')
    /* Under the two buttons, not above them: it is about the press that just
       happened, and a message above a button is read before the press. */
    assert.ok(
      panel.indexOf("onAction('mac-setup')") < panel.indexOf('tone-bad'),
      'the fault is printed above the button it is about'
    )

    /*
     * The rate-limited-pairing message that used to be checked here is gone
     * with `pairMac`: nothing makes a pairing account any more, so nothing
     * can be refused for making too many.
     */
    /*
     * THE WALKTHROUGH IS A ROW INSIDE ABOUT, which reverses what this check
     * used to require.
     *
     * It was lifted onto the front list because the last screen of the tour
     * promises "Settings → Show the walkthrough" and it had been two doors in.
     * Then: "Move walkthrough, updates and troubleshooting INSIDE of the
     * 'About' menu." That is one door, not two, and it is where the phone's
     * has been since — the browser's stayed on the front list, which is the
     * drift this pass is closing.
     *
     * The promise still holds, because what it names is the Settings screen
     * and this is on it. What the check holds instead is the shape: a ROW,
     * not a chip inside a fold, because everything else at that level is a row
     * and the one thing that is not is the one thing nobody finds.
     */
    /* Under Help on the front of Settings now, beside Troubleshooting — one door, and the one somebody looks behind. */
    const helpGroup = app.slice(app.indexOf('<SetupGroup title="Help"'), app.indexOf('<SetupGroup title="About"'))
    assert.ok(helpGroup.length > 200, 'the Help section moved; this check reads it')
    assert.match(helpGroup, /<SetupRow\s*\n?\s*key="walkthrough"\s*\n?\s*title=\{REPLAY\}/, 'the walkthrough is not a row under Help')
    assert.match(helpGroup, /setWalkthrough\(true\)/, 'the row under Help does not open the walkthrough')
    const aboutPage = app.slice(app.indexOf("setupPage === 'about' ? ("))
    assert.ok(!/key="walkthrough"/.test(aboutPage.slice(0, aboutPage.indexOf('small-print'))), 'the walkthrough is in About as well as under Help')
  })

  test('the computer states the condition, and the phone is what answers it', () => {
    /*
     * "It's fine if the Mac says, if you've purchased this, go ahead and scan
     * the QR code, and if they scan it, the phone needs to be able to tell,
     * hey, you did not unlock this, or yes, you did unlock it."
     *
     * Two halves, in the only two places that can carry them. The COMPUTER
     * cannot check anything: the purchase lives on the phone's App Store
     * account and there is nothing here that can see it, so its job is to say
     * what to expect. The PHONE is what actually answers, and it does that on
     * the far side of the scan — see the walkthrough's connect, which now
     * sends somebody who already paid past the unlock step instead of asking
     * them to buy the app a second time.
     */
    const tour = readFileSync(new URL('../src/components/Onboarding.jsx', import.meta.url), 'utf8')
    assert.match(tour, /<p className="onb-note">\{D4\.owned\}<\/p>/, 'the pairing step does not say who this is for')
    /* It is the whole of that step now — the QR code it used to sit above is
       gone, and signing in on both ends is the pairing. */
    assert.ok(!/PhoneQr/.test(tour), 'the tour draws a QR code again')
    assert.match(tour, /\{D4\.waiting\}/, 'the tour no longer says it is waiting for the phone')
  })



  /*
   * THE WALKTHROUGH SAYS WHAT THE PDF SAYS, WORD FOR WORD.
   *
   * "Do not change any wording without asking me first."
   *
   * Copy typed into a component gets tidied without anybody deciding to: a
   * plain hyphen becomes an em dash, "Wi-Fi" becomes "wifi", a sentence gets
   * shortened to fit a button. None of those is a change somebody approved, and
   * every one of them is invisible in review.
   *
   * So the strings live in one file and this holds a sample of them to the
   * source PDF, character for character — including the hyphens where a
   * typographer would use a dash, which is the exact thing most likely to be
   * "fixed" by accident.
   */
  /*
   * THE WALKTHROUGH REPORTS; IT DOES NOT PRETEND.
   *
   * Every screen in the PDF that names a fact — which unit answered, its
   * firmware, how many presets, whether a phone arrived — is wired to the
   * thing it names. That is the whole difference between this and a mockup,
   * and it is the one property worth a test: the single moment these screens
   * exist for is somebody deciding whether this app actually works, and a
   * walkthrough that prints "FM3 found" with nothing plugged in has answered
   * that question for them, wrongly.
   */
  test('the walkthrough says what the port answered, not what the mockup said', () => {
    const onb = readFileSync(new URL('../src/components/Onboarding.jsx', import.meta.url), 'utf8')

    /* Not one word typed into the component. */
    assert.match(onb, /from '\.\.\/\.\.\/shared\/onboarding\.mjs'/, 'the copy is not coming from the one file that holds it')
    const bare = onb.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    for (const typed of ['FM3 found', 'firmware 8.02', '512 presets', 'K7QM-4T9R', 'Phone or tablet connected']) {
      assert.ok(!bare.includes(typed), `"${typed}" is typed into the screen, so it is true whether or not it is`)
    }

    /* The unit is whatever answered, and the numbers are read off it. */
    assert.match(onb, /const found = status === 'live' && !!device/, 'the found state is not the real one')
    assert.match(onb, /D2\.found\(unitName\)/, 'the unit name is not the one that answered')
    assert.match(onb, /firmware: firmwareOf\(device\)/, 'the firmware is not read off the unit')
    assert.match(onb, /presets: slotCount\(device\?\.capabilities\)/, 'the preset count is not the unit own')

    /* There is no QR code on that step any more — signing in on both ends
       is the pairing. What it still reads off the link is whether the phone
       has arrived, which is what the waiting line is about. */
    assert.match(onb, /\{D4\.waiting\}/, 'the pairing step no longer waits for the phone')

    /*
     * AND "THE PORT IS BUSY" IS TOLD APART FROM "NOTHING IS PLUGGED IN".
     * They are different screens in the PDF because they are different
     * problems: one is a thing to go and fix, the other is "plug it in".
     */
    assert.match(
      onb,
      /const stuck = !found && \(faultReason === 'no-answer' \|\| faultReason === 'unreadable'\)/,
      'the busy-port screen is guessed at rather than read from why the read failed'
    )

    /* It finishes itself once a phone actually arrives: nobody should press
       Next after the thing they are holding has already connected. */
    assert.match(onb, /if \(open && at === 'pair' && paired\) setAt\('done'\)/, 'the pairing step waits for a press it does not need')

    /* Seen once. Marked on open rather than on finish — closing the tab is
       not an accident to be corrected next launch. */
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    /* Nothing else is decided in the same breath since 19 October 2026: a first run is told where Match my unit is too (ColoursNotice). */
    assert.match(app, /const \[walkthrough, setWalkthrough\] = useState\(\(\) => !onboarded\(\)\)/, 'the walkthrough does not open itself on a first run')
    /* Remembered as it opens (the startup card it once waited under is gone since 25 November 2026). */
    assert.match(app, /useEffect\(\(\) => \{\s+if \(walkthrough\) markOnboarded\(\)\s+\}, \[walkthrough\]\)/, 'the walkthrough is not remembered, so it returns every load')
  })

  test('the walkthrough is worded the way he wrote it', async () => {
    const c = await import('../shared/onboarding.mjs')

    /* One from every screen, chosen for the bits most likely to drift. */
    assert.equal(c.D1.head, 'Let\u2019s get your whole rig connected.')
    assert.equal(c.D1.sub, 'Three clear steps. About a minute.')
    assert.equal(c.D1.skip, 'Skip walkthrough')
    assert.equal(c.D2.head, 'Plug your unit into this computer.')
    assert.equal(
      c.D2.helpBody,
      'Quit FM3-Edit, FM9-Edit, Axe-Edit III, Axe-Edit, AM4-Edit, VP4-Edit or Fractal-Bot if one is open. Only one program can use the USB connection at a time.'
    )
    assert.equal(c.D2B.head, 'Something else has the USB port.')
    assert.equal(c.D2B.without, 'Continue without it')
    assert.equal(c.D3.head, 'Use your phone or tablet as the remote?')
    assert.equal(c.D4.waiting, 'Waiting for your phone or tablet\u2026')
    assert.equal(c.D5.head, 'You\u2019re set.')
    assert.equal(c.P1.head, 'CONTROL YOUR FRACTAL FROM YOUR PHONE.')
    assert.equal(c.P3.demo.go, 'Start free demo')
    /*
     * THE PRICE IS THE STORE'S, AND HIS WORDS ARE THE FALLBACK.
     *
     * "Change that one so it does know the correct price per app, and then
     * default back if it doesn't know the price."
     *
     * The store is the only thing that knows what this costs the person
     * holding the phone — App Store and Play price by country — so printing
     * $9.99 everywhere quotes a price most buyers cannot pay.
     */
    /*
     * EXCEPT THE ONE THAT TAKES NO MONEY. "Have the button just say
     * 'Unlock'." The real-rig card opens the computer-app step; the charge
     * is two screens later on P8, which is where the store's price belongs.
     */
    assert.equal(c.P3.real.go, 'Unlock')
    assert.equal(c.P8.head(null), '$9.99 one-time')
    assert.equal(c.P8.head('\u20ac10,99'), '\u20ac10,99 one-time')
    assert.equal(c.P8.go(null), 'Unlock real-rig control  \u00b7  $9.99')
    assert.equal(c.P8.go('\u00a37.99'), 'Unlock real-rig control  \u00b7  \u00a37.99')

    /* One tip, and it does not advertise a second that was never written. */
    assert.equal(c.P5.count, 'QUICK TIP')
    assert.equal(c.P9.head, 'You\u2019re connected.')
    assert.equal(c.REPLAY, 'Show the walkthrough')

    /*
     * THE HYPHENS, which are the whole reason this test is this pedantic. Four
     * lines use a plain hyphen where an em dash would be the typographic
     * choice. That was his choice and it is not ours to improve.
     */
    for (const line of [
      c.CHAIN[2].phoneBody,
      c.D3.why[2].body,
      c.D3.note,
      c.P1.sub,
      c.P5.body,
      c.P5.foot,
      c.P6.yes
    ]) {
      assert.ok(!/[\u2014\u2013]/.test(line), `an em or en dash crept into: ${line}`)
    }
    assert.equal(c.CHAIN[2].phoneBody, 'Your remote - nearby or away')
    assert.equal(c.P6.yes, 'Yes - sign in to connect', 'the button promises a scanner that does not exist')
    assert.equal(c.P5.body, 'Tap toggles the block. Press and hold to choose channels A-D.')
    /* And the hold tip's card on an AM4 (shared/am4-boost.mjs), P5's own sentences with the amp's boost said: his plain hyphen kept, no dash brought in, and P5's own sentence kept whole where it keeps one. */
    {
      const boost = await import('../shared/am4-boost.mjs')
      for (const line of [boost.COACH_BODY_AM4, boost.COACH_DONE_AM4]) {
        assert.equal(typeof line, 'string', 'one of the AM4 card’s sentences is gone')
        assert.ok(!/[\u2014\u2013]/.test(line), `an em or en dash crept into: ${line}`)
      }
      assert.ok(boost.COACH_BODY_AM4.endsWith('Press and hold to choose channels A-D.'), 'the AM4’s card lost P5’s own channels sentence, or its hyphen')
      assert.ok(boost.COACH_DONE_AM4.startsWith('Hold any block to pick its channel.'), 'the AM4’s card lost P5’s own hold sentence')
    }

    /* Wi-Fi keeps its capital and its hyphen. */
    assert.match(c.D3.why[2].body, /home Wi-Fi$/, 'Wi-Fi was rewritten')

    /*
     * AND THE LINES THAT CLAIM SOMETHING ARE FUNCTIONS, not strings. Each of
     * these names a fact — which unit answered, how many presets, whether a
     * phone arrived — and the one moment this screen exists for is somebody
     * deciding whether the app works. A typed-out "FM3 found" has answered that
     * question before asking the hardware.
     */
    for (const [name, fn] of [
      ['D2.found', c.D2.found],
      ['D2.detail', c.D2.detail],
      ['D5.status', c.D5.status],
      ['P4.go', c.P4.go],
      ['P8.verified', c.P8.verified],
      ['P9.tag', c.P9.tag],
      ['P9.status', c.P9.status]
    ]) {
      assert.equal(typeof fn, 'function', `${name} is a fixed string, so it can claim something untrue`)
    }
    assert.equal(c.D2.found('FM9'), 'FM9 found')
    assert.equal(c.D2.detail({ firmware: '8.02', presets: 512 }), 'USB  \u00b7  firmware 8.02  \u00b7  512 presets')
    /* And they say less rather than inventing, when a fact is missing. */
    assert.equal(c.D2.detail({}), 'USB')
    assert.equal(c.D5.status({ unit: 'FM3', phone: false }), 'FM3 on USB')
    assert.equal(c.D5.status({ unit: null, phone: true }), 'Phone or tablet connected')
  })

  /*
   * REPLAYING THE WALKTHROUGH IS NOT A FIRST RUN.
   *
   * "I'm signed in and went to settings to restart the tutorial to get the
   * screenshots. Now my only option is to start the demo again, which made me
   * re sign in again to unlock."
   *
   * Two faults, one screen. Asking to see it again set the app to signed-out
   * on the way — which left the walkthrough's own exits as the only way back
   * in. And every one of those exits is a SETUP step: pick a demo unit, scan
   * a code, buy the unlock. The one that looked like a way forward started
   * the demo, which takes somebody off the rig they were driving.
   */
  test('replaying the walkthrough changes nothing about who is signed in', () => {
    const app = readFileSync(new URL('../mobile/App.js', import.meta.url), 'utf8')
    const onb = readFileSync(new URL('../mobile/src/screens/Onboarding.js', import.meta.url), 'utf8')

    const replay = app.match(/onReplay=\{\(\) => \{[^}]*\}/)
    assert.ok(replay, 'Settings can no longer ask for the walkthrough again')
    assert.ok(
      !/setAuth\(/.test(replay[0]),
      'asking to see the walkthrough again still changes who is signed in'
    )
    assert.match(replay[0], /setReplaying\(true\)/, 'a replay is no longer told apart from a first run')

    /* And a replay carries a door that does nothing but close. */
    assert.match(app, /replay=\{replaying\}/, 'the walkthrough is not told it is a replay')

    /*
     * AND IT HAS TO ACTUALLY APPEAR, which the first version of this test
     * forgot to check and therefore shipped broken.
     *
     * "When you click it you feel the haptic feedback, but then it doesn't go
     * to the screen." The branch read `auth === 'out' && !seenWalk`, which was
     * only ever true for a replay because asking for one ALSO set the app to
     * signed-out — the very thing that cost somebody their unlock and was
     * taken out here. Remove that and a signed-in person flips the flag into a
     * condition that stays false.
     *
     * So: the walkthrough being up is that flag's business alone. Checking
     * that setAuth is gone is worth nothing without this beside it.
     */
    /*
     * Now `=== false` rather than `!seenWalk`, because the flag has a third
     * value. It starts NULL — storage has not answered — and the spinner
     * covers that, so a brand-new install no longer flashes the sign-in
     * screen while the two reads that decide the opening race each other.
     * `!null` would have drawn the walkthrough on that guess instead, which
     * is the same fault pointing the other way.
     */
    assert.match(
      app,
      /\) : seenWalk === false \? \(/,
      'the walkthrough is gated on something other than the flag alone, so a replay flips it and nothing happens'
    )
    assert.match(app, /const \[seenWalk, setSeenWalk\] = useState\(null\)/, 'the walkthrough flag guesses again instead of waiting')
    assert.match(
      app,
      /\{auth === 'checking' \|\| seenWalk === null \? \(/,
      'the opening screen is chosen before both answers are in'
    )
    assert.match(onb, /replay \?[^]{0,120}label=\{CLOSE\}/, 'the replay lost its way out')
    const close = app.match(/onClose=\{\(\) => \{[^}]*\}/)
    assert.ok(close, 'the walkthrough cannot be closed')
    for (const damage of ['setAuth(', 'setDemo(', 'signOut(']) {
      assert.ok(
        !close[0].includes(damage),
        `closing the walkthrough calls ${damage}, so looking at it costs something`
      )
    }
  })

  /*
   * A WAY BACK TO AN ACCOUNT FROM INSIDE THE APP.
   *
   * "I am logged in and it shows this screen and says I still need to unlock.
   * There is no way to login with user name and password after you are in the
   * app on the demo."
   *
   * The demo has no session at all, so the unlock it is shown is the right
   * one — and there was no way from there to say "I already have an account".
   * Setup offered Sign out, which is no use to somebody with nothing to sign
   * out of, and the Unlock sheet offered Restore, which asks the STORE a
   * different question entirely.
   */
  test('an account can be signed into from inside the app, not only on the way in', () => {
    const app = readFileSync(new URL('../mobile/App.js', import.meta.url), 'utf8')
    const settings = readFileSync(new URL('../mobile/src/screens/Settings.js', import.meta.url), 'utf8')
    const paywall = readFileSync(new URL('../mobile/src/screens/Paywall.js', import.meta.url), 'utf8')

    /* All four doors, from the one handler — Setup, both unlock screens, and
       the walkthrough's, which got a paywall of its own when its Unlock
       button stopped merely advancing to the next step. */
    assert.equal(
      (app.match(/onSignIn=\{toSignIn\}/g) || []).length,
      3,
      'the sign-in route is no longer wired to Setup and both unlock screens'
    )
    /*
     * The walkthrough's door goes through the same handler, and out of the
     * walkthrough first. On toSignIn alone it did nothing visible: the
     * walkthrough is drawn ahead of the sign-in screen, so setting auth to
     * 'out' behind it changed nothing on screen.
     */
    assert.match(
      app,
      /onSignIn=\{\(\) => \{\s*markWalkthrough\(\)\s*setSeenWalk\(true\)\s*setReplaying\(false\)\s*toSignIn\(\)/,
      'the walkthrough’s sign-in leaves the walkthrough standing again'
    )
    assert.match(app, /const toSignIn = \(\) => \{/, 'the sign-in route is gone')
    /* Bluetooth is told on the way, with the one brace pair that may sit inside (lib/bluetooth, allowBluetooth). */
    assert.match(app, /const toSignIn = \(\) => \{[\s\S]{0,900}?setAuth\('out'\)\s*\}/, 'it no longer lands on the sign-in screen')
    /* It leaves the demo, because somebody heading for an account is heading
       for a real rig. */
    assert.match(app, /const toSignIn = \(\) => \{[^}]*setDemo\(false\)/, 'the demo keeps answering after leaving for an account')
    /* And it destroys nothing on the way: a phone paired by code keeps its
       session if the person backs out of the form. */
    assert.ok(
      !/const toSignIn = \(\) => \{[^}]*signOut\(/.test(app),
      'the sign-in route signs out first, so backing out of it costs a pairing'
    )

    for (const [name, file] of [['Settings', settings], ['Paywall', paywall]]) {
      assert.match(file, /onSignIn/, `${name} no longer offers a way to sign in`)
    }
    assert.match(settings, /label="Sign in with an email and password"/, 'Settings lost the sign-in button')
    /* The paywall's says it in his words, the same at both ends: "also add
       the button that says I'm already unlocked, sign in". */
    assert.match(paywall, /label=\{ALREADY_UNLOCKED\}/, 'Paywall lost the sign-in button')
    assert.match(src, /\{ALREADY_UNLOCKED\}/, 'the browser’s unlock page has no way to sign in')
    assert.match(readFileSync(new URL('../shared/onboarding.mjs', import.meta.url), 'utf8'), /ALREADY_UNLOCKED = 'I’m already unlocked - sign in'/, 'the words moved')

    /*
     * And Setup stops claiming a session that is not there. `account` is null
     * both before the question is asked and when nobody is signed in; the old
     * line read "Signed in." for both, which is what the demo showed.
     */
    assert.ok(
      !settings.includes("'Signed in.'"),
      'Setup still says "Signed in." when there may be no account at all'
    )
    assert.match(settings, /setAsked\(true\)/, 'Setup answers before the account service has')
  })

  /*
   * A WAY IN THAT DOES NOT NEED A RUNNING COMPUTER.
   *
   * "Add login by email and password. I can't login to get my iPad
   * screenshots."
   *
   * The walkthrough's only door was a pairing code, and a pairing code comes
   * off a computer app that is running right now. Somebody already signed in
   * on another handset has no code and no way to say so — the walkthrough
   * offered them the demo and nothing else, which is being locked out of an
   * account they already have.
   *
   * It hands over to the sign-in screen rather than growing its own email and
   * password form: that screen already signs in, creates an account and
   * resets a password, and a second copy of all three would drift from it.
   */
  /*
   * THE EDIT SCREEN SAYS WHERE YOU ARE.
   *
   * "Can we show what preset name and scene they're on... maybe we don't even
   * say the word changes land on, just show the preset name and scene name
   * that they're currently on."
   *
   * It read "Changes land in scene 8 — Lead Mid…": three words explaining the
   * screen, then out of room for the part that identifies anything, and the
   * preset never named at all. Somebody deciding whether to save could not
   * tell from this screen what they were about to save over.
   */
  test('the Edit screen names the preset and the scene it is editing', () => {
    const edit = readFileSync(new URL('../mobile/src/screens/Edit.js', import.meta.url), 'utf8')

    /* The STRINGS, not the word anywhere in the file — the comment above the
       header quotes the old line, and a test that cannot tell a quotation
       from the thing itself makes the history unwritable. Same trap the
       coach mark's "Try it" comment fell into. */
    for (const gone of ["'Changes land in the preset'", 'Changes land in scene ${']) {
      assert.ok(
        !edit.includes(gone),
        'the Edit header still explains itself instead of saying where you are'
      )
    }
    assert.match(edit, /presetLabel\(preset\)/, 'the Edit header does not name the preset')
    assert.match(edit, /Scene \$\{scene \+ 1\}/, 'the Edit header does not name the scene')

    /* A unit with no scenes is not given a scene line to be wrong about. */
    assert.match(
      edit,
      /caps\?\.hasScenes === false \? null :/,
      'a unit without scenes is shown a scene line anyway'
    )

    /* And a preset still being read says nothing rather than "Untitled",
       the same dodge the Play screen uses. */
    assert.match(
      edit,
      /preset\?\.pending && !preset\?\.name \? '…'/,
      'a preset mid-read is named "Untitled" for a moment, which is a lie'
    )
  })

  test('the walkthrough lets somebody with an account in without a pairing code', () => {
    const onb = readFileSync(new URL('../mobile/src/screens/Onboarding.js', import.meta.url), 'utf8')
    const app = readFileSync(new URL('../mobile/App.js', import.meta.url), 'utf8')

    assert.match(onb, /onAccount/, 'the walkthrough no longer offers an account')
    /* On the choice screen it is a footnote link now, not a full-width
       button — his mockup — so the shape to look for is the link's. */
    assert.match(
      onb,
      /label: P3\.signIn[^]{0,80}onAccount\?\.\(\)/,
      'the account button is gone from the pairing screen, or wired to something else'
    )
    assert.match(
      app,
      /onAccount=\{\((?:way)?\) => \{[^]{0,400}setAuth\('out'\)/,
      'the account route no longer lands on the sign-in screen'
    )
    /* Marked seen on the way past, like every other exit. Sending somebody
       back to the start of a flow they just walked out of reads as the app
       forgetting what they did. */
    assert.match(
      app,
      /onAccount=\{\((?:way)?\) => \{\s*markWalkthrough\(\)/,
      'walking out to the account screen does not mark the walkthrough seen'
    )

    /* And the screen it lands on really does take an email and a password. */
    const signIn = readFileSync(new URL('../mobile/src/screens/SignIn.js', import.meta.url), 'utf8')
    for (const needed of ['placeholder="Email"', 'placeholder="Password"', 'secureTextEntry']) {
      assert.ok(signIn.includes(needed), `the sign-in screen lost ${needed}`)
    }
  })

  /*
   * THE COACH MARK, AND THE PROMISE IN ITS OWN LAST LINE.
   *
   * "This tip appears here - exactly when the gesture becomes useful."
   *
   * So it is not a screen in the walkthrough and not a first-launch dialog.
   * It is drawn on Play, among the blocks, and only on a preset where the
   * hold it describes actually does something — which is the same condition
   * the grid uses to decide whether to wire the hold at all. Teaching a
   * gesture that is wired to `undefined` is worse than teaching nothing.
   */
  test('a cab write that throws part way re-reads the cab, in both apps', () => {
    /* A thrown write is not a no: the bank had moved, and the panel kept the
       old one, so the next pick into the old bank skipped the bank write. */
    const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ')
    const con = strip(readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8'))
    const edit = strip(readFileSync(new URL('../mobile/src/screens/Edit.js', import.meta.url), 'utf8'))
    for (const [where, src, end] of [
      ['browser', con, 'const swapModel = async'],
      ['phone', edit, 'const swap = async']
    ]) {
      const body = src.slice(src.indexOf('const applyCab = async'), src.indexOf(end))
      assert.ok(body.length > 100, `the ${where}'s applyCab moved; this check reads it`)
      const caught = body.slice(body.indexOf('} catch (err) {'), body.indexOf('throw err'))
      assert.ok(caught.length > 0, `the ${where}'s cab pick has no catch round its writes`)
      assert.match(caught, /cabLost\(before, /, `the ${where} keeps the old cab numbers after a write threw`)
      assert.match(caught, /readCab\(\(\) => cabState\(/, `the ${where} does not read the cab again after a write threw`)
    }
  })

  test('the channel tip waits for a preset where the hold does something', () => {
    const stage = readFileSync(new URL('../mobile/src/screens/Stage.js', import.meta.url), 'utf8')
    const coach = readFileSync(new URL('../mobile/src/components/Coach.js', import.meta.url), 'utf8')

    assert.match(
      stage,
      /const holdDoesSomething =[^\n]*chain === 'ok'[^\n]*blocks\.length > 0[^\n]*channels\?\.length > 1/,
      'the tip no longer waits for blocks with channels to hold'
    )
    assert.match(stage, /if \(!holdDoesSomething\) return undefined/, 'the tip is offered before the gesture works')
    assert.match(stage, /coachSeen\(\)\.then/, 'the tip no longer asks whether it has been seen')
    assert.match(stage, /markCoach\(\)/, 'the tip is not remembered, so it returns every launch')
    assert.match(
      stage,
      /if \(picking && coach && coachStage !== 'done'\) \{\s*markCoach\(\)\s*setCoachStage\('done'\)/,
      'the tip does not notice somebody has done the very thing it asked for'
    )
    /* "Try it" and "Skip" did the same thing; Try it waits for the hold now. */
    assert.match(stage, /onTry=\{tryCoach\}/, 'Try it closes the tip, the same as Skip')
    assert.match(stage, /setCoachStage\('trying'\)/, 'Try it does not wait for the hold')

    /* Its own key. Sharing the walkthrough's would let finishing the
       walkthrough cancel a tip that had never been drawn. */
    const lib = readFileSync(new URL('../mobile/src/lib/coach.js', import.meta.url), 'utf8')
    assert.match(lib, /fractal\.coach\./, 'the tip lost its own storage key')
    assert.ok(
      !/fractal\.walkthrough/.test(lib),
      'the tip shares the walkthrough key, so finishing one silences the other'
    )

    /* And not one word of it is typed into the component. */
    assert.match(coach, /import \{ P5 \} from '\.\.\/lib\/onboarding'/, 'the tip stopped reading the copy file')
    for (const typed of ['Hold a block', 'Try it', 'QUICK TIP', 'Press and hold']) {
      assert.ok(
        !coach.includes(typed),
        `"${typed}" is typed into Coach.js, so his wording can drift from the copy file`
      )
    }
  })

  /* ------------------------------------------------------------------ */
  /* Settings → Colours, in the browser                                   */
  /* ------------------------------------------------------------------ */

  /*
   * "Additionally i want to make a section where a user can edit the colors of
   * the blocks/presets and effects. Let's figure out the best way to implement
   * that as well. Maybe even make some preset themes?" The phone's page came
   * first (test/mobile.mjs holds it); these hold the browser's, the way the
   * rest of this file holds the browser's screens: App.jsx read as text, and
   * the page itself drawn.
   */
  test('the browser’s Settings has a Colours row under Play screen, and the page it opens', () => {
    const front = src.slice(src.indexOf('setup-account-card'), src.indexOf("setupPage === 'appearance' ? ("))
    const play = front.slice(front.indexOf('<SetupGroup title="Appearance"'))
    assert.ok(play.length > 200, 'the Play screen section moved; this check reads it')
    assert.match(
      play,
      /title="Tiles & scenes"[\s\S]*?<SetupRow key="colours" title="Colors" status=\{coloursStatus\(\{ unitName: device\?\.short \|\| device\?\.name \|\| undefined, capabilities: device\?\.capabilities \}\)\} onClick=\{\(\) => setSetupPage\('colours'\)\} \/>[\s\S]*?<Theme \/>/,
      'the Colours row is not between Tiles & scenes and light or dark, as on the phone'
    )
    assert.match(src, /\n  colours: 'Colors',\n/, 'the Colours page has no name of its own in SETUP_PAGES')
    /*
     * WRITTEN ONCE, AND NOWHERE ELSE — not in a comment either. This file reads
     * App.jsx as text and takes the first hit for a page's condition; a second
     * one higher up, even inside a comment, hands every check the wrong block.
     */
    assert.equal(src.split("setupPage === 'colours'").length, 2, 'the Colours page condition is written more than once, or not at all')
    const at = src.indexOf("{setupPage === 'colours' ? (")
    assert.ok(at > src.indexOf("{setupPage === 'appearance' ? ("), 'the Colours page is not after Tiles & scenes')
    const page = src.slice(at, src.indexOf("{setupPage === 'phone'", at))
    /* The page head every page has (components/SetupHead): ‹ Settings one step back, Done straight to Play. */
    assert.match(page, /<SetupHead back=\{upLabel\('colours'\)\} onBack=\{\(\) => setSetupPage\(upFrom\('colours'\)\)\} onDone=\{leaveSettings\}/, 'the Colours page has no way back to Settings, or no Done')
    assert.match(src, /const SETUP_PARENT = \{[^}]*\}/)
    assert.ok(!/colours:/.test(src.match(/const SETUP_PARENT = \{[^}]*\}/)[0]), 'the Colours page sits under another page, so its way back does not say ‹ Settings')
    assert.match(page, /title=\{SETUP_PAGES\.colours\}/, 'the Colours page has no title')
    assert.match(page, /<Colours blocks=\{blocks\} sceneNames=\{sceneNames\} preset=\{presetHere\} capabilities=\{device\?\.capabilities\} icons=\{icons\} onApplied=\{leaveSettings\} \/>/, 'the page is not handed the preset’s effects, the scene names, the preset that is loaded, the unit’s scene count and the pictures setting')
    /* The row's line is redrawn when the look or the unit changes. */
    assert.match(src, /\n  useLooks\(\)\n/, 'the Colours row keeps saying the look it said when Settings opened')
  })

  test('the browser’s Colours page picks a look in one click, puts it on with Apply and closes onto Play with Undo for a moment, and asks before putting colours back', () => {
    const page = readFileSync(new URL('../src/components/Colours.jsx', import.meta.url), 'utf8')
    /* "Instead of saying undo, say apply, and that's how they make the change" (5 November 2026): a click picks, and changes nothing. */
    const body = page.slice(page.indexOf('export default function Colours('), page.indexOf('\nfunction LookCard('))
    assert.match(body, /const pick = \(id\) => setChosen\(pickLook\(id, wearing\)\)/, 'a look card does not pick')
    assert.match(body, /const picked = pickLook\(chosen, wearing\)/, 'the look worn can stay picked')
    assert.equal(body.split('applyLook(').length, 2, 'a look is put on somewhere other than Apply')
    assert.doesNotMatch(body, /wearLook\(|setLook\(/, 'the page puts a look on before Apply')
    /* Apply: worn and kept, the pick gone, Settings closed onto Play, and Undo there. */
    assert.match(body, /const apply = \(\) => \{\s+const offer = applyLook\(picked\)\s+setChosen\(null\)\s+if \(offer\) offerUndo\(offer\)\s+onApplied\?\.\(\)\s+\}/, 'Apply does not put the look on, offer Undo and close Settings')
    assert.match(body, /\{picked \? <LookApply id=\{picked\} onApply=\{apply\} \/> : null\}/, 'the Apply bar is not there while a look is picked')
    assert.match(page, /<button type="button" className="primary" onClick=\{onApply\}>\s*Apply\s*<\/button>/)
    assert.match(body, /useEffect\(\(\) => offerUndo\(null\), \[\]\)/, 'coming back to the page leaves an old Undo up over Play')
    /* Below everything else on the page, so its arriving moves nothing under the pointer. */
    assert.ok(page.indexOf('<LookApply') > page.indexOf('Put every color back'), 'the Apply bar is drawn above part of the page')
    /* Undo over Play for UNDO_MS, two seconds, held while the pointer is on it, and Undo wears the last look again. */
    const undo = page.slice(page.indexOf('export function LookUndo('))
    assert.match(undo, /const from = offer \? Math\.max\(offer\.at, letGo\) : 0/)
    assert.match(undo, /setTimeout\(\(\) => offerUndo\(null\), Math\.max\(0, from \+ UNDO_MS - Date\.now\(\)\)\)/, 'Undo does not go after UNDO_MS')
    assert.match(undo, /if \(!offer \|\| held\) return undefined/, 'Undo goes from under the pointer')
    assert.match(undo, /setLook\(offer\.was\)\s+offerUndo\(null\)/, 'Undo does not put the last look back on, or stays after')
    assert.match(readFileSync(new URL('../src/lib/colourPage.js', import.meta.url), 'utf8'), /\nexport const UNDO_MS = 2000\n/, '"have the undo card pop-up for two seconds"')
    /* Drawn by App over Play, out of sight while Settings is open; Apply closes Settings as Done does. */
    assert.match(src, /<LookUndo hidden=\{sheet !== null\} \/>/, 'the Undo card is not over Play, or not only over Play')
    assert.match(src, /<Colours [^>]*onApplied=\{leaveSettings\} \/>/, 'Apply does not close Settings onto Play')
    /* Each card a radio button, the whole card its label; checked is the pick, or the one worn while nothing is picked. */
    assert.match(page, /\{LOOKS\.map\(\(look\) => \(\s*<LookCard\s+key=\{look\.id\}\s+look=\{look\}\s+on=\{look\.id === \(picked \|\| wearing\)\}\s+wearing=\{look\.id === wearing\}\s+picked=\{look\.id === picked\}\s+onPick=\{\(\) => pick\(look\.id\)\}\s+\/>/)
    assert.match(page, /\{picked \? <span className="colours-look-on">Picked<\/span> : wearing \? <span className="colours-look-on">✓ Wearing<\/span> : null\}/, 'the cards do not say which is picked and which is worn')
    assert.match(page, /<input\s+type="radio"\s+name="colours-look"/, 'a look card is not a radio button')
    /* Putting colours back is never one click from the page. */
    assert.equal(page.split('resetAll()').length, 2, 'Put every colour back happens somewhere other than its confirm')
    assert.equal(page.split('clearYours()').length, 2, 'Clear them happens somewhere other than its confirm')
    assert.match(page, /onClick=\{\(\) => setAsking\('all'\)\}/)
    assert.match(page, /onClick=\{\(\) => setAsking\('yours'\)\}/)
    assert.match(page, /<button type="button" data-first="yes" onClick=\{\(\) => setAsking\(null\)\}>\s*Keep mine/, 'a stray Enter on the question puts the colours back rather than keeping them')
    /* The scenes in one write either way; a tile opens the sheet. */
    assert.match(page, /onChange=\{\(\) => chooseScenes\(false\)\}/)
    assert.match(page, /onChange=\{\(\) => chooseScenes\(true\)\}/)
    assert.match(page, /onClick=\{\(\) => setPainting\(familyTarget\(spelt\[f\] \|\| f\)\)\}/, 'an effect tile does not open the colour sheet')
    assert.match(page, /onClick=\{\(\) => setPainting\(sceneTarget\(i, \{ preset, called: sceneNames\?\.\[i\] \}\)\)\}/, 'a scene tile does not open the colour sheet, with the preset that is loaded and the scene’s own name')
    /* As many scenes as the unit has: an AM4's four, not eight — and the count of your own colours, and the choice, are of those four. */
    assert.match(page, /const sceneCount = pageSceneCount\(capabilities\)/)
    assert.match(page, /Array\.from\(\{ length: sceneCount \}/, 'the page draws eight scenes whatever the unit has')
    assert.match(page, /const own = ownColourCount\(\{ scenes: sceneCount \}\)/, 'the page counts scenes the unit does not have')
    assert.match(page, /const allRed = scenesAllRed\(sceneCount\)/)
    /* Both ways a switched-off effect is drawn, each beside a tile drawn that way. */
    assert.match(page, /<OffChoice\s+mode="colour"\s+label="Keep their color"/)
    assert.match(page, /<OffChoice mode="grey" label="Gray when off"/)
    assert.match(page, /data-off=\{mode === 'grey' \? 'grey' : undefined\}/)
    assert.match(page, /setOffMode\(mode\)/)
  })

  test('the browser’s looks, run: a click only picks, Apply puts it on and closes Settings, and Undo over Play is up two seconds and puts the last look back', async () => {
    const c = await coloursOnABench()
    const page = readFileSync(new URL('../src/components/Colours.jsx', import.meta.url), 'utf8')
    const { transformSync } = await import('esbuild')
    const h = (type, props, ...children) => ({ type: typeof type === 'function' ? type.name : type, props: props || {}, children: children.flat() })
    const words = (el) => (el == null || typeof el === 'boolean' ? '' : typeof el !== 'object' ? String(el) : el.children.map(words).join(' '))
    const find = (el, is) => (el && typeof el === 'object' ? (is(el) ? el : el.children.map((x) => find(x, is)).find(Boolean)) : null)
    const js = (text) => transformSync(text, { loader: 'jsx', jsx: 'transform', jsxFactory: 'h' }).code
    c.looks.setLook('fractalremote')

    /* The page's own pick and Apply, by their real source: a click picks and changes nothing; Apply wears, keeps, offers Undo and closes. */
    const body = page.slice(page.indexOf('export default function Colours('), page.indexOf('\nfunction LookCard('))
    const handlers = body.slice(body.indexOf('  const pick = (id) =>'), body.indexOf('\n  }\n', body.indexOf('  const apply = () =>')) + 4)
    assert.ok(handlers.includes('const apply = () =>'), 'the page’s pick and Apply moved; this check reads them')
    const offered = []
    let closed = 0
    let chosen = null
    const run = (wearing) =>
      new Function('h', 'pickLook', 'applyLook', 'offerUndo', 'onApplied', 'wearing', 'setChosen', 'picked', `${js(handlers)}\nreturn { pick, apply }`)(
        h, c.page.pickLook, c.page.applyLook, (o) => offered.push(o), () => closed++, wearing, (v) => (chosen = v), c.page.pickLook(chosen, wearing)
      )
    run(c.looks.lookId()).pick('sunlight')
    assert.equal(chosen, 'sunlight', 'a click does not pick the look')
    assert.equal(c.looks.lookId(), 'fractalremote', 'a click put the look on before Apply')
    assert.deepEqual([offered.length, closed], [0, 0], 'a click offered Undo or closed Settings')
    run(c.looks.lookId()).pick('fractalremote')
    assert.equal(chosen, null, 'the look already worn stays picked, and Apply would change nothing')
    run(c.looks.lookId()).pick('sunlight')
    run(c.looks.lookId()).apply()
    assert.equal(c.looks.lookId(), 'sunlight', 'Apply did not put the look on')
    assert.equal(chosen, null, 'the pick is still up after Apply')
    assert.equal(closed, 1, 'Apply does not close Settings onto Play')
    assert.deepEqual([offered.length, offered[0]?.was, offered[0]?.now], [1, 'fractalremote', 'sunlight'], 'Apply does not offer Undo over Play')

    /* The first frame of the page: no Apply bar with nothing picked, and the look worn says so. */
    const drawn = c.draw(c.Colours, {})
    assert.ok(!drawn.includes('colours-apply'), 'the Apply bar is up with nothing picked')
    assert.match(drawn, /Sunlight<\/span><span class="colours-look-on">✓ Wearing/, 'the look worn does not say so')

    /* Undo over Play, by its real source, with its own hooks and a clock that only moves when told. */
    const clock = { t: 0, timers: [] }
    const tick = (to) => {
      clock.t = to
      for (const t of clock.timers.filter((x) => x.at <= to && !x.gone)) {
        t.gone = true
        t.fn()
      }
    }
    const slots = []
    const effects = []
    let s = 0
    let e = 0
    const pending = []
    const hooks = {
      useState: (first) => {
        const k = s++
        if (!(k in slots)) slots[k] = first
        return [slots[k], (v) => (slots[k] = typeof v === 'function' ? v(slots[k]) : v)]
      },
      useEffect: (fn, deps) => {
        const k = e++
        const was = effects[k]
        if (!was || deps.some((d, j) => !Object.is(d, was.deps[j]))) pending.push(() => {
          was?.cleanup?.()
          effects[k] = { deps, cleanup: fn() }
        })
      },
      useSyncExternalStore: (watch, get) => get()
    }
    const undoText = page.slice(page.indexOf('let undo = null'))
    const b = new Function(
      'h', 'useState', 'useEffect', 'useSyncExternalStore', 'LOOKS', 'UNDO_MS', 'setLook', 'setTimeout', 'clearTimeout', 'Date',
      `${js(undoText.replace(/^export function /gm, 'function '))}\nreturn { LookUndo, offerUndo }`
    )(
      h, hooks.useState, hooks.useEffect, hooks.useSyncExternalStore, c.LOOKS, c.page.UNDO_MS, c.looks.setLook,
      (fn, ms) => {
        const t = { fn, at: clock.t + ms }
        clock.timers.push(t)
        return t
      },
      (t) => t && (t.gone = true),
      { now: () => clock.t }
    )
    const draw = (props = {}) => {
      s = 0
      e = 0
      const out = b.LookUndo(props)
      pending.splice(0).forEach((f) => f())
      return out
    }
    assert.equal(c.page.UNDO_MS, 2000, '"have the undo card pop-up for two seconds"')
    assert.equal(draw(), null, 'Undo is over Play before anything was applied')
    clock.t = 5000
    b.offerUndo({ was: 'fractalremote', now: 'sunlight', at: 5000 })
    assert.equal(draw({ hidden: true }), null, 'Undo shows under a sheet, or over Settings')
    const card = draw()
    assert.match(words(card), /Now: Sunlight/, 'no Undo over Play after Apply')
    tick(6999)
    assert.ok(draw(), 'Undo went before its two seconds')
    tick(7000)
    assert.equal(draw(), null, 'Undo is still up after two seconds')
    /* Undo puts the last look back on, and goes. */
    c.looks.setLook('stompbox')
    clock.t = 9000
    b.offerUndo({ was: 'sunlight', now: 'stompbox', at: 9000 })
    find(draw(), (el) => el.type === 'button').props.onClick()
    assert.equal(c.looks.lookId(), 'sunlight', 'Undo did not put the last look back on')
    assert.equal(draw(), null, 'the Undo card stays after Undo')
    /* And its timer goes with it: nothing left to fire into a page that has moved on. */
    for (const fx of effects) fx?.cleanup?.()
    assert.ok(clock.timers.every((t) => t.gone), 'a timer of the Undo card outlives it')
    c.looks.setLook('fractalremote')
  })

  test('the browser’s colour sheet: the arrows move between the swatches, Enter uses one, Escape is only Cancel', () => {
    const sheet = readFileSync(new URL('../src/components/ColourSheet.jsx', import.meta.url), 'utf8')
    /* The swatches are a row of radio buttons, one Tab stop for the lot. */
    assert.match(sheet, /role="radiogroup"/)
    assert.match(sheet, /role="radio"\s+aria-checked=\{chosen\}/)
    assert.match(sheet, /tabIndex=\{i === at \? 0 : -1\}/, 'every swatch is its own Tab stop')
    assert.match(sheet, /ArrowRight: i \+ 1,\s+ArrowLeft: i - 1,\s+ArrowDown: i \+ across,\s+ArrowUp: i - across/, 'the arrows do not move between the swatches')
    assert.match(sheet, /choose\(swatches\[next\]\.fill\)\s+items\[next\]\.focus\(\)/, 'an arrow moves the focus without picking, or picks without moving')
    assert.match(sheet, /if \(e\.key === 'Enter'\) \{\s+e\.preventDefault\(\)\s+const s = swatches\[i\]\s+use\(s\.fill === base \? pick : s\.fill\)/, 'Enter does not use the swatch it is on')
    /* Escape is Cancel and goes no further: Settings must not go back a page under the panel. */
    const panel = sheet.slice(sheet.indexOf('export function ColourPanel'), sheet.indexOf('export default function ColourSheet'))
    assert.match(panel, /if \(e\.key === 'Escape'\) \{\s+e\.preventDefault\(\)\s+e\.stopPropagation\(\)\s+close\(\)/, 'Escape reaches the Settings sheet under the panel')
    assert.match(panel, /panel\?\.addEventListener\('keydown', key\)/, 'the panel’s keys are not its own')
    assert.match(panel, /cameFrom\.current\?\.focus\?\.\(\{ preventScroll: true \}\)/, 'the focus is not given back to the tile that opened the panel')
    assert.match(panel, /createPortal\(/, 'the panel is drawn inside the Settings sheet rather than over it')
    /* A line, never a block. */
    assert.match(sheet, /\{warning \|\| ''\}/)
    assert.ok(!/disabled=\{[^}]*warning/.test(sheet), 'the warning blocks Use it')
    assert.match(sheet, /<button type="button" className="primary" disabled=\{refused \|\| !pick\} onClick=\{\(\) => use\(pick\)\}>\s*Use it/)
    /* Any colour, made readable first, with a line that says so. */
    assert.match(sheet, /const got = freePick\(text, \{ scene, offered: swatches\.map\(\(s\) => s\.fill\) \}\)/, 'a free pick is used as picked')
    assert.match(sheet, /<input\s+type="color"/, 'there is no colour picker')
    assert.match(sheet, /if \(!free \|\| free\.fill !== base\) return ''\s+return freePickSaid\(free\)/, 'a moved or refused pick is not said')
    /* Said under the box, where the eye is while typing: the line under the tiles has scrolled away by then on a small window. */
    assert.match(sheet, /<p className="colour-any-said" aria-live="polite">\s+\{String\(any \|\| ''\)\.trim\(\) && !freePick\(any\) \? FREE_PICK_WORDS\.notYet : movedSaid\(free, base\)\}/, 'why a free pick moved, or was refused, is not said beside the box')
    assert.ok(!/colour-free-said/.test(sheet), 'the reason is said up under the tiles again, out of sight while the box is in use')
    /* Lighter and Darker rest where they have nothing left, as on the phone. */
    assert.match(sheet, /disabled=\{step <= -steps\.darker\.length\}/)
    assert.match(sheet, /disabled=\{step >= steps\.lighter\.length\}/)
  })

  test('the browser’s Colours page, drawn: six looks, the unit’s own effects, eight scenes, two ways off', async () => {
    const c = await coloursOnABench()
    c.setDevice('browser')
    c.looks.setColourUnit('am4')
    const props = { blocks: [{ slug: 'input' }, { slug: 'drive1' }, { slug: 'drive2' }, { slug: 'delay1' }, { slug: 'output' }], sceneNames: ['Clean'], icons: false }
    const cardsOf = (html) => [...html.matchAll(/<div class="colours-look"( data-on="yes")? data-look-card="(\w+)">([\s\S]*?)<\/span><\/div>/g)]
    /* Nobody chose yet: the default, Fractal Remote, is the one worn, and first (19 October 2026). */
    assert.deepEqual(cardsOf(c.draw(c.Colours, props)).filter((m) => m[1]).map((m) => m[2]), ['fractalremote'], 'the default look is not the one marked')
    /* The rest of the page in Match my unit, which an AM4 draws in its own colours. */
    c.looks.setLook('unit')
    const drawn = c.draw(c.Colours, props)

    /* Six cards, in the page's order, the one worn marked, each with five of Play's tiles. */
    const cards = cardsOf(drawn)
    assert.deepEqual(cards.map((m) => m[2]), [...c.page.LOOK_ORDER], 'the looks are not the six, in order')
    assert.equal(cards[0][2], 'fractalremote', 'Fractal Remote, the default, is not first')
    assert.equal(cards[1][2], 'unit', 'Match my unit is not straight after Fractal Remote')
    assert.deepEqual(cards.filter((m) => m[1]).map((m) => m[2]), ['unit'], 'the look worn is not the one marked')
    for (const m of cards) {
      assert.equal((m[3].match(/class="gig-block on"/g) || []).length, 4, `${m[2]}: the card does not show Drive, Amp, Delay and Reverb lit`)
      assert.equal((m[3].match(/class="gig-scene current"/g) || []).length, 1, `${m[2]}: the card has no scene 1`)
    }
    /* Fractal Remote's card keeps the white letters that look always had. */
    assert.ok(!/--block-ink:#15181d/.test(cards[0][3]), 'Fractal Remote’s card has the new letters')
    /* An AM4's drive, as the AM4 draws it. */
    assert.match(cards[1][3], /--block-fill:#ce0201/, 'Match my unit’s card is not in the AM4’s colours on an AM4')

    /* The preset's effects first, each family once, without the chain's two ends. */
    const first = drawn.slice(drawn.indexOf('In this preset'), drawn.indexOf('More effects'))
    assert.deepEqual([...first.matchAll(/<span>([^<]+)<\/span><\/span><\/button>/g)].map((m) => m[1]), ['Drive', 'Delay'], 'the loaded preset’s effects are not first, or not once each')
    assert.match(drawn, /aria-expanded="false"[^>]*>More effects<\/button>/, 'the rest of the effects are not one click away')
    /* With nothing loaded, the AM4's own list — and nothing the AM4 has not got. */
    const all = c.draw(c.Colours, { blocks: [], sceneNames: [], icons: false })
    assert.ok(!/In this preset|More effects/.test(all))
    for (const name of ['Drive', 'Amp', 'Delay', 'Reverb', 'Compressor', 'Graphic EQ']) assert.match(all, new RegExp(`<span>${name}</span>`), `an AM4 is not offered its ${name}`)
    for (const name of ['Plex Delay', 'Cab', 'Multiplexer', 'Input', 'Output', 'NAM']) assert.ok(!all.includes(`<span>${name}</span>`), `an AM4 is offered ${name}`)

    /* Eight scenes, lit, all red on Match my unit, named where they have names. */
    const scenes = [...drawn.matchAll(/<button type="button" class="gig-scene current named" style="--scene-fill:(#\w+)/g)].map((m) => m[1])
    assert.deepEqual(scenes, Array(8).fill('#cc0000'), 'the eight scenes are not all red, like the unit')
    assert.match(drawn, /<span class="gig-scene-name">Clean<\/span>/)
    assert.match(drawn, /<input type="radio" name="colours-scenes" checked=""\/><span>All red, like the unit<\/span>/)

    /* Keep their colour is the default, and the grey choice shows a grey tile. */
    assert.match(drawn, /<input type="radio" name="colours-off" checked=""\/><span>Keep their color/)
    assert.match(drawn, /class="gig-block off" data-off="grey"/, 'Grey when off is not shown as it will look')

    /* The device named by what it is (CLAUDE.md): never "this phone" in a browser. */
    assert.match(drawn, /Your colors are kept in this browser\. The computer’s screen keeps its own\./)
    c.setDevice('computer')
    assert.match(c.draw(c.Colours, { blocks: [], icons: false }), /Your colors are kept on this computer\. A phone or tablet keeps its own\./)
    c.setDevice('phone')

    /* Your own colour, said on its tile; the count and Clear them under the cards. */
    c.looks.setFamily('drive', '#ff99cc')
    const mine = c.draw(c.Colours, { blocks: [{ slug: 'drive1' }], icons: false })
    assert.match(mine, /<span>Drive<\/span><\/span><span class="colours-yours">Your color<\/span>/)
    assert.match(mine, /<span>1 of your own colors on top<\/span><button type="button" class="chip">Clear them<\/button>/)
    c.looks.setColourUnit(null)
  })

  test('the browser’s colour sheet, drawn: the checked swatches named for a screen reader, Lighter and Darker, and Cancel or Use it', async () => {
    const c = await coloursOnABench()
    /* In Match my unit, whose scenes are all Fractal's red (the default is Fractal Remote since 19 October 2026). */
    c.looks.setLook('unit')
    c.looks.setColourUnit('fm3')
    const drive = c.page.familyTarget('drive')
    const sheet = c.draw(c.ColourSheet, { target: drive, chain: [], icons: false, onClose: () => {} })
    assert.match(sheet, /role="dialog" aria-modal="true" aria-label="Drive color"/)
    assert.match(sheet, /For every drive, in every preset/)
    const swatches = [...sheet.matchAll(/role="radio" aria-checked="(true|false)" aria-label="([^"]+)"[^>]*tabindex="(-?\d)"/g)]
    assert.equal(swatches.length, 24, 'an effect is not offered the twenty-four')
    assert.deepEqual(swatches.map((m) => m[2]), c.page.sheetSwatches(drive).map((s) => c.page.spokenSwatch(drive, s)), 'the swatches are not the shared ones, said the shared way')
    assert.equal(swatches[0][1], 'true', 'the unit’s own colour is not the one picked when the sheet opens')
    assert.deepEqual(swatches.map((m) => m[3]).filter((t) => t === '0'), ['0'], 'the grid is not one Tab stop')
    /* The tile, lit and unlit, before anything is pressed. */
    assert.match(sheet, /class="gig-block on" style="--block-fill:#[0-9a-f]{6}/)
    assert.match(sheet, /class="gig-block off"/)
    assert.match(sheet, />Cancel<\/button><button type="button" class="primary">Use it<\/button>/)
    assert.ok(!/Back to the unit’s color/.test(sheet), 'Back to the unit’s colour is offered for a colour that is already the unit’s')
    /* A scene: no Orange, no second Red beside the unit's own, and red has no Darker. */
    const scene = c.draw(c.ColourSheet, { target: c.page.sceneTarget(1), chain: [], icons: false, onClose: () => {} })
    assert.equal((scene.match(/role="radio"/g) || []).length, 22)
    assert.equal((scene.match(/aria-checked="true"/g) || []).length, 1, 'the scene sheet opens with two swatches ticked')
    assert.ok(!/Scene 2 color, Red"/.test(scene), 'Fractal’s red is offered twice, as the unit’s own and as Red')
    assert.ok(!/Scene 2 color, Orange/.test(scene), 'a scene is offered the amber-like orange')
    assert.match(scene, /<button type="button" aria-label="A step darker" disabled="">Darker<\/button>/, 'red is offered a Darker an unlit tile cannot carry')
    /* Yours, with the way back. */
    c.looks.setFamily('amp', '#66cc33')
    const amp = c.draw(c.ColourSheet, { target: c.page.familyTarget('amp'), chain: [], icons: false, onClose: () => {} })
    assert.match(amp, /<button type="button" class="colour-back">Back to the unit’s color<\/button>/)
    assert.match(amp, /aria-label="Amp color, Green, your own"/, 'your own colour is said as if somebody else chose it')
    c.looks.setColourUnit(null)
  })

  test('the browser’s colour sheet, drawn for one preset: Every preset or Just this preset for a scene, and a preset’s tag', async () => {
    const c = await coloursOnABench()
    c.looks.setColourUnit('fm3')
    const lead = { number: 12, words: '012 Lead Rig' }
    /* From the scene names: opens on just this preset, says so, and offers every preset beside it. */
    const only = c.draw(c.ColourSheet, { target: c.page.sceneTarget(2, { preset: lead, only: true }), onClose: () => {} })
    /* The two buttons say where it applies, so the line under the title is left off for their room, as on the phone. */
    assert.ok(!/For this scene in/.test(only), 'the browser says under the title what the two buttons say, and the phone does not')
    assert.match(only, /<div class="colour-scope" role="group" aria-label="Which presets"><button type="button" aria-pressed="false" class="">Every preset<\/button><button type="button" aria-pressed="true" class="on"><span>Just this preset<\/span> <span class="colour-scope-which">012 Lead Rig<\/span><\/button><\/div>/, 'the choice of presets is not drawn, or not on just this preset')
    assert.ok(only.indexOf('colour-scope') < only.indexOf('colour-swatches'), 'the choice of presets is under the grid it changes')
    /* From the Colours page: every preset, the same two buttons. */
    const every = c.draw(c.ColourSheet, { target: c.page.sceneTarget(2, { preset: lead }), onClose: () => {} })
    assert.match(every, /aria-pressed="true" class="on">Every preset<\/button>/)
    assert.ok(!/For this scene in/.test(every))
    /* With no preset loaded there is no choice, and the line says it. */
    assert.match(c.draw(c.ColourSheet, { target: c.page.sceneTarget(2), onClose: () => {} }), /For this scene in every preset/)
    /* No preset loaded: no choice to make. */
    assert.ok(!/colour-scope/.test(c.draw(c.ColourSheet, { target: c.page.sceneTarget(2), onClose: () => {} })), 'the choice is offered with no preset to make it about')
    /* This preset's own colour, with the way back to every preset's. */
    c.page.paint(c.page.sceneTarget(2, { preset: lead, only: true }), '#66cc33', { only: true })
    const own = c.draw(c.ColourSheet, { target: c.page.sceneTarget(2, { preset: lead, only: true }), onClose: () => {} })
    assert.match(own, /<button type="button" class="colour-back">Same as every preset<\/button>/)
    assert.match(own, /aria-label="Scene 3 color, Green, your own"/)

    /* A preset's tag: drawn as its row, the twenty-three without the orange, no way back until it has one. */
    const target = c.page.presetTarget(45, { words: '045 Clean' })
    const tag = c.draw(c.ColourSheet, { target, onClose: () => {} })
    /* Titled "Preset colour", never cut; the row under it carries the name, and a screen reader is told it whole. */
    assert.match(tag, /role="dialog" aria-modal="true" aria-label="Color for 045 Clean"/)
    assert.match(tag, /<span class="colour-panel-title">Preset color<\/span>/)
    assert.match(tag, /Kept for this preset on this unit, like its star/)
    /* No tag yet: no bar, nothing ticked, "No colour", and Use it resting until a colour is picked. */
    assert.match(tag, /<span class="colour-tag-preview"><span class="colour-tag-preview-name">045 Clean<\/span><\/span>/, 'a preset with no tag is shown with a bar')
    assert.equal((tag.match(/aria-checked="true"/g) || []).length, 0, 'a preset with no tag opens with a colour ticked')
    assert.match(tag, /<p class="colour-said">No color<\/p>/)
    assert.match(tag, /<button type="button" class="primary" disabled="">Use it<\/button>/, 'Use it tags a preset before a colour is picked')
    assert.equal((tag.match(/role="radio"/g) || []).length, 22)
    assert.ok(!/Color for 045 Clean, Orange/.test(tag), 'a tag is offered the amber-like orange')
    assert.match(tag, /aria-label="Color for 045 Clean, Blue"/, 'a tag’s swatches are not said with the sheet’s title')
    assert.ok(!/class="gig-block|class="gig-scene/.test(tag), 'a tag is drawn as a tile')
    assert.ok(!/colour-back/.test(tag))
    c.page.paint(target, '#0055ff')
    const blue = c.draw(c.ColourSheet, { target, onClose: () => {} })
    assert.match(blue, /<button type="button" class="colour-back">Take the color off<\/button>/)
    assert.match(blue, /<span class="colour-tag-preview" data-tagged="yes" style="--tag:#0055ff"><span class="colour-tag-preview-name">045 Clean<\/span><\/span>/, 'the tag is not shown as its row will look')
    assert.match(blue, /aria-checked="true" aria-label="Color for 045 Clean, Blue, your own"/)
    c.looks.setColourUnit(null)
  })

  test('the browser’s colour sheet draws Fractal Remote’s own colours with the letters Play gives them', async () => {
    /*
     * Fractal Remote keeps the white letters it always had (lib/blockColors),
     * and the sheet drew its amp with dark ones: "what is here is what the
     * stage will show" was not so. A colour of his own takes the letters
     * worked out for it, as on Play.
     */
    const c = await coloursOnABench()
    c.looks.setColourUnit('am4')
    c.looks.setLook('fractalremote')
    for (const f of ['amp', 'chorus', 'cab', 'comp']) {
      const drawn = c.draw(c.ColourSheet, { target: c.page.familyTarget(f), icons: false, onClose: () => {} })
      assert.match(drawn, /class="gig-block on" style="--block-fill:#[0-9a-f]{6};--block-ink:#ffffff"/, `Fractal Remote’s ${f} is drawn on the sheet with letters Play does not give it`)
    }
    for (const i of [0, 3]) assert.match(c.draw(c.ColourSheet, { target: c.page.sceneTarget(i), onClose: () => {} }), /--scene-ink:#ffffff/)
    c.looks.setFamily('amp', '#ffff00')
    assert.match(c.draw(c.ColourSheet, { target: c.page.familyTarget('amp'), icons: false, onClose: () => {} }), /class="gig-block on" style="--block-fill:#ffff00;--block-ink:#15181d"/, 'his own yellow is drawn with white letters')
    c.looks.setFamily('amp', null)
    c.looks.setLook('unit')
    assert.match(c.draw(c.ColourSheet, { target: c.page.familyTarget('amp'), icons: false, onClose: () => {} }), /--block-ink:#15181d/, 'Match my unit’s silver amp lost its dark letters')
    /* The line under the title is the phone’s rule too: left off where the two buttons for which presets say it. */
    const sheet = readFileSync(new URL('../src/components/ColourSheet.jsx', import.meta.url), 'utf8')
    assert.match(sheet, /note=\{target && !choosing \? sheetNote\(target, \{ only \}\) : null\}/)
    c.looks.setColourUnit(null)
  })

  test('Grey when off reaches Play’s pedals and the edit strip, and never a scene', () => {
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const tile = gig.slice(gig.indexOf('function BlockTile('), gig.indexOf('function ChannelSheet('))
    assert.match(tile, /data-off=\{offMode\(\) === 'grey' \? 'grey' : undefined\}/, 'Play’s pedals do not go grey when off')
    const scenes = gig.slice(gig.indexOf('className="gig-scenes"'), gig.indexOf('</div>', gig.indexOf('className="gig-scenes"')))
    assert.ok(scenes.length > 100 && !/data-off/.test(scenes), 'a scene that is not live is drawn as a switched-off effect')
    const strip = readFileSync(new URL('../src/components/Console.jsx', import.meta.url), 'utf8')
    assert.match(strip, /data-off=\{offMode\(\) === 'grey' \? 'grey' : undefined\}/, 'the edit strip’s bypassed blocks do not go grey')
  })

  test('“Match your unit’s colors in Settings”, once on Play, a first run included, and it opens Settings → Colors', () => {
    const notice = readFileSync(new URL('../src/components/ColoursNotice.jsx', import.meta.url), 'utf8')
    /* The phone's key, in this browser's storage: a new one on 19 October 2026, so everybody hears these words once. */
    assert.match(notice, /const KEY = 'fractal\.coloursOffer\.v1'/)
    assert.match(notice, /export function markColoursNotice\(\) \{\s+settled = true/, 'a private window says the line twice in a visit')
    assert.match(notice, /if \(waiting \|\| coloursNoticeSeen\(\)\) return undefined\s+markColoursNotice\(\)/, 'the line is not remembered the moment it is shown')
    assert.match(notice, /\{COLOURS_NOTICE\}/, 'the line is not the phone’s words')
    /* Only in Fractal Remote: somebody in another look has found the page, and is not asked again. */
    assert.match(notice, /const elsewhere = !isFractalRemoteLook\(\)/)
    assert.match(notice, /if \(!shown \|\| waiting \|\| elsewhere\) return null/, 'the line is said in another look')
    /* Pressed, it opens Settings → Colors; its cross puts it away. */
    assert.match(notice, /className="colours-notice-open"\s+onClick=\{\(\) => \{\s+away\(\)\s+onOpen\?\.\(\)\s+\}\}/, 'the line opens nothing')
    assert.match(notice, /className="chip colours-notice-close" aria-label="Dismiss" onClick=\{away\}/, 'the line cannot be put away')
    /* A first run is told too, after the walkthrough: App no longer puts it away unsaid. */
    assert.ok(!/markColoursNotice/.test(src), 'a first run is never told where Match my unit is')
    assert.match(src, /onOpenColours=\{\(\) => \{\s+setSheet\('settings'\)\s+setSetupPage\('colours'\)\s+\}\}/, 'the line does not open Settings on Colors')
    /* On Play, waiting while another one-time note is up. */
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    assert.match(gig, /<ColoursNotice waiting=\{noteAbove\} onOpen=\{onOpenColours\} \/>/, 'Play does not say where Match my unit is')
    assert.match(src, /noteAbove=\{startupOver \|\| signInOver \|\| playNotesUp \|\| holdTipDue\}/, 'the line stacks on the hold tip or the demo’s, or is said under the startup card, the walkthrough or the sign-in sheet')
    /* Play's other notes, named: the demo's line, the demo's card (up, or waiting for the purchase to be checked), and the hold tip due. */
    assert.match(src, /const demoNoteUp = isDemo\(\) && status === 'live' && !demoNoteSeen\n/, 'the demo’s line is told apart by something else')
    assert.match(src, /const offerWanted = isDemo\(\) && status === 'live' && !paid\.unlocked && !offerAway\n/, 'the demo’s card is told apart by something else')
    assert.match(src, /const playNotesUp = demoNoteUp \|\| offerWanted\n/, 'the line does not wait for the demo’s line and card')
    assert.match(src, /const holdTipDue = !holdNoteSeen && holdOpensChannels && !playNotesUp\n/, 'the line does not wait for the hold tip')
    assert.match(src, /const startupOver = walkthrough\n/, 'the line is said under the walkthrough')
    /* One row at 320: the cross never wraps under the words, and both are a thumb's size on a touch screen. */
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(css, /\.colours-notice \{\s+flex-wrap: nowrap;\s+\}/, 'the cross can wrap under the words')
    assert.match(css, /button\.colours-notice-open \{\s+flex: 1 1 auto;\s+min-width: 0;/)
  })

  test('nothing on the browser’s Colours page says “this phone”', () => {
    /* CLAUDE.md: the app names the device it is on (shared/device-word.mjs). */
    for (const file of ['Colours.jsx', 'ColourSheet.jsx', 'ColoursNotice.jsx']) {
      const shown = readFileSync(new URL(`../src/components/${file}`, import.meta.url), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/^\s*\/\/.*$/gm, ' ')
      assert.ok(!/this (phone|iphone|ipad|device|browser)\b/i.test(shown), `${file} says "this phone" in so many words`)
    }
  })

  test('nothing is read during a render before the line that sets it, on the phone, the browser or in shared', () => {
    /*
     * A const or let read before its own line, in the same function, is
     * undefined on the phone rather than an error: the phone's compiler turns
     * them into var (babel-preset-expo's block-scoping, with no check for it).
     * Settings.js read `purchase` eighty lines before it was set, so the
     * Bluetooth gate said no to every customer and the Bluetooth page's How to
     * connect, Troubleshooting and What Bluetooth can't do opened blank for
     * everybody but Justin's account (26 October to 2 November 2026). Two
     * dependency lists there read `page` before it was set too, so Phone &
     * computer never asked for the computers again on opening.
     *
     * A read inside a function written further in (a callback, an effect's
     * body) runs later and is fine; only a read in the same function as the
     * declaration, above it, is refused.
     */
    const root = new URL('../', import.meta.url)
    const walk = (dir) =>
      readdirSync(new URL(dir, root)).flatMap((name) => {
        if (name === 'node_modules') return []
        const rel = `${dir}${name}`
        if (statSync(new URL(rel, root)).isDirectory()) return walk(`${rel}/`)
        return /\.(m?js|jsx)$/.test(name) ? [rel] : []
      })
    const files = ['mobile/App.js', ...walk('mobile/src/'), ...walk('src/'), ...walk('shared/')]
    assert.ok(files.length > 300, `only ${files.length} files were read; this check no longer finds the code`)
    const early = []
    for (const file of files) {
      const ast = parse(readFileSync(new URL(file, root), 'utf8'), { sourceType: 'module', plugins: ['jsx'] })
      traverse(ast, {
        ReferencedIdentifier(path) {
          const binding = path.scope.getBinding(path.node.name)
          if (!binding || (binding.kind !== 'const' && binding.kind !== 'let')) return
          if (binding.path.node.start <= path.node.start) return
          if (path.getFunctionParent()?.node !== binding.path.getFunctionParent()?.node) return
          early.push(`${file}:${path.node.loc.start.line} reads ${path.node.name}, set at line ${binding.path.node.loc.start.line}`)
        }
      })
    }
    assert.deepEqual(early, [], `read before it is set:\n  ${early.join('\n  ')}`)
  })


  /* ------------------------------------------------------------------ */
  /* Settings' sections and page heads, as the phone's (3 November 2026)  */
  /* ------------------------------------------------------------------ */

  /*
   * "Is there anything else we need to do to match the apps? Settings
   * menus?" The phone's Settings folds into sections, each with a green line
   * under its name while it is shut, and every page inside it has Done beside
   * "‹ Settings". The browser's had small capital headings over everything at
   * once, and pages with an orange "‹ Settings" and no Done. These hold the
   * browser's to the phone's shape.
   */
  test('every page inside the browser’s Settings has the way back and Done, and Done goes straight to Play', async () => {
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    assert.ok(!/className="setup-back"/.test(app), 'a page in Settings still has the old back link, with no Done beside it')
    assert.ok(!/className="setup-page-title"/.test(app), 'a page in Settings draws its own title instead of the page head')
    /* Every page of the Settings sheet, read from the sheet itself. */
    const at = app.indexOf("open={sheet === 'settings'}")
    assert.notEqual(at, -1, 'the Settings sheet moved; this check reads it')
    const settings = app.slice(at, app.indexOf('</Sheet>', at))
    const pages = [...new Set([...settings.matchAll(/\{setupPage === '(\w+)'/g)].map((m) => m[1]))]
    const named = Object.keys(
      Function(`return ${app.slice(app.indexOf('const SETUP_PAGES = {') + 'const SETUP_PAGES = '.length, app.indexOf('\n}\n', app.indexOf('const SETUP_PAGES = {')) + 2).replace(/UPDATE_STEPS\.title|MIDI_SETUP_TITLE|MARK_TWO_ROW|pairName\(\)/g, "''")}`)()
    )
    assert.deepEqual([...pages].sort(), [...named].sort(), 'a page in SETUP_PAGES has no page in the sheet, or a page has no name')
    assert.ok(pages.length >= 22, `only ${pages.length} pages found; this check no longer reads them`)
    for (const key of pages) {
      const from = settings.indexOf(`{setupPage === '${key}'`)
      const next = settings.indexOf('{setupPage === ', from + 5)
      const page = settings.slice(from, next === -1 ? undefined : next)
      assert.ok(
        page.includes(`<SetupHead back={upLabel('${key}')} onBack={() => setSetupPage(upFrom('${key}'))} onDone={leaveSettings} title={SETUP_PAGES.${key}} />`),
        `the ${key} page has no head with the way back one step and Done`
      )
    }
    /* Done is the whole way out: no page, and no sheet. The way back is one step, as before. */
    assert.match(app, /const leaveSettings = \(\) => \{\s*setSetupPage\(null\)\s*setSheet\(null\)\s*\}/, 'Done does not go straight back to Play')
    assert.match(app, /const upLabel = \(page\) => `\\u2039 \$\{SETUP_PAGES\[upFrom\(page\)\] \|\| 'Settings'\}`/, 'the way back no longer says where it goes')

    /* And the head itself, drawn: the way back on the left, Done on the right, the name under them, each button wired to its own errand. */
    const bench = await setupOnABench()
    const markup = bench.draw(bench.SetupHead, { back: '‹ Settings', onBack: () => {}, onDone: () => {}, title: 'Colors' })
    assert.match(markup, /<button type="button" class="setup-head-back">‹ Settings<\/button><button type="button" class="setup-head-done">Done<\/button><\/div><h2 class="setup-page-title">Colors<\/h2>/, `the page head is not ‹ Settings, Done, then the title: ${markup}`)
    const back = () => {}
    const done = () => {}
    const tree = bench.SetupHead({ back: '‹ Settings', onBack: back, onDone: done, title: 'Colors' })
    const buttons = [tree.props.children[0].props.children].flat()
    assert.equal(buttons.find((b) => b.props.className === 'setup-head-back').props.onClick, back, 'the way back does something else')
    assert.equal(buttons.find((b) => b.props.className === 'setup-head-done').props.onClick, done, 'Done does something else')
  })

  test('the sections of Settings start shut at both ends, say what matters while shut, and stay as they were left while the app is open', async () => {
    /* The browser's, drawn: shut, its hint in its name and under it, its rows not drawn at all. */
    const bench = await setupOnABench()
    const shut = bench.draw(bench.SetupGroup, { title: 'Help', hint: 'HINT-LINE', children: bench.createElement('p', null, 'A-ROW') })
    assert.match(shut, /aria-expanded="false"/, 'a section starts open')
    assert.match(shut, /aria-label="Help, HINT-LINE"/, 'a shut section does not say what is inside it to a screen reader')
    assert.match(shut, /<span class="setup-section-hint">HINT-LINE<\/span>/, 'a shut section has no green line under its name')
    assert.ok(!shut.includes('A-ROW'), 'a shut section still draws its rows')
    assert.match(shut, /^<section class="setup-section" data-open="no"><h3 class="setup-section-heading"><button/, 'a section’s name is not a heading holding a button')
    /* What must stay in sight while it is shut is drawn under the heading. */
    const kept = bench.draw(bench.SetupGroup, { title: 'About', hint: 'v1', whileShut: bench.createElement('p', null, 'A-SWITCH-THAT-IS-ON'), children: bench.createElement('p', null, 'A-ROW') })
    assert.ok(kept.includes('A-SWITCH-THAT-IS-ON') && !kept.includes('A-ROW'), 'a switch that is on is folded out of sight with its section')
    /* Open or shut is kept for the page's life, by name, as the phone keeps it for the app's. */
    const group = readFileSync(new URL('../src/components/SetupGroup.jsx', import.meta.url), 'utf8')
    assert.match(group, /const \[open, setOpen\] = useState\(\(\) => OPEN\.has\(title\)\)/, 'a section starts open')
    assert.match(group, /if \(open\) OPEN\.delete\(title\)\s*else OPEN\.add\(title\)\s*setOpen\(!open\)/, 'a section opened a minute ago is shut again')
    assert.match(group, /\nconst OPEN = new Set\(\)\n/, 'which sections are open is not kept for the page’s life')
    /* The phone's, the same way (mobile/src/screens/Settings.js Group). */
    const phone = readFileSync(new URL('../mobile/src/screens/Settings.js', import.meta.url), 'utf8')
    assert.match(phone, /const \[open, setOpen\] = useState\(\(\) => OPEN_GROUPS\.has\(title\)\)/, 'a phone section starts open')
    assert.match(phone, /\nconst OPEN_GROUPS = new Set\(\)\n/)
    assert.match(phone, /accessibilityLabel=\{open \|\| !hint \? title : `\$\{title\}, \$\{hint\}`\}/)
    /* Every heading on the browser's front list is a section; the one small capital heading left is the Axiom switch's, which never folds. */
    const front = src.slice(src.indexOf('setup-account-card'), src.indexOf("setupPage === 'appearance' ? ("))
    assert.deepEqual([...front.matchAll(/<SetupGroup title="([^"]+)"/g)].map((m) => m[1]), ['My rig', 'Help', 'About', 'Developer', 'Appearance'])
    assert.deepEqual([...front.matchAll(/className="silk-label setup-group([^"]*)"/g)].map((m) => m[1]), [' axiom-heading'], 'a heading on the front list does not fold')
    /* No unit's name under the word Settings: the phone does not show one. */
    assert.ok(!/<Sheet\s+open=\{sheet === 'settings'\}[\s\S]{0,900}?\bnote=/.test(src.slice(src.indexOf("open={sheet === 'settings'}") - 40, src.indexOf("open={sheet === 'settings'}") + 900)), 'the unit’s name is back under the word Settings')
  })

  test('a section opens downwards, under the thumb that opened it, and the Footswitches page keeps its way out', () => {
    /*
     * The browser's Settings was a sheet as tall as what it held, so opening a
     * section made it taller upwards: on a 390-wide phone Help's heading went
     * up 254 pixels, and a second tap where it had been, the phone's way to
     * shut it, started the walkthrough. The phone's Settings is the screen,
     * and so is this one now: one height whatever is open.
     */
    const at = src.indexOf("open={sheet === 'settings'}")
    const tag = src.slice(at, src.indexOf('>', src.indexOf('title="Settings"', at)) + 1)
    assert.match(tag, /\n\s+tall\n\s*>$/, 'the Settings sheet is as tall as what it holds again, so a section opening moves its heading')
    /*
     * The Footswitches page: its head is drawn whatever the unit is doing, as
     * the phone's is, and only the panel waits for switches that can be read.
     * Gated whole, a unit dropping while it was open left an empty sheet with
     * no way back and no Done.
     */
    const from = src.indexOf("{setupPage === 'footswitches'")
    const page = src.slice(from, src.indexOf('{setupPage === ', from + 5))
    assert.match(page, /^\{setupPage === 'footswitches' \? \(/, 'the Footswitches page, head and all, is drawn only while the switches can be read')
    assert.match(page, /\{switchesReadable \? <Footswitches \/> : <p className="hint">\{FOOTSWITCHES_AWAY\}<\/p>\}/, 'the Footswitches panel is read from a unit that cannot say')
  })

  test('a sentence that sends somebody through Settings names the section the row is in, since every section starts shut', async () => {
    /* Which section each row is in, read off the browser's front list (the computer app's window is the same page). */
    const front = src.slice(src.indexOf('setup-account-card'), src.indexOf("setupPage === 'appearance' ? ("))
    const sectionOf = (row) => {
      for (const m of front.matchAll(/<SetupGroup title="([^"]+)"/g)) {
        const body = front.slice(m.index, front.indexOf('</SetupGroup>', m.index))
        if (body.includes(row)) return m[1]
      }
      return null
    }
    assert.equal(sectionOf('<SetupRow key="link" title={PAIR_TITLE}'), 'My rig')
    assert.equal(sectionOf('title={REPLAY}'), 'Help')
    const { D3, D5, REPLAY } = await import('../shared/onboarding.mjs')
    const { notUsingOne } = await import('../shared/relay-rules.mjs')
    const { pairTitle } = await import('../shared/device-word.mjs')
    /* Each is about the computer app's Settings, where the row is Phone & computer whatever device reads the sentence. */
    for (const [where, said, path] of [
      ['the computer walkthrough’s pairing step', D3.foot, `Settings → My rig → ${pairTitle('computer')}`],
      ['the computer walkthrough’s last step', D5.foot, `Settings → Help → ${REPLAY}`],
      ['Which unit, on the phone', notUsingOne('app'), `Settings → My rig → ${pairTitle('computer')} → Phone remote`],
      ['Which unit, on the website', notUsingOne('page'), `Settings → My rig → ${pairTitle('computer')} → Phone remote`]
    ]) {
      assert.ok(said.includes(path), `${where} does not say ${path}: ${said}`)
    }
    /* The computer app's own page about getting the remote: My rig, then Phone & computer. */
    const phoneApp = readFileSync(new URL('../src/components/PhoneApp.jsx', import.meta.url), 'utf8').replace(/\s+/g, ' ')
    assert.match(phoneApp, /In Settings here, open <strong>My rig<\/strong>, then <strong>Phone &amp; computer<\/strong>, and sign in\./, 'Get it on your phone or tablet sends people to a row they cannot see on the front of Settings')
  })

  test('Settings’ green lines and row lines are the phone’s, from the one file, at both ends', async () => {
    const words = await import('../shared/settings-words.mjs')
    const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ')
    const web = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    const phone = readFileSync(new URL('../mobile/src/screens/Settings.js', import.meta.url), 'utf8')
    assert.match(web, /from '\.\.\/shared\/settings-words\.mjs'/, 'the browser has its own words for Settings')
    assert.match(phone, /from '\.\.\/lib\/settings-words'/, 'the phone has its own words for Settings')
    /* Not one of them typed out at either end any more. */
    for (const [name, said] of Object.entries(words)) {
      if (typeof said !== 'string') continue
      for (const [end, text] of [['browser', web], ['phone', phone]]) assert.ok(!strip(text).includes(`'${said}'`) && !strip(text).includes(`"${said}"`), `the ${end} types ${name} out for itself: ${said}`)
    }
    const flatWeb = web.replace(/\s+/g, ' ')
    const flatPhone = phone.replace(/\s+/g, ' ')
    for (const [end, text, heads] of [
      ['browser', flatWeb, ['<SetupGroup title="My rig" hint={pairSaid}>', '<SetupGroup title="Help" hint={HELP_HINT}>', '<SetupGroup title="Developer" hint={DEVELOPER_HINT_BROWSER}', '<SetupGroup title="Appearance" hint={PLAY_SCREEN_HINT}>', 'status={TROUBLE_LINE}', 'status={FEEDBACK_LINE}', 'status={REPLAY_LINE}', 'status={FOOTSWITCHES_LINE}', 'status={SMALL_PRINT_LINE}', '{ACCOUNT_LINE}', '<SetupRow key="link" title={PAIR_TITLE} status={pairSaid}']],
      ['phone', flatPhone, ['<Group title="My rig" hint={pairStatus}>', '<Group title="Help" hint={HELP_HINT}>', '<Group title="Developer" hint={DEVELOPER_HINT}>', /* The phone's own line there, which names the tuner: the browser has no such choice (lib/tunerWhere). */ '<Group title="Appearance" hint={APPEARANCE_HINT}>', 'status={TROUBLE_LINE}', 'status={FEEDBACK_LINE}', 'status={REPLAY_LINE}', 'status={FOOTSWITCHES_LINE}', 'status={SMALL_PRINT_LINE}', ': ACCOUNT_LINE}', '<SetupRow title={PAIR_TITLE} status={pairStatus}']]
    ]) {
      for (const head of heads) assert.ok(text.includes(head), `the ${end}’s Settings does not draw ${head}`)
    }
    /* My rig's line is the same sentence at both ends, from the same function, over the link as the top bar shows it. */
    assert.match(flatWeb, /const pairSaid = link\.role === 'mac' && !isDemo\(\) \? \[describeLink\(link\)\.note \|\| 'Phone remote off', [^\]]+\]\.join\(' · '\) : pairLine\(\{ demo: isDemo\(\), demoName: isDemo\(\) \? unitByKey\(demoUnit\(\)\)\.name : '', link: shownLink\.link, unitState: unitStateOf\(\{ status, device, reason: faultReason \}\), unit: shownName\(device\) \}\)/, 'the browser’s My rig line is not the phone’s, or the computer app lost its own')
    assert.match(flatPhone, /: pairLine\(\{ demo, demoName: DEMO_UNITS\.find\(\(u\) => u\.key === unit\)\?\.name, link, unitState, unit: deviceName \}\)/, 'the phone’s My rig line is not from the shared file')
    assert.match(flatWeb, /const PAIR_TITLE = pairName\(\)/, 'the browser’s row is not named for the device it is on')
    assert.match(web, /get link\(\) \{\s*return pairName\(\)\s*\}/, 'the browser’s page is not named for the device it is on, when it is drawn')
    /* The device it is on, except in the demo, which plays the computer app on every device: its page says "This computer". */
    assert.match(web, /const pairName = \(\) => pairTitle\(isDemo\(\) \? 'computer' : undefined\)/, 'the row is not named for the device it is on, or the demo names it for a browser over the computer’s page')
    /* The phone's copy is the shared file's, generated. */
    const phoneWords = await import('../mobile/src/lib/settings-words.js')
    for (const [name, said] of Object.entries(words)) if (typeof said === 'string') assert.equal(phoneWords[name], said, `the phone’s copy of ${name} differs`)
    /* About's line is the version at both ends, and "three-step" is gone: the walkthroughs have four. */
    assert.match(flatWeb, /<SetupGroup title="About" hint=\{`v\$\{VERSION\}`\}/)
    assert.ok(!/three-step/i.test(strip(web)), 'the walkthrough row says three steps again')
    /* "Get it on your phone or tablet" only at the computer end: a phone in a browser already holds the remote. */
    assert.match(flatWeb, /\{phoneEnd \? null : \( <SetupRow key="phone-app" title="Get it on your phone or tablet"/, 'a phone in a browser is offered a way to get the app onto a phone')
  })

  /* ------------------------------------------------------------------ */
  /* Play, made like the phone app's (3 November 2026, pass 3)            */
  /* ------------------------------------------------------------------ */

  /*
   * "Is there anything else we need to do to match the apps?" On a phone the
   * browser's Play is drawn as the phone app's: Fit on out of the box for
   * somebody who never chose, no LEVEL bar, the pedals a little shorter than
   * the scenes with three-letter names. The computer app's own window and a
   * laptop keep what they had.
   */
  test('Play on a phone is the phone app’s: Fit for somebody who never chose, no LEVEL bar, shorter pedals in three letters', () => {
    const app = src
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    /* How a phone is told: the browser's own device word, or a phone-sized screen, and never the computer app's window. Named, once. */
    assert.match(app, /const phoneScreen = \(narrow \|\| deviceKind\(\) === 'phone'\) && !inDesktopApp\(\)\n/, 'Play is told it is on a phone by something else, or the computer app’s window is taken for one')
    assert.match(app, /^import \{[^}]*\bdeviceKind\b[^}]*\} from '\.\.\/shared\/device-word\.mjs'$/m)
    /* Fit: as chosen, or never chosen, which is on for a phone and off everywhere else. */
    assert.match(app, /const \[fitChoice, setFit\] = useState\(\(\) => loadFit\(undefined, null\)\)\n/, 'Fit cannot tell never chosen from off')
    assert.match(app, /const fit = fitChoice \?\? \(phoneScreen && !sizePicked\)\n/, 'a choice made is not kept, or never chosen is not decided by the screen')
    /* A size chosen is a choice of how Play is drawn too: kept, never overridden by Fit coming on by itself (gigSize sizeChosen). */
    assert.match(app, /const \[sizePicked, setSizePicked\] = useState\(\(\) => sizeChosen\(\)\)\n/, 'a phone browser that chose a size has it overridden by Fit')
    assert.match(app, /setSize\(next\)\s*saveSize\(next\)\s*setSizePicked\(true\)/, 'a size chosen now is not counted until the next reload')
    assert.ok(app.indexOf('const phoneScreen = ') > 0 && app.indexOf('const phoneScreen = ') < app.indexOf('const fit = fitChoice'), 'Fit reads phoneScreen before it is declared, which blanks the page')
    assert.ok(app.indexOf('const [sizePicked') > 0 && app.indexOf('const [sizePicked') < app.indexOf('const fit = fitChoice'), 'Fit reads sizePicked before it is declared, which blanks the page')
    assert.ok(app.indexOf('const narrow = useAsks(') < app.indexOf('const phoneScreen = '), 'phoneScreen reads narrow before it is declared')
    /* The switch in Settings is still the only thing that writes a choice. */
    assert.equal((app.match(/\bsaveFit\(/g) || []).length, 1, 'something other than the Settings switch writes a Fit choice, so a phone’s never-chosen becomes a choice')
    assert.match(app, /setFit\(on\)\s*saveFit\(on\)/, 'the Settings switch no longer records a choice')
    /* Play is told, and draws it off one attribute. */
    const play = app.slice(app.indexOf('<Gig'), app.indexOf('/>', app.indexOf('<Gig')))
    assert.match(play, /phoneScreen=\{phoneScreen\}/, 'Play is not told it is on a phone')
    assert.match(gig, /^ {2}phoneScreen = false,$/m, 'Play takes itself for a phone when nobody says')
    assert.match(gig, /data-phone=\{phoneScreen \? 'yes' : undefined\}/, 'the stylesheet is not told Play is on a phone')
    /* Three letters on a phone at every size; elsewhere by the column count, as before. */
    assert.match(gig, /data-fx-abbr=\{phoneScreen \|\| \(fitVars\?\.fxCols \?\? SIZES\[fit \? 0 : size\]\.fx\) >= 4 \? 'yes' : undefined\}/, 'a phone shows whole names at Medium and up, or a wide screen lost its rule')
    /* And a phone's compact pedal too short for a 15px name says so (styles.css takes the name a size down there only). */
    assert.match(gig, /const phonePedal = Math\.max\(44, \(fitVars \? fitVars\.tile : COMPACT_SCENE\) - PHONE_PEDAL_LESS\)/)
    assert.match(gig, /const pedalTight = phoneScreen && compact && phonePedal < PEDAL_NAME_ROOM/)
    assert.match(gig, /^const COMPACT_SCENE = 56$/m)
    assert.match(gig, /^const PHONE_PEDAL_LESS = 12$/m, 'a phone’s pedals are not the phone app’s 12 shorter than its scenes')
    assert.match(gig, /data-fx-tight=\{pedalTight \? 'yes' : undefined\}/)
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
    assert.match(css, /\.gig\[data-compact\] button\.gig-scene \{[^}]*height: var\(--gig-fit-tile, 56px\)/, 'COMPACT_SCENE is not the stylesheet’s compact scene')
  })

  test('the scenes wear the phone’s bar under the name, named or not, and the name’s room pays for it', () => {
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const grid = gig.slice(gig.indexOf('<div className="gig-scenes"'), gig.indexOf('</div>', gig.indexOf('<div className="gig-scenes"')))
    const button = grid.slice(grid.indexOf('<button'), grid.indexOf('</button>'))
    assert.match(button, /\{names\[i\] \? <span className="gig-scene-name">\{names\[i\]\}<\/span> : null\}\s*(?:\{\/\*[\s\S]*?\*\/\}\s*)?<span className="gig-scene-bar" aria-hidden="true" \/>\s*$/, 'the bar is not under the name on every scene, or only a named one has it')
    const fit = readFileSync(new URL('../src/lib/sceneNameFit.js', import.meta.url), 'utf8')
    assert.match(fit, /const barEl = button\.querySelector\('\.gig-scene-bar'\)/, 'the name is measured as if the bar took no room')
    assert.match(fit, /\(barEl \? barEl\.offsetHeight \+ px\(getComputedStyle\(barEl\)\.marginTop\) \+ px\(css\.rowGap\) : 0\)/)
  })

  test('the note that said scene names are not readable from away is gone, and Refresh names says it in words', () => {
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    assert.ok(!/readable from this/.test(gig), 'Play still says names are not readable from away, which stopped being true')
    assert.ok(!/unnamedSettled && remoteActive\(\)/.test(gig))
    /* The note for a preset whose scenes are really unnamed stays, on its own condition. */
    assert.match(gig, /\{unnamedSettled && !remoteActive\(\) \? \(\s*<p className="gig-note">/, 'the note on unnamed scenes went with it')
    assert.match(gig, /<RefreshNames \/>/)
  })

  /*
   * The tip about holding a pedal is the phone's card now (components/Coach),
   * directly over the pedals, with Try it and Skip; once up it stays put
   * through preset changes until it is put away.
   */
  test('the hold tip is the phone’s card over the pedals, in his words, and stays put once up', () => {
    const coach = readFileSync(new URL('../src/components/Coach.jsx', import.meta.url), 'utf8')
    const gig = readFileSync(new URL('../src/components/Gig.jsx', import.meta.url), 'utf8')
    const g = gig.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
    /* Not one word typed in the card: his copy, through the shared words. */
    assert.match(coach, /^import \{ coachWords \} from '\.\.\/\.\.\/shared\/play-words\.mjs'$/m, 'the browser’s card has words of its own')
    for (const typed of ['Hold a block', 'Try it', 'QUICK TIP', 'Press and hold', 'boost', 'Got it', 'Skip']) {
      /* As a word, not inside a name such as onSkip. */
      assert.ok(!new RegExp(`(?<![A-Za-z])${typed}(?![A-Za-z])`).test(coach), `"${typed}" is typed into Coach.jsx, so his wording can drift from the copy file`)
    }
    for (const said of ['{w.count}', '{w.head}', '{w.body}', '{w.hold}', '{w.go}', '{w.skip}', '{w.done}', '{w.foot}']) assert.ok(coach.includes(said), `the card does not say ${said}`)
    /* The phone's three stages: Try it and Skip, then Skip alone, then Got it. */
    assert.match(coach, /\{stage === 'tip' \? \([\s\S]*?onClick=\{onTry\}[\s\S]*?onClick=\{onSkip\}[\s\S]*?\) : stage === 'trying' \? \([\s\S]*?onClick=\{onSkip\}[\s\S]*?\) : \([\s\S]*?onClick=\{onDone\}/, 'the card’s buttons are not the phone’s three stages')
    /* Where a hold does something: the phone's holdDoesSomething, on this preset's read chain. */
    assert.match(g, /const holdDoesSomething = chain === 'ok' && blocks\.length > 0 && \(channels\?\.length \|\| 0\) > 1 && !shown\.elsewhere && !shown\.outline\n/, 'the tip comes up where a hold does nothing')
    /* Latched, as the phone's coach is set once: not worked out on every draw, which jumped every pedal on every Next. */
    assert.match(g, /const \[tipOpen, setTipOpen\] = useState\(false\)\s*useEffect\(\(\) => \{\s*if \(!holdTip\) setTipOpen\(false\)\s*else if \(holdDoesSomething\) setTipOpen\(true\)\s*\}, \[holdTip, holdDoesSomething\]\)/, 'the card is not kept up once it is up')
    assert.match(g, /const tipUp = holdTip && tipOpen\n/, 'the card comes and goes with every preset change')
    assert.ok(!/const tipUp = [^\n]*holdDoesSomething/.test(g), 'the card is worked out from the chain on every draw, so it jumps on every Next')
    /*
     * The card over the pedals AND over the waiting cards that hold their
     * place while the next preset's chain comes: drawn under them, it sat
     * below the grey cards on a Next and above the pedals once the chain
     * landed, and swapped places with them on every press.
     */
    const card = g.indexOf('{tipUp ? <Coach')
    assert.ok(card > 0, 'the card is not drawn on Play')
    assert.ok(card < g.indexOf('{held ? ('), 'the waiting cards are drawn above the tip, so it moves on every Next')
    assert.ok(card < g.indexOf('<div className={`gig-blocks '), 'the pedals are drawn above the tip about them')
    assert.ok(g.lastIndexOf('<ChainWait', card) < g.indexOf('<div className="gig-head" data-for="chain">'), 'a waiting card is drawn between CHAIN and the tip')
    /* And the pedals it is about in sight: when it comes up and after Try it, the page moves by what the first row is short of the bottom buttons, never past the card's own top. */
    assert.match(g, /useEffect\(\(\) => \{\s*if \(!tipUp \|\| tipStage === 'done'\) return undefined[\s\S]*?const short = Math\.min\(row\.getBoundingClientRect\(\)\.bottom - room, card\.getBoundingClientRect\(\)\.top - top - TIP_ROW_ROOM\)\s*if \(short <= 0\) return[\s\S]*?scroller\.scrollBy\(\{ top: Math\.ceil\(short\)[\s\S]*?\}, \[tipUp, tipStage\]\)/, 'the tip pushes the pedals it is about under the bottom buttons')
    assert.match(g, /<div className="gig-foot" ref=\{footRef\}>/)
    /* A card put away from the keyboard hands the focus on, never to the top of the page. */
    assert.match(g, /onClickCapture=\{keepFocusOnPlay\}/)
    assert.match(g, /const keepFocusOnPlay = \(e\) => \{\s*const pressed = e\.target\?\.closest\?\.\('\.coach button, \.demo-card button'\)/)
    /* After chanEid, chain and channels, which it reads: up beside `here` it would throw on the first draw. */
    assert.ok(g.indexOf('const holdDoesSomething') > g.indexOf('const [chanEid, setChanEid]'), 'the tip reads chanEid before it is declared')
    assert.ok(g.indexOf('const holdDoesSomething') > g.indexOf("const [chain, setChain]") && g.indexOf('const holdDoesSomething') > g.indexOf('const channels = '))
    /* Try it is remembered and waits for the hold; a channel sheet opening is the hold having worked; Skip and Got it put it away. */
    assert.match(g, /const tryTip = \(\) => \{\s*onHoldTipSeen\?\.\(\)\s*setTipStage\('trying'\)\s*\}/, 'Try it closes the card, or is not remembered')
    assert.match(g, /if \(chanEid !== null && tipUp && tipStage !== 'done'\) \{\s*onHoldTipSeen\?\.\(\)\s*setTipStage\('done'\)\s*\}/, 'the card does not notice the hold worked')
    assert.match(g, /<Coach stage=\{tipStage\} slug=\{deviceKey\} onTry=\{tryTip\} onSkip=\{onHoldTipClosed\} onDone=\{onHoldTipClosed\} \/>/)
    /* Directly over the pedals it is about: after the chain's notes, before the grid. */
    const at = g.indexOf('<Coach ')
    assert.ok(at > g.indexOf('<ChainUpdating chain={shown} />') && at < g.indexOf('className={`gig-blocks'), 'the card is not directly over the pedals')
    /* App: due on a unit a hold picks a channel on, after the demo's notes; remembered on Try it, put away on Skip or Got it, under the old key. */
    assert.match(src, /holdTip=\{holdTipDue\}\s*onHoldTipSeen=\{rememberHoldNote\}\s*onHoldTipClosed=\{dismissHoldNote\}/)
    assert.match(src, /const HOLD_NOTE_KEY = 'fab\.play\.hold'/, 'somebody who put the old tip away is shown the card')
    assert.ok(!/className="play-hint">/.test(src), 'the old one-line tip is still over Play')
  })
}
