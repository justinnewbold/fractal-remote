/*
 * THE WHOLE PHONE APP DRAWN IN A BROWSER, AND A PICTURE OF IT.
 *
 * mobile/App.js as it is, in the demo, over react-native-web, at any window
 * size and any system text size: what Play, Edit or Laptop mode looks like on
 * a device nobody here has, before it goes out. The tests read the screens as
 * text and cannot see a word run under a button; this can (23 December 2026:
 * Swap under the Live pill and "Next" cut by the Duo's fold, both drawn here
 * exactly as Justin's Duo had them).
 *
 *   node scripts/phone-in-browser/picture.mjs <work folder> <out.png> '<query>' '<steps>' [width] [height]
 *
 * The work folder is outside the repository and is given react-native-web the
 * first time. The query: unit=fm3|fm9|axefx3|am4|vp4, scale=1.12 (the system's
 * text size), more=5 (that many more pedals), names=One,Two (the scenes'),
 * prop=1 (the Duo half folded), top= bottom= left= right= (the safe area),
 * customer=1 (nothing that is his account's), seed={"key":"value"} (storage).
 * The steps, one after another: l<label> tap by what a screen reader says,
 * t<text> tap by the words, h<label> hold, w<ms> wait. Joined with ";".
 *
 *   his Duo upright, All presets on the other half: 669 951
 *     'scale=1.12&more=5' 'lSplit View;tAll presets;w900'
 *
 * WHAT IT IS NOT: a phone. Every native package is a stand-in (stubs.cjs),
 * there is no unit and no relay, the type is not San Francisco, and text that
 * shrinks to fit is an imitation (rn.jsx). It says where things land, not how
 * a device draws them.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const MOBILE = resolve(HERE, '../../mobile')
const [, , workArg, out, query = '', steps = '', width = '669', height = '951'] = process.argv
if (!workArg || !out) {
  console.error("picture.mjs <work folder> <out.png> '<query>' '<steps>' [width] [height]")
  process.exit(1)
}
const work = resolve(workArg)
mkdirSync(work, { recursive: true })
const inWork = createRequire(join(work, 'x.js'))
if (!existsSync(join(work, 'node_modules/react-native-web'))) {
  const react = JSON.parse(readFileSync(join(MOBILE, 'package.json'), 'utf8')).dependencies.react
  writeFileSync(join(work, 'package.json'), '{"private":true}')
  execFileSync('npm', ['i', '--no-audit', '--no-fund', '--legacy-peer-deps', `react@${react}`, `react-dom@${react}`, 'react-native-web', 'esbuild'], { cwd: work, stdio: 'inherit' })
}
const esbuild = await import(pathToFileURL(inWork.resolve('esbuild')).href).then((m) => m.default || m)

/* The three files of the app that are drawn a little changed: who is looking, and what the demo's preset holds. */
const ASK = "new URLSearchParams(location.search).get"
const CHANGED = {
  'bluetooth.js': (s) =>
    s
      .replace(/export const bluetoothAdmin = .*/, `export const bluetoothAdmin = () => !${ASK}('customer')`)
      .replace(/export const useBluetoothAdmin = .*/, `export const useBluetoothAdmin = () => !${ASK}('customer')`),
  'mockDevice.js': (s) =>
    s
      .replace(/sceneNames:(\s*)storedSceneNames\(number\)/, `sceneNames:$1(${ASK}('names') ? ${ASK}('names').split(',') : null) || storedSceneNames(number)`)
      .replace(/( {2}\{ slug: 'comp', [^\n]*\n)/, `$1  ...['phaser', 'pitch', 'chorus', 'flanger', 'multitap', 'geq', 'rotary', 'tremolo', 'filter'].slice(0, Number(${ASK}('more')) || 0).map((slug, i) => ({ slug, name: slug[0].toUpperCase() + slug.slice(1) + ' 1', effectId: 300 + i, col: 1, row: 3, bypassed: i % 3 !== 0 })),\n`)
}

await esbuild.build({
  stdin: { contents: "import { createRoot } from 'react-dom/client'\nimport App from 'the-app'\ncreateRoot(document.getElementById('root')).render(<App />)", resolveDir: work, loader: 'jsx' },
  bundle: true,
  outfile: join(work, 'out.js'),
  jsx: 'automatic',
  loader: { '.js': 'jsx', '.cjs': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl', '.wav': 'dataurl' },
  resolveExtensions: ['.js', '.jsx', '.mjs', '.cjs', '.json'],
  define: { 'process.env.NODE_ENV': '"development"', __DEV__: 'true', 'process.env.EXPO_OS': '"ios"', global: 'window' },
  logLevel: 'error',
  plugins: [
    {
      name: 'phone-in-browser',
      setup(b) {
        b.onResolve({ filter: /^the-app$/ }, () => ({ path: join(MOBILE, 'App.js') }))
        b.onResolve({ filter: /^(react|react-dom|react\/jsx-runtime|react-dom\/client)$/ }, (a) => ({ path: inWork.resolve(a.path) }))
        b.onResolve({ filter: /^react-native$/ }, () => ({ path: join(HERE, 'rn.jsx') }))
        b.onResolve({ filter: /^rnw$/ }, () => ({ path: join(work, 'node_modules/react-native-web/dist/index.js') }))
        /* Every package the app itself asks for is a stand-in. */
        b.onResolve({ filter: /^[^./]/ }, (a) => (a.importer.startsWith(MOBILE) && !a.importer.includes('node_modules') ? { path: a.path, namespace: 'stand-in' } : null))
        b.onLoad({ filter: /.*/, namespace: 'stand-in' }, (a) => ({ loader: 'jsx', resolveDir: HERE, contents: `module.exports = require('./stubs.cjs').stub(${JSON.stringify(a.path)})` }))
        b.onLoad({ filter: /src\/lib\/(bluetooth|mockDevice)\.js$/ }, (a) => {
          const source = readFileSync(a.path, 'utf8')
          const contents = CHANGED[a.path.split('/').pop()](source)
          if (contents === source) throw new Error(`${a.path} was not changed: picture.mjs CHANGED looks for words that have gone`)
          return { loader: 'jsx', contents }
        })
      }
    }
  ]
})

writeFileSync(
  join(work, 'index.html'),
  `<!doctype html><meta charset="utf8"><style>html,body,#root{height:100%;margin:0;background:#0d0f12}#root{display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif}</style><div id="root"></div><script>
const ask = new URLSearchParams(location.search)
/* Past the walkthrough and every note that shows once. */
const kept = { 'fractal.demo': '1', 'fractal.demoUnit': ask.get('unit') || 'axefx3', 'fractal.walkthrough.v1': 'done', 'fractal.coach.channels.v1': 'done', 'fractal.coach.swipe.v1': 'done', 'fractal.coloursOffer.v1': 'done', 'fractal.offerDismissed': 'yes', ...JSON.parse(ask.get('seed') || '{}') }
localStorage.clear()
for (const k in kept) localStorage.setItem(k, kept[k])
const up = ask.get('prop') === '1'
window.NATIVE = { FractalFold: { compiledIn: true, available: true, addListener: () => ({ remove() {} }), now: () => ({ hinge: { status: up ? 'partiallyOpen' : 'fullyOpen', angle: up ? 105 : 180 }, fold: { x: 0, y: 456, width: 669, height: 40, active: true }, occlusions: [], window: { x: 0, y: 0, width: 669, height: 951 }, verticalBarEdge: 'unspecified' }) } }
</script><script src="out.js"></script>`
)

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('THE APP THREW', String(e.stack).slice(0, 900)))
await page.goto(`${pathToFileURL(join(work, 'index.html')).href}?${query}`)
await page.waitForTimeout(2500)
for (const step of steps.split(';').filter(Boolean)) {
  const [how, what] = [step[0], step.slice(1)]
  if (how === 'w') await page.waitForTimeout(Number(what))
  else if (how === 't') await page.getByText(what, { exact: true }).first().click({ timeout: 4000 })
  else if (how === 'l') await page.getByLabel(what).first().click({ timeout: 4000 })
  else if (how === 'h') await page.getByLabel(what).first().click({ delay: 700, timeout: 4000 })
  else throw new Error(`no such step: ${step}`)
  await page.waitForTimeout(500)
}
await page.screenshot({ path: out })
await browser.close()
