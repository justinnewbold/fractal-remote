/**
 * AN ORANGE PI, JUST LIKE A RASPBERRY PI.
 *
 * "The orange pie should work just like the raspberry pi. We provide specific
 * instructions for that one? Also update the app to provide orange pie
 * instructions as well, not just raspberry pie. They should be almost
 * identical" (Justin, 24 December 2026; a customer had one coming).
 *
 * Three places: the computer app knows one by its board's name (desktop/lib/
 * board.mjs), so it puts its own updates in and tells the phones what it is;
 * the website has its guide (public/orange-pi.html), beside the Raspberry
 * Pi's and with the same anchors; and the app's page has a tab for each.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const noComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '')
const text = (s) =>
  s
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/?(?:strong|em|a|code|span)\b[^>]*>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

/** lib/setupWays imports nothing, so it is run as it is. */
async function words() {
  const dir = mkdtempSync(join(tmpdir(), 'orange-pi-'))
  try {
    writeFileSync(join(dir, 'package.json'), '{ "type": "module" }')
    writeFileSync(join(dir, 'setupWays.js'), read('mobile/src/lib/setupWays.js'))
    return await import(pathToFileURL(join(dir, 'setupWays.js')).href)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/* What these boards call themselves, out of the systems that run on them (Armbian's device trees and its own release file, 24 December 2026), and what a person calls them. */
const BOARDS = [
  ['Orange Pi 5\0', 'Orange Pi 5'],
  ['Orange Pi 5 Plus\0', 'Orange Pi 5 Plus'],
  ['Xunlong Orange Pi 5 Plus\0', 'Orange Pi 5 Plus'],
  ['Xunlong Orange Pi 5 Pro\0', 'Orange Pi 5 Pro'],
  ['RK3588 OPi 5 Max\0', 'Orange Pi 5 Max'],
  ['RK3588 OPi 5 Ultra\0', 'Orange Pi 5 Ultra'],
  ['Rockchip RK3566 OPi 3B\0', 'Orange Pi 3B'],
  ['Orange Pi 3B v1.1\0', 'Orange Pi 3B'],
  ['OrangePi 4 LTS\0', 'Orange Pi 4 LTS'],
  ['OrangePi 4A\0', 'Orange Pi 4A'],
  ['OrangePi Zero3\0', 'Orange Pi Zero 3'],
  ['OrangePi Zero 2W\0', 'Orange Pi Zero 2W'],
  ['Orange Pi\0', 'Orange Pi'],
  ['Orange Pi RK3399 Board\0', 'Orange Pi']
]
/* Computers that are neither, and must stay a computer somebody may be sitting at. */
const OTHERS = ['', 'ASUS Chromebook Flip C101PA', 'sun60iw2', 'Radxa ROCK 5B', 'Pine64 RockPro64 v2.1', 'Banana Pi BPI-M5', 'Hopi Lake', 'Topiary OPiX', 'Orange', 'NVIDIA Jetson Nano Developer Kit']

export function run(test) {
  test('the computer app knows an Orange Pi by whatever name its system gives it, and takes no other computer for one', async () => {
    const { boardName, pedalboardBoard } = await import('../desktop/lib/board.mjs')
    for (const [model, name] of BOARDS) {
      assert.equal(boardName(model), name, model)
      assert.equal(pedalboardBoard(model), true, model)
    }
    for (const model of [...OTHERS, null, undefined]) {
      assert.equal(boardName(model), '', `${model} is taken for a pedalboard’s board`)
      assert.equal(pedalboardBoard(model), false)
    }
    /* A Raspberry Pi is what it always was. */
    assert.equal(boardName('Raspberry Pi 5 Model B Rev 1.0\0'), 'Raspberry Pi 5')
    assert.equal(boardName('Raspberry Pi 3 Model B Plus Rev 1.3\0'), 'Raspberry Pi 3')
    assert.equal(boardName('Raspberry Pi Compute Module 4 Rev 1.1\0'), 'Raspberry Pi CM4')
    assert.equal(boardName('Raspberry Pi Zero 2 W Rev 1.0\0'), 'Raspberry Pi Zero 2 W')
    assert.equal(boardName('Raspberry Pi of some day to come\0'), 'Raspberry Pi')
  })

  test('an Orange Pi puts its own updates in as a Raspberry Pi does, window or not, and never the .deb; nothing else is taken for one', async () => {
    const { selfUpdatingBox } = await import('../desktop/lib/autostart.mjs')
    const box = { platform: 'linux', env: { APPIMAGE: '/x-arm64.AppImage' } }
    for (const [model] of [...BOARDS, ['Raspberry Pi 5 Model B Rev 1.0\0']]) {
      for (const windowShown of [true, false]) assert.equal(selfUpdatingBox({ ...box, model, windowShown }), true, `${model} with its window ${windowShown ? 'open' : 'shut'} waits for a quit that never comes`)
      assert.equal(selfUpdatingBox({ ...box, env: {}, model, startedHidden: true }), false, 'the .deb puts its own updates in')
      assert.equal(selfUpdatingBox({ ...box, platform: 'darwin', model }), false)
    }
    for (const model of OTHERS) assert.equal(selfUpdatingBox({ ...box, model, windowShown: true }), false, `${model || 'a computer with no board’s name'}, somebody at it, puts its own updates in`)
  })

  test('the phones are told which Orange Pi it is, in the forty characters there are', async () => {
    const { computerKind } = await import('../desktop/lib/host.mjs')
    const debian = 'NAME="Debian GNU/Linux"\nVERSION_ID="13"\n'
    const ubuntu = 'NAME="Ubuntu"\nVERSION_ID="24.04"\n'
    const kind = (model, osRelease) => computerKind({ platform: 'linux', model, arch: 'arm64', osRelease })
    assert.equal(kind('Orange Pi 5\0', debian), 'Orange Pi 5 · Debian 13 (64-bit)')
    assert.equal(kind('RK3588 OPi 5 Ultra\0', ubuntu), 'Orange Pi 5 Ultra · Ubuntu 24.04')
    assert.equal(kind('OrangePi Zero3\0', debian), 'Orange Pi Zero 3 · Debian 13 (64-bit)')
    assert.equal(kind('ASUS Chromebook Flip C101PA\0', debian), 'Debian 13 (arm64)')
    for (const [model, name] of BOARDS) {
      for (const osRelease of [debian, ubuntu, 'NAME="Some Very Long Distribution Name GNU/Linux"\nVERSION_ID="2026.11.03"\n', '']) {
        const said = kind(model, osRelease)
        assert.ok(said.length <= 40 && said.startsWith(name), said)
        assert.ok(!/\($|\(\d|\d\d-b?i?$| · $/.test(said.replace(/\((64|32)-bit\)$/, '')), `cut mid-word: ${said}`)
      }
    }
  })

  test('a board that names only its chip is asked for in the file its system keeps, and a read that fails is no board and no fault', async () => {
    const { deviceModel } = await import('../desktop/lib/host.mjs')
    const files = (all) => (path) => {
      if (!(path in all)) throw new Error('ENOENT')
      return all[path]
    }
    const TREE = '/proc/device-tree/model'
    const ask = (all, platform = 'linux') => deviceModel({ platform, read: files(all) })
    assert.equal(ask({ [TREE]: 'Raspberry Pi 5 Model B Rev 1.0\0', '/etc/armbian-release': 'BOARD_NAME="Orange Pi 5"\n' }), 'Raspberry Pi 5 Model B Rev 1.0\0', 'the board’s own name is not the first word on it')
    assert.equal(ask({ [TREE]: 'sun60iw2\0', '/etc/armbian-release': '# PLEASE DO NOT EDIT THIS FILE\nBOARD=orangepizero4\nBOARD_NAME="Orange Pi Zero 4"\nBOARDFAMILY=sun60iw2\n' }), 'Orange Pi Zero 4')
    assert.equal(ask({ '/etc/orangepi-release': "BOARD_NAME='OPI 5 Plus'\n" }), 'OPI 5 Plus')
    /* Armbian on another board: its own name, and nobody's pedalboard. */
    assert.equal(ask({ [TREE]: 'Radxa ROCK 5B\0', '/etc/armbian-release': 'BOARD_NAME="ROCK 5B"\n' }), 'Radxa ROCK 5B\0')
    assert.equal(ask({}), '')
    assert.equal(ask({ [TREE]: 'Orange Pi 5\0' }, 'darwin'), '', 'a Mac is asked for its board')
    const src = read('desktop/lib/host.mjs')
    assert.match(src, /const BOARD_FILES = \['\/etc\/armbian-release', '\/etc\/orangepi-release'\]/)
  })

  /*
   * THE GUIDE. Held to the Raspberry Pi's wherever the two are the same, and
   * to what an Orange Pi needs instead where they differ: a screen once,
   * Armbian, and signing itself in, without which the app never starts with
   * nobody there.
   */
  test('the Orange Pi guide is short, has the Raspberry Pi guide’s sections and the app’s own words, and says what is different on an Orange Pi', async () => {
    const page = read('public/orange-pi.html')
    const html = noComments(page)
    const main = html.slice(html.indexOf('<main>'), html.indexOf('<footer>'))
    const said = text(main)
    const raspberry = noComments(read('public/raspberry-pi.html'))

    assert.match(page, /<title>Set up an Orange Pi — Fractal Remote<\/title>/)
    assert.match(html, /<h1>Set up an Orange Pi for Fractal Remote<\/h1>/)
    assert.match(said, /Fractal Remote · last updated \d{1,2} [A-Z][a-z]+ 20\d\d/)
    assert.ok(said.split(' ').length < 1600, `the guide has grown to ${said.split(' ').length} words; it is kept short on purpose`)
    assert.match(page, /<meta name="viewport" content="width=device-width, initial-scale=1" \/>/)
    assert.ok(!/noindex/.test(page))
    assert.match(page, /@media \(prefers-color-scheme: light\)\s*\{\s*:root:not\(\[data-theme="dark"\]\)/, 'the guide does not follow a light system')
    assert.match(page, /:root\[data-theme="light"\]\s*\{/, 'the guide ignores the app’s Light choice')
    assert.match(page, /body \{[^}]*background: var\(--chassis\)/)

    /* The same sections by the same names, since the app and the support page link into them, each once, and every link of its own page answered. */
    const ids = (h) => [...h.matchAll(/<h[23] id="([\w-]+)"/g)].map((m) => m[1])
    assert.deepEqual(ids(html), ids(raspberry), 'the two guides’ sections are not the same')
    for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) assert.equal(html.split(`id="${id}"`).length - 1, 1, `#${id} goes nowhere on the guide, or to two places`)

    /* THE STEPS, in the words the download page, the app and those systems use. */
    for (const step of [
      'Armbian Imager',
      'an image that says GNOME',
      'letters and numbers only',
      'Settings → System → Users and switch on Automatic Login',
      'the app can’t start when there’s no screen',
      'fractal.newbold.cloud/downloads',
      'arm64.AppImage',
      'Executable as Program',
      'I already have an account',
      'the same account as your phone',
      'Settings (⚙) → About and tick Start when this computer turns on',
      'with no screen at all',
      'Allow this file to run as a program',
      'sudo armbian-config --cmd XFCE03'
    ]) {
      assert.ok(said.includes(step), `the setup no longer says "${step}"`)
    }
    const button = read('public/downloads.html').match(/\(lead \? 'Download for ' : ''\) \+ '([^']*AppImage)'/)[1].replace('&mdash;', '—')
    assert.ok(said.includes(button) && text(raspberry).includes(button), `a guide does not name the download page’s own button, “${button}”`)
    /* Which boards: by name, with the ones that cannot run it. */
    assert.match(said, /an Orange Pi 5, 5B, 5 Plus, 5 Pro, 5 Max or 5 Ultra/)
    assert.match(said, /any with 1 GB or 1\.5 GB \(too little memory\)/)
    assert.match(said, /the older 32-bit ones, such as the One, Lite, PC and first Zero/)

    /* THE AM4'S SETTING: written in both files, checked and undone, each to type in one piece. On most of these boards that part of Linux is built in, where the modprobe file alone is never read. */
    for (const cmd of [
      'echo w /sys/module/snd_seq_midi/parameters/input_buffer_size - - - - 65536 | sudo tee /etc/tmpfiles.d/fractal-remote-midi.conf; echo options snd-seq-midi input_buffer_size=65536 | sudo tee /etc/modprobe.d/fractal-remote-midi.conf',
      'cat /sys/module/snd_seq_midi/parameters/input_buffer_size',
      'sudo rm /etc/tmpfiles.d/fractal-remote-midi.conf /etc/modprobe.d/fractal-remote-midi.conf',
      'sudo apt update; sudo apt install fuse3 libfuse2 zlib1g-dev',
      'sudo usermod -aG dialout $USER'
    ]) {
      assert.equal(html.split(`>${cmd}</code>`).length - 1, 1, `the guide does not give "${cmd}" to type, once, in one piece`)
    }
    /* What the setting is for is the same on both: whole presets, which backups need, and never the scene names again (they come another way since computer app 1.87.47). */
    for (const h of [html, raspberry]) {
      const am4 = text(h.slice(h.indexOf('<h2 id="am4">'), h.indexOf('<h2 id="trouble">')))
      assert.match(am4, /Backups need that\. The rest of the app works without it\./)
      assert.doesNotMatch(am4, /scene/i)
      assert.match(am4, /65536 means it’s on/)
    }

    /* UPDATES: an Orange Pi's are the Raspberry Pi's, word for word but for its name, since the computer app treats them the same (the test above). */
    const updates = (h) => text(h.match(/<h2 id="updates">Updates<\/h2>[\s\S]*?<p>([\s\S]*?)<\/p>/)[1])
    assert.equal(updates(html).replace(/the Orange Pi/g, 'the Pi'), updates(raspberry))

    /* RETIRING ONE, and the phone's own words for turning it off. */
    assert.match(said, /Settings → My rig → Phone & computer → Phone remote → Turn off/)
    assert.match(said, /Write a fresh system on it first\./)
    for (const never of [/this phone/i, /official (?:app|Fractal)|Fractal Remote is (?:an )?official/i, /Inc\./, /\bbeta\b/i, /coming soon/i, /raspberry pi connect/i]) assert.ok(!never.test(said), `${never} in the Orange Pi guide`)
  })

  test('the Orange Pi guide links only what somebody checked, sells nothing, and says whose the names are', async () => {
    const page = read('public/orange-pi.html')
    const html = noComments(page)
    const { NOT_AFFILIATED, TRADEMARKS } = await import('../shared/affiliation.mjs')
    const flat = (s) => s.replace(/[“”]/g, '"').replace(/\s+/g, ' ')
    const foot = text(html.slice(html.indexOf('<footer>'), html.indexOf('</footer>')))
    assert.ok(flat(foot).includes(flat(NOT_AFFILIATED)))
    assert.ok(flat(foot).includes(flat(TRADEMARKS)))
    assert.match(foot, /not connected with Orange Pi or its maker Shenzhen Xunlong Software, Armbian, balena or Raspberry Pi Ltd/)
    for (const href of ['https://apps.apple.com/app/id6812916461', '/android', '/support', '/privacy', '/notices']) assert.ok(html.slice(html.indexOf('<footer>')).includes(`href="${href}"`), `the footer does not link ${href}`)
    const CHECKED = new Set(['https://imager.armbian.com/', 'http://www.orangepi.org/html/serviceAndSupport/index.html', 'https://etcher.balena.io/', 'https://apps.apple.com/app/id6812916461'])
    for (const link of [...html.matchAll(/href="(https?:[^"]*)"/g)].map((m) => m[1])) assert.ok(CHECKED.has(link), `the guide links ${link}, which nobody checked`)
    /* No part of an Orange Pi has been picked to sell, so no tagged link and no Associates sentence: one never goes without the other. */
    assert.doesNotMatch(html, /amazon/i)
    assert.doesNotMatch(html, /<img|logo/i, 'the guide draws a picture: no maker’s logo is ever on it')
  })

  test('the guide is reached: its address before the web app’s, from the download page, the support page and the Raspberry Pi guide, and it makes no computer release', async () => {
    const rewrites = JSON.parse(read('vercel.json')).rewrites
    const at = rewrites.findIndex((r) => r.source === '/orange-pi')
    assert.ok(at !== -1, '/orange-pi is not routed, so it serves the web app instead of the guide')
    assert.equal(rewrites[at].destination, '/orange-pi.html')
    assert.ok(at < rewrites.findIndex((r) => r.source === '/(.*)'), '/orange-pi sits after the catch-all')
    const downloads = read('public/downloads.html')
    assert.match(downloads.slice(0, downloads.lastIndexOf('<script>')), /Orange Pi: <a href="\/orange-pi">Step-by-step setup<\/a>/, 'with GitHub not answering, the download page has no way to the guide')
    const support = read('public/support.html')
    assert.match(support, /<a href="\/orange-pi">Set up an Orange Pi,\s+step by step<\/a>/)
    assert.match(support, /<a href="\/orange-pi#am4">the line for an Orange Pi<\/a>/)
    assert.match(noComments(read('public/raspberry-pi.html')), /Got an Orange Pi instead\? <a href="\/orange-pi">Set up an Orange Pi<\/a>/)
    assert.match(noComments(read('public/orange-pi.html')), /<a href="\/raspberry-pi">Raspberry Pi<\/a> does the same job/)
    const { WEBSITE_ONLY } = await import('../scripts/computer-fingerprint.mjs')
    for (const page of ['public/raspberry-pi.html', 'public/orange-pi.html']) assert.ok(WEBSITE_ONLY.includes(page), `${page} would make a computer release of its own`)
  })

  /* ------------------------------------------------ the app's own page */

  test('the app’s Pi page has a tab for each board: an Orange Pi’s five short steps, its own fixes and its own guide, and it opens on the board the computer says it is', async () => {
    const w = await words()
    assert.deepEqual(w.PI_BOARDS.map((b) => b.label), ['Raspberry Pi', 'Orange Pi'])
    for (const noun of ['phone', 'iPad', 'tablet']) {
      for (const { key } of w.PI_BOARDS) {
        const steps = w.piSteps(noun, key)
        assert.equal(steps.length, key === 'orange' ? 5 : 4)
        for (const step of steps) assert.ok(step.body.split(/\s+/).length <= 30, `a step is long: ${step.title}`)
        const all = JSON.stringify([steps, w.piTrouble(noun, key)])
        assert.match(all, new RegExp(`this ${noun}`))
        assert.doesNotMatch(all, noun === 'phone' ? /this iPad|this tablet/ : /this phone/)
        assert.match(all, /Start when this computer turns on/)
        assert.match(all, /fractal\.newbold\.cloud\/downloads/)
      }
    }
    const orange = JSON.stringify([w.piSteps('phone', 'orange'), w.piTrouble('phone', 'orange')])
    assert.doesNotMatch(orange, /Raspberry|the Pi\b(?!’)/, 'the Orange Pi’s page talks of a Raspberry Pi')
    assert.doesNotMatch(JSON.stringify([w.piSteps('phone', 'raspberry'), w.piTrouble('phone', 'raspberry')]), /Orange|Armbian/)
    /* Without this it works at the desk, with a screen, and never at a gig: it is in the steps and first among the fixes. */
    assert.match(w.piSteps('phone', 'orange')[2].body, /turn on Automatic Login \(Settings → System → Users\)/)
    assert.match(w.piTrouble('phone', 'orange')[0].fix, /turn on Automatic Login: Settings → System → Users\./)
    assert.equal(w.piTrouble('phone', 'orange').length, 4)
    /* Nothing said is a Raspberry Pi, as every older caller of these had it. */
    assert.deepEqual(w.piSteps('phone'), w.piSteps('phone', 'raspberry'))
    assert.deepEqual(w.piTrouble('phone'), w.piTrouble('phone', 'raspberry'))

    for (const [key, page] of [['raspberry', 'raspberry-pi'], ['orange', 'orange-pi']]) {
      assert.equal(w.piGuideUrl(key), `https://fractal.newbold.cloud/${page}`)
      assert.equal(w.piBuyUrl(key), `https://fractal.newbold.cloud/${page}#buy`)
      assert.equal(w.piTroubleUrl(key), `https://fractal.newbold.cloud/${page}#trouble`)
      for (const id of ['buy', 'trouble']) assert.match(read(`public/${page}.html`), new RegExp(`id="${id}"`), `#${id} on ${page} has gone`)
    }
    assert.match(w.piTrademark('raspberry'), /Raspberry Pi is a trademark of Raspberry Pi Ltd\./)
    assert.match(w.piTrademark('orange'), /Orange Pi and Armbian are their owners’ names/)

    /* The words the computer app tells the phones (computerKind), so its own boards open their own tab. */
    const { computerKind } = await import('../desktop/lib/host.mjs')
    for (const [model] of BOARDS) assert.equal(w.boardFor(computerKind({ platform: 'linux', model, arch: 'arm64' })), 'orange', model)
    for (const kind of ['Raspberry Pi 5 · Debian 12 (64-bit)', 'macOS 15.3 (Apple silicon)', 'Debian 13 (arm64)', '', null, undefined]) assert.equal(w.boardFor(kind), 'raspberry')
  })

  test('both of the app’s Pi pages draw the tabs, and everything under them is the picked board’s', () => {
    const src = read('mobile/src/components/SetupWays.js').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ')
    assert.match(src, /const \{ hostOs \} = useSyncExternalStore\(subscribeLink, linkState, linkState\) const \[tapped, setTapped\] = useState\(null\) return \[tapped \|\| boardFor\(hostOs\), setTapped\]/)
    assert.match(src, /const BoardTabs = \(\{ board, onPick \}\) => <Tabs items=\{PI_BOARDS\} picked=\{board\} onPick=\{onPick\} name=\{PI_BOARDS_NAME\} \/>/)
    const setup = src.slice(src.indexOf('export function PiSetup('), src.indexOf('function PiFixes('))
    const trouble = src.slice(src.indexOf('export function PiTrouble('))
    for (const [part, where] of [[setup, 'the setup page'], [trouble, 'the fixes page']]) {
      assert.match(part, /const \[board, setBoard\] = useBoard\(\)/, `${where} does not know which board`)
      assert.match(part, /<View style=\{\{ gap: space\.xl \}\}> <BoardTabs board=\{board\} onPick=\{setBoard\} \/>/, `${where} has no tabs, or not first`)
      assert.match(part, /<PiFixes board=\{board\} \/>/)
      assert.match(part, /<Trademark board=\{board\} \/>/)
    }
    assert.match(setup, /piSteps\(noun, board\)\.map\(/)
    assert.match(setup, /<Press label=\{piBuy\(board\)\} onPress=\{\(\) => Linking\.openURL\(piBuyUrl\(board\)\)\} \/>/)
    assert.match(setup, /Linking\.openURL\(piGuideUrl\(board\)\)/)
    assert.match(trouble, /Linking\.openURL\(piTroubleUrl\(board\)\)/)
    assert.match(src, /piTrouble\(deviceNoun\(\), board\)\.map\(/)
  })
}
