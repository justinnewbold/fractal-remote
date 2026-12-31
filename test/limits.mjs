/**
 * What the Mac app is made of, and what it is allowed to claim.
 *
 * Packaging is the part of this project with no way to check itself at
 * runtime. A missing entitlement, a certificate that is present but empty, a
 * file the bundle references and does not ship, a device server pinned to a
 * commit that moved — every one of them builds cleanly and fails on somebody
 * else's machine, usually as "it won't open" with nothing to read.
 *
 * So these read the build config rather than the app: electron-builder.yml,
 * the entitlements, the workflow that signs it, and the lock file that says
 * which ForgeFX is inside.
 *
 * THIS FILE USED TO OPEN ON A DIFFERENT SUBJECT — the two clocks around a
 * generation, the serverless function's ceiling in vercel.json against the
 * browser's own cap in lib/stream.js, which disagreed badly enough that a
 * function killed at 60 seconds looked like the model going quiet. Both files
 * went with the AI, and so did the tests that held them together.
 */
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/*
 * THE WALKTHROUGH'S BUTTONS RENAMED SINCE NOTES WERE WRITTEN. The notes
 * below are records, kept with the words they were sent with; each label
 * they name must still be on a button, or be renamed to this one. "Open
 * Play" became "Let’s go" on 8 November 2026 ("instead of saying open play,
 * say 'let's go'"); the 1.90.0 notes say the new one.
 */
const RENAMED_SINCE = { 'Open Play': 'Let’s go' }

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

/** Every .js/.jsx under a directory, so a new file cannot quietly opt out. */
/*
 * Forward slashes, on every platform.
 *
 * `fileURLToPath` gives back the platform's own separators, and on Windows
 * that is a backslash — so `file.endsWith('/screens/Connect.js')` silently
 * stopped matching and `f.split('/mobile/')[1]` became undefined. Both are
 * real uses below, and both failed as something else: a screen that was meant
 * to be skipped got scanned, and a path came out as `mobile/undefined`.
 *
 * Node reads a forward-slash path perfectly well on Windows, so normalising
 * here costs nothing and means no caller has to think about it.
 */
function* walk(dir) {
  for (const entry of readdirSync(fileURLToPath(dir))) {
    const path = fileURLToPath(new URL(entry, dir))
    if (statSync(path).isDirectory()) yield* walk(new URL(`${entry}/`, dir))
    else if (/\.(js|jsx)$/.test(entry)) yield path.replaceAll('\\', '/')
  }
}

export function run(test) {
  
  
  
  
  test('picking a save destination cannot load it', () => {
    /*
     * The one way this feature can destroy work.
     *
     * The slot list in the save sheet is the same `PresetList` the preset menu
     * uses, and there `onSelect` LOADS the preset — which is right there and
     * catastrophic here: loading a preset replaces the edit buffer, so
     * choosing where to save would discard the very thing being saved.
     *
     * The two call sites must therefore differ, and they look nearly
     * identical. This asserts the save sheet's handler only sets the slot.
     */
    const sheet = read('src/components/SaveSheet.jsx').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
    const at = sheet.indexOf('onSelect=')
    assert.ok(at !== -1, 'the save sheet no longer offers a slot list')
    const handler = sheet.slice(at, at + 160)
    assert.match(handler, /onSlot\(/, 'the save sheet does not set the slot when a row is picked')
    assert.ok(
      !/jumpTo|selectPreset|onLoad/.test(handler),
      'the save sheet loads the preset it was asked to save into'
    )
  })

  
    test('the Mac app spawns Node and keeps one menu-bar icon', () => {
    /*
     * Both of these are Electron-only, so nothing here can run them — but both
     * are visible in the shape of the code, which is the same trade the rest of
     * the structural checks make.
     *
     * The spawn is the one that matters: without the flag the packaged app
     * launches a second copy of itself instead of the device server. The tray
     * is the one that would look like a mystery: buildTray runs twice, once at
     * launch and once when the phone status lands, and constructing the Tray
     * unconditionally leaves two icons in the menu bar.
     */
    const main = read('desktop/main.js')
    assert.match(
      main,
      /serverEnv\(\{ port, dist: distPath\(\), asNode: true, axiom: axiomLetIn \}\)/,
      'the device server is spawned without ELECTRON_RUN_AS_NODE, so a packaged app starts itself again'
    )
    const tray = main.slice(main.indexOf('function buildTray()'), main.indexOf('app.whenReady'))
    assert.match(tray, /if \(!tray\) \{/, 'buildTray constructs a Tray every time it draws the menu')
  })

  test('an unsigned build is still signed with nothing, so it can run at all', () => {
    /*
     * Apple Silicon will not execute a Mach-O binary with no signature, and
     * packaging invalidates the one Electron ships with — its binary is signed,
     * then renamed, given resources and repacked. Leave it there and macOS says
     * "damaged and can\'t be opened", which reads as a corrupt download and is
     * not one: there is nothing to check.
     *
     * The first person to install a build of this got exactly that, and it has
     * no way past it — unlike "unidentified developer", which does. An ad-hoc
     * signature proves nothing about who built the app, which is the honest
     * state of a test build, and is enough to make it runnable.
     */
    const yml = read('desktop/electron-builder.yml')
    assert.match(yml, /^afterPack: afterPack\.js$/m, 'nothing signs an unsigned build, so it will not open on Apple Silicon')
    const hook = read('desktop/afterPack.js')
    assert.match(hook, /'--sign', '-'/, 'the hook does not ad-hoc sign')
    assert.match(
      hook,
      /if \(process\.env\.CSC_LINK\) return/,
      'the hook would overwrite a real signature with an ad-hoc one, throwing away the thing people trust'
    )
  })

  test('everything the app loads at runtime is actually in the app', () => {
    /*
     * `files` is an allowlist. Anything main.js reaches for that is not named
     * there is simply absent from the packaged app, and the failures are quiet
     * by nature: Electron treats a missing preload as no preload, with no error
     * and nothing in the window.
     *
     * preload.js was missing from it for every release it existed in. So
     * `window.fractalDesktop` was never defined in a packaged build,
     * `desktopBridge()` answered null exactly as designed for a phone or the
     * hosted site, and the whole Updates section — version line, "Check for
     * updates", the ready notice — drew nothing. The feature looked unwritten.
     * It worked in development, where the file sits on disk beside main.js.
     *
     * So this reads what main.js actually asks for rather than checking one
     * name: every `join(__dirname, '<file>')` has to be covered by `files`, or
     * by `extraResources` for the two that are copied in beside the asar.
     */
    const main = read('desktop/main.js')
    const yml = read('desktop/electron-builder.yml')

    const listed = (block) => {
      const at = yml.indexOf(`${block}:`)
      if (at === -1) return []
      const rest = yml.slice(at + block.length + 1)
      const end = rest.search(/\n[a-zA-Z]/)
      return (end === -1 ? rest : rest.slice(0, end))
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('- ') || l.startsWith('to: '))
        .map((l) => l.replace(/^-\s*/, '').replace(/^to:\s*/, '').trim())
    }
    const packaged = [...listed('files'), ...listed('extraResources')]
    assert.ok(packaged.includes('main.js'), 'the files list is no longer being read correctly')

    const wanted = [...main.matchAll(/join\(__dirname,\s*'([^']+)'/g)]
      .map((m) => m[1])
      // `..` climbs out of the app to the checkout, which only exists in
      // development — those paths sit behind an `app.isPackaged` ternary whose
      // other half reads process.resourcesPath.
      .filter((name) => name !== '..')
    assert.ok(wanted.length >= 2, 'nothing looks like a runtime path any more — has main.js changed shape?')

    for (const name of wanted) {
      const covered = packaged.some(
        (p) => p === name || p === `${name}/**` || p.startsWith(`${name}/`) ||
               (p.includes('*') && new RegExp(`^${p.replace(/\*+/g, '.*')}$`).test(name))
      )
      assert.ok(
        covered,
        `main.js loads ${name} at runtime and nothing packages it — in a built app it will not be there, ` +
          'and a missing preload or icon fails silently'
      )
    }
  })

  test('the menu offers the way in that works, and names the usual reason one does not', () => {
    /*
     * Two ways to a phone, and the menu only ever mentioned one — the wifi
     * address, with nothing said when macOS was quietly refusing connections
     * from other machines, and no mention of the relay even once it was on.
     */
    const main = read('desktop/main.js')
    assert.match(main, /firewall\.known && firewall\.on && firewall\.blocked !== false/, 'the menu never mentions the firewall, or mentions it when it is not the problem')
    /*
     * Changed on purpose, 12 October 2026 (1.87.19). This pinned the offer to
     * `phone?.on`, which is what armHost found at launch — and on 12 October
     * a phone got no answer through the relay while that still said on,
     * because the device server's link had been closed since. So the offer
     * follows `remoteOn`: the link as the device server last said it was,
     * and armHost's answer only until there has been a look. Still never
     * offered when it does not work.
     */
    assert.match(main, /\.\.\.\(remoteOn\n?\s*\?/, 'the relay is offered whether or not it works')
    assert.match(main, /const remoteOn = relay \? relay\.connected : Boolean\(phone\?\.on\)/, 'the offer does not follow the link as it is now')
    assert.match(main, /fractal\.newbold\.cloud/, 'the other way in is not offered at all')
  })

  test('nothing is shown until there is something to show', () => {
    /*
     * Electron-only, so structural. The window is opened on a URL the server
     * may not be answering yet, and Electron does not retry a page that failed
     * — so the order matters more than anything else here.
     */
    const main = read('desktop/main.js')
    assert.match(main, /return waitForServer\(\{ port \}\)/, 'start() does not wait for the server it spawned')
    /*
     * Read inside the launch itself. A loose search for the call found the
     * first `openWindow()` anywhere in the file, which is now the one that
     * reopens the window after it was closed — a different question, and one
     * that has nothing to wait for.
     */
    const launch = main.slice(main.indexOf('app.whenReady()'))
    assert.ok(launch, 'there is no launch block to read')
    const ready = launch.indexOf('const answering = await start()')
    assert.notEqual(ready, -1, 'the launch no longer waits on start()')
    assert.ok(ready < launch.indexOf('openWindow()'), 'the window is opened before the server is known to answer')
    assert.match(main, /if \(!answering\) \{/, 'a server that never answers leaves a blank window and no explanation')
    assert.match(main, /did-fail-load/, 'a page that fails to load is never retried')
  })

  test('the app asks who has the port before it starts a server on it', () => {
    /*
     * Structural because it is Electron-only. The window is opened on the port
     * the app asked for, so the check has to happen before anything is spawned
     * or the window shows a stranger's answer — which is exactly what the first
     * real run did.
     */
    const main = read('desktop/main.js')
    const at = main.indexOf('await whoHasPort(')
    assert.notEqual(at, -1, 'the app starts a server without asking whether the port is free')
    assert.ok(at < main.indexOf('spawn(process.execPath'), 'the port is checked after the server is started, which is too late')
    assert.match(main, /if \(held\.forgefx\)/, 'a ForgeFX already running is not told apart from anything else on the port')
  })

  test('a build with no certificate does not try to sign with an empty one', () => {
    /*
     * electron-builder decides whether to sign from whether CSC_LINK is
     * *defined*, not whether it is useful: `getCscLink` is commented "allow to
     * specify as empty string" and the gate is `cscLink == null`. GitHub turns
     * a secret that does not exist into an empty string, which is not null — so
     * naming the secret unconditionally means "sign, with this empty
     * certificate", and the build dies with "<dir> not a file".
     *
     * It cost a green pull request and a red manual build to find, because
     * electron-builder refuses to sign PR builds at all: the one trigger that
     * runs on every change is the one trigger that cannot reproduce it.
     *
     * An `env:` block cannot leave a variable unset, so the fix is two steps
     * and the guard is that the signing one is gated.
     */
    const wf = read('.github/workflows/desktop.yml')
    const signing = wf.slice(wf.indexOf('- name: Package, signed'))
    assert.ok(signing.includes('CSC_LINK'), 'the signed build no longer names the certificate — retarget this test')
    assert.match(
      signing.slice(0, signing.indexOf('run:')),
      /if: .*SIGNABLE == 'true'/,
      'the certificate is named by a step that can run without one, which reads as "sign with nothing"'
    )
    const unsigned = wf.slice(wf.indexOf('- name: Package\n'), wf.indexOf('- name: Package, signed'))
    assert.match(
      unsigned,
      /CSC_IDENTITY_AUTO_DISCOVERY: 'false'/,
      'the unsigned build does not say it has nothing to sign with, so it goes looking'
    )
    assert.ok(!/CSC_LINK/.test(unsigned), 'the unsigned build names a certificate')
  })

  test('the device server the app ships is pinned to a commit, and travels with it', () => {
    /*
     * We copy someone else's project into an installer we sign. What goes in
     * therefore has to be a fixed thing, and a tag is not one — whoever owns the
     * repository can move it. The lock file carries both: a tag to read and a
     * commit to verify, and scripts/vendor-forgefx.mjs refuses to build when
     * they disagree.
     */
    const lock = JSON.parse(read('desktop/forgefx.lock.json'))
    for (const name of ['forgefx', 'forgefx-midi']) {
      const spec = lock[name]
      assert.ok(spec, `${name} is not pinned at all`)
      assert.match(spec.repo, /^[\w.-]+\/[\w.-]+$/, `${name}.repo is not owner/name`)
      assert.match(
        spec.commit || '',
        /^[0-9a-f]{40}$/,
        `${name} is pinned by ${spec.tag || 'nothing'} alone — a tag can be moved, so the commit is what is checked`
      )
      assert.ok(spec.tag, `${name} has no tag, so nobody can read what version this is`)

      /*
       * And it is ours. We vendor from private mirrors rather than from
       * upstream, because what goes inside something we sign should not depend
       * on another account's repository still being there, still being public,
       * and still having the history it had last week. `upstream` is what a
       * copy loses first, so it is written down.
       */
      assert.match(
        spec.repo,
        /^justinnewbold\//,
        `${name} is vendored straight from ${spec.repo} — the installer would then depend on an account we do not control`
      )
      assert.match(
        spec.upstream || '',
        /^[\w.-]+\/[\w.-]+$/,
        `${name} does not say where it was mirrored from, which is the thing a copy loses first`
      )
    }

    /*
     * Asked for by commit, not cloned at a tag.
     *
     * The mirrors carry every branch and the whole history but no tags, so
     * there is nothing to clone — and naming the commit is the stricter shape
     * regardless: cloning a tag puts whatever it points at on disk and asks
     * questions afterwards, which is a window this has no reason to have.
     */
    const script = read('scripts/vendor-forgefx.mjs')
    assert.match(
      script,
      /'fetch', '--quiet', '--depth', '1', 'origin', spec\.commit/,
      'the vendor script no longer asks for the pinned commit by name'
    )
    assert.ok(
      !/'--branch', spec\.tag/.test(script),
      'the vendor script clones at the tag again — the mirrors have no tags, and a tag is not the pin'
    )

    /*
     * And the app has to be given it. Vendoring without wiring it up is the
     * state this replaced: a .dmg that says "ForgeFX is not installed" on every
     * machine that is not the one it was built on.
     */
    assert.match(
      read('desktop/main.js'),
      /findForgeFX\(\{ extra: \[vendored\(\)\] \}\)/,
      'the app does not offer findForgeFX the copy it ships with'
    )
    assert.match(
      read('desktop/electron-builder.yml'),
      /- from: vendor\n\s+to: vendor/,
      'the vendored server is not copied into the bundle'
    )
    // Built, not committed: it carries node_modules and a compiled tree.
    assert.match(read('.gitignore'), /^desktop\/vendor$/m, 'the vendored tree is not ignored')
  })

  test('a build that can sign, signs — and then proves it did', () => {
    /*
     * The gate used to be "only on a desktop-v* tag", which read as caution and
     * was actually a guess. The real constraint is narrower and has a reason:
     * electron-builder refuses to sign pull-request builds, because a PR from a
     * fork would otherwise get at the certificate. Every other trigger can sign,
     * and an artefact somebody installs is worth signing whether or not anyone
     * called it a release — the tag rule mostly meant the .dmg people actually
     * downloaded from a hand-started run was the unsigned one.
     */
    const wf = read('.github/workflows/desktop.yml')
    const signed = wf.slice(wf.indexOf('- name: Package, signed and notarised'))
    const gate = signed.slice(0, signed.indexOf('\n', signed.indexOf('if:')))
    assert.match(
      gate,
      /github\.event_name != 'pull_request'/,
      'the signed build is not gated on the one thing that actually forbids signing'
    )
    assert.ok(
      !/refs\/tags\/desktop-v/.test(gate),
      'signing is tied to a release tag again, so a hand-started build produces an unsigned .dmg'
    )

    /*
     * And it is checked. Three questions, and an artefact can pass one while
     * failing another: is the signature intact and complete, would Gatekeeper
     * open it (which, for a Developer ID app, it does only once Apple has
     * notarised it), and is the stamp on the file. The last two are the ones
     * nobody can answer by reading configuration — which is the whole point
     * of asking the build instead of guessing.
     */
    for (const [cmd, why] of [
      ['codesign --verify', 'nothing checks the signature covers what it should'],
      ['spctl --assess', "nothing asks whether Gatekeeper would open it, which is the proof Apple notarised it"],
      ['stapler validate', 'nothing says whether the stamp made it onto the file']
    ]) {
      assert.ok(wf.includes(cmd), `${cmd} is gone: ${why}`)
    }

    /*
     * Changed on purpose, 13 October 2026 (1.87.23). This held every stapler
     * call to the again() retry and let none of them fail quietly, so a stamp
     * Apple's ticket service would not hand over failed the release. From
     * 1.87.14 on it would not, from GitHub's Mac machines: "The network
     * connection was lost" from api.apple-cloudkit.com after Apple had said
     * Accepted, all five tries on 1.87.22. On 1.87.21 the same failure came
     * from INSIDE electron-builder's own notarise-and-staple, so no Mac files
     * reached the release and every computer said "still being built" for
     * about three hours.
     *
     * So what is held now is the line between approval and stamp. Justin's
     * condition, 13 October 2026: "Right now users just have to click the
     * button about being from an unknown developer and that's all to install.
     * Just wanna make sure that's not gonna change." Approval still happens on
     * every release and still fails it when Apple says no; only the stamp may
     * be missing, and a Mac with internet then looks the approval up itself
     * and shows the same prompt.
     */
    const code = (text) => text.split('\n').filter((line) => !/^\s*#/.test(line)).join('\n')
    const macJob = wf.slice(wf.indexOf('\n  mac:\n'), wf.indexOf('\n  windows:\n'))
    assert.ok(macJob.length > 100, 'the mac job is not where this reads it')
    const step = (name) => {
      const at = macJob.indexOf(`- name: ${name}\n`)
      assert.notEqual(at, -1, `the mac job has no step "${name}"`)
      const rest = macJob.slice(at + 1)
      const next = rest.search(/\n {6}- (name|uses):/)
      return code(next === -1 ? rest : rest.slice(0, next))
    }

    // electron-builder's own notarise-and-staple is off, and notarise.js does it instead, between signing and the zip.
    const yml = read('desktop/electron-builder.yml')
    const macConfig = yml.slice(yml.indexOf('\nmac:'), yml.indexOf('\nwin:'))
    assert.match(macConfig, /^ {2}notarize: false$/m, "electron-builder notarises and staples by itself again, and a staple that fails takes the Mac files off the release")
    assert.match(yml, /^afterSign: notarise\.js$/m, 'nothing notarises the app between signing and the zip, so the Mac release is not approved by Apple')
    const pack = step('Package, signed and notarised')
    for (const name of ['CSC_LINK', 'APPLE_ID', 'APPLE_APP_SPECIFIC_PASSWORD', 'APPLE_TEAM_ID']) {
      assert.ok(pack.includes(`${name}:`), `the package step no longer hands notarise.js ${name}, so the app is not notarised`)
    }

    // The disk images go through the same rules: approval checked, stamp best effort.
    const dmg = step('Notarise the disk image too')
    assert.match(dmg, /node notarise\.js "\$dmg"/, 'the disk image is no longer sent to Apple through notarise.js')
    assert.ok(!/notarytool submit/.test(dmg), 'the disk image is sent to Apple by a bare notarytool, whose answer nobody reads')
    for (const name of ['APPLE_ID', 'APPLE_APP_SPECIFIC_PASSWORD', 'APPLE_TEAM_ID']) {
      assert.ok(dmg.includes(`${name}:`), `the disk image step does not hand notarise.js ${name}`)
    }
    assert.ok(!/stapler staple/.test(code(wf)), 'something in the workflow staples by itself, where a failure stops the run')

    // Proof: the signature and Gatekeeper fail the run; the stamp is a warning.
    const prove = step('Prove the artefact is what it claims')
    assert.match(prove, /set -euo pipefail/, 'a failed check in the proof step no longer fails it')
    assert.match(prove, /^\s*codesign --verify --deep --strict --verbose=2 "\$app"$/m, 'the signature check can no longer fail the run')
    assert.match(prove, /^\s*again spctl --assess --type exec --verbose=4 "\$app"$/m, 'Gatekeeper is not asked, or its no can no longer fail the run')
    assert.match(prove, /"\$@" && return 0[\s\S]{0,120}return 1/, 'a Gatekeeper that says no five times no longer fails the step')
    assert.equal((code(wf).match(/^\s*again\(\) \{$/gm) || []).length, 1, 'the retry is defined somewhere it is not used, or twice')
    assert.ok(!/^\s*(again )?xcrun stapler validate/m.test(prove), 'a stamp that cannot be fetched fails the run again')

    /*
     * And the proof of approval follows the stamp. With one, Gatekeeper answers
     * from the file and its no fails the run. Without one, Gatekeeper asks
     * Apple online through the same ticket service that would not hand the
     * stamp over, and a dropped lookup reads "rejected, source=Unnotarized
     * Developer ID" — so its no is put to Apple's notary (notarise.js
     * --confirm), and only the notary's no, or its silence, fails the run.
     * Before this, a release whose stamp could not be fetched went red here
     * after it had gone out, for a lookup and not for a refusal.
     */
    assert.match(prove, /if xcrun stapler validate "\$app"; then\s*\n\s*again spctl --assess --type exec --verbose=4 "\$app"\s*\n\s*else\b/, 'Gatekeeper saying no to a stamped app no longer fails the run')
    assert.match(
      prove,
      /else\s*\n\s*if ! again spctl --assess --type exec --verbose=4 "\$app"; then\s*\n\s*node notarise\.js --confirm "\$app"\s*\n\s*fi\s*\n\s*nostamp "\$app"\s*\n\s*fi/,
      'an app with no stamp that Gatekeeper cannot vouch for is let through without asking Apple’s notary'
    )
    assert.match(prove, /if ! xcrun stapler validate "\$dmg"; then\s*\n\s*node notarise\.js --confirm "\$dmg"\s*\n\s*nostamp "\$dmg"\s*\n\s*fi/, 'a disk image with no stamp is let through without asking Apple’s notary')
    assert.match(prove, /nostamp\(\) \{\s*\n\s*echo "::warning::/, 'a missing stamp is not said on the run')
    assert.ok(!/notarise\.js --confirm[^\n]*(\|\||; *true|&& *true)/.test(prove), 'a no from Apple’s notary is swallowed')
    for (const name of ['APPLE_ID', 'APPLE_APP_SPECIFIC_PASSWORD', 'APPLE_TEAM_ID']) {
      assert.ok(prove.includes(`${name}:`), `the proof step does not hand notarise.js ${name}, so it cannot ask Apple's notary`)
    }

    /*
     * Run, on stand-ins for codesign, the stapler, Gatekeeper and the notary,
     * for every way it can go. Bash's own rules about when `set -e` stops a
     * script are the part reading the text cannot prove.
     */
    if (process.platform !== 'win32') {
      const script = (() => {
        const raw = wf.slice(wf.indexOf('- name: Prove the artefact is what it claims'))
        const body = raw.slice(raw.indexOf('run: |\n') + 'run: |\n'.length)
        const lines = []
        for (const line of body.split('\n')) {
          if (line.trim() && !line.startsWith('          ')) break
          lines.push(line.slice(10))
        }
        return lines.join('\n')
      })()
      const proveWith = ({ appStamp, dmgStamp = true, gatekeeper, notary }) => {
        const root = mkdtempSync(join(tmpdir(), 'prove-'))
        try {
          const bin = join(root, 'bin')
          const work = join(root, 'desktop')
          mkdirSync(bin)
          mkdirSync(join(work, 'release', 'mac-arm64', 'Fractal Remote.app'), { recursive: true })
          writeFileSync(join(work, 'release', 'Fractal-Remote-1.87.23-arm64.dmg'), '')
          const stub = (name, body) => {
            writeFileSync(join(bin, name), `#!/bin/sh\necho "$0 $*" >> "${join(root, 'asked')}"\n${body}\n`)
            chmodSync(join(bin, name), 0o755)
          }
          stub('sleep', 'exit 0')
          stub('codesign', 'exit 0')
          stub('spctl', `exit ${gatekeeper ? 0 : 3}`)
          stub('xcrun', `case "$3" in *.app) exit ${appStamp ? 0 : 65};; *.dmg) exit ${dmgStamp ? 0 : 65};; esac; exit 1`)
          stub('node', `exit ${notary ? 0 : 1}`)
          const out = spawnSync('bash', ['-c', script], { cwd: work, env: { PATH: `${bin}:/usr/bin:/bin` }, encoding: 'utf8' })
          let asked = ''
          try {
            asked = readFileSync(join(root, 'asked'), 'utf8')
          } catch {
            asked = ''
          }
          return { code: out.status, out: out.stdout, asked: asked.split('\n').filter(Boolean).map((l) => l.replace(/^.*\/bin\//, '')) }
        } finally {
          rmSync(root, { recursive: true, force: true })
        }
      }
      const notaryAsked = (r) => r.asked.filter((l) => l.startsWith('node notarise.js --confirm'))
      // Stamped and approved: green, nothing asked of the notary.
      const fine = proveWith({ appStamp: true, gatekeeper: true })
      assert.equal(fine.code, 0, fine.out)
      assert.deepEqual(notaryAsked(fine), [])
      // Stamped and refused by Gatekeeper: red, and the notary is not asked to overrule it.
      const refused = proveWith({ appStamp: true, gatekeeper: false, notary: true })
      assert.notEqual(refused.code, 0, 'Gatekeeper refusing a stamped app no longer fails the run')
      assert.deepEqual(notaryAsked(refused), [], 'the notary overrules Gatekeeper on a stamped app')
      assert.equal(refused.asked.filter((l) => l.startsWith('spctl')).length, 5)
      // No stamp, and Gatekeeper's lookup got through: green, with a warning.
      const looked = proveWith({ appStamp: false, gatekeeper: true })
      assert.equal(looked.code, 0, looked.out)
      assert.match(looked.out, /::warning::release\/mac-arm64\/Fractal Remote\.app is notarised but carries no stamp/)
      assert.deepEqual(notaryAsked(looked), [])
      // No stamp, Gatekeeper cannot get through, Apple's notary says Accepted: green, with a warning.
      const vouched = proveWith({ appStamp: false, gatekeeper: false, notary: true })
      assert.equal(vouched.code, 0, `a release whose stamp could not be fetched turns the run red after it went out:\n${vouched.out}`)
      assert.deepEqual(notaryAsked(vouched), ['node notarise.js --confirm release/mac-arm64/Fractal Remote.app'])
      assert.match(vouched.out, /::warning::.*carries no stamp/)
      // No stamp, and neither Gatekeeper nor the notary says yes: red.
      const unproven = proveWith({ appStamp: false, gatekeeper: false, notary: false })
      assert.notEqual(unproven.code, 0, 'an app nothing proves Apple approved passes the proof')
      // A disk image with no stamp that the notary does not vouch for: red.
      const image = proveWith({ appStamp: true, gatekeeper: true, dmgStamp: false, notary: false })
      assert.notEqual(image.code, 0, 'a disk image nothing proves Apple approved passes the proof')
      assert.deepEqual(notaryAsked(image), ['node notarise.js --confirm release/Fractal-Remote-1.87.23-arm64.dmg'])
      const imageOk = proveWith({ appStamp: true, gatekeeper: true, dmgStamp: false, notary: true })
      assert.equal(imageOk.code, 0, imageOk.out)
    }
  })

  test('Apple saying no stops the Mac release; Apple’s stamp never does', async () => {
    /*
     * desktop/notarise.js, run with Apple stood in for. It is electron-builder's
     * afterSign hook for each .app and the workflow's command for each .dmg, so
     * this is the whole of what decides whether a Mac release goes out.
     */
    const { createRequire } = await import('node:module')
    const n = createRequire(import.meta.url)('../desktop/notarise.js')
    const env = { APPLE_ID: 'justin@example.com', APPLE_APP_SPECIFIC_PASSWORD: 'secret-pw', APPLE_TEAM_ID: 'TEAM123' }
    const apple = ({ answer = { status: 'Accepted', id: 'sub-1' }, exit = 0, stamps = [] } = {}) => {
      const calls = []
      const lines = []
      const slept = []
      const removed = []
      let tries = 0
      const run = async (cmd, args, options = {}) => {
        calls.push({ line: [cmd, ...args].join(' '), cwd: options.cwd })
        if (cmd === 'ditto') return { code: 0, stdout: '' }
        if (args[0] === 'notarytool' && args[1] === 'submit') return { code: exit, stdout: answer ? JSON.stringify(answer) : 'Error: the network connection was lost.' }
        if (args[0] === 'notarytool' && args[1] === 'log') return { code: 0, stdout: '{"issues":[{"message":"The binary is not signed with a valid Developer ID certificate."}]}' }
        if (args[0] === 'stapler') return { code: stamps[tries++] ? 0 : 65, stdout: '' }
        throw new Error(`nothing else is run: ${cmd}`)
      }
      const options = { env, run, log: (l) => lines.push(l), sleep: async (ms) => slept.push(ms), tmp: () => '/tmp/notarise-1', remove: (d) => removed.push(d) }
      return { options, calls, lines, slept, removed }
    }
    assert.deepEqual(n.STAPLE_WAITS_S, [0, 10, 20, 40, 80], 'the stamp is asked for with less patience than before')

    // Accepted, and the ticket service never answers: notarised, no stamp, a warning, and the release goes on.
    const offline = apple()
    const out = await n.notarise('/r/Fractal-Remote-1.87.23.dmg', offline.options)
    assert.deepEqual(out, { id: 'sub-1', stapled: false }, 'a stamp that could not be fetched stops the release')
    assert.equal(offline.calls.filter((c) => c.line.startsWith('xcrun stapler staple')).length, 5)
    assert.deepEqual(offline.slept, [10000, 20000, 40000, 80000])
    assert.ok(offline.lines.some((l) => l.startsWith('::warning::') && /no stamp/.test(l)), 'a missing stamp is not said on the run')
    assert.ok(!offline.lines.some((l) => l.includes('secret-pw')), 'the Apple password is printed in the log')
    const submit = offline.calls.find((c) => c.line.startsWith('xcrun notarytool submit'))
    assert.match(submit.line, /--wait --output-format json$/, 'notarytool is not waited on, or its answer cannot be read')
    assert.match(submit.line, /--apple-id justin@example\.com --password secret-pw --team-id TEAM123/)

    // Accepted, and the stamp comes back on the second try.
    const later = apple({ stamps: [false, true] })
    assert.deepEqual(await n.notarise('/r/Fractal-Remote-1.87.23.dmg', later.options), { id: 'sub-1', stapled: true })
    assert.deepEqual(later.slept, [10000])

    // Refused: the release stops, with Apple's reasons, and nothing is stamped.
    const refused = apple({ answer: { status: 'Invalid', id: 'sub-2', message: 'Processing complete' } })
    await assert.rejects(n.notarise('/r/Fractal-Remote-1.87.23.dmg', refused.options), /Apple did not accept Fractal-Remote-1\.87\.23\.dmg \(Invalid[\s\S]*not signed with a valid Developer ID/, 'a refusal from Apple lets the release go out')
    assert.ok(!refused.calls.some((c) => c.line.startsWith('xcrun stapler')), 'a refused file is stamped')
    // No answer at all, or an answer with a failed exit, is not an approval either.
    await assert.rejects(n.notarise('/r/x.dmg', apple({ answer: null }).options), /no answer/)
    await assert.rejects(n.notarise('/r/x.dmg', apple({ exit: 1 }).options), /exited 1/)
    assert.equal(n.readAnswer('Conducting pre-submission checks…\n{"status":"Accepted","id":"sub-9"}').status, 'Accepted')
    assert.equal(n.readAnswer('not json'), null)

    // A .app is zipped beside itself to send, sent as the zip, stamped where it sits, and the zip cleaned up.
    const app = apple()
    await n.notarise('/out/mac-arm64/Fractal Remote.app', app.options)
    assert.deepEqual(app.calls[0], { line: 'ditto -c -k --sequesterRsrc --keepParent Fractal Remote.app /tmp/notarise-1/Fractal Remote.zip', cwd: '/out/mac-arm64' })
    assert.match(app.calls[1].line, /^xcrun notarytool submit \/tmp\/notarise-1\/Fractal Remote\.zip /)
    assert.deepEqual(app.calls.at(-1), { line: 'xcrun stapler staple Fractal Remote.app', cwd: '/out/mac-arm64' })
    assert.deepEqual(app.removed, ['/tmp/notarise-1'])

    // As electron-builder's hook: Mac builds with a real certificate only, and those must have an Apple ID.
    const hook = apple()
    const context = { electronPlatformName: 'darwin', appOutDir: '/out/mac', packager: { appInfo: { productFilename: 'Fractal Remote' } } }
    assert.equal(await n.afterSign({ ...context, electronPlatformName: 'win32' }, { ...hook.options, env: { ...env, CSC_LINK: 'p12' } }), null)
    assert.equal(await n.afterSign(context, hook.options), null, 'an ad-hoc signed build is sent to Apple, which notarises nothing ad hoc')
    assert.equal(hook.calls.length, 0)
    await assert.rejects(n.afterSign(context, { ...hook.options, env: { CSC_LINK: 'p12' } }), /APPLE_ID/, 'a Developer ID app goes out without being notarised')
    assert.deepEqual(await n.afterSign(context, { ...hook.options, env: { ...env, CSC_LINK: 'p12' } }), { id: 'sub-1', stapled: false })
    assert.match(hook.calls[0].line, /^ditto .* Fractal Remote\.app /)
    assert.equal(n.default, n.afterSign, 'electron-builder finds no hook in notarise.js')
    assert.throws(() => n.credentials({ APPLE_ID: 'a@b.c' }), /APPLE_APP_SPECIFIC_PASSWORD and APPLE_TEAM_ID/)
    assert.equal(n.credentials({}), null)

    /*
     * Every approval is written down for the proof step: which submission,
     * for which file, in the runner's own temporary folder. A file with no
     * stamp is proven from that record by asking Apple's notary, because
     * Gatekeeper's online answer goes through the ticket service that would
     * not hand the stamp over (see "Prove the artefact" in desktop.yml).
     */
    const book = []
    const onRunner = { ...env, RUNNER_TEMP: '/runner/tmp' }
    const real = (f) => `/real${f}`
    const written = apple()
    await n.notarise('/r/x.dmg', { ...written.options, env: onRunner, append: (path, text) => book.push([path, text]), real })
    assert.deepEqual(book, [['/runner/tmp/notarised.tsv', 'sub-1\t/real/r/x.dmg\n']], 'an approval is not written down for the proof step')
    await assert.rejects(n.notarise('/r/x.dmg', { ...apple({ answer: { status: 'Invalid', id: 'sub-2' } }).options, env: onRunner, append: (path, text) => book.push([path, text]), real }))
    assert.equal(book.length, 1, 'a refusal is written down as an approval')
    // A record that cannot be written is a warning: the approval happened, and the release goes on.
    const unwritten = apple()
    const kept = await n.notarise('/r/x.dmg', { ...unwritten.options, env: onRunner, append: () => { throw new Error('disk full') }, real })
    assert.equal(kept.id, 'sub-1')
    assert.ok(unwritten.lines.some((l) => l.startsWith('::warning::could not write down')))
    assert.equal(n.recordFile({}), null)
    assert.equal(n.recordFile({ NOTARISED_RECORD: '/x/r.tsv', RUNNER_TEMP: '/t' }), '/x/r.tsv')

    const notary = (answers) => {
      const calls = []
      const slept = []
      let i = 0
      const run = async (cmd, args) => {
        calls.push([cmd, ...args].join(' '))
        const a = answers[Math.min(i++, answers.length - 1)]
        return a ? { code: 0, stdout: JSON.stringify({ id: 'sub-7', name: 'Fractal Remote.zip', ...a }) } : { code: 69, stdout: 'Error: The network connection was lost.' }
      }
      const record = 'sub-0\t/real/r/other.dmg\nsub-7\t/real/out/mac-arm64/Fractal Remote.app\n'
      const options = {
        env: onRunner,
        run,
        real,
        log: () => {},
        sleep: async (ms) => slept.push(ms),
        readText: (path) => {
          assert.equal(path, '/runner/tmp/notarised.tsv')
          return record
        }
      }
      return { options, calls, slept }
    }
    const app7 = '/out/mac-arm64/Fractal Remote.app'
    assert.deepEqual(n.CONFIRM_WAITS_S, [0, 10, 30])
    const yes = notary([{ status: 'Accepted' }])
    assert.deepEqual(await n.confirm(app7, yes.options), { id: 'sub-7' })
    assert.deepEqual(yes.calls, ['xcrun notarytool info sub-7 --apple-id justin@example.com --password secret-pw --team-id TEAM123 --output-format json'], 'the notary is asked about some other submission, or not by its record')
    // Apple's own record saying anything but Accepted fails at once: that is an answer, not a dropped line.
    const no = notary([{ status: 'Invalid', message: 'Processing complete' }])
    await assert.rejects(n.confirm(app7, no.options), /submission sub-7 for Fractal Remote\.app is Invalid/, 'a submission Apple refused passes the proof')
    assert.equal(no.calls.length, 1)
    // No answer is asked again, and an answer that never comes fails.
    const late = notary([null, { status: 'Accepted' }])
    assert.deepEqual(await n.confirm(app7, late.options), { id: 'sub-7' })
    assert.deepEqual(late.slept, [10000])
    const silent = notary([null])
    await assert.rejects(n.confirm(app7, silent.options), /did not answer about Fractal Remote\.app \(submission sub-7\) after 3 tries/, 'a notary that never answers passes the proof')
    assert.equal(silent.calls.length, 3)
    // No record of the file on this run: nothing proves it, and nothing is asked.
    const none = notary([{ status: 'Accepted' }])
    await assert.rejects(n.confirm('/out/mac/Fractal Remote.app', none.options), /No record that Apple accepted Fractal Remote\.app/, 'a file nobody sent to Apple passes the proof')
    assert.equal(none.calls.length, 0)
    await assert.rejects(n.confirm(app7, { ...none.options, readText: () => { throw new Error('ENOENT') } }), /No record/)
    await assert.rejects(n.confirm(app7, { ...none.options, env: { RUNNER_TEMP: '/runner/tmp' } }), /APPLE_ID/)
  })

  test('the Windows app is built, and ships both halves of a release', async () => {
    /*
     * "Build a Windows desktop app matching the existing framework."
     *
     * Same Electron shell, same ForgeFX, same host.mjs — the differences are
     * all in packaging, and packaging is the part with no way to check itself
     * at runtime. Each of the things below builds cleanly when it is wrong and
     * fails on a PC that is not this one.
     */
    const yml = read('desktop/electron-builder.yml')
    const win = yml.slice(yml.indexOf('\nwin:'))
    assert.ok(yml.includes('\nwin:'), 'there is no Windows target at all')

    /*
     * TWO ARTEFACTS, AND BOTH ARE REQUIRED. The .exe is what a person
     * downloads; the .zip is what electron-updater downloads, exactly as on
     * macOS. Ship only the installer and the app finds an update it can never
     * install and says so every time it starts.
     */
    assert.match(win, /nsis/, 'no installer is produced')
    assert.match(win, /zip/, 'no zip is produced, so the app can never update itself')

    /* Not an administrator install. A PC at a venue is not always one somebody
       has the password for, and perMachine would ask for it. */
    assert.match(yml, /\nnsis:/, 'the installer has no settings of its own')
    assert.match(yml, /perMachine: false/, 'the installer asks for an administrator it does not need')

    /*
     * AND THE TRAY ICON IS THE ONE PLACE THE TWO PLATFORMS DIFFER ON PURPOSE.
     * macOS wants a template image — a silhouette it recolours for the menu
     * bar — and that same file on a Windows taskbar is a black square on a
     * black background. Two files, and the bundle has to carry the second.
     */
    assert.match(yml, /trayWin\.png/, 'the Windows build does not carry its own tray icon')
    const trayWin = readFileSync(new URL('../desktop/trayWin.png', import.meta.url))
    assert.deepEqual(
      [...trayWin.subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      'the Windows tray icon is not a PNG'
    )
    const main = read('desktop/main.js')
    assert.match(main, /process\.platform === 'darwin'/, 'the tray icon is chosen without asking which platform this is')
    assert.match(main, /trayWin\.png/, 'the app never reaches for the Windows tray icon')
    assert.match(main, /setTemplateImage\(true\)/, 'the Mac tray icon is no longer a template, so it will not recolour')
    /* And drawn at tray size rather than downscaled from 1024, which is how a
       menu-bar icon ends up a grey smudge. */
    assert.match(read('scripts/icon.mjs'), /TRAY_WIN/, 'nothing generates the Windows tray icon, so it cannot be regenerated from the artwork')

    const wf = read('.github/workflows/desktop.yml')
    /*
     * Bounded at the next job, not at the end of the file.
     *
     * This read from `windows:` to EOF, which was right while windows was
     * last and silently wrong the moment a linux job was added after it: the
     * slice swallowed linux's own `Package` step and the publish-flag check
     * below failed against a step that was never meant to match. A slice that
     * depends on being last is a slice that breaks when somebody appends.
     */
    const jobBody = (name) => {
      const at = wf.indexOf(`\n  ${name}:\n`)
      assert.notEqual(at, -1, `the ${name} job is gone`)
      const next = wf.slice(at + 1).search(/\n {2}[a-z][a-z0-9-]*:\n/)
      return next === -1 ? wf.slice(at) : wf.slice(at, at + 1 + next)
    }
    const job = jobBody('windows')
    assert.match(job, /runs-on: windows-latest/, 'the Windows app is being built somewhere that is not Windows')
    /* bash for every step in that job: the heredoc, the loops over release/,
       and the publish flag below. */
    assert.match(job, /defaults:\n\s+run:\n\s+shell: bash/, 'the Windows job is not pinned to bash')

    /*
     * AND NO SHELL SYNTAX INSIDE THE DIST SCRIPT, which is a different rule
     * from that one and the reason this test exists.
     *
     * `--publish ${PUBLISH:-never}` lived in dist:win, and `shell: bash` did
     * not save it: that governs the STEP's command and nothing further, and
     * npm runs a script's body through its own shell — cmd.exe on Windows,
     * whatever the workflow asked for. electron-builder was handed the six
     * characters `${PUBL…` and failed with
     *   Argument: publish, Given: "${PUBLISH:-never}"
     * which names the right argument and never mentions a shell.
     *
     * The expansion belongs in the step, where bash is real. The Mac script
     * keeps its own copy and is fine — npm runs that one through sh.
     */
    const scripts = JSON.parse(read('desktop/package.json')).scripts
    assert.ok(
      !/[$][{]/.test(scripts['dist:win']),
      'dist:win carries shell syntax again, and npm will run it through cmd.exe on Windows'
    )
    for (const step of job.split('- name: ').filter((s) => s.startsWith('Package'))) {
      assert.match(
        step,
        /npm run dist:win -- --publish "\$\{PUBLISH:-never\}"/,
        'a Windows Package step no longer passes the publish flag, so it falls back to electron-builder\'s own default'
      )
    }

    /* The same question the Mac job asks: modules built against the runner's
       Node, loaded under Electron's. The symptom of getting it wrong is an app
       that opens perfectly and never sees the unit. */
    assert.match(job, /ELECTRON_RUN_AS_NODE=1/, 'nothing checks the native modules load under Electron on Windows')
    /* And that both halves of a release exist before one is published. */
    assert.match(job, /no zip was produced/, 'a release can go out with no way for the app to update itself')

    /*
     * AND THE UNSIGNED WINDOWS BUILD PUBLISHES, which is the one place this
     * job deliberately differs from the Mac one.
     *
     * An unsigned macOS app is not worth releasing — Gatekeeper refuses it and
     * a normal person has no way through. Windows is not like that: SmartScreen
     * shows a blue box with "More info → Run anyway" under it and the installer
     * then works exactly as a signed one would. Gating the Windows release on a
     * certificate would mean no Windows app at all, over a warning the connect
     * screen already tells people to expect.
     */
    const unsigned = job.slice(job.indexOf('- name: Package\n'), job.indexOf('- name: Package, signed'))
    assert.ok(unsigned.includes('PUBLISH:'), 'the unsigned Windows build cannot publish, so there is no Windows download until a certificate is bought')
    assert.ok(
      !/CSC_LINK/.test(unsigned),
      'the unsigned step names CSC_LINK — GitHub turns a missing secret into an empty string, which is not null, so electron-builder tries to sign with nothing'
    )
    /* And it still only ever publishes deliberately, from the default branch. */
    assert.match(unsigned, /github\.event_name != 'pull_request'/, 'a pull request could publish a release')
    assert.match(unsigned, /github\.ref == 'refs\/heads\/main'/, "a build from any branch could publish under main's name")
  })

  test('the Linux app builds both formats, and the .deb has the fields Debian demands', async () => {
    /*
     * "Do the Linux app."
     *
     * WHAT THIS TEST IS ACTUALLY FOR. The first Linux build failed, on both
     * architectures, at the very last step — the AppImage was already made,
     * the native modules had already been proved to load — because the .deb
     * target refused to assemble without a Homepage field and a maintainer
     * address. Neither is a thing anybody notices missing: the Mac and Windows
     * installers have never wanted them, and the config reads as complete.
     *
     * A whole CI cycle to be told a package needs an email address in it. That
     * is the kind of failure that is cheap to catch here and expensive to
     * catch there, so it is caught here.
     */
    const yml = read('desktop/electron-builder.yml')
    assert.ok(yml.includes('\nlinux:'), 'there is no Linux target at all')
    const linux = yml.slice(yml.indexOf('\nlinux:'))

    /*
     * BOTH FORMATS, AND THEY ARE NOT INTERCHANGEABLE. AppImage is the one that
     * runs anywhere without an install step, and the one that updates itself
     * with no password. (This said a .deb can never replace itself. Not so:
     * electron-updater 6's DebUpdater reads resources/package-type and runs
     * dpkg -i through pkexec or sudo at a clean quit — so it updates only
     * when somebody can give it a password, which is still the difference.)
     * The .deb is for the box in a rack that stays on, where `apt install
     * ./file.deb` is a thing somebody already knows. Drop either and a real
     * person loses something.
     */
    assert.match(linux, /AppImage/, 'no AppImage, so there is no Linux download that updates itself')
    assert.match(linux, /deb/, 'no .deb, so the rack machine has no package it recognises')

    /*
     * THE TWO FIELDS THE BUILD DIED ON, AND THEY LIVE IN DIFFERENT FILES.
     *
     * electron-builder reports them in one breath — "specify project homepage"
     * and "specify author email" — which makes it read as one missing block.
     * It is not. `maintainer` is a deb option and belongs in the yml;
     * `homepage` is package.json METADATA and is not a configuration key at
     * all. Putting it in the yml, which is the obvious response to the error,
     * fails the whole config on `unknown property 'homepage'` before anything
     * is packaged — a worse failure than the one being fixed, and the second
     * red CI run this test exists to have prevented.
     */
    const pkg = JSON.parse(read('desktop/package.json'))
    assert.match(
      String(pkg.homepage),
      /^https:\/\//,
      'desktop/package.json has no homepage, and the .deb build stops rather than defaulting'
    )
    assert.ok(
      !/^homepage:/m.test(yml),
      "homepage is in electron-builder.yml, where it is not a real option — electron-builder rejects the whole config"
    )
    const deb = yml.slice(yml.indexOf('\ndeb:'))
    assert.match(
      deb,
      /maintainer: .+ <[^@\s]+@[^>\s]+>/,
      'the .deb names no maintainer with a working address, and the build refuses to guess one'
    )

    /*
     * AND NO INVENTED KEYS ANYWHERE AT THE TOP LEVEL, which is the general
     * form of the mistake above.
     *
     * electron-builder validates its whole config against a schema before it
     * does any work, so one misremembered key name costs a full CI cycle and
     * produces nothing. This is that schema's top-level property list, copied
     * from electron-builder 25's own rejection message. It only needs revising
     * when the pinned electron-builder major moves.
     */
    const VALID_TOP_LEVEL = new Set(
      `afterAllArtifactBuild afterExtract afterPack afterSign apk appId appImage appx
       appxManifestCreated artifactBuildCompleted artifactBuildStarted artifactName asar
       asarUnpack beforeBuild beforePack buildDependenciesFromSource buildNumber buildVersion
       compression copyright cscKeyPassword cscLink deb defaultArch detectUpdateChannel
       directories disableDefaultIgnoredFiles disableSanityCheckAsar dmg downloadAlternateFFmpeg
       electronBranding electronCompile electronDist electronDownload electronLanguages
       electronUpdaterCompatibility electronVersion executableName extends extraFiles
       extraMetadata extraResources fileAssociations files flatpak forceCodeSigning framework
       freebsd generateUpdatesFilesForAllChannels icon includePdb includeSubNodeModules
       launchUiVersion linux mac mas masDev msi msiProjectCreated msiWrapped nativeRebuilder
       nodeGypRebuild nodeVersion npmArgs npmRebuild nsis nsisWeb onNodeModuleFile p5p pacman
       pkg portable productName protocols publish releaseInfo removePackageKeywords
       removePackageScripts rpm snap squirrelWindows target win $schema`.split(/\s+/)
    )
    const topLevel = yml.split('\n').flatMap((line) => {
      const m = /^([A-Za-z$][A-Za-z0-9$]*):/.exec(line)
      return m ? [m[1]] : []
    })
    for (const key of topLevel) {
      assert.ok(
        VALID_TOP_LEVEL.has(key),
        `electron-builder has no top-level option "${key}" — it rejects the entire config and builds nothing`
      )
    }

    /*
     * AND NO ARCHITECTURE LIST, which is the one thing here that is a decision
     * rather than a requirement. serialport and @julusian/midi are compiled
     * for whatever machine ran `npm ci`, so an x64 runner asked to emit an
     * arm64 package produces an installer that opens and never finds the unit.
     * Two jobs, each building only for itself, is what makes the Raspberry Pi
     * download real. A list here would quietly undo that.
     */
    const target = linux.slice(linux.indexOf('target:'))
    assert.ok(
      !/arch:/.test(target.slice(0, target.indexOf('\ndeb:') === -1 ? undefined : target.indexOf('\ndeb:'))),
      'the Linux target names architectures, so one runner will cross-build a package whose device layer cannot load'
    )

    /* No shell syntax in the script, for the same reason dist:win has none. */
    const scripts = JSON.parse(read('desktop/package.json')).scripts
    assert.ok(!/[$][{]/.test(scripts['dist:linux']), 'dist:linux carries shell syntax, which npm runs through its own shell')

    /*
     * AND THE ARM BUILD HAS A PACKAGER IT CAN ACTUALLY RUN.
     *
     * electron-builder shells out to fpm to make a .deb, and the copy it
     * downloads is published for linux-x86 only — there is no arm64 build of
     * it. On the arm runner the AppImage finishes, the .deb starts, and a
     * 32-bit x86 Ruby meets an arm64 kernel: "cannot execute binary file".
     * fpm is a gem, so installing it and pointing app-builder at PATH fixes
     * it; that is what the arm-only step does.
     *
     * THE FLAG HAS TO BE EXPORTED FROM THAT STEP, not set on Package with a
     * conditional value, and this is the part worth holding. app-builder
     * checks whether USE_SYSTEM_FPM is PRESENT and never reads its value, so
     * the natural `${{ ... || '' }}` spelling gives x64 an empty string that
     * still means yes — and x64 then hunts for an fpm nobody installed. The
     * variable must not exist there at all.
     */
    const wfL = read('.github/workflows/desktop.yml')
    const linuxJob = (() => {
      const at = wfL.indexOf('\n  linux:\n')
      assert.notEqual(at, -1, 'the linux job is gone')
      const next = wfL.slice(at + 1).search(/\n {2}[a-z][a-z0-9-]*:\n/)
      return next === -1 ? wfL.slice(at) : wfL.slice(at, at + 1 + next)
    })()
    assert.match(linuxJob, /gem install --no-document fpm/, 'nothing installs fpm, so the arm .deb cannot be built at all')
    assert.match(
      linuxJob,
      /echo "USE_SYSTEM_FPM=true" >> "\$GITHUB_ENV"/,
      'the system-fpm switch is not exported from the step that installs it, so the two can disagree'
    )
    /* Real YAML lines only — the paragraph above spells the bad form out in
       prose, and a naive search finds its own explanation. */
    const setsAsEnv = linuxJob
      .split('\n')
      .map((line) => line.trim())
      .some((line) => !line.startsWith('#') && line.startsWith('USE_SYSTEM_FPM:'))
    assert.ok(
      !setsAsEnv,
      'USE_SYSTEM_FPM is set as a step env — an empty value there still reads as ON, and x64 would look for an fpm it never installed'
    )
    /* And the install is arm-only: x64's bundled fpm works and needs no gem. */
    const fpmStep = linuxJob.slice(linuxJob.indexOf('- name: A packager that runs on this machine'))
    assert.match(
      fpmStep.slice(0, fpmStep.indexOf('- name: Package')),
      /if: matrix\.arch == 'arm64'/,
      'the fpm install is not limited to arm64, so the x64 build grew a dependency it does not need'
    )
  })

  test('every Linux build asks the app’s own process, and the packaged app, past the device server’s guard', () => {
    /*
     * ForgeFX's guard (23 October 2026) keeps the computer's account routes
     * for a caller that names no Origin. The app's main process is that
     * caller when it turns the phone remote on (armHost), and only a real
     * Electron main process can say what its fetch sends: ELECTRON_RUN_AS_NODE
     * is the device server's side, and a different fetch. Measured once by
     * hand on Electron 33.4.11; held on every build by these two steps.
     */
    const wf = read('.github/workflows/desktop.yml')
    const at = wf.indexOf('\n  linux:\n')
    assert.notEqual(at, -1, 'the linux job is gone')
    const next = wf.slice(at + 1).search(/\n {2}[a-z][a-z0-9-]*:\n/)
    const linuxJob = next === -1 ? wf.slice(at) : wf.slice(at, at + 1 + next)
    const step = (name) => {
      const from = linuxJob.indexOf(`- name: ${name}`)
      assert.notEqual(from, -1, `the step "${name}" is gone`)
      const rest = linuxJob.slice(from + 1)
      const to = rest.search(/\n {6}- (name|uses):/)
      return to === -1 ? rest : rest.slice(0, to)
    }

    const probe = step("The app's own process sends no Origin")
    assert.ok(linuxJob.indexOf("- name: The app's own process sends no Origin") < linuxJob.indexOf('- name: Package'), 'the probe runs after the release is made, so it cannot keep one back')
    assert.match(probe, /xvfb-run -a "\$ELECTRON" --no-sandbox "\$RUNNER_TEMP\/main-fetch\/main\.js"/, 'the probe is not run as Electron itself')
    assert.doesNotMatch(probe, /ELECTRON_RUN_AS_NODE=|ELECTRON_RUN_AS_NODE: /, 'the probe runs Electron as Node, which is not where the app turns the phone remote on')
    assert.match(probe, /process\.type !== 'browser'/, 'the probe does not check it is the main process')
    assert.match(probe, /const \{ armHost \} = await import\(pathToFileURL\(process\.env\.HOST_MJS\)\.href\)/, 'the probe no longer runs armHost itself')
    assert.match(probe, /s\.origin !== undefined \|\| s\.site !== undefined/, 'the probe stopped failing on an Origin or a Sec-Fetch-Site')
    assert.match(probe, /for \(const m of \['GET', 'PUT', 'POST'\]\)/, 'the probe stopped insisting armHost used every method it uses')

    const hidden = step('The app starts with no window, once, and stops when told')
    assert.match(hidden, /grep -q 'Phone remote: sign in once in the app to turn it on\\\.' "\$log"/, 'the packaged app is no longer held to being answered as a signed-out computer')
    assert.match(hidden, /for at in "localhost:5056" "127\.0\.0\.1:5056" "\$mdns:5056" "\$named:5056" \$\{lan:\+"\$lan:5056"\}; do/, 'an address the computer hands out is no longer asked')
    // The .local names are made the way both launchers make theirs, and one from an override.
    assert.match(hidden, /mdns="\$\(addr "h\.advertisedName\(\)"\)\.local"/, 'the .local name asked is not the one the app advertises')
    assert.match(hidden, /named="\$\(addr "h\.advertisedName\(\{ env: \{ FRACTAL_MDNS_NAME: 'pedal_board' \} \}\)"\)\.local"/, 'the name made from a FRACTAL_MDNS_NAME override is no longer asked')
    assert.match(hidden, /-X PUT -H "Host: \$at" -H "Origin: http:\/\/\$at"/, 'the write each address’s page makes is no longer asked')
    assert.match(hidden, /grep -q '\\\[forgefx\\\]\\\[guard\\\] refused' "\$log"/, 'a refusal of something the app asked no longer turns the build red')
  })

  test('every gear photograph says why we may use it, and names who took it', async () => {
    /*
     * "All the amp/cabs/drive photos have been uploaded to GitHub so you can
     * get those wired up."
     *
     * THE FIRST BATCH OF TWO HUNDRED WAS THROWN AWAY, and this is what it was
     * thrown away over. 123 of those records were a photograph of some OTHER
     * piece of gear standing in — a Bandmaster filed as a Bassman, a Vox AC15
     * filed as an AC20 — and roughly 71 came from retailers under a claimed
     * "fair use editorial", which does not survive a paid app.
     *
     * So two rules, both held here rather than remembered:
     *
     *   A photograph without a rights_url does not ship. Every one of these is
     *   Creative Commons, and CC BY and CC BY-SA both require the photographer
     *   be named wherever the picture appears — so a row that cannot say who
     *   took it is a row we cannot legally show.
     *
     *   A slug must name gear this app actually has. That is the check that
     *   catches the wrong-gear failure from the other end: a photograph filed
     *   under a name no model carries is one nobody thought about, and six of
     *   the second batch were exactly that.
     */
    const csv = read('public/gear/sources.csv').trim().split(/\r?\n/)
    const cols = csv[0].split(',')
    for (const want of ['slug', 'source_url', 'rights_url', 'copyright_holder', 'licence']) {
      assert.ok(cols.includes(want), `sources.csv no longer records ${want}`)
    }
    /* Quote-aware, as the generator is: six Commons file names carry a comma,
       and a plain split once moved the photographer's name into the licence
       column for every one of them — the credit under the picture read
       "_Recording_Fischer · _Compound_Recordings". */
    const rows = csv.slice(1).filter(Boolean).map((line) => {
      const v = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'))
      return Object.fromEntries(cols.map((c, i) => [c, (v[i] ?? '').trim()]))
    })
    assert.ok(rows.length > 0, 'there are no gear photographs at all')

    for (const r of rows) {
      assert.ok(r.rights_url, `${r.slug}: no rights_url, so nothing says why we may use it`)
      assert.ok(r.copyright_holder, `${r.slug}: nobody is named as the photographer`)
      /*
       * Retailers, forums and image searches are never a source. This is the
       * substance of the cull rather than a list of hostnames for its own
       * sake: those photographs belong to somebody who has not licensed them
       * to anybody, whatever the page they sit on implies.
       */
      const src = `${r.source_url} ${r.rights_url}`.toLowerCase()
      for (const never of ['thomann', 'andertons', 'sweetwater', 'guitarcenter', 'reverb.com', 'ebay.', 'google.com/imgres', 'pinterest']) {
        assert.ok(!src.includes(never), `${r.slug}: sourced from ${never}, which has not licensed it to us`)
      }
    }

    /* Every slug reaches real gear, by the same family rule the app matches
       with — a photograph filed under a name nothing carries is invisible, and
       invisible is how a wrong one survives review. */
    const slugify = (n) =>
      String(n)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
    const names = []
    for (const f of ['src/data/amp-types.json', 'src/data/cab-types.json', 'src/data/drive-types.json']) {
      for (const m of JSON.parse(read(f))) names.push(slugify(m.name))
    }
    for (const r of rows) {
      assert.ok(
        names.some((n) => n === r.slug || n.startsWith(`${r.slug}-`)),
        `${r.slug}: names no model in the catalog, so this photograph can never appear`
      )
    }

    /* And the generated copy the app imports agrees with the record. A photo
       list that drifts from the licence list is one showing pictures whose
       terms nobody checked. */
    const photos = JSON.parse(read('src/data/gear-photos.json'))
    assert.deepEqual(
      Object.keys(photos).sort(),
      rows.map((r) => r.slug).sort(),
      'src/data/gear-photos.json is stale — run `npm run gear:photos`'
    )
    for (const r of rows) {
      /* The licence is a licence and the holder a name, never a fragment of a
         file name pushed sideways by a comma. */
      assert.match(r.licence, /^(CC|Public domain|Public Domain Mark|Original illustration)/i, `${r.slug}: "${r.licence}" is not a licence — a field has shifted`)
      assert.equal(r.is_illustration === 'yes', r.licence === 'Original illustration', `${r.slug}: is_illustration and the licence disagree`)
    }
    for (const [slug, p] of Object.entries(photos)) {
      assert.ok(p.holder && p.rights, `${slug}: the generated entry lost its attribution`)
      assert.ok(existsSync(new URL(`../public/gear/${p.file}`, import.meta.url)), `${slug}: names a file that is not there`)
    }

    /*
     * AND THE CREDIT CANNOT BE RENDERED WITHOUT THE PICTURE OR THE OTHER WAY
     * ROUND. photoFor hands back both in one object precisely so there is no
     * shape of this that draws an image with no attribution; this holds the
     * screen to using it that way.
     */
    const { photoFor, photoSlug } = await import('../src/lib/gearPhotos.js')
    const one = photoFor('1959SLP Treble')
    assert.ok(one?.src && one?.credit && one?.rights, 'photoFor no longer returns the credit with the picture')
    /* A name no model carries gets nothing, never a near miss. */
    assert.equal(photoFor('Not An Amp At All'), null, 'a name with no picture is being given one')
    /*
     * "Make sure that we're not missing any more photos for the app now."
     * Since 1.86.50 every amp, cab and drive in the catalog has a picture, a
     * photograph or a drawing marked as one. A model added without one fails
     * here, by name, rather than going quietly blank on the gear card.
     */
    /*
     * WITH ONE GAP, ON PURPOSE (18 October 2026): Fractal Audio's own models.
     * 34 of their drawings wore a FRACTAL AUDIO badge like a maker's, and
     * Fractal's letter asks for no logos or artwork of theirs, so they were
     * taken out, with FAS Buttery's (a Budda amp under a Fractal original's
     * name), and those 35 models show their words alone. The list is exact
     * both ways: a model that loses its picture by accident still fails here,
     * and so does one of these if a drawing of it comes back.
     */
    const bare = []
    for (const f of ['src/data/amp-types.json', 'src/data/cab-types.json', 'src/data/drive-types.json']) {
      for (const m of JSON.parse(read(f))) if (!photoFor(m.name)) bare.push(m.name)
    }
    const { FRACTAL_ORIGINALS } = await import('./independent.mjs')
    assert.deepEqual(
      [...new Set(bare.map(photoSlug))].sort(),
      [...FRACTAL_ORIGINALS].sort(),
      `these models have no picture: ${bare.join(', ')}`
    )
    /* A drawing says it is a drawing, and still names who it is from. */
    const drawn = photoFor('Bludojai Clean')
    assert.ok(drawn?.illustration && /^Illustration · /.test(drawn.credit), 'a drawing is being shown as if it were a photograph')
    assert.equal(photoFor(''), null)
    assert.equal(photoFor(), null, 'photoFor throws rather than answering for a missing name')

    const console_ = read('src/components/Console.jsx')
    assert.match(console_, /chosenPhoto\.src/, 'the screen never shows a photograph')
    assert.match(console_, /chosenPhoto\.credit/, 'the screen shows a photograph without naming the photographer')
  })

  test('the one-paste installers are gone, and stay gone', async () => {
    /*
     * "I think that we should just drop the helpers completely. Nobody wants
     * to deal with that kind of stuff in order for it to work."
     *
     * WHAT THIS GUARDS IS A GOOD IDEA THAT WAS NEVER A ROUTE. Two scripts in
     * `public/` let somebody paste one line into a shell and have the device
     * server built from source — which reads like the expert's shortcut, and
     * was in fact the opposite. They fetched three private repositories, so
     * the first `git fetch` failed for everybody on earth without a token,
     * and the printed steps had to say "ask Justin for one" out loud.
     *
     * A route whose opening instruction is to email the author costs a reader
     * their time before it admits it cannot help them. The three apps carry
     * the same server inside them, vendored at build time, and cover every
     * computer this runs on — so the download IS the tokenless version, and
     * there is nothing here to go back and finish.
     *
     * The files, the routes and the commands go together. Leaving any one of
     * them is how a dead end gets rebuilt by somebody reading the leftovers
     * as a plan.
     */
    for (const gone of ['public/mac.sh', 'public/windows.ps1']) {
      assert.ok(!existsSync(new URL(`../${gone}`, import.meta.url)), `${gone} is back`)
    }

    const src = read('shared/ways-in.mjs').replace(/\/\*[\s\S]*?\*\//g, ' ')
    for (const word of ['HELPER_SH', 'HELPER_PS1', 'mac.sh', 'windows.ps1']) {
      assert.ok(!src.includes(word), `ways-in.mjs still names ${word}`)
    }

    /*
     * AND NOTHING ASKS A STRANGER FOR A TOKEN. This is the substance of it
     * rather than the filenames: whatever routes exist, none may open by
     * requiring a credential only the author can hand out.
     *
     * Read off the routes rather than out of the file, because the paragraph
     * above explains the token in order to say why it is gone — and a search
     * of the source finds that explanation and calls it the crime. The same
     * trap comments have sprung here before; this reads the data instead.
     */
    const { WAYS } = await import('../shared/ways-in.mjs')
    const words = WAYS.flatMap((w) => [w.title, w.note, ...(w.steps || [])]).join(' ')
    assert.ok(
      !/FORGEFX_TOKEN|ask Justin|GitHub token/i.test(words),
      'a connect route asks for a token again, which is a wall rather than a route'
    )
  })


  test('a JS change can reach a phone without spending a build', () => {
    /*
     * THERE WAS NO WAY TO DO THIS AT ALL, which is the gap this closes.
     * mobile.yml could build and submit and nothing else, so every JavaScript
     * change since the last build — the debug log, the feedback forms, the
     * connect screen, the fixes guide — sat in main with no route onto a
     * handset short of spending one of a handful of iOS build slots.
     *
     * `eas update` costs nothing and is safe in a way a build is not, because
     * app.json pins runtimeVersion to the `fingerprint` policy: Expo hashes
     * everything native and an update only reaches a build whose hash matches.
     * A native change moves the hash and older builds never see the update
     * rather than downloading something they cannot run.
     */
    const wf = read('.github/workflows/mobile.yml')
    assert.match(wf, /\n {2}update:\n/, 'there is no way to publish an update')

    /* The fingerprint policy is what makes the above true. If it ever became
       appVersion or a literal, an update could land on a build whose native
       side does not match it. */
    const appJson = JSON.parse(read('mobile/app.json')).expo
    assert.equal(
      appJson.runtimeVersion?.policy,
      'fingerprint',
      'the runtime version is no longer a fingerprint, so an update could reach a build it does not fit'
    )

    /*
     * AND TICKING "UPDATE" MUST NOT ALSO START A BUILD. The two jobs run off
     * the same dispatch, and a workflow that quietly did both would spend the
     * thing this exists to avoid spending — on a repository where iOS build
     * slots are counted in single figures per month.
     */
    const jobIf = (name) => {
      const at = wf.indexOf(`\n  ${name}:\n`)
      assert.notEqual(at, -1, `the ${name} job is gone`)
      const line = wf.slice(at).match(/\n {4}if: (.+)/)
      return line ? line[1] : ''
    }
    assert.match(jobIf('build'), /!inputs\.update/, 'ticking update would also start a build')
    assert.match(jobIf('update'), /inputs\.update/, 'the update job is not gated on the update input')

    /*
     * And it proves the generated copies are current before publishing.
     * mobile/src/lib is generated from shared/ at the repository root, and an
     * update carrying a stale copy is exactly the drift sync:rules exists to
     * prevent — published straight onto a phone, where it is hardest to see.
     */
    const job = wf.slice(wf.indexOf('\n  update:\n'))
    assert.match(job, /npm run sync:rules/, 'the update job does not regenerate the shared copies')
    assert.match(job, /git diff --exit-code/, 'the update job would publish a stale generated copy')

    /* Both channels by default: which one an installed app listens to depends
       on the profile it was built with, and nobody should have to remember. */
    assert.match(wf, /default: both/, 'the update no longer goes to both channels by default')
    for (const channel of ['production', 'preview']) {
      assert.ok(job.includes(channel), `the update job never mentions the ${channel} channel`)
    }

    /*
     * AND IT HAPPENS BY ITSELF, which is the half that was missing. The job
     * existed and was gated on somebody opening this workflow and ticking a
     * box. Nobody ever did, so a handset sat on the version it was installed
     * at while thirty changes went past it — "The android app is still on
     * 3.171. It's supposed to be doing updates, right?"
     */
    assert.match(job, /github\.event_name == 'push'/, 'an update is published only when somebody remembers to ask')
    assert.match(wf, /\n {2}push:\n {4}branches: \[main\]/, 'nothing lands on main to publish from')
    assert.match(job, /needs: check/, 'a bundle that does not build could be published to a phone')

    /*
     * AND A PUSH CAN NEVER START A BUILD. This is the one that costs money if
     * it is ever wrong: main is pushed several times a day, iOS build slots
     * are counted in single figures a month, and the whole reason this
     * workflow was dispatch-only was to keep those two facts apart. The
     * update job now fires on a push, so the gate on the build job is no
     * longer a formality — it is the only thing standing between a merge and
     * a spent slot.
     */
    assert.match(
      jobIf('build'),
      /github\.event_name == 'workflow_dispatch'/,
      'a push to main can now start an iOS build, which is a build slot per merge'
    )
  })

  test('the Mac app is published when main moves, and never from a pull request', () => {
    /*
     * "When you make an update on phone versions, they need to make it on the
     * web version and Mac app as well, which I think that those are running
     * the same web app versions anyways."
     *
     * SAME CODE, NOT THE SAME COPY. The browser gets the new bundle from
     * Vercel the moment main moves. The Mac app serves `dist/` from INSIDE
     * the packaged app — `process.resourcesPath/dist` in desktop/main.js — so
     * it carries whatever web app it was built with, and nothing reaches that
     * machine until a new one is published.
     *
     * Nobody had published one. This built on pull requests and on a
     * `desktop-v*` tag, and published only from a tag or a ticked box, so the
     * last release went out at 7.372.0 while the browser and the phone moved
     * on without it. electron-updater was working the whole time and had
     * nothing to find.
     */
    const wf = read('.github/workflows/desktop.yml')
    assert.match(wf, /\n {2}push:\n {4}branches: \[main\]/, 'the desktop app is no longer built when something lands on main')
    assert.match(wf, /tags: \['desktop-v\*'\]/, 'the release tag no longer builds anything')

    /*
     * EVERY PUBLISH GATE AGREES. There are four — the Mac's signed package,
     * Windows signed and unsigned, and Linux — and a release is assembled from
     * all of them. One left behind does not publish a smaller release; it
     * publishes one missing the platform somebody is on.
     */
    const gates = [...wf.matchAll(/PUBLISH: >-\n([\s\S]*?)\n\s+(?:GH_TOKEN|run:)/g)].map((m) =>
      m[1].replace(/\s+/g, ' ').trim()
    )
    assert.equal(gates.length, 4, `expected four publish gates, found ${gates.length}`)
    for (const gate of gates) {
      assert.ok(
        gate.includes("github.event_name == 'push'") && gate.includes("github.ref == 'refs/heads/main'"),
        `a publish gate does not fire when main moves: ${gate}`
      )
    }

    /*
     * AND NONE OF THEM CAN FIRE FROM A PULL REQUEST. This is the one that
     * costs something if it is ever wrong: `createRelease` does not send a
     * commit to tag, so GitHub tags the default branch's head — a release
     * published from a branch would carry main's name and somebody else's
     * code, and electron-updater would hand it to every Mac on launch.
     *
     * The guard is allowed to be on the step or inside the expression; what
     * is held is that one of them is there.
     */
    const steps = wf.split(/\n      - name: /).slice(1)
    let checked = 0
    for (const step of steps) {
      if (!step.includes('PUBLISH: >-')) continue
      checked++
      const body = step.replace(/\s+/g, ' ')
      assert.ok(
        body.includes("github.event_name != 'pull_request'"),
        `a step publishes without ruling out a pull request: ${body.slice(0, 60)}`
      )
    }
    assert.equal(checked, 4, `expected four publishing steps, checked ${checked}`)
  })

  test('the APK carries only the processor a phone actually has', () => {
    /*
     * "It keeps hanging when it says it's all the way downloaded."
     *
     * 99.6 MB, and a phone browser giving up at the last step of it. Opened
     * up, the APK carried FOUR copies of every native library, one per
     * processor the Android toolchain knows about:
     *
     *   lib/x86           22.7 MB   emulators on a desktop, never a phone
     *   lib/x86_64        21.9 MB   the same
     *   lib/armeabi-v7a   14.0 MB   32-bit ARM, gone from phones years ago
     *   lib/arm64-v8a     20.5 MB   every Android phone made this decade
     *
     * Nearly 59 MB of the download was code the handset it was aimed at could
     * never load — and not this app's own code either: the largest single file
     * in the x86 pile is Google's barcode scanner, shipped prebuilt for all
     * four and packaged for all four.
     *
     * `reactNativeArchitectures` is the lever rather than anything hand-rolled:
     * React Native's gradle plugin turns it into AGP's `ndk.abiFilters`, which
     * filters every native library packaged into the APK, the ones arriving
     * inside third-party AARs included. That last part is what makes it worth
     * more than it looks.
     */
    const apk = read('.github/workflows/apk.yml')
    const at = apk.indexOf('reactNativeArchitectures=arm64-v8a')
    assert.notEqual(
      at,
      -1,
      'the APK is built for all four processors again — half of it is then native code no phone can run'
    )

    /*
     * After prebuild writes the file, and before the build reads it.
     *
     * Anchored on the COMMAND rather than the words: three comments in this
     * workflow mention `expo prebuild` and the first of them is at the top of
     * the file, so an order checked against the phrase is an order that can
     * never be wrong. See CLAUDE.md — the same trap, in a different file.
     */
    const prebuild = apk.indexOf('run: npx expo prebuild')
    const build = apk.indexOf('./gradlew assembleRelease')
    assert.notEqual(prebuild, -1, 'nothing generates the native project any more')
    assert.ok(prebuild < at, 'the architectures are pinned before prebuild, which then writes all four back')
    assert.ok(at < build, 'the architectures are pinned after the build has already read them')

    /*
     * And not in app.json, for the same reason as the memory settings and the
     * updates config: that file is hashed into the runtime fingerprint, and
     * moving that number cuts off every installed copy of the app from the
     * updates this exists to deliver.
     */
    const config = JSON.parse(read('mobile/app.json'))
    assert.ok(
      !JSON.stringify(config).includes('abiFilters'),
      'the architectures moved into app.json, which moves the fingerprint and cuts off every installed copy'
    )

    /* Somebody with an older handset gets told why rather than left with
       Android's own "App not installed" and nothing else. */
    assert.match(
      read('public/android.html'),
      /64-bit Android/,
      'the download page does not say which phones this build is for'
    )
  })

  test('the APK asks for the updates that are actually published', () => {
    /*
     * "The Android app is still on 7.391.0."
     *
     * NOT ONE APK THIS WORKFLOW HAS EVER PRODUCED COULD TAKE AN UPDATE —
     * including the ones built after the step beside this one was added to
     * make exactly that work. That step writes the runtime version into
     * `assets/fingerprint`, correctly. Then gradle overwrites it.
     *
     * `expo-updates` writes that asset itself during the build, in
     * createFingerprintForBuildAsync, and it RECOMPUTES the fingerprint
     * rather than reading the one already sitting there. What it computes is
     * different, for a reason that is its own doing: the fingerprint hashes
     * `node_modules/expo-updates/expo-updates-gradle-plugin`, and by the time
     * gradle asks, gradle has compiled that plugin and left its build output
     * inside that directory. Building the app changes the number that
     * identifies the app.
     *
     *   published updates ask for   826b1b536206f9405d315fdfa1761986b60ade12
     *   the 7.391.0 APK answered    35dd3dda164fc94d542d3d170cca62078137936b
     *   the next APK answered       b39d9d5a517bb773d5350ba31508878a1fd68059
     *
     * A phone whose runtime version matches nothing is handed nothing, for
     * ever, and is told nothing about it — which is the entire reason a
     * handset sat on the version it was installed at while thirty changes
     * went past it.
     *
     * The same function checks EXPO_UPDATES_FINGERPRINT_OVERRIDE first and
     * skips the recompute, so that is what it is given, out of the same file
     * `eas update` publishes under.
     */
    const apk = read('.github/workflows/apk.yml')

    assert.match(
      apk,
      /EXPO_UPDATES_FINGERPRINT_OVERRIDE: \$\{\{ steps\.fp\.outputs\.hash \}\}/,
      'the build recomputes the runtime version again, and gets one no published update is addressed to'
    )

    /* And that value is the published one rather than a second opinion. */
    const fp = apk.slice(apk.indexOf('id: fp'), apk.indexOf('\n      - name:', apk.indexOf('id: fp')))
    assert.match(fp, /fingerprint\.json/, 'the override is not the hash updates are published under')
    assert.match(fp, /echo "hash=\$hash" >> "\$GITHUB_OUTPUT"/, 'nothing hands the hash to the build step')

    /*
     * AND IT IS READ BACK OUT OF THE FINISHED APK. This failed silently for
     * every build there has ever been; the only honest guard is opening the
     * artefact and asking it, which is what a phone does.
     */
    const at = apk.indexOf('The APK asks for the updates that exist')
    assert.notEqual(at, -1, 'nothing checks the APK can take an update, which is how this went unnoticed for thirty versions')
    const step = apk.slice(at, apk.indexOf('\n      - name:', at))
    assert.match(step, /unzip -p .*assets\/fingerprint/, 'the check does not read the runtime version out of the APK itself')
    assert.match(step, /exit 1/, 'a mismatch is reported and the build goes green anyway')
  })

  test('an APK is built able to take the updates that are published', () => {
    /*
     * "The android app is still on 3.171. It's supposed to be doing updates,
     * right? For small changes without having to do any build?"
     *
     * It was, and it could not, and nothing anywhere said so. The app asked
     * Expo for an update every launch and was never going to be handed one,
     * because `expo prebuild` writes the updates URL and stops — the rest is
     * normally EAS Build's job, and this APK is built by gradle on an
     * ordinary runner precisely so it costs nothing.
     *
     * TWO PIECES WERE MISSING FROM EVERY APK THIS HAS EVER PRODUCED.
     *
     *   The runtime version. `runtimeVersion.policy` is `fingerprint`, which
     *   prebuild renders as the literal `file:fingerprint` — a sentinel
     *   telling expo-updates to read the real hash out of an asset called
     *   `fingerprint`. Nothing in a bare gradle build writes that asset, the
     *   read threw, and the whole updates configuration was invalid.
     *
     *   The channel. An update is published to a branch and an app says which
     *   branch it wants with an `expo-channel-name` header. EAS injects it
     *   from eas.json. A sideloaded APK had none, so even a correct
     *   fingerprint would have asked a question with no answer.
     *
     * Neither belongs in app.json: that file is hashed into the fingerprint,
     * so putting them there would move the number and cut off every installed
     * copy in order to fix the thing that stops installed copies being cut
     * off.
     */
    const apk = read('.github/workflows/apk.yml')
    const at = apk.indexOf('Make it able to take updates')
    assert.notEqual(at, -1, 'the APK is built unable to take an update again')
    const step = apk.slice(at, apk.indexOf('\n      - name:', at + 1))

    assert.match(step, /fingerprint\.json/, 'the runtime version is not the one updates are published under')
    assert.match(
      step,
      /printf '%s' "\$hash" > android\/app\/src\/main\/assets\/fingerprint/,
      'the fingerprint asset is written with a trailing newline, which is a different string from the one published'
    )
    assert.match(step, /expo-channel-name/, 'the APK asks for an update without saying which branch')
    assert.match(step, /preview/, 'the channel is not the one a directly-installed build is on')

    /*
     * Written after prebuild, or prebuild overwrites both of them.
     *
     * Against the COMMAND. This read `indexOf('expo prebuild')`, and the
     * first of the three mentions of that phrase is a comment at the top of
     * the file — so the assertion was true whatever the order, and had never
     * been able to fail.
     */
    assert.ok(
      apk.indexOf('run: npx expo prebuild') < at,
      'the updates config is written before prebuild, which then overwrites it'
    )
  })

  test('the unit is asked what firmware it is running, at both ends', async () => {
    /*
     * "I have another app I'm building called axiom... it definitely pulls the
     * firmware version so I'm not sure why you can't do it. It's basically the
     * same app."
     *
     * It was right, and what this app had written down was wrong. There was no
     * firmware anywhere on any screen, and the reason given was that nothing
     * this talks to carries one — an assumption that had never been checked,
     * stated as a fact about the protocol.
     *
     * The host carries it. This end was asking `/device/detect`, which answers
     * with the capabilities rather than the whole unit, and stopping there.
     * The other app asks `/device` as well and merges the two, which is all
     * that was ever between this app and a firmware version.
     *
     * BEST-EFFORT ON PURPOSE. The capabilities decide what every screen is
     * allowed to draw and are already in hand by then; the firmware is one
     * line on a Setup page. A host too old to answer the second question must
     * cost that line and never the connection, so the failure is swallowed and
     * the unit still detects.
     */
    for (const [where, file] of [
      ['the browser', 'src/lib/forgefx.js'],
      ['the phone', 'mobile/src/lib/device.js']
    ]) {
      const code = read(file).replace(/\s+/g, ' ')
      assert.match(code, /\/device\/detect/, `${where} no longer detects the unit at all`)
      /* The browser calls it `request` and the phone `remoteRequest`, so the
         match is on the path with a call bracket in front of it rather than on
         either name. */
      assert.match(code, /equest\('\/device'\)/, `${where} asks only for the capabilities, so it can never see a firmware version`)
      assert.match(code, /firmwareOf\(/, `${where} reads the firmware field raw rather than through the shared reader`)
      assert.match(code, /\} catch \{ return res \}/, `${where} would fail to detect a unit because the firmware read failed`)
    }

    /*
     * And the detect payload wins on anything both endpoints answer. `/device`
     * is the looser of the two and a second opinion about the grid is the kind
     * of drift that shows up as a chain drawn one row short.
     */
    const web = read('src/lib/forgefx.js').replace(/\s+/g, ' ')
    assert.match(web, /\{ \.\.\.whole, \.\.\.res, firmware:/, 'the looser payload now overrides the capabilities every screen is built from')

    /*
     * NOTHING IS INVENTED FOR A UNIT THAT DID NOT SAY. A simulated unit has no
     * firmware, a host too old to report one has nothing to report, and a host
     * that answers with a dash is saying it does not know. All three are the
     * same answer and all three draw nothing — a version number under a
     * simulated FM3 would be the confident wrong fact this project refuses
     * everywhere else.
     */
    const { firmwareOf } = await import('../shared/firmware.mjs')
    assert.equal(firmwareOf({ firmware: '27.01' }), '27.01')
    assert.equal(firmwareOf({ firmware: { version: '27.01' } }), '27.01', 'an object-shaped version is not read')
    assert.equal(firmwareOf({ fw: '8.02' }), '8.02', 'the short spelling is not read')
    for (const nothing of [{}, null, undefined, { firmware: '' }, { firmware: '—' }, { firmware: 'unknown' }]) {
      assert.equal(firmwareOf(nothing), null, `${JSON.stringify(nothing)} is being drawn as a firmware version`)
    }

    /* The demo says nothing, because a simulation has no firmware to report.
       Asked of the mock rather than grepped out of its source: the file
       mentions the word in a comment about stored preset names, and a test
       that reads comments is a test that fails on prose. */
    const { createMockDevice } = await import('../src/lib/mockDevice.js')
    for (const unit of ['fm3', 'am4', 'vp4']) {
      assert.equal(
        firmwareOf(createMockDevice(unit).detect()),
        null,
        `the demo invents a firmware version for a simulated ${unit}`
      )
    }

    /* And both screens draw it only when there is one. */
    /* Either bracket: the browser's fits on one line and opens a tag, the
       phone's wraps and opens a paren. What is held is the guard. */
    assert.match(read('src/components/DeviceDetail.jsx'), /\{firmware \? [(<]/, 'the browser draws a firmware line for a unit that never reported one')
    /* The phone's firmware is on the unit's card now, worded in
       shared/link-chain.mjs, which prints it only when the unit said one. */
    assert.match(read('mobile/src/screens/Settings.js'), /unit: \{[^}]*firmware,/, 'the phone no longer hands the unit card its firmware')
    assert.match(read('shared/link-chain.mjs'), /unit\.firmware \? `firmware \$\{unit\.firmware\}` : null/, 'the phone draws a firmware line for a unit that never reported one')
  })

  test('the phone icon is one Apple will accept, and the others keep their alpha', () => {
    /*
     * "The app icon can't contain alpha channels or transparencies" is an
     * automated rejection: it happens before a human opens the build, and it
     * costs a submission round trip to learn.
     *
     * The artwork is a rounded square filled #0d0f12, so only its four corners
     * were clear — enough to fail. It is rendered opaque for iOS now, which is
     * right because iOS applies its own corner mask to a full square anyway.
     *
     * THE OTHER THREE MUST KEEP THEIR TRANSPARENCY, which is why this is not
     * simply "no alpha anywhere". Android's adaptive icon is a foreground
     * layer the system masks itself, so filling its corners would put a dark
     * square inside Android's circle. The splash mark sits on the splash
     * colour. macOS does not mask app icons at all and wants the rounded
     * shape.
     */
    const png = (p) => readFileSync(new URL(`../${p}`, import.meta.url))
    const head = (b) => ({
      width: b.readUInt32BE(16),
      height: b.readUInt32BE(20),
      /* IHDR colour type: 4 and 6 carry an alpha channel, 0/2/3 do not. */
      alpha: b[25] === 4 || b[25] === 6
    })

    const ios = head(png('mobile/assets/icon.png'))
    assert.equal(ios.width, 1024, 'the iOS icon is not 1024 wide')
    assert.equal(ios.height, 1024, 'the iOS icon is not 1024 tall')
    assert.equal(ios.alpha, false, 'the iOS app icon has an alpha channel, which Apple rejects outright')

    for (const rel of ['mobile/assets/adaptive-icon.png', 'mobile/assets/splash-icon.png']) {
      assert.equal(head(png(rel)).alpha, true, `${rel} lost its transparency, which it needs`)
    }

    /* And the generator says which is which, so a regeneration cannot quietly
       put the alpha back. */
    const gen = read('scripts/icon.mjs')
    assert.match(gen, /opaque: true/, 'the icon script no longer renders any output opaque')
    assert.match(gen, /omitBackground: !out\.opaque/, 'the icon script ignores its own opaque flag')
  })

  /**
   * A DOWNLOAD PAGE, BECAUSE A RELEASES PAGE IS NOT ONE.
   *
   * "Right now it's just taking users to GitHub, which can be kind of
   * confusing to a lot of people I feel."
   *
   * A release carries twenty files. Two disk images, two zips, two AppImages,
   * two .deb packages, an .exe, four .yml and a pile of .blockmaps — and four
   * of those are the UPDATER's, which would do nothing at all if a person
   * downloaded one. Exactly one file is the one they want and nothing on that
   * page says which.
   */
  test('the download page offers one file, not twenty', () => {
    const page = read('public/downloads.html')

    /* Only the computer builds. The Android ones share the same list under
       apk-v, and GitHub's own /releases/latest hands back whichever of the
       two was published last. */
    assert.match(page, /\/\^v\\d\/\.test\(String\(r\.tag_name\)\)/, 'the page does not separate computer builds from Android ones')

    /* Newest by CLOCK, not by number — the same trap the Android page fell
       into. 1.0.1 loses to 7.397.0 on the number for ever. */
    assert.match(page, /when\(b\) - when\(a\)/, 'the page picks the highest version number, which the renumber broke')
    assert.match(page, /Date\.parse\(r\.published_at/, 'the newest build is not decided by when it was published')

    /* Both Macs, because the user agent cannot tell them apart and a wrong
       guess is a download that will not open. */
    assert.match(page, /-arm64\\\.dmg\$/, 'no Apple Silicon build is offered')
    assert.match(page, /About This Mac/, 'nothing tells somebody how to find out which Mac they have')

    /* And never a file that is not a program. A .blockmap or a latest.yml is
       for the updater and is a dead end in a person's downloads folder. */
    for (const dead of ['blockmap', 'latest-mac', 'latest.yml']) {
      assert.ok(
        !new RegExp(`href[^\n]*${dead}`).test(page),
        `the page offers ${dead}, which is for the updater and does nothing on its own`
      )
    }

    /* Routed before the catch-all, or /downloads is swallowed by the app. */
    const vercel = JSON.parse(read('vercel.json'))
    const paths = vercel.rewrites.map((r) => r.source)
    assert.ok(paths.includes('/downloads'), '/downloads is not routed')
    assert.ok(
      paths.indexOf('/downloads') < paths.indexOf('/(.*)'),
      '/downloads sits after the catch-all, so it never reaches the page'
    )

    /*
     * AND THE THREE PAGES A STORE ASKS FOR BY ADDRESS.
     *
     * Vercel checks the filesystem before these rewrites, so /support.html
     * has always worked and /support never has — it fell to the catch-all and
     * served the app. That is fine for a page nobody types, and not fine for
     * the Support URL on an App Store listing, which is exactly the kind of
     * address a reviewer pastes in.
     */
    for (const page of ['/support', '/privacy', '/notices']) {
      assert.ok(paths.includes(page), `${page} is not routed, so it serves the app instead`)
      assert.ok(
        paths.indexOf(page) < paths.indexOf('/(.*)'),
        `${page} sits after the catch-all, so it never reaches the page`
      )
    }
    /* Each one has to point at a file that is actually there. */
    for (const { source, destination } of vercel.rewrites) {
      if (source === '/(.*)') continue
      assert.ok(
        existsSync(new URL(`../public${destination}`, import.meta.url)),
        `${source} is routed to ${destination}, which does not exist in public/`
      )
    }
  })

  /*
   * A RASPBERRY PI IS OFFERED ITS OWN FILE, AND A PC NEVER IS.
   *
   * A customer on a Pi 3 took the page's only Linux button, the PC AppImage.
   * A Pi cannot run it: the file manager handed it to the shell, and an empty,
   * oddly named file appeared next to it. The Pi build was there all along,
   * behind a link to the releases page.
   *
   * The user agent cannot tell the two apart — Chromium and Firefox both say
   * "X11; Linux x86_64" on every Linux computer — so the Pi pair is on the
   * card for everybody, and only Chromium's own answer moves it to the top.
   *
   * And that answer is only half an answer. Chromium's "64" or "32" is the
   * KERNEL's, read off uname, and a Pi 4, 400, 5 or CM4 starts a 64-bit
   * kernel even under the 32-bit Raspberry Pi OS. So "32" is firm and "64"
   * is not: a "64" Pi still gets the dpkg check, above its button.
   */
  test('the download page offers a Raspberry Pi the file it can run', async () => {
    const page = read('public/downloads.html')
    const code = page.slice(page.lastIndexOf('<script>'))

    /* Always offered, through the same button as every other file. */
    assert.match(code, /find\(a, function \(n\) \{ return \/-arm64\\\.AppImage\$\/i\.test\(n\) \}\)/, 'the Raspberry Pi AppImage is not looked for')
    assert.match(code, /find\(a, function \(n\) \{ return \/_arm64\\\.deb\$\/i\.test\(n\) \}\)/, 'the Raspberry Pi .deb is not looked for')
    assert.match(code, /button\(linuxArm, [^\n]{0,40}'Raspberry Pi, Orange Pi and other ARM &mdash; AppImage'/, 'the Pi AppImage has no button, or not a labelled one')
    assert.match(code, /button\(debArm, [^\n]{0,40}'Raspberry Pi, Orange Pi and other ARM/, 'the Pi .deb has no button, or not a labelled one')
    /* Both orders carry both pairs: the guess moves them, never removes one. */
    assert.match(code, /arch \? pi \+ pc : pc \+ pi/, 'one of the two orders leaves a pair out')

    /* The PC files refuse anything named arm, not only arm64, so a future
       ARM file can never be offered to a PC under the PC's label. */
    assert.match(code, /var linux = find\(a, function \(n\) \{ return \/\\\.AppImage\$\/i\.test\(n\) && !\/arm\/i\.test\(n\) \}\)/, 'the PC AppImage could be an ARM file')
    assert.match(code, /var deb = find\(a, function \(n\) \{ return \/_amd64\\\.deb\$\/i\.test\(n\) && !\/arm\/i\.test\(n\) \}\)/, 'the PC .deb could be an ARM file')

    /* Asked of the browser inside a try, so a browser that refuses, or has
       no answer, leaves the page drawn as it was. */
    const guess = code.slice(code.indexOf('function armGuess()'), code.indexOf('function find('))
    assert.ok(guess.length > 100, 'armGuess moved; this check reads it')
    const ask = guess.indexOf("getHighEntropyValues(['architecture', 'bitness'])")
    assert.ok(ask > -1, 'the page does not ask the browser for its processor and bitness')
    assert.ok(guess.indexOf('try {') > -1 && guess.indexOf('try {') < ask && guess.indexOf('catch') > ask, 'the question is not inside a try')
    assert.match(guess, /\.catch\(function \(\) \{\s*return null/, 'a refusal from the browser is not caught')
    /* And the page is drawn before the answer, then re-drawn, only on Linux. */
    assert.ok(
      code.indexOf("innerHTML = order") < code.indexOf('armGuess().then'),
      'the page waits for the browser before drawing anything'
    )
    assert.match(code, /if \(me === 'linux'\) \{\s*armGuess\(\)\.then/, 'the guess is asked off Linux too')
    /* A 32-bit Pi is told what to change, because no file here runs on it. */
    assert.match(code, /arch === 'arm32'[\s\S]{0,200}32-bit Raspberry Pi OS[\s\S]{0,480}Raspberry Pi Imager/, 'a 32-bit Pi is not told it needs the 64-bit Raspberry Pi OS')
    /* Only a "32" is taken as settled. A "64" is a 64-bit kernel, which a
       32-bit Pi 4 or Pi 5 has too, so it is plain ARM, not arm64... */
    assert.match(guess, /return v\.bitness === '32' \? 'arm32' : 'arm'\s/, 'a 64-bit kernel is read as a 64-bit system again')
    /* ...and that Pi is asked to check before the button, not after it. */
    assert.match(code, /var check = lead\s*\?[\s\S]{0,200}dpkg --print-architecture[\s\S]{0,200}armhf/, 'a Pi the browser calls ARM is not asked to check its system')
    assert.match(code, /only32 \+ check \+ \(arch \? pi \+ pc : pc \+ pi\)/, 'the check is not above the Pi buttons')
    /* And with a 32-bit Pi, nothing on the card is the big green button. */
    assert.match(code, /var lead = arch === 'arm'\n/, 'the Pi AppImage leads on a system it cannot run on')
    assert.match(code, /button\(linuxArm, \(lead \? 'Download for ' : ''\) \+ 'Raspberry Pi, Orange Pi and other ARM &mdash; AppImage', !lead\)/, 'the Pi AppImage leads on a system it cannot run on')

    /* The steps, and the words a Pi owner needs to check for themselves. */
    /*
     * The .deb's line was "the .deb does not" update itself. Changed on
     * purpose, 12 October 2026: electron-updater 6 has a DebUpdater, the
     * shipped .deb carries resources/package-type=deb and the feed lists the
     * .deb, so it does update, at a clean quit, through pkexec or sudo. What
     * is true is that it may need a password, which is why the AppImage
     * still leads.
     */
    assert.ok(!/the \.deb does not\./.test(code), 'the Linux card says the .deb never updates, and it does, with a password')
    for (const word of ['dpkg --print-architecture', 'arm64', 'armhf', 'sudo apt update; sudo apt install fuse3 libfuse2 zlib1g-dev', 'chmod +x', 'keeps itself up to date', 'may ask for your password']) {
      assert.ok(code.includes(word), `the Linux card no longer says ${word}`)
    }
    /* The old hint sent ARM to the releases page, which is what hid it. */
    assert.ok(!/including ARM, are on the/.test(code), 'the Linux card sends a Pi to the releases page again')

    /*
     * AND THE BROWSER'S Connect a computer SAYS THE SAME. Its Linux steps
     * said the AppImage "works on any Linux" and that "a Raspberry Pi
     * works", which is how the wrong file reads as the right one. Read off
     * the data, not the source, because the source explains the old words.
     */
    const { wayById } = await import('../shared/ways-in.mjs')
    const linux = wayById('linux-app')
    const steps = linux.steps.join(' ')
    assert.ok(!/works on any Linux|a Raspberry Pi works/i.test(steps), 'the Linux route promises a Pi more than it can run again')
    for (const word of ['arm64', 'dpkg --print-architecture', 'armhf', 'Raspberry Pi OS (64-bit)', 'sudo apt update; sudo apt install fuse3 libfuse2 zlib1g-dev', 'keeps itself up to date', 'may ask for your password', 'dialout']) {
      assert.ok(steps.includes(word), `the Linux route no longer says ${word}`)
    }
    /* Lite on its own has no desktop, and the app opens a window, so the
       packages are for a trimmed system that has one, on both. One line for
       every Debian and Ubuntu since 24 December 2026: libfuse2 answers for the
       new release's libfuse2t64, and fuse3 is what an Orange Pi's is missing. */
    for (const [where, words] of [['the download page', code], ['the Linux route', steps]]) {
      assert.ok(words.includes('Raspberry Pi OS Lite with a desktop added'), `${where} tells Lite alone that the packages are all it needs`)
    }
    /*
     * Changed on purpose, 14 October 2026: the Pi guide joins the download
     * page, second. The download page is still the first link, because it is
     * the one that labels the Pi files, and nothing goes to GitHub's list.
     * And the Orange Pi's own guide after it, 24 December 2026.
     */
    assert.deepEqual(
      linux.links.map((l) => l.url),
      ['https://fractal.newbold.cloud/downloads', 'https://fractal.newbold.cloud/raspberry-pi', 'https://fractal.newbold.cloud/orange-pi'],
      'the Linux route goes somewhere other than the download page, which is the one that labels the Pi files, and then the two Pi guides'
    )
  })

  /*
   * THE RASPBERRY PI GUIDE, SHORT ON PURPOSE, WITH WHERE TO BUY IT.
   *
   * "Do we have a raspberry pie set up page that also shows what type of
   * raspberry pie to buy in the Amazon link for it?" then "Both, add the
   * Amazon links and shorten it" (Justin, 9 November 2026). It was about
   * 11,700 words, the same steps written four times; it is held under 1,500
   * now, so it does not grow back. What stays, however short: what to buy,
   * at the Amazon addresses matched to their listings, and no other outside
   * link; which Pis work; every step from the card to the gig in the app's
   * own words; the AM4 setting with its check and undo (the support page
   * links #am4); the fixes; gigs; retiring a Pi; and the footer.
   */
  test('the Raspberry Pi guide is short, says what to buy with checked links, and keeps every step from the card to the gig', async () => {
    const page = read('public/raspberry-pi.html')
    const html = page.replace(/<!--[\s\S]*?-->/g, '')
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
    const main = html.slice(html.indexOf('<main>'), html.indexOf('<footer>'))
    const words = text(main)

    assert.match(page, /<title>Set up a Raspberry Pi — Fractal Remote<\/title>/, 'the guide has lost its title')
    assert.match(html, /<h1>Set up a Raspberry Pi for Fractal Remote<\/h1>/)
    assert.match(words, /Fractal Remote · last updated \d{1,2} [A-Z][a-z]+ 20\d\d/, 'the guide does not say when it was last checked')
    assert.ok(words.split(' ').length < 1500, `the guide has grown back to ${words.split(' ').length} words; it is kept short on purpose`)
    assert.match(page, /<meta name="viewport" content="width=device-width, initial-scale=1" \/>/, 'the guide is not laid out for a phone')
    assert.ok(!/noindex/.test(page), 'the guide asks search engines not to list it, and it is for everybody')
    assert.match(page, /@media \(prefers-color-scheme: light\)\s*\{\s*:root:not\(\[data-theme="dark"\]\)/, 'the guide does not follow a light system')
    assert.match(page, /:root\[data-theme="light"\]\s*\{/, 'the guide ignores the app’s Light choice')
    assert.match(page, /body \{[^}]*background: var\(--chassis\)/, 'the guide’s page has no background of its own')
    assert.ok(!/class="ways"|data-way=/.test(html), 'the four ways, each the same steps written out again, are back')

    /* THE FOOTER: not Fractal's, whose names are whose, not Raspberry Pi's, and the usual links. */
    const { NOT_AFFILIATED, TRADEMARKS } = await import('../shared/affiliation.mjs')
    const foot = text(html.slice(html.indexOf('<footer>'), html.indexOf('</footer>')))
    const flat = (s) => s.replace(/[“”]/g, '"').replace(/\s+/g, ' ')
    assert.ok(flat(foot).includes(flat(NOT_AFFILIATED)), 'the guide’s footer does not say the app is not Fractal Audio’s')
    assert.ok(flat(foot).includes(flat(TRADEMARKS)), 'the guide’s footer does not say whose the unit names are')
    assert.match(foot, /not connected with Raspberry Pi Ltd/, 'the guide does not say the app is not Raspberry Pi’s')
    for (const href of ['https://apps.apple.com/app/id6812916461', '/android', '/support', '/privacy', '/notices']) {
      assert.ok(html.slice(html.indexOf('<footer>')).includes(`href="${href}"`), `the guide’s footer does not link ${href}`)
    }

    /* WHERE IT LIVES: routed ahead of the web app, offered from the download page and the support page. */
    const vercel = JSON.parse(read('vercel.json'))
    const at = vercel.rewrites.findIndex((r) => r.source === '/raspberry-pi')
    assert.ok(at !== -1, '/raspberry-pi is not routed, so it serves the web app instead of the guide')
    assert.equal(vercel.rewrites[at].destination, '/raspberry-pi.html')
    assert.ok(at < vercel.rewrites.findIndex((r) => r.source === '/(.*)'), '/raspberry-pi sits after the catch-all, so it never reaches the guide')
    const downloads = read('public/downloads.html')
    const card = downloads.slice(downloads.lastIndexOf('<script>'))
    assert.match(card, /var piGuide =[\s\S]{0,120}Step-by-step setup, from the memory card to the pedalboard: ' \+\s*'<a href="\/raspberry-pi">Raspberry Pi<\/a> or <a href="\/orange-pi">Orange Pi<\/a>\./, 'the download card does not offer the Pi guides')
    assert.match(downloads.slice(0, downloads.lastIndexOf('<script>')), /Raspberry Pi: <a href="\/raspberry-pi">Step-by-step setup<\/a>/, 'with GitHub not answering, the download page has no way to the Pi guide')
    const support = read('public/support.html')
    assert.match(support, /<h3>I want a Raspberry Pi or an Orange Pi on my pedalboard<\/h3>[\s\S]{0,240}href="\/raspberry-pi"/, 'the support page does not send a Pi owner to the guide')
    assert.match(support, /<h3>I want a Raspberry Pi or an Orange Pi on my pedalboard<\/h3>[\s\S]{0,900}With an AM4 on a Pi 3 or Pi 4, or on any Orange Pi, give it one setting so backups of the\s+AM4’s presets work: <a href="\/raspberry-pi#am4">/, 'the support page’s Pi answer does not send an AM4 owner to the setting')

    /* WHAT TO BUY, at the addresses matched to their listings, and no other outside link. */
    const PARTS = [
      ['CanaKit Raspberry Pi 5 Essentials Starter Kit, 4 GB', 'https://www.amazon.com/dp/B0CVQTWGBX?tag=justinnewbold-20'],
      ['Raspberry Pi 5, 4 GB', 'https://www.amazon.com/dp/B0CK3L9WD3?tag=justinnewbold-20'],
      ['Raspberry Pi 27W USB-C Power Supply', 'https://www.amazon.com/dp/B0HJPK4Z77?tag=justinnewbold-20']
    ]
    for (const [name, link] of PARTS) {
      assert.ok(words.includes(name), `the guide does not name the ${name}`)
      assert.ok(html.includes(`href="${link}"`), `the guide does not link the ${name} at ${link}`)
    }
    const CHECKED = new Set([...PARTS.map(([, link]) => link), 'https://www.raspberrypi.com/software/', 'https://connect.raspberrypi.com/', 'https://apps.apple.com/app/id6812916461'])
    for (const link of [...html.matchAll(/href="(https?:[^"]*)"/g)].map((m) => m[1])) assert.ok(CHECKED.has(link), `the guide links ${link}, which nobody checked`)
    /* The links carry his Amazon Associates tag since 9 November 2026, so the guide says Amazon's own sentence, never that they earn nothing: once, in the footer (10 November 2026), with where the links go said beside them. */
    assert.doesNotMatch(words, /Amazon Associate/, 'the Associates sentence is back beside the links: it goes once, at the foot of the page')
    assert.ok(html.slice(html.indexOf('<footer>'), html.indexOf('</footer>')).includes('<p>As an Amazon Associate I earn from qualifying purchases.</p>'), 'the guide does not say the Associates sentence in its footer')
    assert.match(html.slice(0, html.indexOf('<footer>')), /<p class="dim">The links go to Amazon in the US\.<\/p>/, 'the guide does not say where its links go')
    assert.doesNotMatch(words, /gets nothing from them|earns nothing/, 'the guide still says the links earn nothing')
    assert.match(words, /a case with a fan/i)
    assert.match(words, /microSD card of 32 GB or more/)
    assert.match(words, /USB-A to USB-B \(a [“"]printer cable[”"]\) for an FM3, FM9 or Axe-Fx III, or USB-A to USB-C for an AM4\. It has to be a data cable, not a charge-only one\./, 'the guide does not say which USB cable each unit takes, or that it must carry data')
    /* Which Pis: the good ones, the slow ones, and the ones that cannot run the 64-bit system. */
    assert.match(words, /a Pi 5 or Pi 4 with 2 GB or more/)
    assert.match(words, /a Pi 3 Model B or B\+/)
    assert.match(words, /Pi 2, any Pi 1, and the first Zero, Zero W and Zero WH \(32-bit only\)/, 'the guide does not say which Pis cannot run the app')

    /* THE STEPS, in the words Imager, Connect and the app use. */
    for (const said of [
      'Raspberry Pi OS (64-bit)',
      'Hostname',
      'letters and numbers only',
      'Enable Raspberry Pi Connect',
      'Create auth key and launch Raspberry Pi Imager',
      'I understand, erase and write',
      'never Initialize',
      'within six hours of writing the card',
      'Screen sharing',
      'fractal.newbold.cloud/downloads',
      'Raspberry Pi, Orange Pi and other ARM — AppImage',
      'arm64.AppImage',
      'I already have an account',
      'the same account as your phone',
      'Start when this computer turns on',
      'with no screen at all'
    ]) {
      assert.ok(words.includes(said), `the setup no longer says "${said}"`)
    }
    assert.match(read('src/components/StartAtBoot.jsx'), /<input type="checkbox"[^\n]*\/>\s*<span>\s*Start when this computer turns on/, 'the switch under About is no longer called Start when this computer turns on; read the guide against it again')
    assert.ok(main.includes('<summary>No other computer? Set it up with a screen on the Pi</summary>'), 'the way with a screen on the Pi is gone')

    /* AN AM4 ON A PI 3 OR 4: the one setting, its check, its undo, each to type in one piece. */
    assert.equal(html.split('id="am4"').length - 1, 1, 'two places on the guide answer to #am4')
    assert.ok(html.indexOf('<h2 id="am4">An AM4 on a Pi 3 or Pi 4</h2>') > html.indexOf('<h2 id="setup">'), 'the AM4 entry is not after the setup')
    for (const cmd of [
      'echo options snd-seq-midi input_buffer_size=65536 | sudo tee /etc/modprobe.d/fractal-remote-midi.conf',
      'cat /sys/module/snd_seq_midi/parameters/input_buffer_size',
      'sudo rm /etc/modprobe.d/fractal-remote-midi.conf'
    ]) {
      assert.equal(html.split(`<code>${cmd}</code>`).length - 1, 1, `the AM4 entry does not give "${cmd}" to type, once, in one piece`)
    }
    assert.match(read('desktop/forgefx.lock.json'), /options snd-seq-midi input_buffer_size=65536/, 'the lock no longer records the fix the guide gives')
    assert.match(words, /Restart the Pi: Raspberry Pi menu → Shutdown → Reboot\./, 'the AM4 setting does not say it needs a restart')
    assert.match(words, /65536 means it’s on/)
    assert.match(words, /A Pi 5 doesn’t need it\./)

    /* THE FIXES, GIGS AND RETIRING, each kept. */
    for (const said of ['The Pi doesn’t show up in Connect', 'The Pi says your password is wrong', 'Double-clicking the app does nothing', 'The phone says there is no computer', 'The app can’t find your unit']) {
      assert.ok(words.includes(said), `If something goes wrong has no "${said}"`)
    }
    assert.match(words, /your phone’s hotspot is surest/)
    assert.match(words, /not a pedal power supply or a power bank/)
    assert.match(words, /on a Pi 5, press its power button twice/)
    assert.match(words, /Settings → My rig → Phone & computer → Phone remote → Turn off/, 'retiring a Pi does not say how to turn its phone remote off')
    assert.match(words, /Erase it first with Raspberry Pi Imager/, 'retiring a Pi does not say to erase its card before giving it away')
    for (const never of [/this phone/i, /official (?:app|Fractal)|Fractal Remote is (?:an )?official/i, /Inc\./]) assert.ok(!never.test(words), `${never} in the Pi guide`)
  })

  /*
   * A RELEASE IS NOT DONE BECAUSE FOUR JOBS WENT GREEN.
   *
   * Twice in one evening a release shipped with a whole platform missing and
   * nothing said so. 1.14.0 lost Intel Linux to a race for the release
   * itself; 1.17.0 lost Windows to a network drop partway through downloading
   * Electron. Different causes, same shape: every other platform published,
   * so the page looked finished.
   */
  test('a release is checked for all four platforms before it is called done', () => {
    const wf = read('.github/workflows/desktop.yml')
    const job = wf.slice(wf.indexOf('\n  complete:'))
    assert.ok(job, 'nothing checks that a release carries every platform')

    /* After all three builders, or it reads a release still being written —
       and after decide, whose fingerprint it puts on the release. */
    assert.match(job, /needs: \[decide, mac, windows, linux\]/, 'the check no longer waits for every build')

    /*
     * And it runs when one of them FAILED, which is exactly when it earns its
     * place: the run is red either way, and this turns "something went wrong"
     * into the list of files that are not there.
     */
    assert.match(job, /if: \$\{\{ always\(\)/, 'the check is skipped when a build fails, which is when it matters most')

    /* The files a person downloads and the ones an updater reads. A missing
       latest-linux.yml is silent and permanent. */
    for (const needed of ['latest-mac.yml', 'latest.yml', 'latest-linux.yml', 'latest-linux-arm64.yml']) {
      assert.ok(job.includes(needed), `the check does not look for ${needed}`)
    }
    for (const kind of ['.dmg', 'Setup-$v.exe', '.AppImage', '_amd64.deb', '_arm64.deb']) {
      assert.ok(job.includes(kind), `the check does not look for ${kind}`)
    }
    /* A Mac updates from its zip, not the disk image, and the app now waits
       for the zip for its own processor before it says an update is ready —
       so a release without one is a release no Mac can take. */
    for (const zip of ['Fractal-Remote-$v-mac.zip', 'Fractal-Remote-$v-arm64-mac.zip']) {
      assert.ok(job.includes(zip), `the check does not look for ${zip}`)
    }
    /*
     * AND THE BLOCKMAPS AN UPDATE IS MADE SMALL WITH. "Every Mac downloads
     * the full 140 MB each time, because the file that lets it fetch only the
     * changes is uploaded under the wrong name." A computer reads the new
     * version's list and the one for the version it is running, so a release
     * without its own costs a full download twice: updating to it, and from
     * it. Spelled as electron-updater asks for them: the zip's or the
     * installer's own name with .blockmap on the end.
     */
    const want = job.slice(job.indexOf('cat > want.txt'), job.indexOf('WANT\n', job.indexOf('cat > want.txt') + 20))
    for (const map of ['Fractal-Remote-$v-mac.zip.blockmap', 'Fractal-Remote-$v-arm64-mac.zip.blockmap', 'Fractal-Remote-Setup-$v.exe.blockmap']) {
      assert.ok(want.includes(`\n          ${map}\n`), `the check does not look for ${map}, so a release that makes every update the full download looks complete`)
    }
    assert.ok(!/Fractal\.Remote-/.test(want), 'the check asks for the dotted name, which no updater ever reads')
    /* It has to actually fail, rather than printing and carrying on. */
    assert.match(job, /exit 1/, 'the check reports a gap without failing, so nobody sees it')
    /* And a release with a gap loses the record an earlier run left on it, before the step fails (run for real in the next test but one). */
    assert.match(job, /if \[ -n "\$missing" \]; then\n\s*take_record_off "files are missing" \|\| true\n[\s\S]*?\n\s*exit 1\n/, 'a release missing a file keeps the record that says it is whole')

    /*
     * Not when decide found nothing inside the computer app had changed:
     * there is no release to check. And `!= 'true'`, never `== 'false'`, so a
     * decide job that failed outright checks the release it published.
     */
    assert.match(job, /if: \$\{\{ always\(\) && needs\.decide\.outputs\.skip != 'true' &&/, 'the check runs on a merge that made no release, or is skipped when decide broke')

    /*
     * AND THE RECORD GOES ON LAST, after the check passed. The next merge is
     * compared with it; a release that failed part of the way must have none,
     * so the next merge makes a new one rather than leave a platform behind.
     */
    const check = job.indexOf('- name: Every platform is really on the release')
    const record = job.indexOf('- name: The release says what it was made from')
    assert.ok(check !== -1 && record > check, 'the fingerprint goes on a release before anybody has checked it is complete')
    const recordStep = job.slice(record)
    assert.ok(!/^\s+if:/m.test(recordStep.slice(0, recordStep.indexOf('run:'))), 'the record step runs whether or not the check passed')
    assert.match(recordStep, /gh release upload "\$tag" "\$RECORD" --clobber/, 'the release is never told what it was made from, so every merge publishes')
    /* Only from a run that built them: a forced run the release job stopped finds an earlier run's files. */
    assert.match(recordStep, /BUILT: \$\{\{ needs\.mac\.result \}\} \$\{\{ needs\.windows\.result \}\} \$\{\{ needs\.linux\.result \}\}/, 'the record step cannot tell whether this run built anything')
    assert.ok(
      /if \[ "\$BUILT" != "success success success" \]; then[^\n]*\n[^\n]*::warning::[^\n]*\n\s*exit 0/.test(recordStep) && recordStep.indexOf('"$BUILT"') < recordStep.indexOf('gh release upload'),
      'a run that built nothing puts its record on a release an earlier run made'
    )
    assert.match(job, /permissions:\s*\n\s*contents: write/, 'the check cannot put the record on the release')
  })

  /*
   * A NEW COMPUTER VERSION ONLY WHEN THE COMPUTER'S OWN PART CHANGED.
   *
   * "Fewer, smaller computer updates. The computer app put out 28 versions in
   * 4 days, and every Mac downloads the full 140 MB each time … After the
   * fix: a new computer version only when its own part changed, small Mac
   * updates, and the red line only when it really matters."
   *
   * scripts/computer-fingerprint.mjs says what is inside the computer app,
   * and desktop.yml's decide job skips the release when that is what the
   * newest computer release was made from. These hold the parts that are easy
   * to get wrong in a way nobody would see: a file that ends up in the app
   * but not in the fingerprint is a change that never reaches a computer.
   */
  const fingerprintTree = (files) => {
    const dir = mkdtempSync(join(tmpdir(), 'computer-fp-'))
    for (const [path, body] of Object.entries(files)) {
      if (body === null) continue
      mkdirSync(join(dir, path, '..'), { recursive: true })
      writeFileSync(join(dir, path), body)
    }
    return dir
  }
  const FIXTURE = {
    'index.html': '<!doctype html><script type="module" src="/src/main.jsx"></script>',
    'vite.config.js': 'export default {}\n',
    'package.json': JSON.stringify({ name: 'x', version: '1.0.0', dependencies: { react: '^18.3.1' } }),
    'package-lock.json': JSON.stringify({ name: 'x', version: '1.0.0', lockfileVersion: 3, packages: { '': { name: 'x', version: '1.0.0' } } }),
    'scripts/vendor-forgefx.mjs': '// fetches the device server\n',
    '.github/workflows/desktop.yml': 'name: desktop\n',
    'src/main.jsx': [
      "import './styles.css'",
      "import App from './App'",
      "import rules from '../shared/rules.mjs'",
      "import pic from '../mobile/assets/a.png'",
      "import notes from './notes.txt?raw'",
      "import { createRoot } from 'react-dom/client'",
      "export * from './more.js'",
      "const later = () => import('./lazy.js')",
      "const worker = new URL('./worker.js', import.meta.url)",
      'createRoot(document.body).render(<App rules={rules} pic={pic} notes={notes} later={later} worker={worker} />)'
    ].join('\n'),
    'src/App.jsx': 'export default function App() { return <div /> }\n',
    'src/styles.css': "@import './more.css';\n.a { background: url('/icon.svg') }\n.b { background: url(data:image/png;base64,AA==) }\n",
    'src/more.css': '.c {}\n',
    'src/more.js': 'export const more = 1\n',
    'src/notes.txt': 'hello\n',
    'src/lazy.js': 'export const lazy = 1\n',
    'src/worker.js': 'self.onmessage = () => {}\n',
    'shared/rules.mjs': 'export default 1\n',
    'shared/phone-only.mjs': 'export const phone = 1\n',
    'mobile/assets/a.png': 'not really a png',
    'mobile/src/screens/Stage.js': 'export default null\n',
    'public/icon.svg': '<svg/>',
    'public/privacy.html': 'privacy',
    'public/support.html': 'support',
    'desktop/main.js': 'main\n',
    'desktop/package.json': JSON.stringify({ name: 'd', version: '1.0.0', dependencies: { 'electron-updater': '^6.3.9' } }),
    'desktop/forgefx.lock.json': JSON.stringify({ _why: ['why'], forgefx: { repo: 'a/b', commit: 'a'.repeat(40) } }),
    'desktop/README.md': 'readme',
    'docs/notes.md': 'docs',
    'CLAUDE.md': 'notes'
  }

  test('the computer fingerprint is made of what ends up in the computer app, and nothing else', async () => {
    const fp = await import('../scripts/computer-fingerprint.mjs')
    const base = fingerprintTree(FIXTURE)
    try {
      const inputs = fp.computerInputs(base)
      /* Followed the way vite follows it: imports, re-exports, a lazy import,
         a worker's address, CSS @import and url(), a ?raw import, and a
         reach out of src/ into shared/ and mobile/assets. */
      for (const want of ['src/main.jsx', 'src/App.jsx', 'src/styles.css', 'src/more.css', 'src/more.js', 'src/notes.txt', 'src/lazy.js', 'src/worker.js', 'shared/rules.mjs', 'mobile/assets/a.png', 'public/icon.svg', 'public/privacy.html', 'desktop/main.js', 'desktop/package.json', 'desktop/forgefx.lock.json', 'index.html', 'vite.config.js', 'package.json', 'package-lock.json', 'scripts/vendor-forgefx.mjs', '.github/workflows/desktop.yml']) {
        assert.ok(inputs.includes(want), `${want} ends up in the computer app and is not in its fingerprint`)
      }
      for (const not of ['public/support.html', 'desktop/README.md', 'docs/notes.md', 'CLAUDE.md', 'mobile/src/screens/Stage.js', 'shared/phone-only.mjs']) {
        assert.ok(!inputs.includes(not), `${not} is in the computer fingerprint, so changing it makes a computer release for nothing`)
      }

      const hashWith = (changes) => {
        const dir = fingerprintTree({ ...FIXTURE, ...changes })
        try {
          return fp.computerFingerprint(dir).hash
        } finally {
          rmSync(dir, { recursive: true, force: true })
        }
      }
      const same = fp.computerFingerprint(base).hash
      assert.match(same, /^[0-9a-f]{64}$/)
      assert.equal(hashWith({}), same, 'the same files gave two fingerprints')

      /* The version number moves on every merge by rule, so on its own it is never a computer release. */
      assert.equal(
        hashWith({
          'package.json': FIXTURE['package.json'].replace('1.0.0', '1.0.1'),
          'package-lock.json': FIXTURE['package-lock.json'].replaceAll('1.0.0', '1.0.1'),
          'desktop/package.json': FIXTURE['desktop/package.json'].replace('1.0.0', '1.0.1')
        }),
        same,
        'a version number alone made a new computer release'
      )
      assert.equal(hashWith({ 'desktop/forgefx.lock.json': FIXTURE['desktop/forgefx.lock.json'].replace('"why"', '"a longer story"') }), same, 'the pin’s story alone made a new computer release')
      for (const [path, body] of [
        ['public/support.html', 'a website page'],
        ['desktop/README.md', 'the desktop notes'],
        ['docs/notes.md', 'docs'],
        ['mobile/src/screens/Stage.js', 'a phone screen'],
        ['shared/phone-only.mjs', 'export const phone = 2\n'],
        ['supabase/functions/x/index.ts', 'a server function']
      ]) {
        assert.equal(hashWith({ [path]: body }), same, `a change to ${path} made a computer release, and nothing inside the computer app changed`)
      }

      for (const [path, body] of [
        ['src/App.jsx', 'export default function App() { return <span /> }\n'],
        ['shared/rules.mjs', 'export default 2\n'],
        ['mobile/assets/a.png', 'another picture'],
        ['src/more.css', '.c { color: red }\n'],
        ['src/notes.txt', 'goodbye\n'],
        ['src/lazy.js', 'export const lazy = 2\n'],
        ['src/worker.js', '\n'],
        ['public/privacy.html', 'privacy, revised'],
        ['public/icon.svg', '<svg></svg>'],
        ['public/new.txt', 'a new public file counts until somebody says it does not'],
        ['desktop/main.js', 'main, changed\n'],
        ['desktop/lib/new.mjs', 'export {}\n'],
        ['desktop/forgefx.lock.json', FIXTURE['desktop/forgefx.lock.json'].replace('a'.repeat(40), 'b'.repeat(40))],
        ['package.json', FIXTURE['package.json'].replace('^18.3.1', '^18.3.2')],
        ['desktop/package.json', FIXTURE['desktop/package.json'].replace('^6.3.9', '^6.4.0')],
        ['index.html', FIXTURE['index.html'] + '<link rel="icon" href="/icon.svg">'],
        ['vite.config.js', 'export default { base: "/" }\n'],
        ['scripts/vendor-forgefx.mjs', '// fetches it differently\n'],
        ['.github/workflows/desktop.yml', 'name: desktop, built differently\n']
      ]) {
        assert.notEqual(hashWith({ [path]: body }), same, `a change to ${path} goes into the computer app and made no computer release`)
      }
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })

  test('the computer fingerprint refuses an import it cannot follow, rather than missing it', async () => {
    /*
     * A file it cannot see is a change it cannot see. So an import style the
     * walk cannot follow fails it outright — the decide job then publishes,
     * which is what happened before any of this — and fails this test at
     * the pull request, where somebody can teach it.
     */
    const fp = await import('../scripts/computer-fingerprint.mjs')
    for (const [main, said] of [
      ["const name = './App.jsx'\nimport(name)\n", /worked out while it runs/],
      ["const all = import.meta.glob('./*.jsx')\n", /import\.meta\.glob/],
      ["const name = './w.js'\nnew URL(name, import.meta.url)\n", /worked-out name/],
      ["import './Missing.jsx'\n", /cannot find "\.\/Missing\.jsx"/]
    ]) {
      const dir = fingerprintTree({ ...FIXTURE, 'src/main.jsx': main })
      try {
        assert.throws(() => fp.computerFingerprint(dir), said, `the fingerprint quietly passed over: ${main.trim()}`)
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }
    /* And a file that is always in the app, gone, is not quietly left out. */
    const gone = fingerprintTree({ ...FIXTURE, 'vite.config.js': null })
    try {
      assert.throws(() => fp.computerFingerprint(gone), /vite\.config\.js is gone/)
    } finally {
      rmSync(gone, { recursive: true, force: true })
    }
  })

  test('this repository’s computer fingerprint reaches every part of the app, and no website page', async () => {
    const fp = await import('../scripts/computer-fingerprint.mjs')
    const root = fileURLToPath(new URL('..', import.meta.url))
    /*
     * The web app reaches out of src/ and shared/: the download link and the
     * project rules from mobile/src/lib, desktop/lib/project.mjs, the block
     * icons and the welcome pictures from mobile/assets. A fingerprint over a
     * list of folders would miss every one. When this was written the walk
     * matched vite's own module list for a real build exactly, 251 files.
     */
    const bundle = fp.bundleInputs(root)
    for (const want of ['src/main.jsx', 'src/App.jsx', 'src/styles.css', 'shared/link-chain.mjs', 'shared/versions.mjs', 'mobile/src/lib/downloadLink.js', 'desktop/lib/project.mjs', 'mobile/assets/unit-plain.png']) {
      assert.ok(bundle.includes(want), `the web app is built from ${want} and the computer fingerprint does not know it`)
    }
    assert.ok(bundle.length > 200, `the walk found only ${bundle.length} files of the web app`)
    assert.ok(!bundle.some((f) => f.startsWith('mobile/src/screens/') || f === 'mobile/App.js'), 'a phone screen is in the web app, or the walk is following the wrong imports')

    const inputs = fp.computerInputs(root)
    for (const want of ['desktop/main.js', 'desktop/preload.js', 'desktop/electron-builder.yml', 'desktop/forgefx.lock.json', 'desktop/notarise.js', 'scripts/vendor-forgefx.mjs', 'public/privacy.html', 'public/notices.txt', 'public/manifest.webmanifest', 'index.html', 'package-lock.json', '.github/workflows/desktop.yml']) {
      assert.ok(inputs.includes(want), `${want} is part of the computer app and not of its fingerprint`)
    }
    assert.ok(inputs.some((f) => f.startsWith('public/gear/')), 'the gear pictures the computer window draws are not in its fingerprint')
    for (const f of inputs) {
      assert.ok(!/^(docs|supabase|test)\//.test(f) && !/(^|\/)(README|CLAUDE|CHANGELOG)\.md$/.test(f), `${f} is in the computer fingerprint and is not in the computer app`)
    }
    assert.ok(!inputs.includes('mobile/app.json') && !inputs.includes('mobile/package.json'), 'the phone app’s build settings are in the computer fingerprint')

    /*
     * THE WEBSITE-ONLY PAGES ARE NEVER OPENED FROM THE COMPUTER WINDOW, which
     * is the whole reason they may be left out. Each is a real file, and
     * nothing in the web app links its local copy (a link to the website's
     * own address is fine: that is served by the website).
     */
    for (const page of fp.WEBSITE_ONLY) {
      assert.ok(existsSync(join(root, page)), `${page} is left out of the computer fingerprint and does not exist`)
      assert.ok(!inputs.includes(page), `${page} is website-only and in the fingerprint`)
    }
    const names = fp.WEBSITE_ONLY.map((p) => p.replace('public/', '').replace(/\.(html|json)$/, '').replace(/[.-]/g, '\\$&'))
    const localLink = new RegExp(`["'\`(]\\.?/(${names.join('|')})(\\.html|\\.json)?["'\`)?#]`)
    for (const file of [...walk(new URL('../src/', import.meta.url)), fileURLToPath(new URL('../index.html', import.meta.url))]) {
      const m = localLink.exec(readFileSync(file, 'utf8'))
      assert.ok(!m, `${file.split('/src/')[1] || 'index.html'} links ${m?.[0]} from the computer's own copy, so it is not website-only any more`)
    }
    /* No import style the walk cannot follow, anywhere in the web app. */
    for (const file of walk(new URL('../src/', import.meta.url))) {
      const text = readFileSync(file, 'utf8')
      assert.ok(!/import\.meta\.glob/.test(text), `${file.split('/src/')[1]} uses import.meta.glob, which the computer fingerprint cannot follow`)
    }
  })

  test('only a merge to main whose computer app is unchanged skips the release, and doubt never does', async () => {
    const { decide, pickBase, FORMAT, RECORD } = await import('../scripts/computer-fingerprint.mjs')
    const fingerprint = { format: FORMAT, hash: 'a'.repeat(64), files: {} }
    const record = { format: FORMAT, hash: 'a'.repeat(64) }
    const merge = { event: 'push', ref: 'refs/heads/main', fingerprint, record, baseTag: 'v1.87.30', needed: '1.87.23' }
    assert.deepEqual(decide(merge), { skip: true, why: 'nothing inside the computer app changed since v1.87.30' })
    for (const [change, why] of [
      [{ record: { ...record, hash: 'b'.repeat(64) } }, 'the computer app changed'],
      [{ record: null }, 'the newest release carries no record'],
      [{ record: { format: FORMAT + 1, hash: record.hash } }, 'the record was worked out another way'],
      [{ record: { format: FORMAT } }, 'the record has no hash'],
      [{ baseTag: null }, 'there is no computer release at all'],
      [{ fingerprint: null }, 'the fingerprint could not be worked out'],
      [{ needed: '1.87.31' }, 'the phones need a newer computer app than the newest release'],
      [{ ref: 'refs/tags/desktop-v1.87.31' }, 'a desktop-v tag'],
      [{ event: 'workflow_dispatch', publishBox: true }, 'the Publish box'],
      [{ event: 'workflow_dispatch' }, 'a hand-started build'],
      [{ event: 'pull_request', ref: 'refs/pull/9/merge' }, 'a pull request'],
      [{ ref: 'refs/heads/some-branch' }, 'a push to another branch']
    ]) {
      const said = decide({ ...merge, ...change })
      assert.equal(said.skip, false, `skipped the release when ${why}`)
      assert.ok(said.why.length > 10, `no reason given when ${why}`)
    }
    assert.match(decide({ ...merge, record: null }).why, new RegExp(`v1\\.87\\.30 carries no ${RECORD.replace('.', '\\.')}`))

    /*
     * Compared with the newest COMPUTER release by when it was published:
     * not an Android one, not the stray v2 or watch-screenshots tags, not a
     * draft or a prerelease, and not the highest number (it was reset from
     * 7.397.0 to 1.0.0 once).
     */
    const rel = (tag_name, published_at, extra = {}) => ({ tag_name, published_at, draft: false, prerelease: false, assets: [], ...extra })
    const list = [
      rel('apk-v1.87.40', '2026-10-20T10:00:00Z'),
      rel('v2', '2026-10-21T00:00:00Z'),
      rel('watch-screenshots', '2026-10-21T00:00:00Z'),
      rel('v1.87.39', '2026-10-19T12:00:00Z', { draft: true }),
      rel('v1.87.38', '2026-10-19T11:00:00Z', { prerelease: true }),
      rel('v1.87.29', '2026-10-17T00:00:00Z'),
      rel('v1.87.30', '2026-10-18T00:00:00Z'),
      rel('v7.397.0', '2026-09-01T00:00:00Z')
    ]
    assert.equal(pickBase(list)?.tag_name, 'v1.87.30', 'the merge is compared with the wrong release')
    assert.equal(pickBase([]), null)
    assert.equal(pickBase(null), null)
  })

  test('the decide step reads the newest computer release, and says skip only when its record matches', async () => {
    /*
     * The CI half of the decision, against a GitHub of the test's own: the
     * releases list (two pages, so the paging is real), the record on the
     * newest computer release, and the outputs the jobs read. Every way
     * GitHub can let it down is a release.
     */
    const fp = await import('../scripts/computer-fingerprint.mjs')
    const tree = fingerprintTree(FIXTURE)
    const work = mkdtempSync(join(tmpdir(), 'computer-decide-'))
    try {
      const now = fp.computerFingerprint(tree)
      const recordUrl = 'https://github.com/x/y/releases/download/v1.87.30/computer-fingerprint.json'
      const page1 = Array.from({ length: 100 }, (_, i) => ({ tag_name: `apk-v1.87.${100 + i}`, published_at: '2026-10-20T00:00:00Z', assets: [] }))
      const page2 = [
        { tag_name: 'v1.87.30', published_at: '2026-10-18T00:00:00Z', draft: false, prerelease: false, assets: [{ name: 'latest-mac.yml' }, { name: fp.RECORD, browser_download_url: recordUrl }] },
        { tag_name: 'v1.87.29', published_at: '2026-10-17T00:00:00Z', draft: false, prerelease: false, assets: [] }
      ]
      const github = ({ record = now, list = [page1, page2], recordStatus = 200, down = false } = {}) => {
        const asked = []
        const get = async (url, init = {}) => {
          asked.push({ url, auth: init.headers?.Authorization || null })
          if (down) throw new Error('getaddrinfo ENOTFOUND api.github.com')
          if (url === recordUrl) return { ok: recordStatus === 200, status: recordStatus, text: async () => JSON.stringify(record) }
          const page = Number(new URL(url).searchParams.get('page'))
          return { ok: true, status: 200, json: async () => list[page - 1] || [] }
        }
        return { get, asked }
      }
      const run = async (env, gh = github()) => {
        const output = join(work, `out-${Math.random()}`)
        const said = await fp.inCi({ GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/main', GH_TOKEN: 'secret', GITHUB_OUTPUT: output, ...env }, join(work, 'record.json'), { fetch: gh.get, root: tree, log: () => {} })
        const outputs = Object.fromEntries(readFileSync(output, 'utf8').trim().split('\n').map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
        return { said, outputs, asked: gh.asked }
      }

      const same = await run({})
      assert.equal(same.outputs.skip, 'true', `a merge with nothing changed inside the computer app made a release: ${same.outputs.why}`)
      assert.equal(same.outputs.base, 'v1.87.30', 'the merge was not compared with the newest computer release, a page down below the Android ones')
      assert.equal(same.outputs.fingerprint, now.hash)
      assert.deepEqual(JSON.parse(readFileSync(join(work, 'record.json'), 'utf8')).files, now.files, 'the record for the release is not what was fingerprinted')
      assert.equal(same.asked.find((a) => a.url === recordUrl).auth, null, 'the token is sent on to where GitHub keeps the file')
      assert.ok(same.asked.filter((a) => a.url.includes('/releases?')).every((a) => a.auth === 'Bearer secret'), 'the releases are read without the token')

      const changed = await run({}, github({ record: { ...now, hash: 'f'.repeat(64), files: { ...now.files, 'src/App.jsx': 'old' } } }))
      assert.equal(changed.outputs.skip, 'false')
      assert.deepEqual(changed.said.changed, ['src/App.jsx'], 'the summary does not say what changed inside the computer app')

      for (const [gh, why] of [
        [github({ list: [[...page2.map((r) => ({ ...r, assets: [] }))]] }), 'no record on the newest release'],
        [github({ recordStatus: 404 }), 'the record not answering'],
        [github({ record: 'not a record' }), 'a record that is not one'],
        [github({ down: true }), 'GitHub not answering'],
        [github({ list: [[]] }), 'no computer release at all']
      ]) {
        const r = await run({}, gh)
        assert.equal(r.outputs.skip, 'false', `skipped the release with ${why}`)
        assert.ok(r.outputs.why.length > 10, `no reason given for ${why}`)
      }
      /* Anything but a merge to main asks GitHub nothing and skips nothing. */
      for (const env of [{ GITHUB_EVENT_NAME: 'pull_request', GITHUB_REF: 'refs/pull/9/merge' }, { GITHUB_EVENT_NAME: 'workflow_dispatch', PUBLISH_BOX: 'true' }, { GITHUB_REF: 'refs/tags/desktop-v1.87.31' }]) {
        const r = await run(env)
        assert.equal(r.outputs.skip, 'false', `${JSON.stringify(env)} skipped`)
        assert.equal(r.asked.length, 0, `${JSON.stringify(env)} asked GitHub for releases it does not need`)
      }
      /* And a tree it cannot fingerprint is a release, with no record to put on it. */
      const broken = fingerprintTree({ ...FIXTURE, 'src/main.jsx': "import './Missing.jsx'\n" })
      try {
        const output = join(work, 'broken-out')
        const r = await fp.inCi({ GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/main', GITHUB_OUTPUT: output }, join(work, 'broken.json'), { fetch: github().get, root: broken, log: () => {} })
        assert.equal(r.skip, false)
        assert.ok(!existsSync(join(work, 'broken.json')), 'a record was written for a tree that could not be fingerprinted')
        assert.match(readFileSync(output, 'utf8'), /^skip=false$/m)
      } finally {
        rmSync(broken, { recursive: true, force: true })
      }
    } finally {
      rmSync(tree, { recursive: true, force: true })
      rmSync(work, { recursive: true, force: true })
    }
  })

  test('the decide step reads only as far as the newest computer release, however many releases there are', async () => {
    /*
     * Every merge makes an Android release and many make a computer one:
     * 325 on 15 October 2026, about ten more a day. Reading all of them
     * with a limit of twenty pages would have hit it within months, and
     * every merge after that would have made a computer version again,
     * quietly. GitHub lists them newest made first, so reading stops one
     * page past the first computer release, the extra page for one that was
     * made a little earlier and published later.
     */
    const fp = await import('../scripts/computer-fingerprint.mjs')
    const PAGES = fp.MOST_PAGES + 5
    const releases = ({ computerAt = [] } = {}) => {
      const list = []
      for (let i = 0; i < PAGES * 100; i++) {
        list.push({ tag_name: `apk-v1.${9000 - i}.0`, published_at: new Date(Date.UTC(2027, 0, 1) - i * 3600e3).toISOString(), draft: false, prerelease: false, assets: [] })
      }
      for (const [at, release] of computerAt) list[at] = { draft: false, prerelease: false, assets: [], ...release }
      return list
    }
    const github = (list) => {
      const pages = []
      const get = async (url) => {
        const page = Number(new URL(url).searchParams.get('page'))
        pages.push(page)
        return { ok: true, status: 200, json: async () => list.slice((page - 1) * 100, page * 100) }
      }
      return { get, pages }
    }

    const list = releases({
      computerAt: [
        [150, { tag_name: 'v1.87.30', published_at: '2026-12-20T00:00:00Z' }],
        /* Made earlier, published later: a page further down, and still the newest. */
        [260, { tag_name: 'v1.87.31', published_at: '2026-12-21T00:00:00Z' }],
        [2300, { tag_name: 'v1.87.29', published_at: '2026-10-01T00:00:00Z' }]
      ]
    })
    const gh = github(list)
    const read = await fp.recentReleases(gh.get, 'x/y', 'secret')
    assert.deepEqual(gh.pages, [1, 2, 3], 'the releases are read further than the page past the first computer one')
    assert.equal(read.length, 300)
    assert.equal(fp.pickBase(read)?.tag_name, 'v1.87.31', 'a release published later, a page down, is missed')

    /* A short page is the end of the list, wherever it comes. */
    const short = github(list.slice(0, 120))
    assert.equal((await fp.recentReleases(short.get, 'x/y')).length, 120)
    assert.deepEqual(short.pages, [1, 2])

    /*
     * The first computer release below the most pages it reads, and the list
     * longer than that: an error, so a release, and that release is on the
     * first page for the next merge. Never a skip.
     */
    const deep = github(releases({ computerAt: [[fp.MOST_PAGES * 100 + 10, { tag_name: 'v1.87.30', published_at: '2027-02-01T00:00:00Z' }]] }))
    await assert.rejects(fp.recentReleases(deep.get, 'x/y'), /no computer release in the newest 2000 releases/)
    assert.equal(Math.max(...deep.pages), fp.MOST_PAGES, 'it read past the most pages it should')

    const tree = fingerprintTree(FIXTURE)
    const work = mkdtempSync(join(tmpdir(), 'computer-deep-'))
    try {
      const output = join(work, 'out')
      const r = await fp.inCi({ GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/main', GITHUB_OUTPUT: output }, join(work, 'record.json'), { fetch: github(releases()).get, root: tree, log: () => {} })
      assert.equal(r.skip, false, 'no computer release in reach was read as nothing to do')
      assert.match(readFileSync(output, 'utf8'), /^skip=false$/m)
      assert.match(r.why, /no computer release in the newest/)
    } finally {
      rmSync(tree, { recursive: true, force: true })
      rmSync(work, { recursive: true, force: true })
    }
  })

  test('the decide job runs first, and only its yes skips anything', () => {
    const wf = read('.github/workflows/desktop.yml')
    const jobBody = (name) => {
      const at = wf.indexOf(`\n  ${name}:\n`)
      assert.notEqual(at, -1, `the ${name} job is gone`)
      const next = wf.slice(at + 1).search(/\n {2}[a-z][a-z0-9-]*:\n/)
      return next === -1 ? wf.slice(at) : wf.slice(at, at + 1 + next)
    }
    const decideJob = jobBody('decide')
    assert.ok(wf.indexOf('\n  decide:\n') < wf.indexOf('\n  release:\n'), 'decide is not the first job')
    assert.match(decideJob, /node scripts\/computer-fingerprint\.mjs --decide/, 'decide does not ask the fingerprint')
    assert.match(decideJob, /skip: \$\{\{ steps\.decide\.outputs\.skip \}\}/, 'decide says nothing the other jobs can read')
    assert.match(decideJob, /PUBLISH_BOX: \$\{\{ inputs\.publish \}\}/, 'decide cannot tell that the Publish box was ticked')

    const release = jobBody('release')
    assert.match(release, /needs: decide\n/)
    assert.match(release, /if: \$\{\{ !cancelled\(\) && needs\.decide\.outputs\.skip != 'true' && \(startsWith/, 'the release is made when decide said skip, or not made when decide broke')
    for (const name of ['mac', 'windows', 'linux']) {
      const job = jobBody(name)
      assert.match(job, /needs: \[decide, release\]/, `the ${name} build does not wait for decide`)
      assert.match(job, /if: \$\{\{ always\(\) && needs\.decide\.outputs\.skip != 'true' && needs\.release\.result != 'failure'/, `the ${name} build ignores decide`)
      /*
       * A run stopped while decide is working leaves `release` skipped, not
       * cancelled, and `always()` would then start every build anyway: four
       * of them making the release at once, the 1.14.0 race. Only a cancel:
       * a decide that FAILED still lets them run, and publish, as before.
       */
      const cond = job.match(/\n {4}if: \$\{\{ (.*) \}\}\n/)?.[1] || ''
      assert.match(cond, /&& needs\.decide\.result != 'cancelled'/, `the ${name} build publishes into a release nobody made when the run is stopped during decide`)
      assert.ok(!/needs\.decide\.result == 'success'|needs\.decide\.result != 'failure'/.test(cond), `a decide that broke stops the ${name} build, when doubt should publish`)
    }
    /* `!= 'true'` everywhere: a decide job that failed says nothing, and nothing must read as skip. */
    assert.ok(!/outputs\.skip == /.test(wf), 'a job waits for decide to say skip=false, so a broken decide skips the release')
    assert.match(wf, /pull_request:\n {4}paths:[\s\S]*?'scripts\/computer-fingerprint\.mjs'/, 'a change to the decision itself is never built on a pull request')
  })

  test('a computer version already out is never published again, by hand or by tag', () => {
    /*
     * The Publish box and a desktop-v tag make the release for whatever
     * version desktop/package.json says. When that version already had one
     * (the merge it came in on made it), the run went green having put
     * nothing on any computer: electron-builder will not upload into a
     * release published more than two hours ago (electron-publish's
     * gitHubPublisher logs "skipped publishing" and returns), and the
     * complete job then found the old files and passed. Inside the two
     * hours it swapped a live release's files under a number no computer
     * that has it takes again. Run the step itself, on a stand-in GitHub,
     * for every way it can be met.
     */
    if (process.platform === 'win32') return
    const wf = read('.github/workflows/desktop.yml')
    const script = (() => {
      const raw = wf.slice(wf.indexOf('- name: The release exists before anything uploads to it'))
      const body = raw.slice(raw.indexOf('run: |\n') + 'run: |\n'.length)
      const lines = []
      for (const line of body.split('\n')) {
        if (line.trim() && !line.startsWith('          ')) break
        lines.push(line.slice(10))
      }
      return lines.join('\n')
    })()
    assert.match(script, /gh release create "\$tag"/, 'the release step no longer makes the release')

    const HOUR = 3600 * 1000
    const releaseWith = ({ event = 'push', ref = 'refs/heads/main', exists, publishedMsAgo = 0, record = false, deleteFails = false }) => {
      const root = mkdtempSync(join(tmpdir(), 'release-'))
      try {
        const bin = join(root, 'bin')
        mkdirSync(bin)
        mkdirSync(join(root, 'desktop'))
        writeFileSync(join(root, 'desktop', 'package.json'), '{"version":"1.87.31"}\n')
        const published = new Date(Date.now() - publishedMsAgo).toISOString().replace(/\.\d+Z$/, 'Z')
        const assets = ['Fractal-Remote-1.87.31-arm64-mac.zip', 'latest-mac.yml', ...(record ? ['computer-fingerprint.json'] : [])]
        const gh = [
          '#!/bin/sh',
          `echo "gh $*" >> "${join(root, 'asked')}"`,
          'case "$1 $2" in',
          `  "release view") ${exists ? '' : 'exit 1;'} case "$*" in *publishedAt*) echo "${published}";; *assets*) printf '%s\\n' ${assets.join(' ')};; esac; exit 0;;`,
          `  "release delete-asset") exit ${deleteFails ? 1 : 0};;`,
          '  "release create") exit 0;;',
          'esac',
          'exit 1'
        ].join('\n')
        writeFileSync(join(bin, 'gh'), `${gh}\n`)
        chmodSync(join(bin, 'gh'), 0o755)
        const summary = join(root, 'summary')
        const out = spawnSync('bash', ['-c', script], {
          cwd: root,
          env: {
            PATH: `${bin}:${join(process.execPath, '..')}:/usr/bin:/bin`,
            GITHUB_EVENT_NAME: event,
            GITHUB_REF: ref,
            GITHUB_REPOSITORY: 'justinnewbold/fractal-remote',
            GITHUB_SHA: 'abc123',
            GITHUB_STEP_SUMMARY: summary
          },
          encoding: 'utf8'
        })
        let asked = ''
        try {
          asked = readFileSync(join(root, 'asked'), 'utf8')
        } catch {
          asked = ''
        }
        return {
          code: out.status,
          out: `${out.stdout}${out.stderr}`,
          made: /gh release create v1\.87\.31/.test(asked),
          tookRecord: /gh release delete-asset v1\.87\.31 computer-fingerprint\.json --yes/.test(asked)
        }
      } finally {
        rmSync(root, { recursive: true, force: true })
      }
    }

    // A merge whose version has no release: made, as always.
    const merge = releaseWith({ exists: false })
    assert.equal(merge.code, 0, merge.out)
    assert.ok(merge.made, 'a merge with something new inside the computer app makes no release')
    // The Publish box, or a desktop-v tag, on a version with no release yet: made. This is the way to force one.
    for (const forced of [{ event: 'workflow_dispatch' }, { ref: 'refs/tags/desktop-v1.87.31' }]) {
      const fresh = releaseWith({ ...forced, exists: false })
      assert.equal(fresh.code, 0, fresh.out)
      assert.ok(fresh.made, `a forced run (${JSON.stringify(forced)}) on a new number makes no release`)
    }
    // The same, on a version already out: red, at once or hours later, and it says how to do it instead.
    for (const forced of [{ event: 'workflow_dispatch' }, { ref: 'refs/tags/desktop-v1.87.31' }]) {
      for (const publishedMsAgo of [10 * 60 * 1000, 5 * HOUR]) {
        const again = releaseWith({ ...forced, exists: true, publishedMsAgo, record: true })
        assert.notEqual(again.code, 0, `a forced run (${JSON.stringify(forced)}) on v1.87.31, already out, goes green and puts nothing new on any computer`)
        assert.ok(!again.made)
        assert.match(again.out, /::error::v1\.87\.31 is already a computer release[\s\S]*Merge a change first[\s\S]*tick Publish on main/, 'a forced run on a version already out does not say how to put one out')
        /* It writes nothing into the release, so the record on it is still true. */
        assert.ok(!again.tookRecord, 'a forced run that writes nothing takes the record off a whole release')
      }
    }
    // A merge's run meeting its own release within the two hours (a re-run): carries on, as before.
    const rerun = releaseWith({ exists: true, publishedMsAgo: 20 * 60 * 1000 })
    assert.equal(rerun.code, 0, rerun.out)
    assert.match(rerun.out, /v1\.87\.31 is already there; nothing to make\./)
    assert.ok(!rerun.tookRecord, 'a release with no record is asked to delete one')
    /*
     * And when that release already carries a record, it comes off before
     * anything is written into it again. electron-builder puts a file that
     * is already there up again by deleting it first (electron-publish's
     * overwriteArtifact), so a re-run failing between the two leaves the
     * release short of a file while the record says it is whole, and the
     * next phone-only merge would skip and leave the gap there.
     */
    const rerunRecorded = releaseWith({ exists: true, publishedMsAgo: 20 * 60 * 1000, record: true })
    assert.equal(rerunRecorded.code, 0, rerunRecorded.out)
    assert.ok(rerunRecorded.tookRecord, 'a re-run writes into a release whose record still says it is whole')
    assert.match(rerunRecorded.out, /took computer-fingerprint\.json off v1\.87\.31[\s\S]*v1\.87\.31 is already there; nothing to make\./)
    /* If it cannot come off, nothing is written: the step stops red, and the builds after it are skipped. */
    const stuck = releaseWith({ exists: true, publishedMsAgo: 20 * 60 * 1000, record: true, deleteFails: true })
    assert.notEqual(stuck.code, 0, 'a re-run carries on into a release whose record it could not take off')
    assert.ok(!/nothing to make/.test(stuck.out), stuck.out)
    // Any run meeting a release more than two hours old: red, because nothing it built would be uploaded.
    const stale = releaseWith({ exists: true, publishedMsAgo: 3 * HOUR, record: true })
    assert.notEqual(stale.code, 0, 'a run meeting a release more than two hours old goes green while every upload is skipped')
    assert.match(stale.out, /::error::v1\.87\.31 went out more than two hours ago/)
    assert.ok(!stale.tookRecord, 'a run that uploads nothing takes the record off a whole release')
  })

  test('a release that is not whole carries no computer fingerprint', () => {
    /*
     * The complete job puts the record on once every platform is there, and
     * takes it off again when the release is not whole any more. A re-run of
     * one build alone re-runs complete but not the release job, and that
     * build swaps its files one by one, each deleted before the new one goes
     * up. So a missing file, or a build of this run that failed or was
     * stopped (every name can still be there, a new zip under an old
     * latest-mac.yml that no longer matches it), takes the record off, and
     * the next merge makes a release instead of skipping. Run the step
     * itself, on a stand-in GitHub.
     */
    if (process.platform !== 'linux') return // GNU sed -i, as on the runner
    const wf = read('.github/workflows/desktop.yml')
    const job = wf.slice(wf.indexOf('\n  complete:'))
    const script = (() => {
      const raw = job.slice(job.indexOf('- name: Every platform is really on the release'))
      const body = raw.slice(raw.indexOf('run: |\n') + 'run: |\n'.length)
      const lines = []
      for (const line of body.split('\n')) {
        if (line.trim() && !line.startsWith('          ')) break
        lines.push(line.slice(10))
      }
      return lines.join('\n')
    })()
    assert.match(script, /exit 1/, 'the check no longer fails')

    const v = '1.87.31'
    const whole = [
      `Fractal-Remote-${v}.dmg`, `Fractal-Remote-${v}-arm64.dmg`,
      `Fractal-Remote-${v}-mac.zip`, `Fractal-Remote-${v}-arm64-mac.zip`,
      `Fractal-Remote-${v}-mac.zip.blockmap`, `Fractal-Remote-${v}-arm64-mac.zip.blockmap`, 'latest-mac.yml',
      `Fractal-Remote-Setup-${v}.exe`, `Fractal-Remote-Setup-${v}.exe.blockmap`, 'latest.yml',
      `Fractal-Remote-${v}.AppImage`, `fractal-remote-desktop_${v}_amd64.deb`, 'latest-linux.yml',
      `Fractal-Remote-${v}-arm64.AppImage`, `fractal-remote-desktop_${v}_arm64.deb`, 'latest-linux-arm64.yml'
    ]
    const checkWith = ({ assets, built = 'success success success', deleteFails = false }) => {
      const root = mkdtempSync(join(tmpdir(), 'complete-'))
      try {
        const bin = join(root, 'bin')
        mkdirSync(bin)
        mkdirSync(join(root, 'desktop'))
        writeFileSync(join(root, 'desktop', 'package.json'), `{"version":"${v}"}\n`)
        writeFileSync(join(root, 'assets'), `${assets.join('\n')}\n`)
        const gh = [
          '#!/bin/sh',
          `echo "gh $*" >> "${join(root, 'asked')}"`,
          'case "$1 $2" in',
          `  "release view") cat "${join(root, 'assets')}"; exit 0;;`,
          `  "release delete-asset") exit ${deleteFails ? 1 : 0};;`,
          'esac',
          'exit 1'
        ].join('\n')
        writeFileSync(join(bin, 'gh'), `${gh}\n`)
        chmodSync(join(bin, 'gh'), 0o755)
        const out = spawnSync('bash', ['-c', script], {
          cwd: root,
          env: {
            PATH: `${bin}:${join(process.execPath, '..')}:/usr/bin:/bin`,
            BUILT: built,
            GITHUB_REPOSITORY: 'justinnewbold/fractal-remote',
            GITHUB_STEP_SUMMARY: join(root, 'summary')
          },
          encoding: 'utf8'
        })
        let asked = ''
        try {
          asked = readFileSync(join(root, 'asked'), 'utf8')
        } catch {
          asked = ''
        }
        return { code: out.status, out: `${out.stdout}${out.stderr}`, tookRecord: new RegExp(`gh release delete-asset v${v.replace(/\./g, '\\.')} computer-fingerprint\\.json --yes`).test(asked) }
      } finally {
        rmSync(root, { recursive: true, force: true })
      }
    }
    const recorded = [...whole, 'computer-fingerprint.json']
    const short = recorded.filter((name) => name !== `Fractal-Remote-${v}-arm64-mac.zip`)

    // Whole, and every build green: passes, and the record stays for the record step to renew.
    const fine = checkWith({ assets: recorded })
    assert.equal(fine.code, 0, fine.out)
    assert.ok(!fine.tookRecord, 'a whole release built green loses its record')
    // A forced run the release job stopped built nothing and wrote nothing: the record is still true.
    const refused = checkWith({ assets: recorded, built: 'skipped skipped skipped' })
    assert.equal(refused.code, 0, refused.out)
    assert.ok(!refused.tookRecord, 'a run that wrote nothing takes the record off a whole release')
    // A file missing: red, the list of what is missing, and the record off.
    const gap = checkWith({ assets: short })
    assert.notEqual(gap.code, 0, 'a release missing the Apple Silicon zip passes the check')
    assert.match(gap.out, new RegExp(`missing:\\s*\\n\\s*Fractal-Remote-${v.replace(/\./g, '\\.')}-arm64-mac\\.zip`))
    assert.ok(gap.tookRecord, 'a release missing a file keeps a record saying it is whole, so the next phone-only merge skips and the gap stays')
    // The same with no record on it: nothing to take off, and nothing asked to.
    const gapBare = checkWith({ assets: short.filter((name) => name !== 'computer-fingerprint.json') })
    assert.notEqual(gapBare.code, 0)
    assert.ok(!gapBare.tookRecord, 'a release with no record is asked to delete one')
    // Every name there, but a build of this run failed or was stopped part of the way: the record comes off.
    for (const built of ['failure success success', 'success cancelled success', 'success success failure']) {
      const half = checkWith({ assets: recorded, built })
      assert.ok(half.tookRecord, `a build that ${built} may have swapped some files, and the record still says the release is whole`)
    }
    // And when it cannot come off, it says so, and still lists what is missing.
    const stuck = checkWith({ assets: short, deleteFails: true })
    assert.notEqual(stuck.code, 0)
    assert.match(stuck.out, /::error::computer-fingerprint\.json could not be taken off v1\.87\.31[\s\S]*missing:/, 'a record that could not be taken off goes unremarked')
    const stuckHalf = checkWith({ assets: recorded, built: 'failure success success', deleteFails: true })
    assert.notEqual(stuckHalf.code, 0, 'a record that could not be taken off a half-written release leaves the check green')
  })

  test('the Mac zips’ blockmaps go up under the name the updater asks for', async () => {
    /*
     * "Every Mac downloads the full 140 MB each time, because the file that
     * lets it fetch only the changes is uploaded under the wrong name."
     * electron-builder 25 hands the Mac zip's blockmap its RAW name, with the
     * space in "Fractal Remote", and GitHub turns the space into a dot. The
     * updater asks for the zip's own name plus .blockmap, and got 404 on
     * every Mac release.
     */
    const yml = read('desktop/electron-builder.yml')
    assert.match(yml, /^artifactBuildCompleted: blockmapNames\.js$/m, 'nothing renames the Mac blockmaps, so every Mac update is the full download')
    const files = yml.slice(yml.indexOf('\nfiles:'), yml.indexOf('\nasarUnpack:'))
    assert.ok(!/blockmapNames/.test(files), 'the build hook is packaged into the app')

    const { createRequire } = await import('node:module')
    const hook = createRequire(import.meta.url)('../desktop/blockmapNames.js').default
    assert.equal(typeof hook, 'function', 'electron-builder finds no hook in blockmapNames.js')
    const named = (file, safeArtifactName) => {
      const event = { file, safeArtifactName }
      hook(event)
      return event.safeArtifactName
    }
    const out = '/runner/desktop/release'
    assert.equal(named(`${out}/Fractal Remote-1.87.30-arm64-mac.zip.blockmap`, 'Fractal Remote-1.87.30-arm64-mac.zip.blockmap'), 'Fractal-Remote-1.87.30-arm64-mac.zip.blockmap')
    assert.equal(named(`${out}/Fractal Remote-1.87.30-mac.zip.blockmap`, null), 'Fractal-Remote-1.87.30-mac.zip.blockmap', 'a blockmap with no upload name goes up under its file name, space and all')
    /* Everything already right is left exactly as it was. */
    for (const [file, safe] of [
      [`${out}/Fractal Remote Setup 1.87.30.exe.blockmap`, 'Fractal-Remote-Setup-1.87.30.exe.blockmap'],
      [`${out}/Fractal-Remote-1.87.30-arm64.dmg.blockmap`, null],
      [`${out}/Fractal Remote-1.87.30-mac.zip`, 'Fractal-Remote-1.87.30-mac.zip'],
      [`${out}/Fractal Remote-1.87.30.AppImage`, 'Fractal-Remote-1.87.30.AppImage'],
      [`${out}/fractal-remote-desktop_1.87.30_amd64.deb`, null],
      [`${out}/Fractal Remote-1.87.30-mac.zip`, null]
    ]) {
      assert.equal(named(file, safe), safe, `${file.split('/').pop()} was renamed, and it was already right`)
    }
    assert.doesNotThrow(() => hook(undefined))
    assert.doesNotThrow(() => hook({}))

    /* And the releases already made, renamed by a script a person runs: dry by default. */
    const { renamesFor } = await import('../scripts/rename-blockmaps.mjs')
    const releases = [
      {
        tag_name: 'v1.87.4',
        assets: [
          { id: 1, name: 'Fractal.Remote-1.87.4-arm64-mac.zip.blockmap' },
          { id: 2, name: 'Fractal.Remote-1.87.4-mac.zip.blockmap' },
          { id: 3, name: 'Fractal-Remote-1.87.4.dmg.blockmap' },
          { id: 4, name: 'Fractal-Remote-Setup-1.87.4.exe.blockmap' },
          { id: 5, name: 'Fractal-Remote-1.87.4-mac.zip' }
        ]
      },
      { tag_name: 'v1.87.30', assets: [{ id: 6, name: 'Fractal-Remote-1.87.30-mac.zip.blockmap' }] },
      { tag_name: 'v1.87.29', assets: [{ id: 7, name: 'Fractal.Remote-1.87.29-mac.zip.blockmap' }, { id: 8, name: 'Fractal-Remote-1.87.29-mac.zip.blockmap' }] },
      { tag_name: 'apk-v1.87.4', assets: [{ id: 9, name: 'Fractal.Remote-1.87.4-mac.zip.blockmap' }] },
      { tag_name: 'v2', assets: [{ id: 10, name: 'Fractal.Remote-2-mac.zip.blockmap' }] }
    ]
    assert.deepEqual(renamesFor(releases), [
      { tag: 'v1.87.4', id: 1, from: 'Fractal.Remote-1.87.4-arm64-mac.zip.blockmap', to: 'Fractal-Remote-1.87.4-arm64-mac.zip.blockmap' },
      { tag: 'v1.87.4', id: 2, from: 'Fractal.Remote-1.87.4-mac.zip.blockmap', to: 'Fractal-Remote-1.87.4-mac.zip.blockmap' }
    ])
    const script = read('scripts/rename-blockmaps.mjs')
    assert.ok(script.indexOf('if (!apply)') !== -1 && script.indexOf('if (!apply)') < script.indexOf("method: 'PATCH'"), 'the rename script changes releases without being told to')
  })

  test('the oldest computer app the phones need is three numbers, and no newer than this app', async () => {
    /*
     * "The red line only shows when the phone really needs something the
     * computer doesn't have yet." COMPUTER_NEEDED is what it is measured
     * against. Above this app's own version it would tell every computer to
     * update to a version not made yet; anything but three numbers and
     * isOlder has no opinion, and the line would quietly never show.
     */
    const { COMPUTER_NEEDED, isOlder } = await import('../shared/versions.mjs')
    assert.match(COMPUTER_NEEDED, /^\d+\.\d+\.\d+$/, 'COMPUTER_NEEDED is not three plain numbers')
    const version = JSON.parse(read('package.json')).version
    assert.equal(isOlder(version, COMPUTER_NEEDED), false, `COMPUTER_NEEDED (${COMPUTER_NEEDED}) is above this app’s own version (${version})`)
    /* And the phone's copy says the same. */
    const phone = await import('../mobile/src/lib/versions.js')
    assert.equal(phone.COMPUTER_NEEDED, COMPUTER_NEEDED)
    /* CLAUDE.md says when it may be raised. */
    assert.match(read('CLAUDE.md'), /COMPUTER_NEEDED/, 'nothing tells the next change when to raise COMPUTER_NEEDED')
  })

  test('the downloads page reads enough releases to find the computer one', () => {
    /*
     * An Android release is made on every merge and a computer release only
     * when the computer's own part changes, so the newest computer release
     * can sit below thirty Android ones.
     */
    const page = read('public/downloads.html')
    assert.match(page, /\/releases\?per_page=100/, 'the downloads page reads too few releases to find the computer one')
  })

  test('the Android link is a bookmark rather than a thing to ask for', () => {
    /*
     * "Is there a link that I can just save to my bookmarks that will take me
     * and always show me what the latest link is, even if it doesn't download
     * directly, that way I don't have to keep asking for it."
     *
     * The APK's own address carries the version in it twice, so every build
     * makes a new address and any bookmark of one is stale the moment the next
     * build lands. This page's address never moves; what moves is what it
     * finds.
     *
     * THE FILTER IS THE WHOLE TRICK. The Mac app publishes into the same list
     * of releases, tagged `v` rather than `apk-v`, and both are cut from the
     * same commit — so GitHub's own /releases/latest can hand back the Mac one
     * and would send a phone a .dmg. And for the same reason the newest cannot
     * be "the one GitHub listed first": it sorts by when a release was
     * created, which the two share. The number in the tag decides.
     */
    const page = read('public/android.html')

    assert.match(page, /api\.github\.com\/repos\/' \+ REPO/, 'the page no longer asks GitHub what exists')
    assert.match(page, /justinnewbold\/fractal-remote/, 'the page names no repository')
    assert.match(page, /indexOf\('apk-v'\) === 0/, 'the page would offer a Mac release to a phone')
    /*
     * AND THE NEWEST IS THE MOST RECENTLY PUBLISHED, not the highest number.
     *
     * This sorted on the number in the tag, which was right for the problem it
     * was written for and wrong the moment the numbering was reset. The first
     * public release renumbers 7.397.0 down to 1.0.0, which puts every old
     * build above every new one — and this page would have gone on handing out
     * 7.397.0 for ever, to everybody, silently.
     *
     * The filter above already separates the Android builds from the Mac ones,
     * which is the job the number was doing. Within what is left, every APK is
     * published by a different run at a different minute, so the clock is
     * unambiguous and survives any renumbering.
     */
    assert.match(
      page,
      /\.sort\(\(a, b\) => when\(b\) - when\(a\)\)/,
      'the page picks the highest version number again, which freezes on the old builds the moment the numbering is reset'
    )
    assert.match(page, /Date\.parse\(r\.published_at/, 'the newest build is not decided by when it was published')
    assert.ok(
      !/const rank =/.test(page),
      'the version-number ranking is back; two ways to pick the newest is one way to pick the wrong one'
    )
    assert.match(page, /\/\\\.apk\$\/i/, 'the button no longer points at the APK itself')
    assert.match(page, /r\.draft/, 'a half-published build can be offered as the current one')

    /* Never a dead end. GitHub rate-limits by address, so an unlucky minute
       must still leave somewhere to go. */
    assert.match(page, /\.catch\(/, 'the page has nothing to say when GitHub does not answer')
    assert.match(page, /Open the releases page/, 'the failure case offers no way on')

    /*
     * And it is reachable without the extension, because a bookmark is typed
     * as often as it is tapped. The catch-all below sends everything that is
     * not a file on disk to the app, so this has to come first.
     */
    const vercel = JSON.parse(read('vercel.json'))
    const at = vercel.rewrites.findIndex((r) => r.source === '/android')
    const all = vercel.rewrites.findIndex((r) => r.source === '/(.*)')
    assert.ok(at !== -1, '/android goes to the app instead of the download page')
    assert.equal(vercel.rewrites[at].destination, '/android.html', '/android points somewhere else')
    assert.ok(at < all, '/android is behind the catch-all, so it never matches')

    /* Findable without the bookmark too, from the page a store sends people to. */
    assert.match(read('public/support.html'), /href="\/android"/, 'the support page does not say where the Android app comes from')
  })

  test('a store has somewhere to send people, and the app can be reviewed without hardware', () => {
    /*
     * Two things App Store Connect will not proceed without, and one that
     * decides whether the review succeeds.
     *
     * A support URL is required. And the reviewer will have no Fractal unit
     * and no computer running the device server — they open the app, see "no
     * computer", and reject it as non-functional. The demo is one tap away on
     * the first screen, but only if the review notes say so.
     */
    const support = read('public/support.html')
    assert.match(support, /justinnewbold@gmail\.com/, 'the support page offers no way to reach anybody')
    assert.match(support, /Feedback/, 'the support page never points at the in-app report')
    /* Either address serves the same page now that /privacy is routed, so the
       check is that the link is THERE rather than which spelling it uses. */
    assert.match(
      support,
      /href="\/privacy(\.html)?"/,
      'the support page does not link the privacy policy'
    )

    /* Linked both ways, so somebody landing on either finds the other. */
    assert.match(read('public/privacy.html'), /notices\.txt/, 'the privacy page does not link the licences')

    const store = read('docs/app-store.md')
    assert.match(store, /support\.html/, 'the store notes give no support URL')
    assert.match(store, /privacy\.html/, 'the store notes give no privacy URL')

    /*
     * THE REVIEW NOTE, checked against the actual buttons. If somebody renames
     * one, the instruction handed to Apple becomes wrong and this fails rather
     * than the submission.
     *
     * TWO THINGS CHANGED HERE, and the second is the one that mattered.
     *
     * The note no longer sends a reviewer to the sign-in screen at all. A
     * fresh install opens the WALKTHROUGH, and that is where the demo is three
     * taps in; the sign-in screen is only reached after it. The old note named
     * the sign-in screen's button while telling them to look on the first
     * screen, which is a real button on a screen they were not on.
     *
     * And this read the whole file, so a mention of a label ANYWHERE in it —
     * including prose explaining what the notes used to say — counted as the
     * notes naming it. That is a green light for a doc that no longer gives
     * the instruction. It reads the fenced block now, which is the text that
     * gets pasted.
     */
    const copy = read('shared/onboarding.mjs')
    const pastedAt = store.indexOf('## Review notes')
    const fence = store.indexOf('```', pastedAt)
    const pasted = store.slice(fence + 3, store.indexOf('```', fence + 3))
    for (const label of ['Get started', 'Got it', 'Start free demo']) {
      assert.ok(pasted.includes(label), `the review notes stopped telling Apple to tap "${label}"`)
      assert.ok(
        copy.includes(label),
        `the review notes tell Apple to tap "${label}", which the walkthrough no longer says`
      )
    }
    assert.match(store, /Review notes/, 'there are no review notes at all')
  })

  test('the store says what it needs first, and never calls the computer app free', async () => {
    /*
     * "I think we need to make it more clear that this app requires a computer
     * connected to the fractal to work. Maybe even in all caps. It's a lot of
     * reading to get to that point."
     *
     * The listing said it two-thirds of the way down, under HOW IT WORKS — and
     * above that, in the demo paragraph, "You need no hardware and no computer
     * to look around", which a skim reads as the opposite.
     *
     * And then: "Don't say free fractal remote app. That could confuse people
     * thinking the iOS/android app is free." So the computer app is the
     * desktop app, never the free one, anywhere in the store copy.
     *
     * And since 30 October 2026, with Bluetooth live in both stores: "It
     * doesn't require a computer anymore if people are using Bluetooth
     * instead. So we can drop that now." So the two parts that change any
     * time, the promotional text and the Play summary, open on the two ways,
     * the computer first; the Description and the subtitle still say the
     * computer until the next version, which is the only way Apple changes
     * them.
     */
    const { fenced, promoText, PROMO_LIMIT } = await import('../scripts/store-text.mjs')
    const store = read('docs/app-store.md')
    const promo = promoText(store)
    const description = fenced(store, '### Description')
    const short = fenced(store, '### Google Play: short description').trim()
    const subtitle = store.match(/\| \*\*Subtitle\*\* \| 30 \| `([^`]+)` \|/)?.[1]
    const length = (s) => [...s].length

    assert.match(promo, /^By computer or by Bluetooth\./, 'the top of the listing does not open on the two ways, the computer first')
    assert.ok(!/REQUIRES A COMPUTER/i.test(promo), 'the top of the listing still says a computer is required, and Bluetooth needs none')
    assert.match(description, /^REQUIRES A COMPUTER\./, 'the description no longer opens on the computer')
    /* Sentence case on Play alone: its help for this field says "Do not use
       capitalization for emphasis", and its metadata policy calls ALL CAPS
       outside a brand name a violation. */
    assert.match(short, /^By Bluetooth or through a computer\./, 'the Play summary does not open on the two ways, Bluetooth first (as Justin set it on Play, read 9 December 2026)')
    assert.ok(!/requires a computer/i.test(short), 'the Play summary still says a computer is required, and Bluetooth needs none')
    assert.ok(!/\b[A-Z]{4,}\b/.test(short), 'the Play summary shouts, which Google asks it not to')
    assert.match(subtitle ?? '', /computer/i, 'the subtitle no longer says it needs a computer')
    assert.match(description.split('\n\n')[0], /stay on and connected/, 'the description stopped saying the computer is needed while you play')

    assert.ok(length(promo) <= PROMO_LIMIT, `the promotional text is ${length(promo)} characters`)
    assert.ok(length(short) <= 80, `the Play summary is ${length(short)} characters; Play takes 80`)
    assert.ok(length(subtitle) <= 30, `the subtitle is ${length(subtitle)} characters; Apple takes 30`)
    assert.ok(length(description) <= 4000, `the description is ${length(description)} characters; both stores take 4000`)

    assert.ok(!/no computer to look around/.test(description), 'the demo line reads as "no computer needed" again')
    /* The listing names VP4 and Fractal Audio, so its trademark line has to:
       the shared one does, and a hand-typed one left both out. */
    const { AFFILIATION } = await import('../shared/affiliation.mjs')
    assert.ok(description.includes(AFFILIATION), 'the description no longer carries the shared disclaimer')
    for (const [where, text] of [['promotional text', promo], ['description', description], ['Play summary', short], ['subtitle', subtitle]]) {
      assert.ok(!/\bfree\b[^.\n]{0,40}\bapp\b|\bapp\b[^.\n]{0,20}\bis free\b/i.test(text), `the ${where} calls an app free`)
    }
  })

  test('Show the texts reads the App Store and writes nothing, and keeps logins out of the public log', async () => {
    /*
     * "Also, can you read what's there on your own?" (Justin, 9 November
     * 2026.) scripts/store-read.mjs prints the newest versions' texts and
     * review notes from store-text's own key. The Actions logs of a public
     * repository are public, so it never asks for the review account or the
     * contact, the notes go through redact, and it only ever GETs.
     */
    const { redact, field } = await import('../scripts/store-read.mjs')
    const code = read('scripts/store-read.mjs').replace(/\/\*[\s\S]*?\*\//g, ' ')
    assert.doesNotMatch(code, /method\s*:|['"](PATCH|POST|PUT|DELETE)['"]/, 'the reader can write to App Store Connect')
    assert.doesNotMatch(code, /demoAccount|contact(Email|Phone|FirstName|LastName)/, 'the reader prints the review account or the contact')
    const shown = redact('Demo login: someone@example.com\nPassword: hunter2\nTap Play, then Edit.')
    assert.ok(!shown.includes('hunter2'), 'a password in the notes reaches the public log')
    assert.ok(!shown.includes('someone@example.com'), 'an email in the notes reaches the public log')
    assert.ok(shown.includes('Tap Play, then Edit.'), 'redact takes out more than logins')
    /* However a login is written: in a sentence, with no colon, on the line under its label, or as name / secret. */
    for (const note of ['The password is Hunter2!', 'pw: Hunter2!', 'Log in: reviewer / Hunter2!', 'Username: reviewer', 'Sign in with the password Hunter2!']) {
      assert.ok(!/Hunter2|reviewer/.test(redact(note)), `"${note}" reaches the public log`)
    }
    assert.ok(!redact('Password:\nHunter2!\nTap Play.').includes('Hunter2'), 'a password on the line under its label reaches the public log')
    assert.ok(redact('Password:\nHunter2!\nTap Play.').endsWith('Tap Play.'), 'redact hides more than the label and the line under it')
    for (const plain of ['Delete account: Settings, the account card, Delete account, "Delete my account" (video 3).', 'The demo account in App Review Information has the full version.']) {
      assert.equal(redact(plain), plain, `an ordinary line is hidden: "${plain}"`)
    }
    /*
     * And every link. The notes end with the links to the private review
     * videos, which are never made public, and three runs printed them (9 and
     * 10 November 2026) because a link is not a login. However it is written,
     * and whoever's it is; the words round it stay.
     */
    const videos = '1. FM3 hardware: https://drive.google.com/file/d/1AbC_dEf-123/view?usp=sharing\n2. Presets: http://example.com/v/2.\n3. See www.example.org/watch?v=3 (private)'
    const hidden = redact(videos)
    assert.doesNotMatch(hidden, /drive\.google|example\.(com|org)|1AbC_dEf|usp=sharing|watch\?v/, 'a link in the review notes reaches the public log')
    assert.equal(hidden, '1. FM3 hardware: [a link]\n2. Presets: [a link]\n3. See [a link] (private)')
    /* And one typed with no https:// or www. in front, which the first cut let through. */
    for (const bare of ['Video: drive.google.com/file/d/1AbC/view', 'youtu.be/abc123 (private)', 'loom.com/share/abcd']) {
      assert.doesNotMatch(redact(bare), /google|youtu|loom|1AbC|abc123|abcd/, `a link with no https:// reaches the public log: "${bare}"`)
    }
    assert.equal(redact('Use version 1.89.3/2.0.1, see mobile/src/lib/bleVp4.js'), 'Use version 1.89.3/2.0.1, see mobile/src/lib/bleVp4.js')
    assert.match(code, /as App Store Connect holds them: \$\{Buffer\.byteLength\(notes\)\} bytes/, 'the notes’ real size is no longer printed beside what is shown of them')
    /* The review details are asked for the notes alone, so the review account and its password never reach the job at all. */
    const { REVIEW_FIELDS } = await import('../scripts/store-read.mjs')
    assert.equal(REVIEW_FIELDS, 'fields[appStoreReviewDetails]=notes')
    assert.match(code, /appStoreReviewDetail\?\$\{REVIEW_FIELDS\}/, 'the review details are fetched whole, demo password and contact included')
    assert.match(code, /if \(res\.status === 404 && missingIsNone\) return null/, 'a 404 anywhere is taken for "none yet"')
    assert.equal(field('Keywords', 'a,b'), '--- Keywords (3 characters) ---\na,b\n')
    const wf = read('.github/workflows/store-text.yml')
    assert.match(wf, /if: \$\{\{ inputs\.show && inputs\.release == '' \}\}[\s\S]{0,300}run: node scripts\/store-read\.mjs/, 'Show the texts does not run the reader')
    assert.match(wf, /if: \$\{\{ !inputs\.show && inputs\.release == '' \}\}[\s\S]{0,300}run: node scripts\/store-text\.mjs/, 'Show the texts can still write the promotional text')
    assert.match(wf, /if: \$\{\{ inputs\.release != '' && !inputs\.shots \}\}[\s\S]{0,400}run: node scripts\/store-release\.mjs "\$RELEASE" \$\{\{ inputs\.apply && '--apply' \|\| '' \}\}/, 'a new version’s texts are written without Write it')
  })

  test('the 2.0.0 Description he chose fits Apple’s box, keeps the independence sentence word for word, and names no VP4', async () => {
    /* "OK, put the new description into App Store connect" (Justin, 17 November 2026). */
    const { NOT_AFFILIATED } = await import('../shared/affiliation.mjs')
    const text = read('store/app-store/2.0.0-description.txt').trim()
    assert.ok([...text].length <= 4000, 'the Description is over Apple’s 4000')
    assert.ok(text.includes(NOT_AFFILIATED), 'the independence sentence is not there word for word')
    assert.doesNotMatch(text, /VP4|\bbeta\b|\bofficial|certified|approved|\bsoon\b|\btried\b/i)
    /* Three ways, Bluetooth first; the cable never on an FM3; TONE3000 only on the Axe-Fx III and named as somebody else's. */
    assert.ok(text.indexOf('• Bluetooth:') < text.indexOf('• USB cable:') && text.indexOf('• USB cable:') < text.indexOf('• Computer:'))
    assert.match(text, /• USB cable: plug an AM4, FM9 or Axe-Fx III straight into your iPhone or iPad\./)
    assert.match(text, /NAM AND TONE3000 ON THE AXE-FX III\n[^\n]*TONE3000 is a separate service with its own free account\./)
    assert.doesNotMatch(text, /NO COMPUTER\n/, 'a heading says no computer over what works on every connection')
    assert.match(read('scripts/store-release.mjs'), /if \(\[\.\.\.whole\]\.length > 4000\) throw/)
  })

  test('App Store screenshots are added after the ones there, in Apple’s sizes, and nothing is taken away or sent for review', async () => {
    const { shotsFor, DEVICES, MOST } = await import('../scripts/store-shots.mjs')
    const mine = shotsFor('2.0.0')
    for (const d of ['iphone', 'ipad']) assert.ok(mine.filter((s) => s.device === d).length <= MOST, `more ${d} pictures than Apple takes`)
    for (const s of mine) assert.ok(DEVICES[s.device].type === s.type && DEVICES[s.device].sizes.includes(s.size), `${s.name} is not in Apple's size for its row`)
    assert.ok(mine.some((s) => s.device === 'iphone') && mine.some((s) => s.device === 'ipad'), 'a row Apple requires has no pictures in the repo')
    assert.equal(MOST, 10)
    const code = read('scripts/store-shots.mjs')
    assert.doesNotMatch(code, /appStoreVersionSubmissions|reviewSubmissions/, 'the job can send a version for review')
    /* Pictures go only when he asks for a whole new set, and only the iPhone's row: one DELETE, behind its own flag, on that row's pictures. */
    assert.equal(code.split("method: 'DELETE'").length - 1, 1, 'there is more than one way to take a picture away')
    assert.match(code, /for \(const device of clear\) \{\n    const set = sets\.find\(\(s\) => s\.type === DEVICES\[device\]\.type\)[\s\S]{0,400}if \(apply && set\) \{\n      for \(const p of set\.shots\) \{\n        await asc\(`\/v1\/appScreenshots\/\$\{p\.id\}`, \{ method: 'DELETE' \}\)/, 'a picture can be taken away without the flag, without Write it, or from another row')
    assert.match(code, /const clear = \['iphone', 'ipad'\]\.filter\(\(d\) => process\.argv\.includes\(`--clear-\$\{d\}`\)\)/, 'a row with no flag of its own (the watch’s) can be emptied')
    assert.match(code, /if \(total > MOST\) throw/, 'a set can be filled past Apple’s ten')
    assert.match(read('.github/workflows/store-text.yml'), /if: \$\{\{ inputs\.release != '' && inputs\.shots \}\}[\s\S]{0,400}run: node scripts\/store-shots\.mjs "\$RELEASE" \$\{\{ inputs\.apply && '--apply' \|\| '' \}\} \$\{\{ inputs\.clear_iphone && '--clear-iphone' \|\| '' \}\} \$\{\{ inputs\.clear_ipad && '--clear-ipad' \|\| '' \}\}/)
  })

  test('a new App Store version’s texts: the review notes are changed in place, never printed, and nothing presses Add for Review', async () => {
    /*
     * "Are you sure you can't edit those lines for me? I believe you can"
     * (17 November 2026). scripts/store-release.mjs runs only with the real
     * key, so its text work is run here on a stand-in for his notes.
     */
    const { newNotes, swap } = await import('../scripts/store-release.mjs')
    const plan = JSON.parse(read('store/app-store/2.0.0.json'))
    const was = [
      'A remote.',
      'No hardware? Use the demo. Every screen but Bluetooth works in the demo, Edit included.',
      'New in 1.90.0:',
      '• Edit over Bluetooth. It does not save.',
      '• A trial.',
      'Developer pages.',
      'Tested on: iPhone 17 Pro Max, iOS [version]; Apple Watch [model], watchOS [version].',
      'Services: Supabase (accounts), Expo (updates). Bluetooth and USB use no server.',
      'Videos:',
      '1. FM3 hardware: https://example.com/private/1'
    ].join('\n\n').replace('New in 1.90.0:\n\n• Edit over Bluetooth. It does not save.\n\n• A trial.', 'New in 1.90.0:\n• Edit over Bluetooth. It does not save.\n• A trial.')
    const { text, report, bad } = newNotes(was, plan)
    assert.deepEqual(bad, [])
    assert.ok(text.includes('1. FM3 hardware: https://example.com/private/1'), 'his links were not kept')
    assert.ok(text.includes('Developer pages.'), 'a line the plan does not name was lost')
    assert.doesNotMatch(text, /New in 1\.90\.0|It does not save|A trial|\[version\]|\[model\]/, 'the old version’s lines are still in the notes')
    assert.match(text, /New in 2\.0\.0:\n• Turn the iPhone on its side/)
    assert.match(text, /Bluetooth and TONE3000 works in the demo/)
    assert.match(text, /Expo \(updates\), TONE3000 \(captures, only when opened\)\. Bluetooth and USB use no server\./)
    assert.doesNotMatch(report.join('\n'), /example\.com|private/, 'the report of what changed carries the notes’ own words')
    /* A second run changes nothing, and a line that is not there stops the notes being written. */
    assert.equal(newNotes(text, plan).text, text)
    assert.ok(newNotes(was.replace('Edit included.', 'Edit too.'), plan).bad.length > 0, 'a line that was not found is not reported')
    assert.equal(swap('a b a', ['a', 'c']).did, 'ambiguous')
    /*
     * A deletion (an empty new side) and a trim (a new side inside the old)
     * are done only when the old side is gone: every text holds '' (REVIEW
     * 2.7, 11 December 2026: a deletion was "already" and cut nothing).
     */
    const del = swap('One. Two cut me. Three.', [' Two cut me.', ''])
    assert.deepEqual(del, { text: 'One. Three.', did: 'changed' }, 'a deletion pair removes nothing')
    assert.deepEqual(swap(del.text, [' Two cut me.', '']), { text: 'One. Three.', did: 'already' }, 'a deletion run twice is not "already"')
    const trim = swap('Works on an Axe-Fx III only. Next.', ['Axe-Fx III only.', 'Axe-Fx III.'])
    assert.deepEqual(trim, { text: 'Works on an Axe-Fx III. Next.', did: 'changed' }, 'a trim pair changes nothing')
    assert.deepEqual(swap(trim.text, ['Axe-Fx III only.', 'Axe-Fx III.']), { text: trim.text, did: 'already' }, 'a trim run twice is not "already"')
    assert.equal(swap('Nothing here.', ['Axe-Fx III only.', 'Axe-Fx III.']).did, 'missing', 'a trim whose text is not there is called done')
    assert.deepEqual(swap('Old words.', ['Old words.', 'New words.']), { text: 'New words.', did: 'changed' })
    assert.equal(swap('New words.', ['Old words.', 'New words.']).did, 'already')
    assert.equal(swap('Other words.', ['Old words.', 'New words.']).did, 'missing')
    /* What goes to Apple: no VP4, inside the boxes. */
    for (const t of [plan.whatsNew, plan.notesNew, plan.testedOn, ...plan.notes.flat(), ...plan.description.flat()]) assert.doesNotMatch(t, /VP4|\bbeta\b|official/i)
    assert.ok([...plan.whatsNew].length <= 4000)
    const code = read('scripts/store-release.mjs')
    assert.doesNotMatch(code, /appStoreVersionSubmissions|reviewSubmissions/, 'the job can send a version for review')
    assert.doesNotMatch(code, /console\.\w+\((text|notes)\b|console\.\w+\([^\n]*\$\{(text|notes)\b/, 'the notes are printed')
    assert.doesNotMatch(code, /body\.slice/, 'Apple’s answer is printed raw, and could carry what was sent')
  })

  test('the promotional text goes to App Store Connect signed the way Apple checks it', async () => {
    /*
     * scripts/store-text.mjs only ever runs with the real key, on GitHub, so
     * the parts that can be wrong without it are proved here: a token Apple
     * would refuse (DER signature, an expiry past twenty minutes, the wrong
     * audience), and the choice of which versions get the text.
     */
    const { generateKeyPairSync, verify } = await import('node:crypto')
    const { token, targets } = await import('../scripts/store-text.mjs')
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    const p8 = privateKey.export({ type: 'pkcs8', format: 'pem' })

    const jwt = token({ keyId: 'KEY123', issuerId: 'issuer-1', p8, now: 1_000_000 })
    const [head, body, signature] = jwt.split('.')
    const decode = (part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'))
    assert.deepEqual(decode(head), { alg: 'ES256', kid: 'KEY123', typ: 'JWT' })
    const claims = decode(body)
    assert.equal(claims.aud, 'appstoreconnect-v1')
    assert.equal(claims.iss, 'issuer-1')
    assert.ok(claims.exp > claims.iat && claims.exp - claims.iat <= 20 * 60, 'Apple refuses a token that lives past twenty minutes')
    const raw = Buffer.from(signature, 'base64url')
    assert.equal(raw.length, 64, 'the signature is DER rather than the r||s a JWT carries')
    assert.ok(
      verify('sha256', Buffer.from(`${head}.${body}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, raw),
      'the token does not verify against its own key'
    )

    const v = (id, appStoreState, appVersionState) => ({ id, attributes: { appStoreState, appVersionState } })
    const chosen = targets([
      v('live', 'READY_FOR_SALE', 'READY_FOR_DISTRIBUTION'),
      v('next', 'PREPARE_FOR_SUBMISSION', 'PREPARE_FOR_SUBMISSION'),
      v('review', 'WAITING_FOR_REVIEW', 'WAITING_FOR_REVIEW'),
      v('old', 'REPLACED_WITH_NEW_VERSION', 'REPLACED_WITH_NEW_VERSION')
    ]).map((x) => x.id)
    assert.deepEqual(chosen, ['live', 'next'], 'the text goes on the wrong versions')
    const { coming } = await import('../scripts/store-text.mjs')
    assert.deepEqual(
      coming([
        v('live', 'READY_FOR_SALE', 'READY_FOR_DISTRIBUTION'),
        v('review', 'WAITING_FOR_REVIEW', 'WAITING_FOR_REVIEW'),
        v('held', 'PENDING_DEVELOPER_RELEASE', 'PENDING_DEVELOPER_RELEASE'),
        v('old', 'REPLACED_WITH_NEW_VERSION', 'REPLACED_WITH_NEW_VERSION')
      ]).map((x) => x.id),
      ['review', 'held'],
      'a version still to be released is not warned about, so its old paragraph comes back unannounced'
    )
  })

  test('an account made in the app can be deleted in the app, with everything under it', async () => {
    /*
     * Apple rejected 1.86.8 under Guideline 5.1.1(v): "The app supports
     * account creation but does not include an option to initiate account
     * deletion." Turning an account off is not enough, and neither is a
     * support email. So: a Delete account button on the phone's Account page,
     * named on the first page of Settings, and a server function that really
     * deletes the account.
     */
    const settings = read('mobile/src/screens/Settings.js')
    assert.match(settings, /label="Delete account"/, 'the phone has no Delete account button')
    /* In the words both ends' cards say (shared/settings-words.mjs ACCOUNT_LINE). */
    assert.match(settings, /\{offline \? \(asked \? KEPT_OFFLINE : 'Checking…'\) : ACCOUNT_LINE\}/, 'the first page of Settings no longer says where Delete account is')
    assert.match(read('shared/settings-words.mjs'), /export const ACCOUNT_LINE = 'Password, sign out, delete account'/, 'the first page of Settings no longer says where Delete account is')
    assert.match(read('src/App.jsx'), /\{signedInHere \? <span className="setup-account-options">\{ACCOUNT_LINE\}<\/span> : null\}/, 'the browser’s first page of Settings does not say where Delete account is')
    assert.match(settings, /await deleteAccount\(\)[\s\S]{0,200}onSignOut/, 'a deleted account is not signed out of')

    /*
     * And from the purchase page. Anybody can make an account on the phone
     * now, before paying, and one that has not been unlocked signs in to the
     * purchase page, imposed, with no way through to Settings — so an
     * account made in the app could not be deleted in it, which is the
     * rejection above all over again.
     */
    const paywall = read('mobile/src/screens/Paywall.js')
    assert.match(paywall, /label="Delete account"/, 'the purchase page an unpaid account lands on has no Delete account')
    assert.match(paywall, /await deleteAccount\(\)[\s\S]{0,200}onDeleted\?\.\(\)/, 'an account deleted from the purchase page is not signed out of')
    assert.match(paywall, /const canDelete = !asked && Boolean\(onDeleted\)/, 'the purchase page offers to delete an account to somebody in the demo')
    assert.match(paywall, /\}, \[canDelete\]\)/, 'the purchase page asks the account server who is signed in on every render')
    const phoneApp = read('mobile/App.js')
    assert.match(phoneApp, /<Paywall\s+onSignIn=\{toSignIn\}[\s\S]{0,3000}onDeleted=\{\s*purchase\.posing\s*\?\s*undefined\s*:\s*\(\) => \{\s*signOut\(\)/, 'the purchase page an unpaid account signs in to cannot delete it')
    /* And never while he only views it as a new customer (3 November 2026): it would delete his own account. */

    /* And the browser and Mac app, for anybody who signed up there. */
    const web = read('src/App.jsx')
    assert.match(web, /Delete account\s*<\/button>/, 'the browser has no Delete account')
    assert.match(web, /await deleteAccount\(\)[\s\S]{0,120}linkAction\('signout'\)/, 'a deleted account stays signed in on the browser')
    assert.match(read('src/lib/remote.js'), /functions\/v1\/delete-account/)

    const fn = read('supabase/functions/delete-account/index.ts')
    /* Who is deleted comes from the verified session, never the request. */
    assert.match(fn, /\/auth\/v1\/user/, 'the function no longer verifies who is asking')
    /*
     * The deletion itself moved on 2 November 2026 into
     * ../_shared/forget-account.ts, which Developer → Accounts' Delete shares,
     * so it is read there: handed the account delete-account verified, and
     * deleting that one.
     */
    assert.match(fn, /const who = token \? await accountFrom\(url, anon, token\) : null[\s\S]*?await forgetAccount\(url, service, who, 'delete-account'\)/, 'the function no longer deletes the account it verified')
    assert.match(read('supabase/functions/_shared/forget-account.ts'), /\/auth\/v1\/admin\/users\/\$\{who\.id\}/, 'the shared deletion no longer deletes the account it was handed')
    assert.ok(!/body\??\.(id|user|account|email)\b/.test(fn), 'the function reads whom to delete from the request body')
    assert.match(fn, /confirm !== 'delete'/, 'a call without the confirmation can delete an account')

    /* Everything saved under an account goes with it. A table that names a
       user without `on delete cascade` would outlive the deletion, which is
       the data Apple's rule is about. */
    const dir = new URL('../supabase/migrations/', import.meta.url)
    for (const f of readdirSync(dir)) {
      const sql = readFileSync(new URL(f, dir), 'utf8')
      for (const m of sql.matchAll(/references auth\.users\s*\(id\)([^,\n]*)/gi)) {
        assert.match(m[1], /on delete cascade/i, `${f}: a table references auth.users without on delete cascade`)
      }
    }
  })

  test('the app says whose it is not, everywhere somebody would look', async () => {
    /*
     * "Leave the name, but add a disclaimer that we are in no way affiliated
     * or endorsed by Fractal Audio Systems."
     *
     * Keeping "Fractal" in the name of a paid app makes this the sentence that
     * matters, and the version of it that matters is whichever one somebody's
     * lawyer happens to read. So there is one string and four places show it,
     * rather than four hand-typed copies that drift — a disclaimer saying three
     * different things in three places reads as carelessness about exactly the
     * point it is making.
     *
     * It is also inherited rather than invented: the preset codec is
     * Apache-2.0 and its NOTICE carries the same statement about its own
     * author, which section 4(d) requires we pass on.
     */
    const { AFFILIATION, NOT_AFFILIATED, TRADEMARKS } = await import('../shared/affiliation.mjs')

    /* The words themselves have to do the job. "Independent" alone is a
       positioning word; the disclaimer is the part about endorsement. And
       since 18 October 2026 they are Fractal Audio's own, word for word:
       "supported by" (the one they care about most), and "LLC", which is
       what they are. */
    assert.match(NOT_AFFILIATED, /independently developed and is not affiliated with, endorsed by, or supported by Fractal Audio Systems, LLC\./)
    assert.match(NOT_AFFILIATED, /Fractal Audio Systems/)
    assert.match(TRADEMARKS, /trademarks of Fractal Audio Systems, LLC/)
    assert.ok(AFFILIATION.includes(NOT_AFFILIATED) && AFFILIATION.includes(TRADEMARKS))

    /* Both apps show it, from the shared string rather than a copy. */
    for (const [where, file] of [
      ['the browser', 'src/App.jsx'],
      ['the phone', 'mobile/src/screens/Settings.js']
    ]) {
      const src = read(file)
      assert.match(src, /import \{ AFFILIATION\b[^}]*\} from '[./]+(?:shared\/affiliation\.mjs|lib\/affiliation)'/, `${where} does not import the shared disclaimer`)
      assert.match(src, /\{AFFILIATION\}/, `${where} imports the disclaimer and never shows it`)
    }

    /* The generated notices take it from the same place. */
    assert.match(read('scripts/notices.mjs'), /NOT_AFFILIATED, TRADEMARKS/, 'the notices generator keeps its own copy')
    assert.ok(read('NOTICES.md').includes(NOT_AFFILIATED), 'the notices file does not carry the disclaimer')

    /*
     * And the privacy page, which is static HTML and cannot import — so it
     * carries the words and this holds the two to each other. Compared with
     * the typographic quotes normalised, because the page writes them as
     * entities and the module writes them as characters.
     */
    const plain = (s) =>
      s
        .replace(/&ldquo;|&rdquo;/g, '“')
        .replace(/[“”]/g, '"')
        .replace(/\s+/g, ' ')
        .trim()
    const page = plain(read('public/privacy.html'))
    assert.ok(page.includes(plain(NOT_AFFILIATED)), 'the privacy page no longer matches the shared disclaimer')
    assert.ok(page.includes(plain(TRADEMARKS)), 'the privacy page no longer matches the shared trademark line')
  })

  test('the privacy policy describes what the app actually does', () => {
    /*
     * A store will not take a paid app without a privacy policy at a URL, and
     * a policy that is wrong is worse than the missing one it replaced —
     * it is a published claim nobody checked.
     *
     * SO THIS IS TIED TO THE CODE RATHER THAN TO A MEMO. The set of tables the
     * apps write to is read out of the source here; if a new one appears, this
     * fails until somebody has decided what the policy says about it. That is
     * the whole mechanism — it does not know what is private, it refuses to
     * let the question go unasked.
     *
     * It was written by reading that set rather than from memory, which is how
     * `rig_lookups` turned out to be a table the app had stopped writing to
     * when the tone builder came out: dead code whose test still passed.
     */
    const policy = read('public/privacy.html')

    const sources = [...walk(new URL('../src/', import.meta.url))]
      .concat([...walk(new URL('../mobile/src/', import.meta.url))])
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n')

    /* `.from('x')` and `.from(TABLE)` with a const above it: both are used. */
    const tables = new Set()
    for (const m of sources.matchAll(/\.from\('([a-z_]+)'\)/g)) tables.add(m[1])
    for (const m of sources.matchAll(/const TABLE = '([a-z_]+)'/g)) tables.add(m[1])

    assert.deepEqual(
      [...tables].sort(),
      /* gear_reports since 26 October 2026: the opt-in gear notes, under "Which gear works". */
      /* capture_reports since 13 December 2026: the opt-in capture notes, under the same heading. */
      /* problem_notes since 22 December 2026: what went wrong, under the same heading and the same Yes. */
      /* feature_use since 31 December 2026: which screens and buttons get used, the same (id="what-gets-used"). */
      ['capture_reports', 'feature_use', 'feedback', 'gear_reports', 'problem_notes', 'stage_lists'],
      'the apps write to a table the privacy policy has never been checked against'
    )
    assert.match(policy, /Which gear works, what goes wrong and what gets used — only if you say yes/, 'nothing is said about the gear notes')
    assert.match(policy, /<p id="what-gets-used">/, 'nothing is said about the counts of what gets used')

    /* And each of those is described, in the words a person would search for
       rather than the table's name. */
    assert.match(policy, /setlist/i, 'nothing is said about the setlists that sync')
    assert.match(policy, /[Bb]ug reports? and suggestions|Something is broken/, 'nothing is said about reports')
    assert.match(policy, /email address/i, 'nothing is said about the account')
    /* The unlock is sold, so the purchase record is said — and the camera the
       pairing scanner once used is not claimed. */
    assert.match(policy, /RevenueCat/, 'nothing is said about the purchase record')
    assert.ok(!/pairing code/.test(policy), 'the policy still describes the camera scanner that was removed')

    /*
     * THE LEAD, because it is the true and reassuring thing and it is what most
     * people do: on your own wifi, nothing leaves the room.
     */
    assert.match(policy, /sends nothing anywhere|nothing leaves the room/i, 'the policy buries the local-mode answer')

    /* No analytics, said plainly — and true, which is checked rather than
       claimed. A tracking SDK arriving later fails this. */
    assert.match(policy, /[Nn]o advertising, no analytics kit, and no tracking of any kind/, 'the policy does not say there is no tracking')
    for (const sdk of ['@sentry', 'mixpanel', 'amplitude', 'posthog', 'segment', 'react-ga']) {
      for (const manifest of ['package.json', 'mobile/package.json']) {
        assert.ok(
          !JSON.stringify(JSON.parse(read(manifest)).dependencies || {}).includes(sdk),
          `${manifest} installs ${sdk}, and the privacy policy claims there is no analytics`
        )
      }
    }

    /* The two things a regulator and a store both look for. */
    assert.match(policy, /justinnewbold@gmail\.com/, 'there is no way to ask for deletion')
    assert.match(policy, /children|under 13/i, 'nothing is said about children')

    /* And the debug log, which is the one thing here somebody might be
       surprised by — so the policy has to be straight about when it goes and
       that a suggestion never carries one. */
    assert.match(policy, /debug log/i, 'the log is not mentioned at all')
    assert.match(policy, /never/, 'the policy does not say a suggestion never carries the log')

    /*
     * Reachable from inside both apps. A policy at a URL nobody can find from
     * the thing it describes satisfies a form and nobody else.
     */
    assert.match(read('src/App.jsx'), /privacy\.html/, 'the browser never links its privacy policy')
    assert.match(read('mobile/src/screens/Settings.js'), /privacy\.html/, 'the phone never links its privacy policy')
    for (const [where, src] of [
      ['the browser', read('src/App.jsx')],
      ['the phone', read('mobile/src/screens/Settings.js')]
    ]) {
      assert.match(src, /notices\.txt/, `${where} never links the licences it ships under`)
    }
  })

  test('the privacy policy covers the testers’ list, Justin’s own pages, and Location', () => {
    /*
     * THREE THINGS THE POLICY LEFT OUT, found by reading the server rather
     * than the page, and each one tied to the code that does it so it cannot
     * quietly drift back out.
     *
     * The test above reads the tables the APPS write. These three are written
     * or read by the server on Justin's behalf, so that test never saw them:
     *
     *   - the testers' waiting list, an address kept before its owner has an
     *     account (migrations/20260924_waiting_grants.sql)
     *   - the "You have full access" email grant-access sends through Resend
     *   - what the Developer pages read back about every account: when it
     *     last signed in, its devices, and what RevenueCat last saw — which
     *     is what How many people counts. A page that said "Nobody is
     *     counting your sessions" beside a page that counts people was a
     *     published claim nobody had checked.
     */
    const policy = read('public/privacy.html')
    const words = policy.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

    assert.match(read('supabase/migrations/20260924_waiting_grants.sql'), /create table if not exists public\.waiting_grants/)
    assert.match(words, /waiting list/, 'the policy never mentions the testers’ waiting list')
    assert.match(words, /the address and the date it was added, nothing else/, 'the policy does not say what the waiting list holds')

    /* The email, by the subject it is actually sent with. */
    const grant = read('supabase/functions/grant-access/index.ts')
    const subject = grant.match(/subject: '([^']+)'/)?.[1]
    assert.ok(subject, 'grant-access no longer sends a subject this can find')
    assert.ok(words.includes(subject), `the policy does not name the "${subject}" email`)
    assert.match(words, /Emails this app sends \([^)]*full access[^)]*\) go through Resend/, 'the list of emails Resend sends leaves the tester’s one out')

    /* What RevenueCat is read for, field by field, and where the policy says so. */
    for (const [field, said] of [
      ['last_seen_at', /when the app last asked/],
      ['last_seen_app_version', /which version of the app/],
      ['last_seen_platform_version', /of the phone's system/],
      ['last_seen_country', /which country/]
    ]) {
      assert.match(grant, new RegExp(field), `grant-access no longer reads ${field}; the policy should stop saying it`)
      assert.match(words, said, `grant-access reads RevenueCat's ${field} and the policy does not say so`)
    }
    assert.match(read('shared/admin.mjs'), /export function usageSections/)
    assert.match(words, /How many people/, 'the head count on the Developer pages is not described')
    assert.match(words, /naming nobody|names nobody/, 'the policy does not say the head count names nobody')
    assert.ok(!/Nobody\s+is\s+counting/i.test(words), 'the policy says nobody counts while How many people does')

    /*
     * RECORDED AND SENT ARE TWO DIFFERENT CLAIMS. The debug log is a record
     * of what the app did, with a line for every button pressed (logTap in
     * mobile/src/lib/debugLog.js), and the last lines of each run are kept on
     * the phone (mobile/src/lib/logKeep.js). So the policy can say nobody is
     * TOLD what you press, but not that nothing RECORDS it: the same page
     * describes that record a few paragraphs up, and a reader who gets that
     * far finds the page saying both.
     */
    assert.match(read('mobile/src/lib/debugLog.js'), /logDebug\('tap', what, detail\)/, 'the debug log no longer writes a line for each press; the policy can say less')
    if (words.includes('buttons pressed')) {
      assert.ok(!/Nothing records[^.]*(what you press|which screens)/.test(words), 'the policy says nothing records what you press, and describes the debug log that does')
    }
    assert.match(words, /the debug log described above stays on your phone or computer unless you send it with a report/, 'the policy does not say where the record of what you press stays')

    /*
     * THE EXCEPTIONS THE OPENING NAMES. "Each one is something you choose to
     * turn on" has two exceptions, and both happen every time the app opens
     * without anybody turning them on: the unlock check, and the update
     * checks (the phone's through Expo, mobile/app.json's updates.url; the
     * desktop's through GitHub, desktop/main.js). An opening that names one
     * while the page goes on to describe both is untrue in its first lines.
     */
    assert.match(read('mobile/app.json'), /"url": "https:\/\/u\.expo\.dev\//, 'the phone no longer checks Expo for updates; the policy should stop saying it does')
    assert.match(read('desktop/main.js'), /const LATEST_API_URL = 'https:\/\/api\.github\.com\//, 'the desktop app no longer checks GitHub for updates; the policy should stop saying it does')
    assert.match(words, /The desktop apps check for their own updates from GitHub, and the phone app checks for updates from Expo/, 'the policy does not describe the update checks')
    assert.ok(!/except one:/.test(words), 'the opening names one thing that is not turned on, and the page describes two')
    assert.match(words, /something you choose to turn on, except three: the phone app asking whether it is unlocked[^.]*a browser or the computer app asking the price of the full version as the demo or Settings opens[^.]*and the apps checking for updates/, 'the opening does not name all three things that happen without being turned on (the price, since the demo shows it: review of 3 November 2026)')
    /* And the lead's "one thing" is one besides the computer app's update check, which it names. */
    assert.match(words, /Besides the computer app checking GitHub for its own updates, the one thing they ask the internet for is the price of the full version/)

    /*
     * And the one thing the phone fetches from this website: the gear pages'
     * photographs, the one open and its neighbours either side (GearCard,
     * from HOSTED_ORIGIN). Nothing about the person goes with them, but the
     * opening says everything that uses the internet is described here.
     */
    assert.match(read('mobile/src/components/GearCard.js'), /photoFor\(entry\.name, `\$\{HOSTED_ORIGIN\}\/gear`\)/, 'the gear photographs no longer come from the website; the policy should stop saying they do')
    assert.match(words, /the photographs on the gear pages are fetched from this website as you look through them/, 'the policy does not say the phone fetches the gear photographs')

    /*
     * LOCATION. True on every phone in a store today, and kept true while the
     * Bluetooth code is in the build, even with Bluetooth shown to the
     * developer's account alone: on Android 11 and older, Android makes any
     * app that looks for a Bluetooth device hold the Location permission. The
     * Bluetooth module asks for it there, only from the Bluetooth page's
     * Connect, and never reads where the phone is. So the policy must not say
     * Location is "never asked for" while the app can ask anybody at all.
     */
    const pending = new URL('../docs/pending/bluetooth-beta.patch', import.meta.url)
    const manifest = new URL('../mobile/modules/fractal-ble-midi/android/src/main/AndroidManifest.xml', import.meta.url)
    const asks = [pending, manifest].some((f) => existsSync(f) && readFileSync(f, 'utf8').includes('ACCESS_FINE_LOCATION'))
    assert.match(words, /The app never reads where you are from the phone/, 'the policy stopped saying the app never reads where you are')
    /*
     * NOT "NEVER KEPT". This anchor used to be "Where you are is never read,
     * kept or sent anywhere", and the same page says RevenueCat notes which
     * country a phone asked from (last_seen_country, which grant-access reads
     * back, checked above). RevenueCat works that out from the internet
     * connection, not from the phone. So the page says the APP never reads
     * where you are, and says where the country comes from, beside it.
     */
    assert.ok(!/never read, kept or sent/.test(words), 'the policy says where you are is never kept, and RevenueCat keeps the country')
    assert.match(words, /The country RevenueCat notes[^.]*is worked out by RevenueCat from the internet connection, not from the phone's location/, 'No location leaves the country RevenueCat notes unexplained')
    if (asks) {
      assert.ok(!/Never asked for/.test(words), 'the policy says Location is never asked for, and Bluetooth asks on older Android')
      assert.match(words, /Android 11 and older/, 'the policy does not say which phones are asked for Location')
      assert.match(words, /when you tap Connect on the Bluetooth page/, 'the policy does not say when Location is asked for')
    }

    /*
     * AND WHO BLUETOOTH (BETA) IS FOR, which has changed twice, on purpose.
     * This page said it was "still being tested and is not open to customers
     * yet" while a list of accounts held it back. Then: "If Bluetooth is
     * ready, let's get it submitted" (Justin, 10 October 2026), and for one
     * day it said "part of the full version, for everyone who has unlocked
     * the app", which this pinned. Then: "Is there any way to just get the
     * Bluetooth on the developers mode for my own phone? I just feel like
     * it's not ready to have public." (11 October.) So it says the
     * developer's own account is the only one it is switched on for — tied
     * to the gate in the app, so the policy cannot outlive it. Over it, the
     * commands still reach the unit through no relay at all.
     *
     * AND THE ONE GAP, SAID AS IT IS. For a day this said the app "does not
     * show it to anyone else, and never asks anyone else" for anything. Not
     * quite true: the 1.87.1 builds run the copy built into them on their
     * first launch after an install or a store update (fallbackToCacheTimeout
     * 0), and that copy shows a Bluetooth card to an account with the
     * full version until the update has downloaded. Only a new build
     * closes that, so the page names the gap, and when anything is asked.
     * And now that the new build exists (1.87.11, 11 October 2026, made
     * with the hidden version inside it), the page says that version and
     * later do not show it at all.
     */
    assert.ok(!/for everyone who has unlocked the app|part of the full version, for/.test(words), 'the policy says Bluetooth is for everyone who has paid, and it is the developer’s alone')
    /*
     * And, written with the 1.89.0 texts (25 October 2026), in words true
     * before and after it is approved: in beta, open to everybody with the
     * full version from 1.89.0, and his alone before it.
     */
    assert.match(words, /Bluetooth lets the phone talk to your unit through a Bluetooth MIDI adapter, with no computer\. From version 1\.89\.0 it is in the app for everyone with the full version; earlier versions show it only on the developer's own account\./, 'the policy does not say who Bluetooth is open to, and from which version')
    /*
     * The Bluetooth report, and what its log's head says (docs/app-store.md,
     * 1.89.0 step 12). Since 29 October 2026 it opens the one report form,
     * where nothing goes until Send, in place of the one-tap answers.
     */
    assert.match(words, /Report a Bluetooth problem ?, on the Bluetooth page[^.]*opens the same form\. Nothing goes until you press Send/, 'the policy does not cover the Bluetooth report')
    assert.doesNotMatch(words, /when you tap one of its answers/, 'the policy still describes the one-tap Bluetooth answers')
    assert.match(words, /While the app is on Bluetooth, and on any report opened from Report a Bluetooth problem, those lines also say the unit picked/, 'the policy does not say what a Bluetooth report’s log head carries')
    assert.match(words, /The last fault the screen showed with the log only with the log only never/, 'the policy’s table does not say the last fault goes only with the log')
    assert.match(words, /There is one gap: the first time version 1\.87\.1 opens after it is installed or updated, before its first update has arrived, an account with the full version can still see a Bluetooth card under Settings → Phone &amp; computer\. It goes once the app has downloaded that update, usually from the next time it is opened\. Version 1\.87\.11 and later do not show it at all\. Nothing is asked for unless Connect is tapped on the Bluetooth page\./, 'the policy does not name the first-launch gap of the 1.87.1 builds, that 1.87.11 closes it, or when anything is asked for')
    assert.ok(!/does not show it to anyone else|never asks anyone else/.test(words), 'the policy says nobody else is ever shown Bluetooth or asked, and a fresh 1.87.1 install can show it on its first launch')
    assert.equal(JSON.parse(read('mobile/app.json')).expo.updates.fallbackToCacheTimeout, 0, 'the app now waits for its update before opening; the first-launch gap the policy names may be gone')
    assert.match(read('mobile/src/lib/bluetooth.js'), /export const useBluetoothAllowed = /, 'the app no longer keeps Bluetooth to one account; the policy should stop saying it does')
    assert.match(words, /Over Bluetooth they go from the phone to the adapter on your unit, through no relay and no internet at all/, 'the relay paragraph does not say Bluetooth goes through no relay')
  })

  test('the privacy policy says what the setup emails are, how many, what they keep, and for how long', () => {
    /*
     * "One friendly email a day after buying if no computer has signed in"
     * (15 October 2026). Four sentences on this page became untrue the day it
     * was written: the tester's email was "the only time", the Developer
     * pages recorded "nothing new", the list of emails left it out, and so
     * did how long things are kept. Each is tied here to what the migration
     * and the function do, so the page cannot drift from them.
     */
    const words = read('public/privacy.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    const sql = read('supabase/migrations/20261015_setup_reminders.sql')
    const fn = read('supabase/functions/setup-reminder/index.ts')

    /* The waits are 20261101_setup_timing.sql's since 1 November 2026: two days, then a week. */
    const timing = read('supabase/migrations/20261101_setup_timing.sql')
    assert.match(timing, /s\.unlocked_at <= now\(\) - interval '48 hours'/, 'the first email no longer waits two days; the policy should say when it goes')
    assert.match(timing, /s\.first_sent_at <= now\(\) - interval '7 days'/, 'the reminder no longer waits a week; the policy should say when it goes')
    /* Since 1 November 2026 the emails are about getting connected either way, and an account that has connected over Bluetooth gets none (20261101_bluetooth_seen.sql). */
    assert.match(words, /If your account has connected neither way two days after the full version arrives on it, one email goes to your address saying how to set up each, and one reminder at least a week later if it still has not\./, 'the policy does not say when the setup emails go')
    assert.match(words, /Never more than those two, none at all once a computer has signed in or the app has connected over Bluetooth, and none to an address that was never confirmed\./, 'the policy does not say two is the most, or who never gets one')
    assert.match(fn, /const DEFAULT_REPLY_TO = 'justinnewbold@gmail\.com'/)
    assert.match(words, /A reply goes to Justin\./, 'the policy does not say where a reply goes')
    /*
     * EVERY DATE THE MIGRATION KEEPS, said. Read off the tables themselves,
     * so a new column fails here until the page says it: unlock_seen's date
     * (and whether it is an estimate of that date), setup_reminders' two sent
     * dates, the refusal and which email it was, and the leave-out.
     */
    const columns = (t) => {
      const body = sql.slice(sql.indexOf(`create table if not exists public.${t} (`))
      return [...body.slice(0, body.indexOf(');')).matchAll(/^\s+(\w+) (?:uuid|timestamptz|boolean|text)/gm)].map((m) => m[1])
    }
    assert.deepEqual(columns('unlock_seen'), ['account_id', 'first_seen_at', 'estimated'], 'what is kept about when somebody got the full version changed; the policy should say it')
    assert.deepEqual(columns('setup_reminders'), ['account_id', 'first_sent_at', 'reminder_sent_at', 'failed_at', 'failed_kind', 'left_out_at'], 'what is kept about the setup emails changed; the policy should say it')
    assert.deepEqual(columns('computer_seen'), ['account_id', 'first_seen_at'], 'what is kept about computers changed; the policy should say it')
    assert.match(words, /a few dates are kept with your account: when it was first seen with the full version, when each of those two emails went or was refused, and when Justin left you out of them, if he did\./, 'the policy does not say what is kept for the setup emails')
    /* The computer date is kept for EVERY account (note_setup_facts reads every computer app's sign-in), so it is said under An account, not under "only if you buy it". */
    assert.ok(!/entitlements/.test(sql.slice(sql.indexOf('insert into public.computer_seen'), sql.indexOf('insert into public.unlock_seen'))), 'the computer date is now kept only for buyers; the policy says every account')
    const account = words.slice(words.indexOf('An account — only if you make one'), words.indexOf('Unlocking the full version — a purchase record only if you buy it'))
    assert.match(account, /When a computer app first signed in with it Kept for every account, bought or not, so that nobody who has already set up the computer is told how to/, 'the account section does not say the first computer date is kept for every account')
    assert.match(account, /Your email address To sign you in, to reset a password, and for the help setting up the computer described under Unlocking the full version/, 'the account section says the address is only for signing in')
    assert.match(words, /So is the first time a computer app signed in with it, which is kept for every account \(see An account ?\)\./, 'the setup emails’ paragraph leaves out the computer date')
    /* The Resend list, with no parenthesis inside it: the test above reads it that way. */
    assert.match(words, /Emails this app sends \([^)]*the email about setting up the computer and its one reminder[^)]*\) go through Resend/, 'the list of emails Resend sends leaves the setup emails out')
    /* The four sentences that were true until now. */
    assert.ok(!/that is the only time\./.test(words), 'the tester’s email is still “the only time”, and a tester with no computer gets the setup emails too')
    assert.match(words, /that is the only time, apart from the help setting up the computer described under Unlocking the full version ?\./)
    assert.ok(!/Nothing new is recorded for these pages/.test(words), 'the Developer pages still “record nothing new”, and the setup emails keep dates')
    assert.ok(!/three dates/.test(words), 'the policy still says three dates, and more are kept')
    assert.match(words, /apart from the dates kept for the help setting up the computer, under An account and Unlocking the full version ?, the marks on Sales described above, and each day's totals on How many people, which are numbers that name nobody\. Nothing else new is recorded for these pages/)
    assert.match(words, /Paid but no computer yet — each account with the full version that no computer app has signed in with: its email address and whether it is confirmed, how and when it got the full version \(which store, a test purchase, or given by hand\), and which of the emails about setting up the computer have gone to it or been refused\. He can leave an account out of those emails\./, 'the Developer pages do not list Paid but no computer yet, or leave out what it shows')
    /* What that list shows, read off the words that draw it. */
    const admin = read('shared/admin.mjs')
    for (const [shown, why] of [
      [/Email not confirmed, so the setup emails don’t go to them\./, 'whether the address is confirmed'],
      [/\(a test purchase, no money taken\)/, 'a test purchase'],
      [/Given the full version by hand/, 'given by hand'],
      [/Paid \$\{paidBy\(paid\.store\)\}/, 'which store'],
      [/was refused \$\{ago\(row\.failed_at, now\)\}/, 'a refusal']
    ]) {
      assert.match(admin, shown, `the list no longer shows ${why}; the policy should stop saying it does`)
    }
    const kept = words.slice(words.indexOf('How long it is kept'), words.indexOf('Deleting your data'))
    assert.match(kept, /The dates kept for the help setting up the computer, and when a computer app first signed in — until you delete the account\./, 'how long the setup emails’ dates are kept is not said')
    /* And what the two partners keep that the page says they are sent (5.1.1(i) asks for retention, not only collection). */
    assert.match(kept, /The purchase record, and the record of the app's checks , at RevenueCat — those under your account until you delete it, which deletes them there too\. Checks made while no account is signed in on a phone \(before signing in, after signing out, or after deleting the account\) are kept under that phone's made-up number, and a price asked in a browser or the computer app with no account signed in under that browser's made-up number/, 'how long RevenueCat keeps the purchase record and the launch checks is not said, or not for the checks under no account, or not for a browser’s price lookups')
    assert.match(kept, /The update check's install number, and a crash's error message , at Expo — only for as long as is reasonably needed to provide the updates/, 'how long Expo keeps the install number and a crash message is not said')
    /* Every count the builder sees is said, Expo's included, and named as what the label calls Analytics. */
    assert.match(words, /these counts are what the App Store's privacy label means by Analytics/, 'the policy does not say which of its counts the label calls Analytics')
    assert.match(words, /Expo's own dashboard shows him how many installs took each update, how many launches crashed, and how many different installs that was/, 'the policy leaves out what Expo counts from the update check')
    for (const t of ['computer_seen', 'unlock_seen', 'setup_reminders']) {
      assert.match(sql, new RegExp(`create table if not exists public\\.${t} \\(\\s*account_id uuid primary key references auth\\.users \\(id\\) on delete cascade`), `${t} is not deleted with the account, and the policy says it is`)
    }
    /* "Except three" still holds: the setup emails go to people who bought, under Unlocking the full version. */
    assert.match(words, /something you choose to turn on, except three:/)
    const unlocking = words.slice(words.indexOf('Unlocking the full version — a purchase record only if you buy it'), words.indexOf('Your setlists — only if you are signed in'))
    assert.ok(unlocking.includes('Help getting connected.'), 'the setup emails are not described under Unlocking the full version')
    /* And the date moved with the words. */
    const when = words.match(/last updated (\d{1,2} \w+ 2026)/)?.[1]
    assert.ok(when && Date.parse(`${when} UTC`) >= Date.parse('15 October 2026 UTC'), `the privacy page still says it was last updated ${when}`)
  })

  test('the privacy policy says what a sale marked handled keeps, and for how long', () => {
    /*
     * "I wanna [be able to] mark as completed or so that it doesn't appear
     * anymore after it's been handled." (15 October 2026.) A mark is a new
     * thing kept about a customer, on a page that said nothing new is
     * recorded for it. Every column of the table is said, read off the
     * migration, so a new one fails here until the page says it too.
     */
    const words = read('public/privacy.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    const sql = read('supabase/migrations/20261015_sales_handled.sql')
    const body = sql.slice(sql.indexOf('create table if not exists public.sales_handled ('))
    const columns = [...body.slice(0, body.indexOf(');')).matchAll(/^\s+(\w+) (?:uuid|text|bigint|integer|timestamptz)/gm)].map((m) => m[1])
    assert.deepEqual(columns, ['account_id', 'kind', 'paid_until', 'bought_count', 'near_count', 'handled_at'], 'what a handled mark keeps changed; the policy should say it')
    assert.match(
      words,
      /Sales — each purchase: when, through which store, for how much, and by which account; and anybody who has paid twice, or paid on an account whose email was never confirmed, so he can put it right\. Once he has, he can mark it handled\. Then the account, which of those two it was, when he marked it, the time of the newest purchase it was about, and how many purchases it counted \(with any card sale beside it\) are kept, so it is not shown again unless they pay again\./,
      'the Developer pages do not say what marking a sale handled keeps'
    )
    assert.match(words, /the marks on Sales described above, and each day's totals on How many people, which are numbers that name nobody\. Nothing else new is recorded for these pages/, 'the Developer pages still say nothing new is kept for them')
    const kept = words.slice(words.indexOf('How long it is kept'), words.indexOf('Deleting your data'))
    assert.match(kept, /A sale marked handled — the mark is kept until you delete the account\./, 'how long a handled mark is kept is not said')
    assert.match(body, /^create table if not exists public\.sales_handled \(\s*account_id uuid not null references auth\.users \(id\) on delete cascade,/, 'a handled mark outlives the account, and the policy says it does not')
  })

  test('the privacy policy names Expo and GitHub, says what the update check carries, and where an unpaid account is deleted', () => {
    /*
     * Apple's 5.1.1(i): the policy must "confirm that any third party with
     * whom an app shares user data ... will provide the same or equal
     * protection of user data as stated in the app's privacy policy". The
     * page named RevenueCat, Supabase and Resend in that sentence and left
     * out the update checks, calling them "ordinary download requests". But
     * every check the phone makes carries a number: expo-updates sends an
     * EAS-Client-ID header, a random UUID made the first time the app runs
     * and kept for that install. Never a name or an email address. The
     * desktop's GitHub check asks for the newest release and carries none.
     */
    const words = read('public/privacy.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    assert.match(words, /RevenueCat, Supabase, Resend, Expo \(the phone app's update checks\) and GitHub \(the desktop app's update checks\) each hold only what is described on this page, use it only to provide their part of the service, and protect it at least as this page describes\./, 'Expo and GitHub are not among those who protect what they hold')
    assert.match(words, /The phone's update check carries a random number for that install, made up the first time the app runs, so Expo can tell one install from another; never your name or email address\./, 'the policy does not say what the phone’s update check carries')
    assert.match(words, /The desktop's check carries no number at all\./)
    assert.ok(!/All of these are ordinary download requests/.test(words), 'the policy calls the update checks ordinary download requests, and the phone’s carries a number')
    /* Tied to the code: Expo's own updater, with no headers of the app's added, and a desktop check that sends only what it asks for. */
    assert.ok(JSON.parse(read('mobile/package.json')).dependencies['expo-updates'], 'the phone no longer uses expo-updates; the policy should stop describing its number')
    const updates = JSON.parse(read('mobile/app.json')).expo.updates
    assert.equal(updates.requestHeaders, undefined, 'the phone adds its own headers to the update check, and the policy says it carries only the install’s number')
    /*
     * Changed on purpose, 17 November 2026 (1.92.0): the desktop asks GitHub
     * two things now, through one function (askGitHub): the newest release,
     * and, before an update goes in by itself, the held version's own. Both
     * send the same, and carry no number.
     */
    assert.match(read('desktop/main.js'), /let askGitHub = async \(url\) => \{\s+const \{ net: web \} = require\('electron'\)\s+return web\.fetch\(url, \{ headers: \{ Accept: 'application\/vnd\.github\+json' \}, cache: 'no-store' \}\)\s+\}/, 'the desktop update check sends something new; the policy says it carries no number')
    assert.equal((read('desktop/main.js').match(/web\.fetch\(/g) || []).length, 1, 'the desktop asks GitHub some other way, which the policy does not describe')

    /*
     * DELETING AN ACCOUNT THAT HAS NOT PAID. Since 1.87.1 an account that
     * has not bought the full version signs in to the purchase page, with no
     * way through to Settings, and Delete account is at the bottom of that
     * page (Paywall.js). The policy only gave Settings → your account.
     * Google Play's User Data policy wants deletion explained in the app and
     * on the web, and a path somebody cannot reach is not one.
     */
    assert.match(read('mobile/src/screens/Paywall.js'), /label="Delete account"/, 'the purchase page has no Delete account, and the policy says it does')
    assert.match(words, /If you have not bought the full version, the app opens on the purchase page instead of Settings\. Delete account is at the bottom of that page, and does the same\./, 'the policy does not say where an account that has not paid is deleted')
    const deleting = words.slice(words.indexOf('Deleting your data'), words.indexOf('Children'))
    assert.ok(deleting.includes('the app opens on the purchase page'), 'the purchase page’s Delete account is not under Deleting your data')

    /*
     * GOOGLE PLAY'S DELETE-ACCOUNT LINK LANDS ON THE STEPS (8 November 2026).
     * Google's account-deletion rule wants the way to delete "prominent and
     * easy to find on the page", and the link opened the top of a long
     * privacy policy. So "Deleting your data" has a fixed id, Play's link
     * (docs/app-store.md) is the page with it, and what the trial keeps after
     * a deletion is said there too, not only under How long it is kept.
     */
    const page = read('public/privacy.html')
    assert.match(page, /<h2 id="delete">Deleting your data<\/h2>/, 'Deleting your data lost the id Google Play’s delete-account link opens it at')
    assert.equal(page.match(/id="delete"/g).length, 1, 'two parts of the privacy page answer to #delete')
    assert.match(read('docs/app-store.md').replace(/\s+/g, ' '), /the delete-account link is https:\/\/fractal\.newbold\.cloud\/privacy\.html#delete,/, 'the Play steps no longer give the delete-account link that opens at Deleting your data')
    assert.match(deleting, /Deleting your account also deletes its free trial record\. The trial's scrambled device code is kept on its own, naming nobody, so that a device that has had a trial does not get another on a new account/, 'Deleting your data does not say what the trial keeps after an account is deleted')
    assert.match(page, /<h3 id="free-trial">/, 'Deleting your data points at a free-trial part that is not there')
  })

  test('the Bluetooth guide is short, keeps the FM3 warning and every safety line, names the parts, and links only what was checked', async () => {
    /*
     * public/bluetooth-guide.html, the app's Setup guide (GUIDE_URL), at
     * https://fractal.newbold.cloud/bluetooth-guide.html, linked from
     * /bluetooth.
     *
     * SHORT ON PURPOSE since 9 November 2026: "This Bluetooth guide is
     * insanely complicated. Can we go through and figure out how to make it
     * about 10 times shorter?" (Justin). It was about 3,900 words before its
     * footer; this holds it under 650, so it does not grow back. Every other
     * way to hook a unit up, every fix and what Bluetooth can't do are one
     * tap away in the app, so the guide does not repeat them.
     *
     * What stays, however short: the FM3's warning and why, 5 volts only,
     * which plug goes in which jack, the Axe-Fx III's OUT and not THRU, the
     * unit started before the adapter, each unit's settings, connecting in
     * the app rather than the iPhone's Settings, the parts at the addresses
     * checked by hand, no other outside link, no beta, nothing about what
     * has been tried, and no unit said to work.
     *
     * Read with the HTML comment taken out, because the comment quotes
     * Justin: a search of the whole file finds the explanation rather than
     * the page.
     */
    const html = read('public/bluetooth-guide.html').replace(/<!--[\s\S]*?-->/g, '')
    const words = html
      .slice(html.indexOf('<main>'))
      .replace(/<[^>]+>/g, ' ')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .replace(/ ([.,;:)])/g, '$1')
    const body = words.slice(0, words.indexOf('Fractal Remote is independently developed'))

    assert.match(html, /<title>Bluetooth setup/, 'the guide has lost its title')
    assert.match(words, /last updated \d{1,2} [A-Z][a-z]+ 20\d\d/, 'the guide does not say when it was last checked')
    /* About 640 words since 7 December 2026 (every part the app links): the next line added has to make room, never by cutting a safety line. */
    assert.ok(body.split(' ').filter(Boolean).length < 650, `the guide has grown back to ${body.split(' ').filter(Boolean).length} words; it is kept short on purpose`)
    const { GUIDE_URL } = await import('../shared/bluetooth-gear.mjs')
    assert.equal(GUIDE_URL, 'https://fractal.newbold.cloud/bluetooth-guide.html', 'the app’s Full setup guide opens somewhere other than the guide')
    assert.ok(!/noindex/.test(html), 'the guide asks search engines not to list it, and Bluetooth is live in both stores')

    /* Nothing a person reads calls it a beta, says where it was tried, or says a unit works. */
    assert.ok(!/\bbeta\b/i.test(words), 'the guide calls Bluetooth a beta')
    assert.ok(!/\btried\b|\btested\b/i.test(words), `the guide says where it was tried: ${(words.match(/[^.]*\b(tried|tested)\b[^.]*\./i) || [''])[0]}`)
    assert.ok(!/\bworks? (on|with)\b[^.]{0,60}\b(AM4|FM3|FM9|Axe-Fx|VP4)\b/.test(words), 'the guide says Bluetooth works on a unit')
    assert.ok(!/will come back|comes back in a later/.test(words), 'the guide promises Bluetooth to customers')
    /* Nothing of editing, either way: until 10 November 2026 because no store but one had the version that opens it, and since then because the guide is short on purpose and what Bluetooth does is /bluetooth's and the app's (the live-day rule below). */
    assert.ok(!/From version 1\.90\.0|editing (works|opens)/i.test(words), 'the guide says what 1.90.0 does, which is /bluetooth’s to say')
    /* Every unit the page offers, named. */
    for (const unit of ['AM4', 'FM3', 'FM9', 'Axe-Fx III', 'VP4']) assert.ok(body.includes(unit), `the guide does not name the ${unit}`)
    assert.match(body, /no computer/, 'the guide does not say Bluetooth needs no computer')
    assert.match(body, /full version/, 'the guide does not say Bluetooth comes with the full version')

    /*
     * THE FM3: that an adapter may overheat, at the owner's own risk, what
     * overheated, even on USB power, what stays cool, and to unplug. A
     * warning since 15 November 2026 ("Instead of saying NEVER use a
     * different Bluetooth device, just have a warning that devices on the
     * FM3 may overheat and to use at their own risk", Justin): it said
     * "never use the C2MIDI Pro or a WIDI Master" until then.
     */
    const fm3 = html.slice(html.indexOf('id="fm3"'), html.indexOf('</div>', html.indexOf('id="fm3"')))
    assert.ok(fm3.length > 100, 'the FM3 warning has no box of its own')
    assert.match(body, /On an FM3, a Bluetooth adapter may overheat: use one at your own risk\./, 'the guide does not warn FM3 owners that an adapter may overheat, at their own risk')
    assert.match(body, /The C2MIDI Pro and a WIDI Master both got very hot on one, and FM3 owners report heat with other adapters that draw power from its MIDI OUT, even on USB power\./, 'the guide does not say what overheated on an FM3')
    assert.match(body, /The U2MIDI Pro runs on USB power only, and stays cool\./, 'the guide does not say what stays cool on an FM3')
    assert.ok(!/\bnever\b/i.test(fm3), 'the FM3 warning still rules an adapter out')
    assert.match(body, /If anything on an FM3 gets warm, unplug it at once\./, 'the guide does not tell FM3 owners to unplug anything that gets hot')
    assert.ok(!/B0GVXTX5D1|c2midi-pro|widi-master/.test(fm3), 'the FM3 warning gives somewhere to buy what overheated')
    assert.match(body, /FM3: the WIDI Uhost, a CME U2MIDI Pro/, 'the FM3’s parts are not the U2MIDI Pro')
    assert.ok(!/220-ohm|resistor|solder/i.test(words), 'the guide gives a home-made way round the FM3')

    /* THE PARTS, at the addresses checked by hand, and no other outside link. */
    const PARTS = [
      ['CME WIDI Uhost', 'https://www.amazon.com/dp/B09GS326QW?tag=justinnewbold-20', 'https://www.cme-pro.com/widi-uhost/'],
      ['CME C2MIDI Pro', 'https://www.amazon.com/dp/B0GVXTX5D1?tag=justinnewbold-20', 'https://www.cme-pro.com/c2midi-pro/'],
      ['Type-A MIDI to 3.5 mm adapters', 'https://www.amazon.com/dp/B0FN83P5P7?tag=justinnewbold-20', null],
      ['CME U2MIDI Pro', 'https://www.amazon.com/dp/B0BH8DHCLY?tag=justinnewbold-20', 'https://www.cme-pro.com/u2midi-pro-usb-to-midi-cable/'],
      ['USB-C to USB-A adapter', 'https://www.amazon.com/dp/B01COOQIKU?tag=justinnewbold-20', null],
      /* Since 7 December 2026 the other adapters the app's How to connect page links, so every Amazon link the app shows is on a page anybody can read for free (Amazon's Associates review: "all Amazon links must be accessible without paying"). */
      ['CME WIDI Master', 'https://www.amazon.com/dp/B08F8F57JX?tag=justinnewbold-20', null],
      ['two Type-A adapters', 'https://www.amazon.com/dp/B0FJRB9KGV?tag=justinnewbold-20', null],
      ['WIDI Jack, TRS-35 bundle', 'https://www.amazon.com/dp/B08ZZSYKQX?tag=justinnewbold-20', null],
      ['5-pin DIN bundle', 'https://www.amazon.com/dp/B08ZZSVM1J?tag=justinnewbold-20', null]
    ]
    /* EVERY Amazon link the app has (shared/bluetooth-gear PARTS) is on this free page too. */
    const { PARTS: GEAR } = await import('../shared/bluetooth-gear.mjs')
    for (const [key, p] of Object.entries(GEAR)) if (p.amazon) assert.ok(html.includes(`href="${p.amazon}"`), `the app links the ${key} on Amazon, and the free guide does not: that link can only be reached in the app`)
    for (const [name, amazon, maker] of PARTS) {
      assert.ok(words.includes(name), `the guide does not name the ${name}`)
      assert.ok(html.includes(`href="${amazon}"`), `the guide does not link the ${name} at ${amazon}`)
      if (maker) assert.ok(html.includes(`href="${maker}"`), `the guide does not link CME's own page for the ${name}`)
    }
    assert.match(body, /Type B won’t work/, 'the guide does not say the 3.5 mm adapters must be Type A')
    const CHECKED = new Set([...PARTS.flatMap(([, amazon, maker]) => [amazon, maker]).filter(Boolean), 'https://apps.apple.com/app/id6812916461'])
    const outside = [...html.matchAll(/href="(https?:[^"]*)"/g)].map((m) => m[1])
    assert.ok(outside.length >= 6, 'the guide links fewer outside pages than it should; this read is probably broken')
    for (const link of outside) assert.ok(CHECKED.has(link), `the guide links ${link}, which nobody checked`)

    /* THE HOOK-UP, where a guess goes wrong. */
    assert.match(body, /Turn the unit on and let it finish starting up\./, 'the unit is not started before the Uhost')
    assert.match(body, /black plug \[TO MIDI IN\] goes in the unit’s MIDI IN, the white plug \[TO MIDI OUT\] in its MIDI OUT \(on an Axe-Fx III, OUT, not THRU\)/, 'the guide does not say which plug goes where, or keep it out of the Axe-Fx III’s THRU')
    /* Since 3.0.23 a VP4 is driven as an AM4 and answers, so both plugs go in, as on an AM4. */
    assert.ok(!/black plug only/.test(body), 'the guide still keeps the white plug off a VP4, which answers since 3.0.23')
    assert.match(body, /Uhost’s left socket, USB Host\/Device; the charger in its right socket, USB Power\. 5 volts only\./, 'the guide does not say which Uhost socket takes what, at 5 volts')
    assert.match(body, /update the Uhost in CME’s free WIDI app, then close that app/, 'the guide does not say to update the Uhost first')
    assert.match(body, /steady green/, 'the guide does not say what the lights show when it is ready')

    /* EACH UNIT'S SETTINGS. */
    assert.match(body, /AM4, FM3 and FM9: Setup → MIDI\/Remote → MIDI Thru: Off\./, 'the guide does not say to turn MIDI Thru off')
    assert.match(body, /FM9 and Axe-Fx III: in Setup → MIDI\/Remote, also set Program Change on, the MIDI channel to 1 or Omni, PC Mapping off, MIDI PC Offset to 0, and Send Realtime Sysex on\./, 'the guide does not say what to set on an FM9 or Axe-Fx III')
    assert.match(body, /VP4: in SETUP > MIDI\/Remote, set MIDI Thru to Off\./, 'the guide does not say what to set on a VP4')
    assert.match(body, /FM9 firmware 7\.00 or later, Axe-Fx III firmware 25\.00 or later/, 'the guide does not give the firmware floors')
    assert.ok(!/A VP4 gets presets and scenes only/.test(body), 'the guide still says a VP4 gets presets and scenes only')

    /* CONNECTING, in the app's words, where the app has them. */
    /* The page, and the file its words about Apple's screen are in (lib/bluetooth APPLE_SCREEN_HINT_DONE). */
    const app = read('mobile/src/screens/Bluetooth.js') + read('mobile/src/lib/bluetooth.js')
    for (const said of ['wait until it says Connected, then tap Done', 'Report a Bluetooth problem']) {
      assert.ok(app.includes(said), `the Bluetooth page no longer says "${said}"; read the guide against it again`)
      assert.ok(words.includes(said), `the guide does not say "${said}" as the app does`)
    }
    assert.match(body, /Settings \(the gear at the top right\) → My rig → Bluetooth\./, 'the guide does not say where Bluetooth is in the app')
    assert.ok(read('mobile/src/screens/Settings.js').replace(/\s+/g, ' ').indexOf('<SetupRow title="Bluetooth"') > read('mobile/src/screens/Settings.js').replace(/\s+/g, ' ').indexOf('<Group title="My rig"'), 'the guide sends people to My rig for a row that is not there')
    assert.match(body, /Connect it in the app, not in the iPhone’s Settings → Bluetooth\./, 'the guide does not say an iPhone connects the adapter in the app')
    assert.match(body, /Nearby devices/, 'the guide does not say what Android 12 and later asks for')
    assert.match(body, /Location, switched on, on Android 11 and older/, 'the guide does not say Android 11 and older need Location on')
    assert.match(body, /Quit the computer app while you use Bluetooth\./, 'the guide does not say to quit the computer app')

    /* THE FIXES that matter most. */
    const { CLOSE_AND_REOPEN } = await import('../shared/bluetooth-gear.mjs')
    assert.match(CLOSE_AND_REOPEN, /Close the app completely \(swipe it away\) and open it again\./, 'the app’s close-and-reopen line changed; read the guide against it again')
    assert.match(body, /Close the app completely \(swipe it away\) and open it again\./, 'the guide does not say to close the app completely')
    assert.match(body, /Swap the two plugs/, 'the guide does not say to swap the plugs')
    assert.match(body, /The adapter takes one thing at a time/, 'the guide does not say the adapter takes one thing at a time')
    assert.match(body, /Unplug the Uhost’s power for a few seconds/, 'the guide does not say to power the Uhost off and on')
    assert.match(body, /More ways to hook up, and more fixes, are on the app’s Bluetooth page\./, 'the guide does not send people to the app for the rest')
    assert.ok(!/Testing tools|found: /i.test(words), 'the guide sends customers to the Testing tools, which are a test bench')
  })

  test('/bluetooth says Bluetooth is in the app, the computer first, and leads on to the guide, as the support page does', async () => {
    /*
     * From 11 October 2026 until the live day this held /bluetooth to a
     * short notice that Bluetooth was not in the app ("I just feel like it's
     * not ready to have public"), with nothing to buy and no way on to the
     * guide. 1.89.3 is live in both stores since 30 October 2026, so it is
     * the real page the live day promised (docs/app-store.md, Submission day,
     * step 18): which versions, the two ways with the computer first, what
     * it does, which units (and, since 31 October 2026, nothing of which were
     * tried, which is the Developer page's), the FM3's warning, and the
     * guide for what to buy. Short, because the parts are the guide's.
     */
    const { BLUETOOTH_WAYS, FM3_SHORT, TRIED_NOTES } = await import('../shared/bluetooth-gear.mjs')
    const notice = read('public/bluetooth.html')
    const page = notice.replace(/<!--[\s\S]*?-->/g, '')
    const said = page.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ')
    assert.match(notice, /<title>Bluetooth — Fractal Remote<\/title>/)
    assert.match(said, /Bluetooth is in the app, from version 1\.89\.0\./, '/bluetooth does not say which versions have Bluetooth')
    /* The two ways, Bluetooth first since 7 November 2026, in the app's own sentence. */
    assert.ok(said.includes(BLUETOOTH_WAYS), '/bluetooth does not say the two ways in the app’s own sentence')
    assert.ok(said.indexOf(BLUETOOTH_WAYS) < said.indexOf('What it does'), '/bluetooth says what Bluetooth does before it says the two ways')
    assert.ok(!/best (?:one|way)|more lag and fewer features/i.test(said), '/bluetooth still ranks the computer first')
    /*
     * EDITING, SINCE THE DAY 1.90.0 WAS LIVE IN BOTH STORES (10 November
     * 2026; docs/app-store.md, Live day for 1.90.0). Until then this held
     * the page to "No editing or saving over Bluetooth: for those, use the
     * desktop app", which was true of every copy before 1.90.0. Now Edit
     * opens over Bluetooth from 1.90.0 on the four units whose Edit is
     * built, never the VP4, and what still needs the computer is saving,
     * moving blocks and renaming.
     */
    const editLine = (said.match(/From version 1\.90\.0 of the app, Edit opens over Bluetooth[^.]*\./) || [''])[0]
    assert.equal(editLine, 'From version 1.90.0 of the app, Edit opens over Bluetooth on an AM4, FM3, FM9 or Axe-Fx III too: turn knobs, change models and switch blocks on and off.', '/bluetooth does not say Edit opens over Bluetooth from 1.90.0, or names other units than the four whose Edit is built')
    assert.ok(!/VP4/.test(editLine), '/bluetooth says a VP4 edits over Bluetooth')
    /* Since 25 November 2026, with 2.0.0 live in both stores: saved from the app, not on the unit. */
    assert.match(said, /Changes play right away\. From version 2\.0\.0 you can keep them too: save the preset from the app, fill an empty preset with Quick build, add, move or remove blocks, and rename presets and scenes, all over Bluetooth\./, '/bluetooth does not say what 2.0.0 brought over Bluetooth')
    assert.ok(!/No editing or saving over Bluetooth|with no editing or saving/.test(said), '/bluetooth still says there is no editing over Bluetooth, with 1.90.0 live in both stores')
    assert.ok(!/\bworks? (on|with)\b[^.]{0,60}\b(AM4|FM3|FM9|Axe-Fx|VP4)\b/.test(said), '/bluetooth says editing works on a unit')
    /* A VP4 is edited and saved as an AM4 is since 3.0.23 (VP4_SO_FAR). */
    assert.match(said, /A VP4 is edited and saved the same way as an AM4\./, '/bluetooth does not say a VP4 is edited and saved as an AM4 is')
    assert.ok(!/On a VP4 the app doesn’t edit or save/.test(said), '/bluetooth still says a VP4 is not edited or saved')
    assert.ok(!/No saving over Bluetooth/.test(said), '/bluetooth still says there is no saving over Bluetooth, with 2.0.0 live in both stores')
    { const live = JSON.parse(read('public/store-versions.json')); assert.ok(live.ios === '2.0.0' || !/^[01]\./.test(live.ios), 'the page says what 2.0.0 does and the App Store number is older'); assert.ok(!/^[01]\./.test(live.android), 'the page says what 2.0.0 does and Google Play’s number is older') }
    /* The USB cable, in a section of its own after Which units: the AM4's, with what Bluetooth does, Edit included, and never the FM3's own USB port. */
    assert.ok(page.indexOf('<h2>USB cable</h2>') > page.indexOf('<h2>Which units</h2>') && page.indexOf('<h2>USB cable</h2>') < page.indexOf('<h2>Setting it up</h2>'), '/bluetooth has no USB cable section after Which units')
    assert.match(said, /An AM4 can also plug straight into your (iPhone or iPad|phone or tablet) with a USB cable: no computer and no adapter, with the same features as Bluetooth, Edit included\. Plug it in, then Settings → My rig → Bluetooth\. The FM3 can’t plug in this way, because its USB port isn’t MIDI\./, '/bluetooth does not say the AM4’s USB cable, or says the FM3’s own USB port plugs in')
    /* "Phone or tablet" only once an Android phone has run a unit by cable from a Play build, which the record of what has been tried says (TRIED_NOTES, the Developer page's). */
    if (!/cable from an Android/i.test(TRIED_NOTES.am4)) assert.ok(!/into your phone or tablet/.test(said + ' ' + read('public/support.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')), 'a website page says the USB cable for an Android phone, and the record has no Android phone running a unit by cable')
    assert.ok(!/on a VP4, presets and scenes/.test(said), '/bluetooth still says a VP4 gets presets and scenes only')
    assert.match(said, /It is offered on the AM4, FM3, FM9, Axe-Fx III and VP4\./, '/bluetooth does not say which units it is offered on')
    assert.ok(!/\btried\b|\btested\b/i.test(said), '/bluetooth says where it was tried')
    assert.ok(said.replace(/\s+/g, ' ').includes(FM3_SHORT), '/bluetooth does not carry the FM3’s warning word for word')
    assert.ok(!/beta/i.test(said), '/bluetooth still calls Bluetooth a beta')
    assert.match(page, /href="\/bluetooth-guide\.html"/, '/bluetooth does not lead on to the setup guide')
    assert.match(page, /href="\/downloads"/, '/bluetooth does not link the desktop app')
    assert.match(said, /Report a Bluetooth problem/, '/bluetooth does not say how to report a problem')
    /* What to buy is the guide's: this page links no shop. */
    assert.ok(!/amazon\.|cme-pro\.com|lootools/i.test(page), '/bluetooth links a shop, and the parts are the guide’s')
    const outside = [...page.matchAll(/href="(https?:[^"]*)"/g)].map((m) => m[1])
    assert.deepEqual(outside, ['https://apps.apple.com/app/id6812916461'], '/bluetooth links somewhere outside this site other than the App Store page')
    assert.ok(notice.length < 8000, '/bluetooth has grown into a second guide')

    /* Typed without the extension, as What's New wrote it: still this page, not the web app. */
    const vercel = JSON.parse(read('vercel.json'))
    const at = vercel.rewrites.findIndex((r) => r.source === '/bluetooth')
    assert.ok(at !== -1, '/bluetooth is not routed, so it serves the web app instead of the page')
    assert.equal(vercel.rewrites[at].destination, '/bluetooth.html')
    assert.ok(at < vercel.rewrites.findIndex((r) => r.source === '/(.*)'), '/bluetooth sits after the catch-all, so it never reaches the page')

    /* The support page: the two ways, Bluetooth first since 7 November 2026, and /bluetooth for the rest. Help stays Justin's own channels. */
    const support = read('public/support.html').replace(/<!--[\s\S]*?-->/g, '')
    const supportWords = support.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    assert.ok(!/<h2>Bluetooth/.test(support), 'the support page has grown a Bluetooth section of its own')
    assert.ok(!/The phone doesn’t talk to the unit directly/.test(support), 'the support page still says the phone never talks to the unit itself')
    assert.ok(supportWords.includes(BLUETOOTH_WAYS), 'the support page does not say the two ways in the app’s own sentence')
    assert.ok(supportWords.indexOf('By Bluetooth, with no computer.') > -1 && supportWords.indexOf('By Bluetooth, with no computer.') < supportWords.indexOf('Through a computer.'), 'the support page puts the computer before Bluetooth')
    assert.ok(!/best (?:one|way)|more lag and fewer features/i.test(supportWords), 'the support page still ranks the computer first')
    assert.match(supportWords, /Bluetooth is in the iPhone, iPad and Android apps only: a web browser connects through a computer\./, 'the support page does not say a browser has no Bluetooth, or leaves the iPad out')
    assert.match(support, /href="\/bluetooth"/, 'the support page does not lead on to /bluetooth')
    assert.match(supportWords, /From version 1\.89\.0/, 'the support page does not say which versions have Bluetooth')
    /* And editing, from the same day as /bluetooth: from 1.90.0 on the four units, saved on the unit, the AM4's cable doing the same; never the VP4. */
    assert.match(supportWords, /lets the app control it directly, and from version 1\.90\.0 Edit opens over it on an AM4, FM3, FM9 or Axe-Fx III\. From version 2\.0\.0 you can save from the app over Bluetooth too\. An AM4 can also plug straight into your (iPhone or iPad|phone or tablet) with a USB cable, and does the same\./, 'the support page does not say Edit opens over Bluetooth from 1.90.0, or still says no editing')
    assert.ok(!/with no editing or saving/.test(supportWords), 'the support page still says there is no editing over Bluetooth')
    /* The Android page is about getting the app, and still says nothing about Bluetooth. */
    assert.ok(!/bluetooth/i.test(read('public/android.html')), 'the Android page mentions Bluetooth')
  })

  test('the 1.87.11 store notes disclose the Bluetooth code in one paragraph, and nothing a customer reads offers Bluetooth', async () => {
    /*
     * This held the 1.87.1 notes to describing Bluetooth "for everyone
     * who has unlocked the app", with where to find it, a video and the
     * setup guide, and What's New and the Description to announcing it.
     * Changed on purpose, on 11 October 2026: "Is there any way to just get
     * the Bluetooth on the developers mode for my own phone? I just feel like
     * it's not ready to have public." So it is switched on for his account
     * alone, and the code stays in the binary.
     *
     * Apple's 2.3.1(a): "Don't include any hidden, dormant, or undocumented
     * features in your app". So the notes still say the code is there, in
     * one paragraph: whom it is for, that the reviewer and customers do not
     * see it, and that nobody else is asked for Bluetooth. Everything a
     * customer reads — the Description, What's New, the promotional text,
     * the Play summary — says nothing about Bluetooth at all, because a
     * listing that offered it would be promising what they cannot open
     * (Apple's 2.3, Google Play's metadata policy).
     *
     * Moved on from 1.87.1 to 1.87.11 on 11 October 2026, when the 1.87.11
     * pair was built: build 26 (1.87.1) never went to Apple, and the 1.87.11
     * build carries the hidden version inside it, so its notes are the ones
     * to paste and the 1.87.1 texts are kept at the end for the record.
     */
    const store = read('docs/app-store.md')
    const at = store.indexOf('## 1.87.11, the version in the store now (approved 12 October 2026)')
    assert.ok(at > 0, 'the 1.87.11 section is missing')
    const section = store.slice(at)
    const notesAt = section.indexOf('### Notes for App Review, 1.87.11')
    const open = section.indexOf('```', notesAt)
    const pasted = section.slice(open + 3, section.indexOf('```', open + 3))
    assert.match(section.slice(notesAt, open), /\*\*These are the ones Apple approved with this build,\*\* and the ones the next\s+version's notes start from\./, 'the 1.87.11 notes do not say they are the ones Apple approved, and where the next ones start')

    /*
     * AND THEY FIT THE BOX. App Store Connect's reference: "The Notes field
     * can contain up to 4000 bytes." Bytes, so a dash or an arrow counts as
     * three. The first draft of these notes came to over 5000, and Apple's
     * page would have cut it off or refused it on the day of submitting.
     * Held under 3950, so the brackets in "Tested on" still fit once filled.
     *
     * AND WITH THE THREE VIDEOS IN IT. On 11 October 2026 the notes came to
     * 3897 characters and the three Google Drive links (the FM3, presets,
     * deleting an account) would not fit after them, which the measure above
     * could not see: it counted the brackets, not the links that replace
     * them. So each video bracket is filled here with something as long as
     * a Drive link (85 for "https://drive.google.com/file/d/<33>/view?usp=
     * drive_link"), each Tested on bracket with 30 characters (longer than
     * "Series 11 (46mm)" or "26.0.1"), and the total still has to come in
     * under 3950.
     */
    const drive = 'https://drive.google.com/file/d/' + 'x'.repeat(33) + '/view?usp=drive_link'
    const brackets = pasted.match(/\[[^\]\n]*\]/g) || []
    assert.equal(brackets.filter((b) => /video link/.test(b)).length, 3, 'the 1.87.11 notes do not hold a place for the three video links')
    const filled = brackets.reduce((t, b) => t.replace(b, /video link/.test(b) ? drive : 'x'.repeat(30)), pasted.trim())
    const bytes = Buffer.byteLength(filled, 'utf8')
    assert.ok(bytes <= 3950, `the 1.87.11 notes are ${bytes} bytes with the links and brackets filled; Apple's Notes box takes 4000`)
    assert.match(pasted, /\nVideos:\n1\. FM3 hardware: \[FM3 video link\]\n2\. Presets: \[presets video link\]\n3\. Deleting an account: \[account deletion video link\]\s*$/, 'the three videos are not listed at the end of the 1.87.11 notes')
    assert.match(pasted, /real FM3 on\s+screen, from the first pairing through the whole workflow, is video 1 below\./, 'the Hardware paragraph does not point at the FM3 video')
    assert.match(pasted, /Deleting an account \(Guideline 5\.1\.1\(v\), video 3 below\):/, 'the Delete account paragraph does not point at its video')
    /*
     * AND THE WAY TO DELETE A NEW ACCOUNT IS IN THE DELETION PARAGRAPH. The
     * notes ask the reviewer to try it on a new account, and a new account
     * that has not bought opens on the purchase page with no gear, so the
     * gear-to-Settings path alone sends them looking for a button that is
     * not there. That page's Delete account was said six paragraphs up, in
     * Accounts before buying; the 1.86.83 notes Apple approved had it here,
     * and 1.86.8 was refused under 5.1.1(v).
     */
    const deleting = pasted.slice(pasted.indexOf('Deleting an account (Guideline 5.1.1(v)'), pasted.indexOf('\n\n', pasted.indexOf('Deleting an account (Guideline 5.1.1(v)')))
    assert.match(deleting, /purchase page[\s\S]{0,80}Delete account is at the foot of that page\. Please try it on a new account, not the demo account\./, 'the deletion paragraph does not say where an unpaid new account is deleted')

    /* The disclosure, said once. */
    assert.match(
      pasted,
      /Bluetooth MIDI code, switched on only for the developer\. This build\s+contains Bluetooth MIDI code for a feature that lets the phone reach the\s+guitar unit through a Bluetooth MIDI adapter instead of a computer\. While it\s+is tested, it is switched on only for the developer's own account\.\s+Customers and the review account don't see it in this build, and the app\s+doesn't ask them for Bluetooth permission\./,
      'the 1.87.11 notes do not say the Bluetooth code is there, whom it is for, and that nobody else sees it or is asked'
    )
    assert.match(pasted, /If it is offered to customers,\s+that will be in a later version, sent for review with notes that describe\s+it\./, 'the 1.87.11 notes do not say Bluetooth reaches customers only in a reviewed version, or they promise it will')
    /*
     * THOSE WORDS ARE TRUE OF A NEW BUILD ONLY. Build 26, made on 10
     * October, runs its built-in copy on a fresh install's first launch
     * (fallbackToCacheTimeout 0), and that copy shows a BLUETOOTH (BETA)
     * card to an account with the full version — which Apple's demo account
     * is. So the notes are written for a build made from main after 11
     * October, and say so where Justin reads it first.
     *
     * This pinned "Submit a build made from main after 1.87.8"; changed on
     * purpose on 12 October 2026, when Apple approved that build. The line
     * now says it was sent and approved, and that build 26 never is.
     */
    assert.match(section, /\*\*Sent and approved: the 1\.87\.11 build, made from main 3e7ffbf on 11 October\s+2026 \(run 38162666072\), not the 10 October build 26, whose first launch still\s+shows Bluetooth\.\*\*/, 'the 1.87.11 section does not say the build made after 1.87.8 was the one sent, rather than build 26')
    assert.match(section, /Build 26 stays on TestFlight and is never sent for review\./, 'the 1.87.11 section does not say build 26 is never sent for review')
    assert.ok(section.indexOf('Sent and approved: the 1.87.11 build') < notesAt + 200 && section.indexOf('Sent and approved: the 1.87.11 build') < open, 'the line about which build was sent is not above the notes')
    assert.ok(!/anywhere in the app|nothing for the reviewer to\s+reach|reviewer never meets it/.test(section), 'the 1.87.11 section says the reviewer can never meet Bluetooth, and build 26’s first launch shows it')
    const disclosure = pasted.slice(pasted.indexOf('Bluetooth MIDI code, switched on only for the developer.'), pasted.indexOf('\n\n', pasted.indexOf('Bluetooth MIDI code, switched on only for the developer.')))
    assert.ok(!/Bluetooth/.test(pasted.replace(disclosure, '')), 'Bluetooth is mentioned outside the one paragraph that discloses it')
    /* And none of what told a reviewer where it was, now that there is nothing for them to reach. */
    for (const [gone, why] of [
      [/for everyone who has unlocked the app/, 'say Bluetooth is for everyone who has paid'],
      [/Settings,\s+then\s+Bluetooth|BLUETOOTH \(BETA\)/, 'send the reviewer to a Bluetooth row they cannot see'],
      [/VIDEO LINK/, 'promise a video of Bluetooth'],
      [/bluetooth\.html|bluetooth-guide/, 'give the setup guide'],
      [/Amazon|amazon\.com/, 'mention the Amazon buttons on the Bluetooth page'],
      [/diagnostic panel/, 'describe a panel on a page the reviewer cannot open']
    ]) assert.ok(!gone.test(pasted), `the 1.87.11 notes still ${why}`)
    assert.match(pasted, /Regions: the app works the same in every country\.\n/, 'the 1.87.11 notes do not say it works the same in every country')

    /* Held to the app: the row and the page wait for the developer-only check, so the disclosure is what the build does. */
    const settings = read('mobile/src/screens/Settings.js').replace(/\s+/g, ' ')
    assert.match(settings, /\{mayDriveBluetooth\(purchase, bluetoothAdmin\) && bluetoothAllowed && bluetoothSupported\(\) \? \( <SetupRow title="Bluetooth"/, 'the notes say Bluetooth is the developer’s only, and the Settings row is not behind that')
    /*
     * And lib/bluetooth's answer, by the store copy: his account on every
     * copy, a customer's only on a copy whose built-in version opens it
     * (lib/ble-rule.js). This pinned `allowed = accountId(id) ? isAdmin(id) :
     * null`; changed on purpose on 25 October 2026. What the notes promise
     * holds as long as a 1.87.11 copy stays closed to a customer, which is
     * what is asked here, of the rule itself, on both phones.
     */
    assert.match(read('mobile/src/lib/bluetooth.js'), /allowed = accountId\(id\) \? bluetoothOpen\(\{ platform: Platform\.OS, installed: builtInVersion\(\), admin: isAdmin\(id\) \}\) : null/, 'the notes say Bluetooth is the developer’s only, and lib/bluetooth decides it some other way')
    const { bluetoothOpen } = await import('../mobile/src/lib/ble-rule.js')
    for (const platform of ['ios', 'android']) {
      assert.equal(bluetoothOpen({ platform, installed: '1.87.11', admin: false }), false, `a customer on the ${platform} 1.87.11 copy is shown Bluetooth, and its approved notes say they are not`)
      assert.equal(bluetoothOpen({ platform, installed: '1.87.11', admin: true }), true, `the developer’s own account is shut out of Bluetooth on the ${platform} 1.87.11 copy`)
    }

    /* Around the block: the rule that it never reaches customers by an update, and no step left over for a Bluetooth review. */
    assert.match(section, /\*\*Never switched on for customers by an update\.\*\*/, 'the 1.87.11 section does not say Bluetooth is never opened to customers by an update')
    assert.match(section, /3\.3\.1\(C\)/, 'the 1.87.11 section does not name Apple’s licence on changing a reviewed app')
    assert.match(section, /activated remotely/, 'the 1.87.11 section does not name Google’s rule on features activated remotely')
    /* The rule's own words, in 2.5.19 since Apple's guidelines of 16 October 2026 (2.3.1(a) before). */
    assert.match(section, /2\.5\.19 says\s+since 16 October 2026, "Don't include any\s+hidden, dormant, or undocumented\s+features in your app"/, 'the 1.87.11 section does not say why the code is disclosed at all')
    assert.match(section, /"accessible for review"/, 'the 1.87.11 section hides the one place Apple could push back')
    assert.ok(!/- \*\*The video\.\*\*|\*\*The guide is live\.\*\*/.test(section), 'the 1.87.11 section still asks for a Bluetooth video or a live guide before pasting')
    assert.match(section, /\*\*Four things every time that block is pasted\*\*/, 'the 1.87.11 section no longer lists what to check each time the notes are pasted')
    assert.ok(!/BLUETOOTH_TESTERS|Only if Bluetooth goes in/.test(section), 'the 1.87.11 section still says to check a list of accounts, or that Bluetooth may not go in')
    /* The history stays true: what was decided on the 10th is still said, beside what changed on the 11th. */
    assert.match(section, /On 10\s+October 2026 it was to go in this version for every paying customer \("If\s+Bluetooth is ready, let's get it submitted/, 'the 1.87.11 section no longer says what was decided on 10 October')
    assert.match(section, /On 11 October Justin took it back:\s+"Is there any way to just get the Bluetooth on the developers mode for my own\s+phone\? I just feel like it's not ready to have public\."/, 'the 1.87.11 section does not say why Bluetooth went back to his account')

    /* What's New: no Bluetooth line, Play's five lines, and the iPhone's Appearance line after them. */
    const news = section.indexOf("### What's New in This Version, 1.87.11")
    const nOpen = section.indexOf('```', news)
    const whatsNew = section.slice(section.indexOf('\n', nOpen) + 1, section.indexOf('```', nOpen + 3))
    assert.ok(!/bluetooth|adapter/i.test(whatsNew), 'What’s New announces Bluetooth, and customers cannot open it')
    /* Google Play gets its own list now, of what changed since its own 1.87.1. */
    const { fenced: fencedBlock } = await import('../scripts/store-text.mjs')
    const play = fencedBlock(section, '### Google Play release notes, 1.87.11').trim()
    assert.ok(!/bluetooth|adapter/i.test(play), 'the Play release notes announce Bluetooth, and customers cannot open it')
    assert.ok([...play].length <= 500, `the Play release notes come to ${[...play].length}; Play takes 500`)
    assert.ok([...whatsNew].length <= 4000, 'What’s New is longer than Apple takes')

    /*
     * THE DESCRIPTION, and every other block a customer reads: no Bluetooth.
     * It said, for one day, that "in beta, a Bluetooth MIDI adapter" could
     * take the computer's place; both places say the computer again, in
     * words that are true for the app a customer has.
     */
    const { fenced } = await import('../scripts/store-text.mjs')
    const { AFFILIATION } = await import('../shared/affiliation.mjs')
    const current = fenced(store, '### Description')
    /*
     * EXCEPT THE PROMOTIONAL TEXT AND THE PLAY SUMMARY, since 30 October
     * 2026: 1.89.3 is live in both stores, so customers can open Bluetooth,
     * and both change any time, so they say the two ways (the test on what
     * the store says first holds their words). Only while the live store
     * versions are ones that open it.
     */
    const live = JSON.parse(read('public/store-versions.json'))
    const atLeast = (v, w) => { const a = v.split('.').map(Number), b = w.split('.').map(Number); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true }
    assert.ok(atLeast(live.ios, '1.89.0') && atLeast(live.android, '1.89.0'), 'the promotional text and the Play summary offer Bluetooth, and a live store version does not open it')
    const anyTime = [fenced(store, '### Promotional text').trim(), fenced(store, '### Google Play: short description').trim()]
    for (const [where, text] of [
      ['Description', current],
      ['live review notes', fenced(store, '## Review notes')]
    ]) assert.ok(!/bluetooth|adapter|cme\b|widi/i.test(text), `the ${where} mentions Bluetooth, and customers cannot open it`)
    assert.match(current, /Controlling your real unit needs the computer described at the top\.\n/, 'the demo paragraph does not say the computer is what controls a real unit')
    assert.match(current, /HOW IT WORKS\nA phone needs something between it and your Fractal unit: the desktop app\. It runs on your Mac, Windows PC or Linux computer, holds the USB cable, and your phone talks to it\. Get it at fractal\.newbold\.cloud\/downloads\.\n/, 'HOW IT WORKS does not say the desktop app is what sits between the phone and the unit')
    /* The VP4 in part, in the purchase page's words: test/vp4-safety.mjs holds the line to them. */
    assert.match(current, /^SUPPORTED UNITS\nFM3, FM9, Axe-Fx III and AM4, and the VP4 in part\.\nOn a VP4, the app turns effects on and off, /m, 'the supported units changed')
    assert.ok(current.includes(AFFILIATION), 'the Description no longer carries the shared disclaimer')
    assert.match(store, /\*\*This is the one written for 1\.87\.11, and the one the next version keeps\.\*\*\s+It says nothing about Bluetooth\./, 'the Description does not say it is the one for 1.87.11 and the next version, with no Bluetooth')
    assert.match(store, /\*\*On Google Play it can go on whenever\s+it suits:\*\* nothing in it waits for 1\.87\.11 any more\./)

    /* The draft that gave Bluetooth the opening line is withdrawn, with no copy left to paste. */
    const withdrawn = section.indexOf('### The Description with Bluetooth (beta): withdrawn')
    assert.ok(withdrawn > 0, 'the Bluetooth Description draft is not marked withdrawn')
    assert.ok(!/#### App Store copy|#### Google Play copy/.test(store), 'a copy of the Bluetooth Description draft is still in the file to be pasted')
    /*
     * And EVERY block in this file that gets pasted anywhere mentions
     * Bluetooth only to disclose it: the 1.87.11 notes for Apple and the App
     * access note for Google. A description, a What's New or a summary that
     * offers it fails here, whichever heading it sits under.
     *
     * EXCEPT THE 1.89.0 SECTION, the version that opens it to customers
     * (25 October 2026: "I have tried it from an android phone and it works
     * great"). Its blocks offer Bluetooth on purpose, are pasted only
     * on the day 1.89.0 is sent, and are held by their own test below. Every
     * other block keeps this rule as it was.
     */
    const opening = store.slice(store.indexOf('## 1.89.0: Bluetooth (beta) for customers'), store.indexOf('## Kept for the record: the 1.87.1 texts (not for pasting)'))
    assert.ok(opening.length > 1000 && store.indexOf('## 1.89.0: Bluetooth (beta) for customers') > at, 'the 1.89.0 section is missing, or sits above the 1.87.11 one')
    const blocks = store.replace(opening, '').split('```').filter((_, i) => i % 2 === 1)
    assert.ok(blocks.length >= 8, 'the blocks to paste could not be read')
    const offering = blocks.filter((b) => /bluetooth/i.test(b) && !/switched on only for the developer's own account/.test(b) && !anyTime.includes(b.trim()))
    assert.deepEqual(offering, [], 'a block to paste offers Bluetooth, and customers cannot open it')
    /* Apple's notes (1.87.11's, and the next version's), Google's App access note, and its short version for a box that will not take the long one. */
    assert.equal(blocks.filter((b) => /bluetooth/i.test(b) && !anyTime.includes(b.trim())).length, 4, 'Bluetooth is disclosed in some other block than Apple’s notes and Google’s App access (long and short)')
    const draftNote = section.slice(withdrawn, section.indexOf('### By hand in Play Console for 1.87.11'))
    assert.ok(!/```/.test(draftNote), 'the withdrawn draft still has a block to paste')
    /* The 1.87.1 texts are kept at the end for the record, quoted rather than fenced, so none of them is a block to paste. */
    const record = store.indexOf('## Kept for the record: the 1.87.1 texts (not for pasting)')
    assert.ok(record > at, 'the 1.87.1 texts are not kept for the record after the 1.87.11 ones')
    assert.ok(!/```/.test(store.slice(record)), 'a 1.87.1 text kept for the record is fenced, as though it were to be pasted')
    assert.match(store.slice(record), /build 26 went to TestFlight\s+only, and is not to be submitted/, 'the record does not say build 26 is not to be submitted')

    /*
     * BY HAND IN PLAY CONSOLE. What Google's own review found missing, none
     * of which a build can carry: the Data safety form leaves out the
     * purchase record, the account number, the made-up number for a phone
     * not signed in, and the buttons in a bug report's log; App access has
     * no record of the demo account; and the live listing is not this
     * file's.
     */
    const playAt = section.indexOf('### By hand in Play Console for 1.87.11')
    assert.ok(playAt > 0, 'the 1.87.11 section has no Play Console checklist')
    const playHand = section.slice(playAt)
    for (const [type, why] of [
      [/\*\*Financial info → Purchase history\.\*\* Required\./, 'Purchase history'],
      [/\*\*Personal info → User IDs\.\*\* Optional/, 'User IDs'],
      [/\*\*Device or other IDs\.\*\* Required\./, 'Device or other IDs'],
      [/\*\*App activity → App interactions\.\*\* Optional/, 'App interactions']
    ]) assert.match(playHand, type, `the Play checklist does not add ${why} to Data safety`)
    assert.match(playHand, /Keep \*\*No data shared with third parties\*\*/, 'the Play checklist does not say to keep "not shared"')
    assert.match(playHand, /\*\*2\. App access\*\*/, 'the Play checklist leaves out App access')
    const access = fenced(playHand, '**2. App access**')
    for (const label of ['Get started', 'Got it', 'Start free demo', 'Play with ']) {
      assert.ok(access.includes(label), `the Play reviewer is not told to tap "${label}"`)
      assert.ok(read('shared/onboarding.mjs').includes(label), `the Play reviewer is told to tap "${label}", which the walkthrough no longer says`)
    }
    assert.match(access, /This account has the full version\./)
    /* Google's reviewer is told the same as Apple's, in Android's words: the manifest declares Nearby devices and Location for the code that is there. */
    assert.ok(!/tap the gear at the top right for Settings, then Bluetooth|VIDEO LINK/.test(access), 'the Play reviewer is still sent to a Bluetooth row this account cannot see')
    /*
     * And the 1.87.1 note's line about the first launch is gone. It said the
     * copy built into the build could show the Bluetooth card on a fresh
     * install's first launch, which was true of 1.87.1, made on 10 October.
     * 1.87.11 carries the hidden version inside it, so a note that still
     * said it would describe an app Google's reviewer does not have.
     */
    assert.match(
      access,
      /^This build contains Bluetooth MIDI code for a feature \(reaching the guitar unit through a Bluetooth MIDI adapter instead of a computer\) that is switched on only for the developer's own account while it is tested\. No other account sees it, this one included\. That code is why the app declares Nearby devices, and Location on Android 11 and older, where Android needs it to find a Bluetooth device; it never reads where the phone is\. They are asked for only after Connect is tapped on the Bluetooth page, which this account cannot open\./m,
      'the Play reviewer is not told why Nearby devices and Location are declared, and when they are asked for'
    )
    assert.ok(!/first launch|BLUETOOTH \(BETA\)|card under Settings/.test(access), 'the Play note still describes the first-launch Bluetooth card of 1.87.1, which 1.87.11 does not have')
    assert.match(access, /Delete account: Settings \(the gear, top right\) → the account card at the top → Delete account → "Delete my account"\./, 'the Play reviewer is not told where Delete account is')
    assert.match(access, /Developer pages \(accounts, sales, messages, giving an account the full version\) that open only for the developer's own account; the server checks which account is asking\./, 'the Play note does not say the Developer pages are there, and whose they are')
    /* And the short version, for a box that will not take the long one, says the same in fewer words. */
    const short = fencedBlock(playHand, 'use this short version instead')
    for (const label of ['Get started', 'Got it', 'Start free demo', 'Play with ', 'Open Play']) {
      assert.ok(short.includes(label), `the short Play note does not name "${label}"`)
    }
    assert.match(short, /switched on only for the developer's own account while it is tested; this account never sees it\./)
    assert.ok(!/first launch|BLUETOOTH \(BETA\)/.test(short), 'the short Play note describes the 1.87.1 first-launch card')
    /*
     * THE RISK THAT LEAVES, NAMED. The manifest declares Nearby devices (and
     * Location up to Android 11) and the listing promotes nothing they
     * serve. Not changed for it: no listing text moves. If Google flags it,
     * the two ways out and what each costs.
     */
    assert.match(playHand, /\*\*A risk to know about: permissions the listing gives no reason for\.\*\*/, 'the Play checklist does not name the risk of declared permissions the listing gives no reason for')
    assert.match(playHand, /\*\*A build without the Android Bluetooth permissions\.\*\* That moves the\s+fingerprint, so it is a new build for both phones, one iOS and one Android\s+slot/, 'the Play checklist does not say what a build without the permissions costs')
    assert.match(playHand, /\*\*Listing Bluetooth, once customers have it\.\*\*/, 'the Play checklist does not give listing Bluetooth as the other way out')
    assert.match(playHand, /\*\*3\. The listing\*\* \(Grow users → Store presence → Store listings → the default\s+listing\), any time: nothing in it waits for 1\.87\.11 now\./)
    assert.ok(!/paste its \*\*Google Play\s+copy\*\* instead/.test(playHand), 'the Play checklist still offers the withdrawn Bluetooth draft')
    assert.match(playHand, /\*\*Short description:\*\* the one under \*Google Play: short description\*/, 'the Play checklist does not say to paste the lower-case short description')
    assert.match(playHand, /\*\*The trademark line\*\* in the second paragraph has to be the one in this\s+file, which names the VP4/, 'the Play checklist does not say the trademark line must name the VP4')
    assert.ok(AFFILIATION.includes('“VP4”'), 'the shared trademark line no longer names the VP4, and the Play checklist says it does')
  })

  test('the next version’s review notes describe what is new since 1.87.11, fit Apple’s box, and keep the 2.5.19 pair', () => {
    /*
     * Written on 24 October 2026, ahead of the next build pair,
     * because the paragraphs each change asked for came to about 5300 bytes
     * together, and Apple's Notes box takes 4000: cut on the day of
     * submitting, one of the descriptions 2.3.1(a) wants would have been
     * the one to go. Measured the way the 1.87.11 block is, with each video
     * bracket as long as a Drive link and each Tested on bracket 30 long.
     */
    const store = read('docs/app-store.md')
    /* Headed "1.88.3 (the next version)" since 25 October 2026, when 1.89.0's notes were written after it: two "next" blocks would be one too many. */
    const at = store.indexOf('### Notes for App Review, 1.88.3 (the next version)')
    assert.ok(at > 0, 'the next version has no Notes for App Review yet')
    const open = store.indexOf('```', at)
    const pasted = store.slice(open + 3, store.indexOf('```', open + 3))
    const drive = 'https://drive.google.com/file/d/' + 'x'.repeat(33) + '/view?usp=drive_link'
    const brackets = pasted.match(/\[[^\]\n]*\]/g) || []
    assert.equal(brackets.filter((b) => /video link/.test(b)).length, 3, 'the next notes do not hold a place for the three video links')
    const filled = brackets.reduce((t, b) => t.replace(b, /video link/.test(b) ? drive : 'x'.repeat(30)), pasted.trim())
    const bytes = Buffer.byteLength(filled, 'utf8')
    assert.ok(bytes <= 3950, `the next notes are ${bytes} bytes with the links and brackets filled; Apple's Notes box takes 4000`)

    /* The demo steps, in the walkthrough's words, with the startup card's OK first: a first launch meets the card before Get started. */
    const steps = [...pasted.matchAll(/^(\d)\. (.+)$/gm)].map((m) => m[2]).slice(0, 5)
    assert.match(steps[0], /^Tap "OK" on the card that says the app is independent$/, 'the demo steps do not start on the startup card')
    /* The card itself was taken out of the app on 25 November 2026 (Justin); these notes are kept as they were submitted. */
    for (const label of ['Get started', 'Got it', 'Start free demo', 'Play with ', 'Open Play']) {
      assert.ok(steps.some((t) => t.includes(label)), `the next notes do not say to tap "${label}"`)
      /* A record of notes already written: a button renamed since says its new name in the walkthrough (RENAMED_SINCE). */
      assert.ok(read('shared/onboarding.mjs').includes(RENAMED_SINCE[label] ?? label), `the next notes say to tap "${label}", which the walkthrough no longer says, nor anything it was renamed to`)
    }

    /* Every new thing, one paragraph each, and each held to the app it describes. */
    for (const [line, what] of [
      [/^Siri\. Nine App Shortcuts, each phrase with the app's name/m, 'Siri'],
      [/^Colors\. Settings, then Colors, has six looks/m, 'Settings → Colors'],
      [/^Bigger screens\. On iPad and an opened iPhone Duo/m, 'the wider Play'],
      [/^Top bar\. Play's top bar says which unit, on which computer; tap it to change unit\./m, 'the top bar'],
      [/^AM4\. The amp's pedal on Play now switches the amp's boost/m, 'the AM4 boost'],
      [/^VP4\. The app changes a VP4's presets/m, 'the VP4'],
      [/^Apple Watch\. Hold a pedal on the watch to choose its channel\. The watch app is now named Fractal Remote\./m, 'the watch channels and the watch name'],
      [/^Screenshots\. Feedback and Log \(Settings, Troubleshooting\) can add up to three screenshots/m, 'the screenshots']
    ]) assert.match(pasted, line, `the next notes do not describe ${what}`)
    assert.equal((read('mobile/targets/watch/_shared/SiriShortcuts.swift').match(/AppShortcut\(/g) || []).length, 9, 'the notes say nine App Shortcuts, and the Swift has another number')
    assert.match(read('mobile/src/lib/vp4-safety.js'), /VP4_SETUP_TITLE = 'VP4 scenes & presets'/, 'the notes name the VP4 page by a title it no longer has')
    assert.match(read('mobile/targets/watch/expo-target.config.js'), /displayName: 'Fractal Remote'/, 'the notes say the watch app is named Fractal Remote, and it is not')
    assert.match(pasted, /open Fractal Remote on the watch/, 'the notes send the reviewer to the watch app by its old name')
    assert.match(read('mobile/src/components/Shots.js'), /'Choose a screenshot'/, 'the notes say screenshots are picked, and the button is gone')
    assert.match(read('mobile/src/components/TopBar.js'), /computer: link\?\.macName/, 'the notes say the top bar names the computer, and it does not')
    /* What's New for 1.88.0 and Google's release notes, within each store's box, with no Bluetooth line and no AM4 tuner line until Justin has seen it. */
    const pastedUnder = (h) => { const i = store.indexOf(h); const o = store.indexOf('```', i); return store.slice(o + 3, store.indexOf('```', o + 3)).trim() }
    /* The iPhone goes to Apple as 1.88.3 (build 29, Apple's iOS 27 fix for the Bluetooth screen); Android stays 1.88.0. */
    const whatsNew = pastedUnder("### What's New in This Version, 1.88.3")
    const playNotes = pastedUnder('### Google Play release notes, 1.88.0')
    assert.ok(whatsNew.length > 0 && whatsNew.length <= 4000, `What's New for 1.88.3 is ${whatsNew.length} characters; Apple takes 4000`)
    assert.ok(playNotes.length > 0 && playNotes.length <= 500, `Google's release notes for 1.88.0 are ${playNotes.length} characters; Play takes 500`)
    for (const t of [whatsNew, playNotes]) {
      assert.doesNotMatch(t, /bluetooth|tuner on the AM4 itself now stays up/i, 'a store text announces something customers cannot use, or the AM4 tuner line before Justin has seen it')
      assert.doesNotMatch(t, /\b(official|approved by|endorsed|certified|sponsored)\b/i)
    }
    assert.doesNotMatch(playNotes, /Siri/, 'Google is told about Siri, which Android does not have')

    /* The 2.5.19 pair, said whole: the Bluetooth code and the Developer pages. */
    assert.match(pasted, /This build contains Bluetooth MIDI code for a feature that lets the phone reach the guitar unit through a Bluetooth MIDI adapter instead of a computer\. While it is tested, it is switched on only for the developer's own account\. Customers and the review account don't see it in this build, and the app doesn't ask them for Bluetooth permission\./)
    assert.match(pasted, /Settings also has Developer pages \(accounts, sales, messages, giving an account the full version\) that open only for the developer's own account; the server checks which account is asking\./)
    /* And that opening it to customers is a later version with its own notes (2.3.1(a)), never an update to this one. */
    assert.match(pasted, /If it is offered to customers, that will be in a later version, sent for review with notes that describe it\./, 'the notes do not say Bluetooth reaches customers only in a later, reviewed version')
    /* And the deletion paragraph as Apple approved it, with where an unpaid account deletes. */
    assert.match(pasted, /Deleting an account \(Guideline 5\.1\.1\(v\), video 3 below\):[^\n]*purchase page[^\n]{0,80}Delete account is at the foot of that page\. Please try it on a new account, not the demo account\./)
    /* And where that new account is made, by the label the sign-in screen draws: the reviewer may not have met it. */
    assert.match(pasted, /not the demo account\. Create account is on the sign-in screen; the code it emails confirms it\./, 'the notes ask for a new account and do not say where to make one')
    assert.match(read('mobile/src/screens/SignIn.js'), /'Create account'/, 'the notes name a Create account button the sign-in screen no longer draws')
    assert.doesNotMatch(pasted, /\b(official|approved by|endorsed|certified|sponsored)\b/i, 'the notes call the app something Fractal Audio has not made it')
  })

  test('the 1.89.0 texts open Bluetooth to customers on every unit, marked beta, fit every store box, and keep the vendor rules', async () => {
    /*
     * 1.89.0 is the store version that opens Bluetooth to customers,
     * on both phones. Justin, 25 October 2026: "I have tried it from an
     * android phone and it works great", and "make it clear that there's
     * multiple ways to connect the device, but also make it clear that the
     * computer is the preferred method and that Bluetooth will have more lag
     * and not have as many features." Its texts sit in a section of their
     * own, pasted only on the day it is sent, and are held here to the app
     * as it is: every unit (CUSTOMER_UNITS, since "I want it built out for
     * all users" and "I don't wanna wait for the FM3 test", 25 October
     * 2026), the AM4 the only one tried, the beta in Justin's words, the
     * labels the Bluetooth page
     * and Settings draw, Apple's 4000 bytes and Play's 500 characters,
     * Fractal Audio's sentence second in the Description, no other platform
     * in Apple's texts (2.3.10), and the order of the day, Android never
     * sent to Google's review before its store page is in.
     */
    const store = read('docs/app-store.md')
    const { fenced } = await import('../scripts/store-text.mjs')
    const { AFFILIATION } = await import('../shared/affiliation.mjs')
    const { CUSTOMER_UNITS, unitOffered } = await import('../mobile/src/lib/ble-rule.js')
    const { BLE_UNITS } = await import('../mobile/src/lib/bleWire.js')
    const from = store.indexOf('## 1.89.0: Bluetooth (beta) for customers')
    const to = store.indexOf('## Kept for the record: the 1.87.1 texts (not for pasting)')
    assert.ok(from > store.indexOf('### By hand in Play Console for 1.87.11') && to > from, 'the 1.89.0 section is missing, or out of place')
    const section = store.slice(from, to)
    const flat = (s) => s.replace(/\s+/g, ' ')
    const block = (heading) => fenced(section, heading).trim()
    const notes = block('### Notes for App Review, 1.89.0')
    const whatsNew = block("### What's New in This Version, 1.89.0")
    const description = block('### Description, from 1.89.0 (App Store and Google Play)')
    const keywords = block('### Keywords, from 1.89.0')
    const play = block('### Google Play release notes, 1.89.0')
    const access = block('### Google Play App access, 1.89.0')
    const accessShort = block('paste the short one instead')
    const paragraph = (text, start) => text.split('\n\n').find((p) => p.startsWith(start)) || ''

    /* APPLE'S BOX, measured the way the 1.87.11 and 1.88.3 blocks are, with a fourth video: Bluetooth's. */
    const drive = 'https://drive.google.com/file/d/' + 'x'.repeat(33) + '/view?usp=drive_link'
    const brackets = notes.match(/\[[^\]\n]*\]/g) || []
    assert.equal(brackets.filter((b) => /video link/.test(b)).length, 4, 'the 1.89.0 notes do not hold a place for four video links')
    const bytes = Buffer.byteLength(brackets.reduce((t, b) => t.replace(b, /video link/.test(b) ? drive : 'x'.repeat(30)), notes), 'utf8')
    assert.ok(bytes <= 3950, `the 1.89.0 notes are ${bytes} bytes with the links and brackets filled; Apple's Notes box takes 4000`)
    assert.match(notes, /\nVideos:\n1\. FM3 hardware: \[FM3 video link\]\n2\. Presets: \[presets video link\]\n3\. Deleting an account: \[account deletion video link\]\n4\. Bluetooth with an AM4: \[Bluetooth video link\]$/, 'the four videos are not listed at the end of the 1.89.0 notes')
    /* New since 1.87.11: 1.88.3 never went to the App Store ("Wait till the Bluetooth version"), so Apple last saw 1.87.11. */
    assert.match(notes, /\n\nNew since 1\.87\.11:\n\n/, 'the 1.89.0 notes do not say what they are new since')
    const also = paragraph(notes, 'Also new:')
    for (const [said, what] of [[/Siri/, 'Siri'], [/Colors/, 'Colors'], [/iPad/, 'the wider Play'], [/top bar/, 'the top bar'], [/boost/, 'the AM4 boost'], [/VP4 presets and scenes through the computer/, 'the VP4 by MIDI'], [/screenshots/, 'screenshots'], [/never the camera/, 'that the camera is never used'], [/never audio/, 'that Siri gets no audio']]) {
      assert.match(also, said, `the 1.89.0 notes leave out ${what}, new since 1.87.11`)
    }
    const steps = [...notes.matchAll(/^(\d)\. (.+)$/gm)].map((m) => m[2]).slice(0, 5)
    assert.match(steps[0], /^Tap "OK" on the card that says the app is independent$/, 'the 1.89.0 demo steps do not start on the startup card')
    for (const label of ['Get started', 'Got it', 'Start free demo', 'Play with ', 'Open Play']) {
      assert.ok(steps.some((t) => t.includes(label)), `the 1.89.0 notes do not say to tap "${label}"`)
      /* A record of notes already written: a button renamed since says its new name in the walkthrough (RENAMED_SINCE). */
      assert.ok(read('shared/onboarding.mjs').includes(RENAMED_SINCE[label] ?? label), `the 1.89.0 notes say to tap "${label}", which the walkthrough no longer says, nor anything it was renamed to`)
    }

    /* EVERY LINE THAT SAID "ONLY THROUGH A COMPUTER" IS TRUE OF 1.89.0: the opening, the Hardware line and the Services line. */
    const opening = notes.split('\n\n')[0]
    assert.match(opening, /through a computer the unit is plugged into by USB, or, new in this version, through a Bluetooth MIDI adapter plugged into the unit, with no computer\.$/, 'the 1.89.0 notes still open by saying the app works only through a computer')
    assert.match(paragraph(notes, 'Hardware (Guideline 2.1)'), /video 1 below[^\n]*the computer way[^\n]*\. Video 4 shows Bluetooth with a real AM4\.$/, 'the Hardware line does not point at the Bluetooth video')
    assert.match(paragraph(notes, 'Services the app uses'), /Bluetooth goes from the phone straight to the adapter, through no server\.$/, 'the Services line leaves Bluetooth out')
    assert.doesNotMatch(notes, /switched on only for the developer|don't see it in this build/, 'the 1.89.0 notes keep the 1.88.3 disclosure, which is not true of a copy that opens Bluetooth')

    /* THE BLUETOOTH PARAGRAPH: where it is, what to tap first, when the permission is asked, and the video, by the labels the app draws. */
    const bt = paragraph(notes, 'Bluetooth, part of the full version, offered on the AM4, FM3, FM9, Axe-Fx III and VP4:')
    assert.ok(bt.length > 400, 'the 1.89.0 notes do not describe Bluetooth')
    for (const [said, why] of [
      [/It is not in the no-account demo\./, 'that the demo with no account has no Bluetooth'],
      [/Signed in with the demo account: tap the gear at the top right for Settings, then Bluetooth under My rig\./, 'where the row is'],
      [/tap AM4 under "1 · Pick your unit" first \(Connect stays dimmed until a unit is picked\), then tap Connect\./, 'to pick AM4 before Connect, which stays dimmed until a unit is picked'],
      [/Only then does the app ask for Bluetooth permission/, 'that nothing is asked before Connect'],
      [/With no adapter it finds none, and the page says no adapter was connected\./, 'what an empty Apple screen means'],
      [/Video 4 below shows it working: filmed on an iPhone signed in with the demo account/, 'where the video is, and whose account it was filmed on'],
      [/with no editing or saving/, 'that there is no editing or saving'],
      [/a VP4: presets and scenes only/, 'what a VP4 gets'],
      [/Tried so far on the AM4 and the FM3; the FM9, Axe-Fx III and VP4 each say on the page that they have not been tried yet/, 'which units it has been tried on, and that the others say so'],
      [/Report a Bluetooth problem sends a report in one tap/, 'the one-tap report'],
      [/the app earns nothing from them/, 'that the Amazon buttons earn nothing']
    ]) assert.match(bt, said, `the 1.89.0 Bluetooth paragraph does not say ${why}`)
    /* The words the notes quote are the app's own. */
    const gearWords = await import('../shared/bluetooth-gear.mjs')
    /* Out of beta since 26 October 2026 ("remove anything that says beta on it for Bluetooth"): these texts never say "beta". */
    /*
     * The notes were sent with "Tried so far on the AM4 and the FM3", and
     * the page said so then. Since 31 October 2026 the page keeps that to the
     * Developer page (Justin's call), and the record still has both, so the
     * notes are still true of what was tried; the next version's notes say
     * nothing of it.
     */
    assert.ok(gearWords.TESTED.includes('am4') && gearWords.TESTED.includes('fm3'), 'the notes say it has been tried where the record does not')
    for (const [where, text] of [['notes', notes], ['What’s New', whatsNew], ['Description', description], ['Play release notes', play], ['App access note', access], ['short App access note', accessShort]]) {
      for (const l of text.split('\n').filter((x) => /bluetooth/i.test(x))) assert.doesNotMatch(l, /\bbeta\b/i, `the 1.89.0 ${where} still call Bluetooth a beta`)
    }
    assert.equal(gearWords.REPORT_BUTTON, 'Report a Bluetooth problem', 'the notes name a report button the page does not have')
    const page = read('mobile/src/screens/Bluetooth.js')
    assert.ok(page.includes('<Heading>1 · Pick your unit</Heading>'), 'the notes name step 1 by a heading the Bluetooth page no longer draws')
    assert.match(page, /const canStart = !!b\.unit && paid/, 'Connect no longer waits for a unit, and the notes say it does')
    assert.match(page, /disabled=\{!canStart \|\| searching\}/, 'Connect is not the button that waits for a unit')
    assert.ok(page.includes(": 'Connect'}") && page.includes('No adapter was connected.'), 'the notes name a Connect button or a no-adapter line the page no longer has')
    assert.match(read('mobile/src/components/Press.js'), /opacity: disabled \? 0\.45/, 'a button that waits no longer looks dimmed, and the notes say Connect does')
    const settings = read('mobile/src/screens/Settings.js').replace(/\s+/g, ' ')
    assert.ok(settings.indexOf('<SetupRow title="Bluetooth"') > settings.indexOf('<Group title="My rig"'), 'the texts send people to Settings → My rig → Bluetooth, which is not there')

    /*
     * 2.5.19: what the developer's own account sees and the review account
     * does not, every piece of it. No unit any more: on the copy 1.89.0
     * makes, a customer is offered every unit his account is (they were
     * three units still being tried until 25 October 2026).
     */
    const BUILD = { ios: '1.89.0', android: '1.89.0' }
    const KEYED = Object.fromEntries(CUSTOMER_UNITS.map((u) => [u, BUILD]))
    const extra = BLE_UNITS.filter((u) => !unitOffered(u.key, { platform: 'ios', installed: '1.89.0', units: KEYED }))
    assert.deepEqual(extra, [], 'the 1.89.0 copy keeps a unit for the developer’s account, and the notes say none is')
    for (const [where, text] of [['Apple notes', paragraph(notes, "Only on the developer's own account:")], ['App access note', paragraph(access, "Only on the developer's own account:")]]) {
      assert.match(text, /Developer pages \(access, sales, accounts, messages, Bluetooth testing tools and the like\)/, `the ${where} leave out the Developer pages, or Access, the one that grants the full version`)
      assert.match(text, /testing tools/, `the ${where} leave out the Bluetooth page's testing tools`)
      for (const u of BLE_UNITS) assert.ok(!text.includes(u.name), `the ${where} name the ${u.name} as the developer’s alone, and every unit is the review account’s too`)
      assert.match(text, /No other account (is shown|sees) them, (the demo account|this one) included/, `the ${where} do not say the review account is shown none of it`)
    }

    /* THE UNITS: every Bluetooth text offers what CUSTOMER_UNITS offers, says it has been tried on the AM4 only, and promises a VP4 nothing it does not get. */
    const NAMES = Object.fromEntries(BLE_UNITS.map((u) => [u.key, u.name]))
    const offered = CUSTOMER_UNITS.map((k) => NAMES[k])
    const btHead = 'BLUETOOTH\n'
    const btDescription = description.slice(description.indexOf(btHead), description.indexOf('\n\n', description.indexOf(btHead)))
    const lines = (text) => text.split('\n').filter((l) => /bluetooth/i.test(l)).join('\n')
    for (const [where, text] of [
      ['notes', bt],
      ['What’s New', lines(whatsNew)],
      ['Description', btDescription],
      ['Play release notes', lines(play)],
      ['App access note', paragraph(access, 'Bluetooth')],
      ['short App access note', paragraph(accessShort, 'Bluetooth')]
    ]) {
      assert.ok(text.length > 80, `the 1.89.0 ${where} say nothing of Bluetooth`)
      for (const name of offered) assert.ok(new RegExp(`\\b${name}\\b`).test(text), `the 1.89.0 ${where} do not name the ${name}, a unit customers are offered`)
      if (where !== 'short App access note') assert.match(text, /[Tt]ried (so far )?on the AM4 and the FM3/, `the 1.89.0 ${where} do not say it has been tried on the AM4 and the FM3`)
      if (where !== 'short App access note') assert.match(text, /VP4[^.]*presets and scenes/, `the 1.89.0 ${where} do not say a VP4 gets presets and scenes only`)
      /* Never that it works on a unit nobody has run it on. */
      assert.doesNotMatch(text, /works (on|with) (the |an? )?(FM9|Axe-Fx III|VP4)|tried on (the |an? )?(FM9|Axe-Fx III|VP4)\b/, `the 1.89.0 ${where} say it works on a unit it has not run on`)
    }

    /* WHAT'S NEW: Bluetooth first, in his terms, and nothing that waits. Only this block may name Bluetooth; 1.87.11's and 1.88.3's are held above to naming none. */
    assert.ok([...whatsNew].length <= 4000, `What's New for 1.89.0 is ${[...whatsNew].length} characters; Apple takes 4000`)
    const newLine = whatsNew.split('\n')[0]
    assert.match(newLine, /^• New: Bluetooth, offered on the AM4, FM3, FM9, Axe-Fx III and VP4\./, 'What’s New does not open on Bluetooth for every unit')
    /* Everything since 1.87.11 on the App Store: the 1.88.3 list, which never reached it, comes along. */
    const old = fenced(store, "### What's New in This Version, 1.88.3").trim().split('\n')
    for (const line of old.filter((l) => !/No computer signed in yet\?/.test(l))) assert.ok(whatsNew.split('\n').some((l) => l.startsWith(line.slice(0, 40))), `What’s New for 1.89.0 leaves out "${line.slice(0, 60)}", new since 1.87.11`)
    assert.match(newLine, /There are now two ways to connect, and the computer is still the best one: Bluetooth has more lag and fewer features, with no editing or saving\./, 'What’s New does not say the two ways, the computer first, in Justin’s terms')
    assert.match(newLine, /part of the full version, and the adapter parts are sold separately, by other companies/, 'What’s New does not say it comes with the full version and needs parts bought elsewhere')
    assert.doesNotMatch(whatsNew, /tuner on the AM4 itself now stays up/, 'What’s New carries the AM4 tuner line before Justin has seen it')

    /* GOOGLE PLAY'S RELEASE NOTES, within 500, with the same three things. */
    assert.ok([...play].length <= 500, `Google's release notes for 1.89.0 are ${[...play].length} characters; Play takes 500`)
    assert.match(play, /^• New: Bluetooth, on the AM4, FM3, FM9, Axe-Fx III and VP4 \(a VP4: presets and scenes\)\. With the full version/, 'the Play notes do not open on Bluetooth for every unit')
    assert.match(play, /The computer is still the best way: Bluetooth has more lag and fewer features, with no editing or saving\./, 'the Play notes do not say the computer is the best way')
    assert.doesNotMatch(play, /Siri/, 'Google is told about Siri, which Android does not have')

    /* THE DESCRIPTION: today's, REQUIRES A COMPUTER still first and Fractal Audio's sentence still second, with three paragraphs made true and one section added. */
    const paragraphs = description.split('\n\n')
    assert.match(paragraphs[0], /^REQUIRES A COMPUTER\./, 'the 1.89.0 Description no longer opens on the computer')
    assert.match(paragraphs[0], /so the computer has to stay on and connected while you play\. There is also Bluetooth, with more lag: see below\.$/, 'the first paragraph does not say there is a second way')
    assert.equal(paragraphs[1], AFFILIATION, 'the 1.89.0 Description’s second paragraph is not the shared disclaimer')
    assert.equal(description.split(AFFILIATION).length, 2, 'the 1.89.0 Description says the disclaimer twice')
    assert.ok([...description].length <= 4000, `the 1.89.0 Description is ${[...description].length} characters; both stores take 4000`)
    const today = fenced(store, '### Description').trim().split('\n\n')
    assert.deepEqual(today.filter((p) => !paragraphs.includes(p)).map((p) => p.split(/[.\n]/)[0]), ['REQUIRES A COMPUTER', 'TRY THE DEMO, FOR AS LONG AS YOU LIKE', 'HOW IT WORKS'], 'the 1.89.0 Description changes more of today’s than the computer sentence, the demo paragraph and HOW IT WORKS')
    assert.equal(paragraphs.length, today.length + 1, 'the 1.89.0 Description is not today’s with one section added')
    assert.equal(paragraphs.indexOf(btDescription), paragraphs.findIndex((p) => p.startsWith('HOW IT WORKS\n')) + 2, 'the Bluetooth section is not straight after HOW IT WORKS')
    assert.match(paragraph(description, 'TRY THE DEMO'), /Controlling your real unit needs the computer described at the top \(or Bluetooth\)\.$/, 'the demo paragraph still says only the computer controls a real unit')
    assert.match(paragraph(description, 'HOW IT WORKS'), /^HOW IT WORKS\nA phone needs something between it and your Fractal unit, and the best one is the desktop app\./, 'HOW IT WORKS still says the desktop app is the only way')
    /*
     * The app's own words AS SUBMITTED: this section is the record of the
     * 1.89.0 text, written from BLUETOOTH_WAYS as it was then. The app said
     * the two ways Bluetooth first from 7 November 2026, and the record
     * keeps the words that went to the stores, so it is held to them, not
     * to the live sentence (never the listing rewritten to pass a test).
     */
    assert.ok(btDescription.includes('There are two ways to connect. The computer is the best one. Bluetooth needs no computer, but it has more lag and fewer features.'), 'the Bluetooth section does not say the two ways in the words it was submitted with')
    for (const [said, why] of [
      [/It is offered on the AM4, FM3, FM9, Axe-Fx III and VP4/, 'every unit'],
      [/So far it has been tried on the AM4 and the FM3/, 'which units have been tried'],
      [/a CME U2MIDI Pro cable/, 'what the FM3 was tried with'],
      [/Never plug the C2MIDI Pro or a WIDI Master into an FM3/, 'that those are never for an FM3'],
      [/No editing or saving/, 'no editing or saving'],
      [/It is part of the full version\./, 'that it comes with the full version'],
      [/sold separately, by other companies/, 'that the parts are sold separately, by other companies'],
      [/gets nothing from the app's links to them/, 'that the app earns nothing from the links'],
      [/What to buy and how to plug it in: Settings → My rig → Bluetooth\.$/, 'where to find what to buy']
    ]) assert.match(btDescription, said, `the Bluetooth section does not say ${why}`)

    /* KEYWORDS: today's, with bluetooth and midi on the end, and no other company's names. */
    assert.equal(keywords, `${fenced(store, '### Keywords (100, commas, no spaces after them)').trim()},bluetooth,midi`, 'the 1.89.0 keywords are not today’s with bluetooth,midi')
    assert.ok(keywords.length <= 100 && !/,\s|\bcme\b|widi/i.test(keywords), `the 1.89.0 keywords are ${keywords.length} characters, or name CME's products`)

    /* GOOGLE'S APP ACCESS NOTE: where the row is, and the device it needs, held to the native module's own check. */
    const btAccess = paragraph(access, 'Bluetooth')
    assert.match(access, /^This account has the full version\./)
    for (const label of ['Get started', 'Got it', 'Start free demo', 'Play with ', 'Open Play']) {
      assert.ok(access.includes(label) && accessShort.includes(label), `Google's reviewer is not told to tap "${label}"`)
    }
    for (const [said, why] of [
      [/Settings \(the gear, top right\) → My rig → Bluetooth\./, 'where the row is'],
      [/The row is there only on a device that has both MIDI and Bluetooth LE, so a device or emulator without them does not show it\./, 'that a device or emulator without MIDI and Bluetooth LE shows no row'],
      [/tap AM4 under "1 · Pick your unit" first \(Connect stays dimmed until a unit is picked\), then Connect\./, 'to pick AM4 before Connect'],
      [/It has been tried on the AM4 and the FM3 so far, and each other unit says so\./, 'which units have been tried'],
      [/Only then does Android ask for Nearby devices \(Location on Android 11 and older/, 'when Nearby devices and Location are asked for'],
      [/the app never reads where the phone is\./, 'that the app never reads where the phone is'],
      [/it looks for ten seconds and says No adapter found\./, 'what happens with no adapter'],
      [/\[Bluetooth video link\]$/, 'the video']
    ]) assert.match(btAccess, said, `Google's App access note does not say ${why}`)
    assert.match(read('mobile/modules/fractal-ble-midi/android/src/main/java/cloud/newbold/fractalremote/blemidi/FractalBleMidiModule.kt'), /hasSystemFeature\(PackageManager\.FEATURE_MIDI\) &&\s+packages\.hasSystemFeature\(PackageManager\.FEATURE_BLUETOOTH_LE\)/, 'the row no longer needs MIDI and Bluetooth LE, and Google’s note says it does')
    assert.ok(read('mobile/src/lib/bluetooth.js').includes('No adapter found.') && page.includes('looks for the adapter for ten seconds'), 'Google’s note says what an Android phone shows with no adapter, and the app says something else')
    assert.doesNotMatch(access, /which this account cannot open|No other account sees it, this one included\. That code/, 'the App access note keeps the 1.87.11 note’s Bluetooth paragraph, which is not true of 1.89.0')
    /* And where a NEW account deletes itself, as Apple's notes say: it opens on the purchase page, not Settings, so the Settings path alone sends Google's reviewer nowhere. */
    assert.match(paragraph(access, 'Delete account:'), /^Delete account: Settings \(the gear, top right\) → the account card at the top → Delete account → "Delete my account"\. A new account, without the full version, opens on the purchase page instead, and Delete account is at the foot of that page\. Please try it on a new account, not this one\.$/, 'Google’s reviewer is sent to a new account to delete, and not told it opens on the purchase page')
    assert.match(read('mobile/src/screens/Paywall.js'), /label="Delete account"/, 'the purchase page has no Delete account, and Google’s note says it does')
    for (const [said, why] of [
      [/only on devices with MIDI and Bluetooth LE/, 'the device it needs'],
      [/Tap AM4, then Connect: only then is Nearby devices asked for \(Location on Android 11 and older\), never to read location\./, 'what to tap, and when the permission is asked'],
      [/\[Bluetooth video link\]/, 'the video'],
      [/Developer pages, testing tools: developer's only\./, 'what only the developer’s account sees']
    ]) assert.match(accessShort, said, `the short App access note does not say ${why}`)

    /* NO OTHER PLATFORM IN APPLE'S TEXTS (2.3.10), and the Description, which both stores share, names neither. */
    for (const [where, text] of [['notes', notes], ['What’s New', whatsNew], ['Description', description], ['keywords', keywords]]) {
      assert.doesNotMatch(text, /android|google play|play store/i, `the 1.89.0 ${where} name another platform, which Apple's 2.3.10 turns down`)
    }

    /* FRACTAL AUDIO'S RULES, in every 1.89.0 block: nothing official, no Inc., no "the Fractal app", no help from anyone but Justin, no app called free. */
    const disclaimer = /not affiliated with, endorsed by, or\s+supported by/gi
    for (const [where, text] of [['notes', notes], ['What’s New', whatsNew], ['Description', description], ['keywords', keywords], ['Play release notes', play], ['App access note', access], ['short App access note', accessShort]]) {
      assert.doesNotMatch(text.replace(disclaimer, ''), /\b(official|certified|approved|endorsed|authori[sz]ed|sponsored)\b/i, `the 1.89.0 ${where} call the app something Fractal Audio has not made it`)
      assert.doesNotMatch(text, /Fractal Audio Systems,? Inc\b|sponsored by/i, `the 1.89.0 ${where} say Inc. or sponsored`)
      assert.doesNotMatch(text, /\bfractal\s+(?:(?:desktop|computer|mac|windows|linux|pc|phone|watch)\s+)?app/i, `the 1.89.0 ${where} say "the Fractal app"`)
      assert.doesNotMatch(text, /fractalaudio\.com|contact Fractal|Fractal('s| Audio's)? support/i, `the 1.89.0 ${where} send somebody to Fractal Audio for help with the app`)
    }
    for (const [where, text] of [['What’s New', whatsNew], ['Description', description], ['Play release notes', play]]) {
      assert.ok(!/\bfree\b[^.\n]{0,40}\bapp\b|\bapp\b[^.\n]{0,20}\bis free\b/i.test(text), `the 1.89.0 ${where} call an app free`)
    }

    /* VIDEO 4, for Justin: the review account, the plugs first, a private link only, and no Fractal logo but the unit's own. */
    const video = flat(section.slice(section.indexOf('### Video 4: Bluetooth with an AM4'), section.indexOf('### Submission day for 1.89.0')))
    for (const [said, why] of [
      [/sign in with the review account \(the one in App Review Information\), not yours/, 'to film it on the review account'],
      [/Not a screen recording\./, 'that it is filmed, not recorded'],
      [/The AM4 itself is the one exception, and only in a private review video like this one/, 'that the unit is the only Fractal logo in it'],
      [/\*\*Anyone with the link\*\*/, 'how the link is shared'],
      [/\*\*Never make it public\*\*/, 'that it is never made public']
    ]) assert.match(video, said, `the video 4 steps do not say ${why}`)
    assert.ok(video.indexOf('**The plugs first.**') > 0 && video.indexOf('**The plugs first.**') < video.indexOf('then **Connect**'), 'the video does not show the plugs before Connect')

    /* THE DAY, IN ORDER, and Android never sent to Google's review by mobile.yml: its boxes named as the workflow has them. */
    const day = flat(section.slice(section.indexOf('### Submission day for 1.89.0, step by step'), section.indexOf('### If Bluetooth has to be switched off')))
    const workflow = read('.github/workflows/mobile.yml')
    for (const box of ['Which platform to build', 'Which eas.json build profile', 'Send it to TestFlight, and to Google Play production (everyone), when it finishes', 'Skip building; send the last build that succeeded', 'Publish a JS update instead of building']) {
      assert.ok(workflow.includes(`description: '${box}`), `the steps name a box mobile.yml does not have: ${box}`)
      assert.ok(day.includes(box), `the steps leave out the ${box} box`)
    }
    assert.match(day, /run 1, the build pair\.\*\*[^]*?Which platform to build: \*\*all\*\*[^]*?Which eas\.json build profile: \*\*production\*\*[^]*?when it finishes: \*\*unticked\*\*/, 'run 1 does not leave the Send box unticked')
    assert.match(day, /run 2, the iPhone to TestFlight\*\*[^]*?Which platform to build: \*\*ios\*\*[^]*?Skip building; send the last build that succeeded: \*\*ticked\*\*/, 'run 2 does not send the iPhone alone, with Skip building')
    assert.match(day, /\*\*Never with all or android\*\* for 1\.89\.0/, 'the steps do not warn that Skip building sends Android to Google’s review too')
    /* What the steps say of mobile.yml is what it does: the ticked box submits as it builds, Skip building submits the newest build, and eas.json still sends Android to production. */
    assert.match(workflow, /\$\{\{ inputs\.submit && \(inputs\.android_testing && '--auto-submit-with-profile=testing' \|\| '--auto-submit'\) \|\| '' \}\}/, 'the Send box no longer submits as it builds, and the steps say it does')
    assert.match(workflow, /if: \$\{\{ inputs\.submit_only \}\}[\s\S]{0,200}eas submit \\\s+--platform "\$\{\{ inputs\.platform \}\}"[\s\S]{0,120}--latest/, 'Skip building no longer sends the newest build of the platform picked')
    assert.equal(JSON.parse(read('mobile/eas.json')).submit.production.android.track, 'production', 'eas.json no longer sends Android to production, and the steps are written around it')
    assert.match(read('docs/expo-builds.md'), /\*\*That pair, 1\.89\.0, is started with the Send box unticked\*\*/, 'the build ledger does not say the 1.89.0 pair is started with Send unticked')
    const at = (s) => {
      const i = day.indexOf(s)
      assert.ok(i >= 0, `the submission steps no longer say ${s}`)
      return i
    }
    const order = [
      at('**Justin: App Store Connect → App Privacy**'),
      at('**Justin: Macs and Apple Vision Pro.**'),
      at('Managed publishing → on.**'),
      at('mobile.yml, run 1, the build pair.'),
      at('"Bluetooth (beta) for customers"'),
      at('mobile.yml, run 2, the iPhone to TestFlight'),
      at('**The guideline pass**'),
      at('**GitHub: the website, merged before anything is sent**'),
      at('**Manually release this version**'),
      at('**Create new release**'),
      at('**Send changes for review**'),
      at('**Release only once both have approved**'),
      at('Managed publishing → off**'),
      at("**Justin: Android's 100% day**"),
      at('raise the rollout to **100%**'),
      at('Full description: the 1.89.0 Description'),
      at("public/store-versions.json: that store's number to 1.89.0"),
      at("**The setup emails' Bluetooth paragraph**")
    ]
    assert.deepEqual([...order].sort((a, b) => a - b), order, 'the submission steps are out of order')
    /*
     * MANAGED PUBLISHING, ON AND OFF. On before the build, with 1.88.0 published by hand if it is waiting (step 4 needs it on his phone from
     * Play); off right after 1.89.0's Publish, or every later Android release passes review and reaches nobody.
     */
    assert.match(day, /\*\*So when Google approves 1\.88\.0, go to Publishing overview and press Publish changes straight away\*\*/, 'Managed publishing goes on with nothing telling Justin to publish 1.88.0')
    assert.match(day, /Google with 1\.88\.0 live in Production, not waiting under Changes ready to publish/, 'step 5 reads as done with 1.88.0 only approved')
    assert.match(day, /Apple with nothing in review and nothing waiting at Pending Developer Release/, 'step 5 reads as done with a version only approved, which keeps the + from making 1.89.0')
    /* THE LISTING FOLLOWS THE ROLLOUT: Play's sitting sends the release and App access only, and the Description goes in on the 100% day, as Google's staged-rollout page advises. */
    const playSitting = day.slice(at('**Justin: Play Console, in one sitting**'), at("**E. Each store's live day**"))
    assert.match(playSitting, /The store listing: \*\*no change today\.\*\*/, 'the Play sitting changes the listing while 4 in 5 Android customers are given 1.88.0')
    assert.match(playSitting, /the release and App access, both → \*\*Send changes for review\*\*/, 'the Play sitting sends something besides the release and App access')
    assert.ok(!playSitting.includes('Full description: the 1.89.0 Description'), 'the Play sitting still pastes the 1.89.0 Description')
    assert.match(playSitting, /"If your app update requires changes to the store listing, we recommend updating your store listing after your release rolls out to 100% of users\."/, 'the rollout choice does not cite Google’s own advice')
    /* THE IPHONE'S BRAKE: held for the release together, and phased over 7 days so a pause is there. */
    assert.match(day, /Phased Release for Automatic Updates: \*\*Release update over 7-day period using phased release\*\*/, 'the iPhone has no phased release, so nothing slows 1.89.0 reaching it')
    assert.match(day, /iPhone and iPad Apps on Apple Silicon Mac/, 'the steps do not say where the Mac setting is')
    const beforeSending = day.slice(at('**GitHub: the website, merged before anything is sent**'), at('**Justin: App Store Connect.**'))
    /* The Support URL a reviewer reads gets one sentence true before and after approval; /bluetooth waits for the live day. */
    assert.match(beforeSending, /\*\*bluetooth-guide\.html\*\*[^]*\*\*privacy\.html\*\*[^]*\*\*support\.html\*\*, the App Store's Support URL[^]*"From version 1\.89\.0, the app can also connect to your unit with no computer, by Bluetooth through an adapter; the computer is still the best way, and Bluetooth has more lag and fewer features\."[^]*\*\*Not yet\*\* \/bluetooth \(bluetooth\.html\), which says/, 'the guide, the privacy page and the support page do not change before submitting, or /bluetooth does')
    /* Done with the 1.89.0 texts; since the live day (30 October 2026) support.html says the two ways instead (step 18, held by the /bluetooth test). */
    /* The guideline pass, written down, with the date of the guidelines it read. */
    const pass = flat(section.slice(section.indexOf('### The guideline pass for 1.89.0'), section.indexOf('### Notes for App Review, 1.89.0')))
    assert.match(pass, /"Last Updated: October 16, 2026"/, 'the guideline pass does not say which guidelines it read')
    for (const g of ['2.1', '2.2', '2.3.1(a)', '2.5.19', '2.3.10', '2.3.12', '1.4', '3.1.1', '4.1(c)', '5.2.1', '5.1.1(i)', '5.1.1(v)', '5.1.2']) assert.ok(pass.includes(`**${g}`) || pass.includes(` ${g} `) || pass.includes(`${g} (`) || pass.includes(`and ${g}`), `the guideline pass leaves out ${g}`)
    const liveDay = day.slice(at("**E. Each store's live day**"))
    for (const [said, why] of [
      [/\/bluetooth \(bluetooth\.html\) becomes the real page/, '/bluetooth'],
      [/support\.html: "The phone doesn't talk to the unit directly" becomes the two ways/, 'the support page'],
      [/the noindex comes off/, 'the guide listed'],
      [/supabase\/README\.md, \*Bluetooth in the emails, from 1\.89\.0\*/, 'the setup emails']
    ]) assert.match(liveDay, said, `the live day does not change ${why}`)
    assert.ok(read('supabase/README.md').includes('### Bluetooth in the emails, from 1.89.0'), 'the steps send Justin to an email section supabase/README.md does not have')

    /* IF JUSTIN SKIPS 1.88.3, AND IF IT HAS TO BE SWITCHED OFF: written down, with what costs a build. */
    /* 1.88.3 was skipped ("Wait till the Bluetooth version"): the section says so, and is written for it. */
    assert.match(flat(section), /"Wait till the Bluetooth version"[^]{0,200}So 1\.88\.3 stays on TestFlight, and 1\.89\.0 is the first App Store version since 1\.87\.11/, 'the section does not say 1.88.3 was skipped, and 1.89.0 follows 1.87.11')
    const off = flat(section.slice(section.indexOf('### If Bluetooth has to be switched off, or Apple says no to it'), section.indexOf("### Later: Google's question about location")))
    for (const [said, why] of [
      [/\*\*A fresh install's first launch runs the copy built into it\*\*/, 'why no update can close it on a first launch'],
      [/\*\*Apple says no to Bluetooth itself\.\*\*/, 'what happens if Apple refuses it'],
      [/\*\*Halt rollout\*\*/, 'the Android halt'],
      [/\*\*Pause Phased Release\*\* stops automatic updates to 1\.89\.0/, 'the iPhone pause'],
      [/tap Restart now, or close the app fully and open it again/, 'how a reviewer sees words sent as an update, since a first launch runs the built-in ones'],
      [/\*\*Never leave approved changes waiting under Changes ready to publish:\*\*/, 'that an approved release left waiting goes out with the next Publish'],
      [/\*\*Developer Rejected\*\*/, 'how the version page is freed while 1.89.0 waits at Pending Developer Release'],
      [/\| Google says no to Bluetooth, and still no after a reply \| One Android build/, 'what Google refusing it costs'],
      [/\| Trouble after release: iPhone paused \| Nothing: Pause Phased Release/, 'the iPhone pause in the table'],
      [/an emergency step only/, 'that closing it by update is an emergency step'],
      [/\| Apple says no to Bluetooth, and still no after a reply \| One iPhone build/, 'what a refusal costs']
    ]) assert.match(off, said, `the switch-off plan does not say ${why}`)
    assert.match(read('mobile/app.json'), /"fallbackToCacheTimeout": 0/, 'a first launch waits for the update now, and the switch-off plan says it does not')

    /* AND GOOGLE'S LOCATION QUESTION, for later, held to the manifest it describes. */
    const location = section.slice(section.indexOf("### Later: Google's question about location (from 27 January 2027)"))
    assert.match(fenced(location, '### Later').trim(), /^Fractal Remote asks for precise location only on Android 11 and older, and only when the user taps Connect on its Bluetooth page/, 'the location answer is missing')
    /* Android 7 to 9 get precise location from the same one request, where approximate would do: the answer says so, never "not enough" of every version. */
    assert.match(fenced(location, '### Later').trim(), /approximate location is not enough there\. On Android 9 and older, where approximate location would be enough/, 'the location answer says approximate is not enough on Android 9 and older too')
    assert.match(read('mobile/modules/fractal-ble-midi/android/src/main/java/cloud/newbold/fractalremote/blemidi/FractalBleMidiModule.kt'), /arrayOf\(Manifest\.permission\.ACCESS_FINE_LOCATION\)/, 'below Android 12 the module no longer asks for precise location, and the answer says it does')
    const manifest = read('mobile/modules/fractal-ble-midi/android/src/main/AndroidManifest.xml')
    assert.match(manifest, /ACCESS_FINE_LOCATION" android:maxSdkVersion="30"/, 'precise location is no longer kept to Android 11 and older, and the answer says it is')
    assert.match(manifest, /BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation"/, 'Bluetooth scanning no longer says it is never for location, and the answer says it is')
  })

  test('the 1.90.0 texts are kept as they were submitted, fit every store box, name no VP4 to Apple, open Edit on the units the switch opens, and keep the vendor rules', async () => {
    /*
     * 1.90.0 is the store version that opens Edit over Bluetooth (and on a
     * unit's own USB cable) to customers. Justin, 8 November 2026: "I'm fine
     * with turning them on for those devices that we haven't actually turned
     * on Bluetooth yet. It says it's in beta, so if there's problems, they
     * can notify us."
     *
     * ITS APP STORE TEXTS ARE A RECORD NOW. They went to Apple on 9 November
     * 2026 in the words Justin and the lead wrote that day, not the drafts
     * this section held, and store-text's Show the texts read them back from
     * App Store Connect. Store records keep the words they were submitted
     * with, so each Apple block is pinned here to what went (its length and
     * its hash), and held to what still has to be true of it: Apple's boxes,
     * Fractal Audio's sentence word for word, nothing official or endorsed,
     * nothing tried, no beta, no other platform, Edit named on exactly the
     * units the switch opens, and Justin's rule of the same day: "Leave out
     * all the stuff on the VP4. ... Seriously remove it. It's getting
     * frustrating. I have to keep deleting it every time I submit it to
     * Apple and they approve it just fine so stop." What he chose to do
     * differently from the drafts (no Edit video, no subtitle, the keywords
     * left as 1.89.3's, the trademark line without the VP4) is recorded here
     * as his choice, and every other version keeps its own checks.
     *
     * Google's blocks are still the drafts, for Android's own day, and keep
     * the drafted rules, the VP4 lines among them.
     */
    const store = read('docs/app-store.md')
    const { fenced } = await import('../scripts/store-text.mjs')
    const { AFFILIATION, NOT_AFFILIATED, TRADEMARKS } = await import('../shared/affiliation.mjs')
    const { AFFILIATION_APPLE, TRADEMARKS_APPLE } = await import('../shared/affiliation-apple.mjs')
    const { EDIT_FROM_STORE } = await import('../mobile/src/lib/ble-rule.js')
    const { BLE_UNITS } = await import('../mobile/src/lib/bleWire.js')
    const { TRIAL_BUTTON } = await import('../shared/trial-words.mjs')
    const { HOW_CONNECT } = await import('../shared/bluetooth-gear.mjs')
    const { createHash } = await import('node:crypto')
    const head = '## 1.90.0: Editing over Bluetooth for customers'
    const from = store.indexOf(head)
    /* Its section ends where the next store version's begins (2.0.0, since 17 November 2026). */
    const to = store.indexOf('## 2.0.0: What had been the developer’s own, for customers'.replace('’', "'"))
    assert.ok(from > store.indexOf('## 1.89.0: Bluetooth (beta) for customers') && to > from, 'the 1.90.0 section is missing, or out of place')
    assert.ok(to < store.indexOf('## Kept for the record: the 1.87.1 texts (not for pasting)'), 'the 2.0.0 section is not before the kept 1.87.1 texts')
    const section = store.slice(from, to)
    const flat = (s) => s.replace(/\s+/g, ' ')
    const block = (heading) => fenced(section, heading).trim()
    const prose = (heading) => {
      const at = section.indexOf(heading)
      assert.ok(at >= 0, `the 1.90.0 section has no "${heading}"`)
      return flat(section.slice(at, section.indexOf('```', at)))
    }
    const notes = block('### Notes for App Review, 1.90.0')
    const whatsNew = block("### What's New in This Version, 1.90.0")
    const description = block('### Description, 1.90.0 (App Store)')
    const keywords = block("### Keywords, 1.90.0 (1.89.3's, unchanged)")
    const promo = block('### Promotional text, 1.90.0')
    const playDescription = block('### Google Play Description, from 1.90.0')
    const play = block('### Google Play release notes, 1.90.0')
    const access = block('### Google Play App access, 1.90.0')
    const accessShort = block('paste the short one instead')
    const itemNote = block("### The free item's review note, only if it goes with 1.90.0")
    const paragraph = (text, start) => text.split('\n\n').find((p) => p.startsWith(start)) || ''
    const line = (text, start) => text.split('\n').find((l) => l.startsWith(start)) || ''
    const page = read('mobile/src/screens/Bluetooth.js')
    const settings = flat(read('mobile/src/screens/Settings.js'))
    const characters = (t) => [...t].length

    /*
     * AS SUBMITTED, 9 November 2026: each Apple block is the text App Store
     * Connect gave back, by its length and its hash, and the prose over it
     * gives that length. Change one only if App Store Connect does (Show the
     * texts again), and its pin with it. The notes' four Google Drive links
     * stand as the house's brackets, since the repository is public and the
     * review videos never are: links of the same shape go back in to measure
     * the 2351 bytes that went.
     */
    const drive = 'https://drive.google.com/file/d/' + 'x'.repeat(33) + '/view?usp=sharing'
    const filled = notes.replace(/\[[^\]\n]*video link\]/g, drive)
    const sha = (t) => createHash('sha256').update(t).digest('hex').slice(0, 16)
    for (const [where, text, size, said, hash] of [
      ['promotional text', promo, characters(promo), `${characters(promo)} characters of 170`, 'e749941f785c916e'],
      ['What’s New', whatsNew, characters(whatsNew), `${characters(whatsNew)} characters of Apple's 4000`, 'b0d6485eedab7c1e'],
      ['Description', description, characters(description), `${characters(description)} characters of 4000`, '63f1df695cb98c83'],
      ['keywords', keywords, characters(keywords), `${characters(keywords)} characters of 100`, 'fa18c46e87faf4c5'],
      ['notes', notes, Buffer.byteLength(filled), `${Buffer.byteLength(filled)} bytes (${characters(filled)} characters), inside Apple's 4000`, '7353d52bd25d13bc']
    ]) {
      assert.equal(sha(text), hash, `the 1.90.0 ${where} is not the text that was submitted on 9 November 2026`)
      assert.ok(size > 0, `the 1.90.0 ${where} is empty`)
      const heading = { 'promotional text': '### Promotional text, 1.90.0', 'What’s New': "### What's New in This Version, 1.90.0", Description: '### Description, 1.90.0 (App Store)', keywords: "### Keywords, 1.90.0 (1.89.3's, unchanged)", notes: '### Notes for App Review, 1.90.0' }[where]
      assert.ok(prose(heading).includes('as submitted on 9 November 2026'), `the 1.90.0 ${where} is not said to be as submitted`)
      assert.ok(prose(heading).includes(said), `the 1.90.0 ${where}'s prose does not give its measured length, ${said}`)
    }
    assert.deepEqual([characters(promo), characters(whatsNew), characters(description), characters(keywords), Buffer.byteLength(filled)], [163, 788, 2760, 99, 2351], 'the 1.90.0 texts are not the lengths App Store Connect gave back')
    assert.ok(section.includes('The App Store blocks below are those texts\nas submitted, read back from App Store Connect the same day'), 'the section does not say its Apple blocks are the texts as submitted')
    /* The real review video links never in the public repository, here or anywhere in the file. */
    assert.doesNotMatch(store, /drive\.google\.com\/file\/d\/[A-Za-z0-9_-]{20,}/, 'a review video’s link is in docs/app-store.md, which is public')
    /* No subtitle went: the heading says so, and no block sits under it. */
    const subAt = section.indexOf('### Subtitle, 1.90.0: none')
    assert.ok(subAt > 0, 'the 1.90.0 section does not say there is no subtitle')
    assert.ok(section.indexOf('```', subAt) > section.indexOf("### Keywords, 1.90.0 (1.89.3's, unchanged)", subAt), 'a subtitle block sits under the 1.90.0 subtitle, and none went')
    assert.match(flat(section.slice(subAt, section.indexOf('### Keywords, 1.90.0', subAt))), /App Information's subtitle is empty, on the live version and on 1\.90\.0 alike/)
    /* The keywords went as 1.89.3's, word for word. */
    assert.equal(keywords, 'fractal,audio,guitar,amp,fm3,fm9,axefx,am4,vp4,preset,scene,setlist,tuner,pedalboard,bluetooth,midi', 'the 1.90.0 keywords are not 1.89.3’s, which is what went')
    /* The Tested on line went with its brackets unfilled, and is kept so. */
    assert.equal(line(notes, 'Tested on: '), 'Tested on: iPhone 17 Pro Max, iOS [version]; Apple Watch [model], watchOS [version].', 'the Tested on line is not as it went')
    assert.deepEqual((notes.match(/\[[^\]\n]*\]/g) || []).filter((b) => !/video link/.test(b)), ['[version]', '[model]', '[version]'], 'the 1.90.0 notes hold brackets other than the Tested on line’s')

    /* APPLE'S BOXES. */
    assert.ok(characters(promo) <= 170, `the 1.90.0 promotional text is ${characters(promo)} characters; Apple takes 170`)
    assert.ok(characters(whatsNew) <= 4000, `What's New for 1.90.0 is ${characters(whatsNew)} characters; Apple takes 4000`)
    assert.ok(characters(description) <= 4000, `the 1.90.0 Description is ${characters(description)} characters; Apple takes 4000`)
    assert.ok(Buffer.byteLength(filled) <= 4000, `the 1.90.0 notes are ${Buffer.byteLength(filled)} bytes with their links; Apple's Notes box takes 4000`)
    assert.ok(keywords.length <= 100 && !/,\s|\bcme\b|widi/i.test(keywords), `the 1.90.0 keywords are ${keywords.length} characters, or name CME's products`)

    /*
     * NO VP4 IN WHAT WENT TO APPLE, but for the keywords, which went as
     * 1.89.3's: the one place left, said so over them, for the next version
     * to take out if Justin wants (keywords change only with a version).
     */
    const apple = [['notes', notes], ['What’s New', whatsNew], ['Description', description], ['promotional text', promo]]
    for (const [where, text] of apple) assert.doesNotMatch(text, /VP4/i, `the 1.90.0 ${where} name the VP4, and Justin said to leave it out of everything that goes to Apple`)
    assert.match(prose("### Keywords, 1.90.0 (1.89.3's, unchanged)"), /They still name `vp4`, the one VP4 left in what went to Apple for 1\.90\.0\./, 'the keywords’ VP4 is not said to be the one left')

    /* FRACTAL AUDIO'S SENTENCE, word for word, with the trademark line that leaves the VP4 out. */
    assert.equal(description.split(NOT_AFFILIATED).length, 2, 'the 1.90.0 Description does not say Fractal Audio’s sentence word for word, once')
    assert.ok(description.split('\n\n').includes(AFFILIATION_APPLE), 'the 1.90.0 Description’s small print is not Fractal Audio’s sentence and the Apple trademark line')
    assert.ok(!description.includes(TRADEMARKS) && !description.includes(AFFILIATION), 'the 1.90.0 Description carries the trademark line that names the VP4')
    assert.ok(description.includes(TRADEMARKS_APPLE))
    /* Where it sits, and that it is his choice, recorded. */
    const paragraphs = description.split('\n\n')
    assert.equal(paragraphs.indexOf(AFFILIATION_APPLE), paragraphs.length - 2, 'the Description’s small print moved from where it went')
    assert.ok(flat(section).includes("Fractal Audio's sentence and the trademark line are the Description's second-last paragraph, not its second."), 'the section does not record where the sentence went')

    /* THE SWITCH: every Edit line names the units this version opens, and nothing else. */
    const NAMES = Object.fromEntries(BLE_UNITS.map((u) => [u.key, u.name]))
    const opened = Object.keys(EDIT_FROM_STORE).filter((u) => EDIT_FROM_STORE[u]?.ios === '1.90.0' && EDIT_FROM_STORE[u]?.android === '1.90.0')
    assert.ok(opened.length > 0, 'the 1.90.0 texts open Edit over Bluetooth, and EDIT_FROM_STORE opens it on no unit from 1.90.0')
    assert.ok(!Object.prototype.hasOwnProperty.call(EDIT_FROM_STORE, 'vp4'), 'the VP4 is in the Edit switch')
    const unitsIn = (text) => BLE_UNITS.filter((u) => new RegExp(`\\b${u.name}\\b`).test(text)).map((u) => u.key)
    const appleEdit = [
      ['notes', line(notes, '• Edit over Bluetooth on the')],
      ['What’s New', whatsNew.split('\n')[0]],
      ['Description, EDIT', paragraph(description, 'EDIT YOUR TONE OVER BLUETOOTH\n')]
    ]
    const googleEdit = [
      ['Play Description, WHAT IT DOES', line(playDescription, '• Open a block')],
      ['Play Description, BLUETOOTH', (playDescription.match(/On an AM4[^.]*, Edit opens over Bluetooth too[^.]*\./) || [''])[0]],
      ['Play release notes', play.split('\n')[0]],
      ['App access note', paragraph(access, 'Edit over Bluetooth, new in this version')],
      ['short App access note', (accessShort.match(/New: Play → Edit over Bluetooth[^;]*;/) || [''])[0]]
    ]
    for (const [where, text] of [...appleEdit, ...googleEdit]) {
      assert.ok(text.length > 30, `the 1.90.0 ${where} say nothing of Edit over Bluetooth`)
      /* Google's say "Not on a VP4" and its kin; Apple's name no VP4 at all (above). */
      assert.deepEqual(unitsIn(text.replace(/[Nn](?:ot|ever) on a VP4|not VP4/g, '')), opened, `the 1.90.0 ${where} name other units than the ${opened.map((u) => NAMES[u]).join(', ')} EDIT_FROM_STORE opens from 1.90.0`)
      assert.match(text, /over Bluetooth|by Bluetooth/i, `the 1.90.0 ${where} do not say Edit is over Bluetooth`)
      /* Edit lines say Bluetooth: the cable is said on its own, never paired with the unit list (the AM4 is the only unit that has run by cable). */
      assert.doesNotMatch(text, /USB cable/, `the 1.90.0 ${where} name the USB cable beside every unit that edits`)
    }
    /* Google's drafts say Edit opens, never that it works; Apple's What's New says "works", in Justin's words, recorded. */
    for (const [where, text] of googleEdit) assert.doesNotMatch(text, /\bworks? (on|with)\b/, `the 1.90.0 ${where} say Edit works on a unit, where it only opens`)
    assert.match(whatsNew.split('\n')[0], /^• New: Edit over Bluetooth\. On an AM4, FM3, FM9 or Axe-Fx III, Play's Edit now works with no computer/, 'What’s New does not open on Edit over Bluetooth as it went')
    assert.ok(flat(section).includes(`What's New says Play's Edit "now works" with no computer.`), 'the section does not record What’s New’s "works"')
    for (const [where, text] of [['Play release notes', play], ['App access note', access], ['short App access note', accessShort]]) {
      assert.match(text, /[Nn]ot on a VP4|[Nn]ever on a VP4|not VP4/, `the 1.90.0 ${where} do not say Edit is never on a VP4`)
    }
    assert.doesNotMatch(section, /Edit over Bluetooth or a USB cable|edit over Bluetooth or a USB cable/, 'a 1.90.0 text says Edit over Bluetooth or a USB cable, which names the cable on every unit')
    /* What Edit does not do, said where a reviewer finds it, and that Edit says so too. */
    assert.match(line(notes, '• Edit over Bluetooth on the'), /: Settings, Bluetooth under My rig, pick the unit, Connect, then Play's Edit\. .*It does not save[^.]*, and says so\.$/, 'the notes do not say where Edit is, or that it does not save')
    assert.match(whatsNew.split('\n')[0], /Save on the unit itself to keep a change\.$/, 'What’s New does not say to save on the unit')
    assert.ok(page.includes('<Heading>1 · Pick your unit</Heading>'), 'the texts say to pick the unit on a Bluetooth page that no longer has the step')
    assert.ok(settings.indexOf('<SetupRow title="Bluetooth"') > settings.indexOf('<Group title="My rig"'), 'the texts send people to Settings → My rig → Bluetooth, which is not there')
    assert.match(description, /\n2\. In the app, open Settings → My rig → Bluetooth and pick your unit\.\n/)

    /* THE CABLE, said on its own, and never a unit on a cable but the AM4 (shared/bluetooth-gear.mjs, TRIED_NOTES); the FM3's port where it is named. */
    const cable = [
      ['notes', line(notes, '• A unit on a USB cable')],
      ['What’s New', line(whatsNew, '• A unit plugged into your iPhone or iPad by USB cable')],
      ['Description', paragraph(description, 'An AM4 can even plug straight into')]
    ]
    for (const [where, text] of cable) {
      assert.ok(text.length > 30 && /USB cable/.test(text), `the 1.90.0 ${where} do not say the USB cable`)
      assert.ok(unitsIn(text.replace(/\(not the FM3, whose USB port isn't MIDI\)/, '')).every((u) => u === 'am4'), `the 1.90.0 ${where} name a unit on a cable other than the AM4`)
    }
    assert.match(cable[1][1], /\(not the FM3, whose USB port isn't MIDI\)/, 'What’s New does not say the FM3 cannot plug in')

    /* THE DEMO AND THE LABELS the app draws today: "Let’s go", never "Open Play". */
    const demo = paragraph(notes, 'No hardware? Use the demo')
    assert.match(demo, /^No hardware\? Use the demo, no account needed: tap OK on the independent-app card, /, 'the notes do not open the demo on the startup card')
    /* The card itself was taken out of the app on 25 November 2026 (Justin); these notes are kept as they were submitted. */
    for (const label of ['Get started', 'Got it', 'Start free demo', 'Play with ', 'Let’s go']) {
      assert.ok(demo.includes(label) && access.includes(label) && accessShort.includes(label), `the 1.90.0 notes or App access notes do not say to tap "${label}"`)
      assert.ok(read('shared/onboarding.mjs').includes(label), `the 1.90.0 texts say to tap "${label}", which the walkthrough no longer says`)
    }
    for (const text of [notes, whatsNew, description, promo, access, accessShort]) assert.ok(!/Open Play/.test(text), 'a 1.90.0 text still says Open Play')
    /* The opening names the ways with no computer first. */
    assert.match(notes.split('\n\n')[0], /^A remote for Fractal Audio guitar units, by a Bluetooth MIDI adapter or a USB cable with no computer, or through a computer\.$/, 'the 1.90.0 notes do not open on the ways with no computer')
    /* The trial, by the button's own words; the purchase page's own Unlock Full Version. */
    const trial = line(notes, '• Free 7-day trial')
    assert.ok(trial.includes(`${TRIAL_BUTTON} on the purchase page`), 'the notes name a trial button the purchase page does not draw')
    assert.match(trial, /One per account and device; try it with a NEW account\.$/)
    assert.match(read('mobile/src/screens/Paywall.js'), /'Unlock Full Version'/)
    assert.ok(notes.includes('Restore is under Unlock Full Version.'))
    assert.match(description, /\nTRY IT FREE FOR 7 DAYS\nStart a free 7-day trial of the full version and use it with your own rig\. Nothing is charged when it ends/)
    assert.ok(access.includes(`"${TRIAL_BUTTON}"`) && itemNote.includes(`"${TRIAL_BUTTON}"`), 'Google’s note or the item’s own note names another trial button')
    assert.match(paragraph(access, 'Free 7-day trial'), new RegExp(`once its trial starts, Play asks once "${HOW_CONNECT.head.replace(/[?]/g, '\\?')}"`), 'Google’s note puts How do you connect a step early, or by another name')
    assert.ok(!/Restart now/.test(itemNote), 'the item’s 1.90.0 note offers a restart that a 1.90.0 copy does not need')
    /* What else reached App Store copies by update since build 31 (2.5.19): the notes' Also line and What's New between them, as they went. */
    const also = line(notes, '• Also:')
    for (const [said, what] of [[/optional name and profile photo \(deleted with the account\)/, 'the optional name and the profile photo'], [/five pictures and a video in reports \(Apple's picker\)/, 'five pictures and a video, from Apple’s picker'], [/opt-in anonymous usage share/, 'the usage share'], [/What's new under About/, 'What’s new'], [/frosted glass/, 'the glass look']]) {
      assert.match(also, said, `the 1.90.0 notes leave out ${what}, new since 1.89.3`)
    }
    assert.match(whatsNew, /\n• On an Axe-Fx III over Bluetooth, Play now shows the NAM and IR Player blocks\.$/, 'What’s New leaves out the NAM blocks')
    assert.match(whatsNew, /\n• A quicker start, Bluetooth first, and Bluetooth connects more reliably\.\n/)
    /* 2.5.19: what only the developer's account sees, and no unit, since none is held back. */
    for (const [where, text] of [['Apple notes', line(notes, 'Developer pages and the Axiom switch')], ['App access note', paragraph(access, "Only on the developer's own account:")]]) {
      assert.ok(text.length > 0, `the ${where} do not say what only the developer’s account sees`)
      assert.match(text, /Developer pages/)
      assert.match(text, /Axiom/, `the ${where} leave out the Axiom switch`)
      for (const u of BLE_UNITS) assert.ok(!text.includes(u.name), `the ${where} name the ${u.name} as the developer’s alone`)
    }
    assert.match(line(notes, 'Developer pages and the Axiom switch'), /only on the developer's own account, checked by the server\.$/)
    /* Google's note still says no other account sees them, the review login included (Apple's line, as it went, says the server checks). */
    assert.match(paragraph(access, "Only on the developer's own account:"), /No other account sees them, (the demo account|this one) included/, 'Google’s note no longer says no other account sees the Developer pages')
    assert.match(paragraph(access, "Only on the developer's own account:"), /Developer pages \(messages, customers, sales, trials, giving access, app health, testing tools\)/, 'Google’s note leaves out a Developer page, giving access among them')
    assert.match(settings, /<SetupRow title="Customers" status="Sales, sign-ups, and giving access"/, 'Google’s note says giving access is on the Developer pages, and it is not')
    /* Deleting an account (5.1.1(v)), with the label the app draws. */
    assert.match(line(notes, 'Delete account:'), /^Delete account: Settings, the account card, Delete account, "Delete my account" \(video 3\)\./)
    assert.ok(read('mobile/src/screens/Settings.js').includes('Delete my account'), 'the notes name a Delete my account the app no longer draws')
    assert.match(line(notes, 'Services:'), /Bluetooth and USB use no server\.$/)

    /*
     * THE VIDEOS (2.1): the same four as 1.89.0's, video 1 a real FM3
     * through a computer and video 4 Bluetooth on a real AM4. No Edit
     * video: Justin's call, recorded, with how to film one if Apple asks.
     */
    const videos = (text) => text.slice(text.lastIndexOf('\nVideos:\n'))
    assert.equal(videos(notes), videos(fenced(store, '### Notes for App Review, 1.89.0').trim()), 'the 1.90.0 notes’ videos are not the four 1.89.0 named')
    assert.match(notes, /\nVideos:\n1\. FM3 hardware: \[FM3 video link\]\n2\. Presets: \[presets video link\]\n3\. Deleting an account: \[account deletion video link\]\n4\. Bluetooth with an AM4: \[Bluetooth video link\]$/, 'the four videos are not listed at the end of the 1.90.0 notes')
    assert.equal(line(notes, 'Hardware: '), 'Hardware: video 1, a real FM3 through a computer; video 4, Bluetooth on a real AM4.', 'the Hardware line does not point at the hardware videos')
    assert.ok(prose('### Notes for App Review, 1.90.0').includes("no Edit video (Justin's call)"), 'the notes’ prose does not record that no Edit video went, and whose call it was')
    const video = flat(section.slice(section.indexOf("### No Edit video (Justin's call), and if Apple asks for one"), section.indexOf("### The free item's review note")))
    assert.ok(video.length > 200, 'the section does not say how to film Edit if Apple asks')
    for (const [said, why] of [
      [/sign in with the review account \(the one in App Review Information\), not yours/, 'to film it on the review account'],
      [/Not a screen recording\./, 'that it is filmed, not recorded'],
      [/\*\*Anyone with the link\*\*/, 'how the link is shared'],
      [/\*\*Never make it public\*\*/, 'that it is never made public'],
      [/a reply in App Store Connect with a link, and no build/, 'that it costs no build']
    ]) assert.match(video, said, `the Edit video steps do not say ${why}`)
    assert.doesNotMatch(section, /\[Edit video link\]|\[cable video link\]|^### Video 5/m, 'the 1.90.0 section still holds a place for a video that did not go')

    /* NO OTHER PLATFORM IN APPLE'S TEXTS. */
    for (const [where, text] of [...apple, ['keywords', keywords]]) {
      assert.doesNotMatch(text, /android|google play|play store/i, `the 1.90.0 ${where} name another platform, which Apple's 2.3.10 turns down`)
    }

    /* THE WORD RULES, in every 1.90.0 block, Apple's as they went and Google's as drafted. */
    const disclaimer = /not affiliated with, endorsed by, or\s+supported by/gi
    for (const [where, text] of [['notes', notes.replace(/^Tested on: /m, '')], ['What’s New', whatsNew], ['Description', description], ['promotional text', promo], ['keywords', keywords], ['Play Description', playDescription], ['Play release notes', play], ['App access note', access], ['short App access note', accessShort], ['item note', itemNote]]) {
      assert.doesNotMatch(text.replace(disclaimer, ''), /\b(official|certified|approved|endorsed|authori[sz]ed|sponsored)\b/i, `the 1.90.0 ${where} call the app something Fractal Audio has not made it`)
      assert.doesNotMatch(text, /Fractal Audio Systems,? Inc\b|sponsored by/i)
      assert.doesNotMatch(text, /\bfractal\s+(?:(?:desktop|computer|mac|windows|linux|pc|phone|watch)\s+)?app/i, `the 1.90.0 ${where} say "the Fractal app"`)
      assert.doesNotMatch(text, /fractalaudio\.com|contact Fractal|Fractal('s| Audio's)? support/i, `the 1.90.0 ${where} send somebody to Fractal Audio for help with the app`)
      assert.doesNotMatch(text, /\btried\b|\btested\b|not tried/i, `the 1.90.0 ${where} say what has been tried, which is the Developer page’s`)
      assert.doesNotMatch(text, /best (one|way)|preferred/i, `the 1.90.0 ${where} rank the two ways`)
      assert.doesNotMatch(text, /this phone/i)
      assert.ok(!/\bfree\b[^.\n]{0,40}\b(desktop|computer) app\b|\b(desktop|computer) app\b[^.\n]{0,20}\bis free\b/i.test(text), `the 1.90.0 ${where} call the desktop app free`)
      for (const l of text.split('\n').filter((x) => /bluetooth/i.test(x))) assert.doesNotMatch(l, /\bbeta\b/i, `the 1.90.0 ${where} call Bluetooth a beta`)
    }
    for (const [where, text] of apple) assert.doesNotMatch(text, /\bbeta\b/i, `the 1.90.0 ${where} say beta`)
    /* Help with the app is Justin's own channels. */
    assert.match(description, /\nQuestions or ideas\? Settings → Troubleshooting → Feedback, or fractal\.newbold\.cloud\/support\.html\.$/, 'the Description does not end on where help comes from')
    /* Bluetooth first, wherever the two ways sit side by side. */
    assert.match(description.split('\n\n')[0], /Plug a small Bluetooth MIDI adapter into your unit/, 'the 1.90.0 Description does not open on Bluetooth')
    assert.match(description, /\nPREFER A COMPUTER\?\n.*A computer has less lag and more features/, 'the 1.90.0 Description does not say what a computer adds')
    assert.match(promo, /over Bluetooth or a computer/, 'the 1.90.0 promotional text does not put Bluetooth first')
    assert.match(description, /\nSUPPORTED UNITS\nFM3, FM9, Axe-Fx III and AM4\.\n/, 'the 1.90.0 Description’s units are not the ones that went')

    /* GOOGLE'S DESCRIPTION: Justin's live Play text, Bluetooth first, with the 1.90.0 changes, Fractal Audio's sentence second, and the trademark line that names the VP4. */
    const playParagraphs = playDescription.split('\n\n')
    assert.match(playParagraphs[0], /^Control your Fractal unit from your phone, by Bluetooth or through a computer\./, 'the Play Description does not open on the two ways, Bluetooth first')
    assert.match(playParagraphs[0], /A computer has less lag and more features\.$/)
    assert.doesNotMatch(playDescription, /REQUIRES A COMPUTER|best one|best way|\(computer only\)|\(with a computer\)|No editing or saving/, 'the Play Description keeps a line 1.90.0 makes untrue')
    assert.equal(playParagraphs[1], AFFILIATION, 'the Play Description’s second paragraph is not the shared disclaimer')
    assert.equal(playDescription.split(AFFILIATION).length, 2, 'the Play Description says the disclaimer twice')
    assert.ok(characters(playDescription) <= 4000, `the Play Description is ${characters(playDescription)} characters; Play takes 4000`)
    assert.match(playDescription, / One free trial per account and per device\.\n/, 'the Description’s trial line leaves out the device')
    assert.match(playDescription, /\n• Open a block and change its real parameters on real knobs, through a computer, or by Bluetooth on an AM4, FM3, FM9 or Axe-Fx III\n/)
    assert.match(playDescription, /\nUSB CABLE\nAn AM4 can also plug straight into your phone or tablet with a USB cable: no computer and no adapter, with the same features as Bluetooth\./, 'the Play Description has no USB CABLE section')
    assert.match(playDescription, /\nSUPPORTED UNITS\nFM3, FM9, Axe-Fx III and AM4, and the VP4 \(presets, scenes and effects on and off\)\.\n/, 'the supported units are not the 1.90.0 record’s')
    assert.match(playDescription, /on a VP4, presets and scenes\)/, 'the 1.90.0 record’s Bluetooth section changed')
    assert.doesNotMatch(playDescription, /\biPhone|\biPad|\bApple\b|\bSiri\b|App Store|TestFlight/, 'the Play Description names Apple’s things')
    assert.doesNotMatch(playDescription, /Android/, 'the Play Description names a phone, and it names neither')

    /* GOOGLE'S RELEASE NOTES, within 500. */
    assert.ok(characters(play) <= 500, `Google's release notes for 1.90.0 are ${characters(play)} characters; Play takes 500`)
    assert.doesNotMatch(play, /Siri|iPhone|iPad|Apple/, 'Google is told about Apple’s things')
    /* And with the cable line swapped in, as the prose over the block says: still within 500. */
    const playHead = '### Google Play release notes, 1.90.0'
    const playProse = section.slice(section.indexOf(playHead), section.indexOf('```', section.indexOf(playHead)))
    const swap = [...playProse.matchAll(/`([^`]+)`/g)].map((m) => flat(m[1]))
    assert.equal(swap.length, 2, 'the release notes’ cable swap is no longer one line in and one line out')
    const [cableLine, outLine] = swap
    const playLines = play.split('\n')
    assert.ok(playLines.includes(outLine), `the release notes have no "${outLine}" to take out for the cable line`)
    assert.match(cableLine, /^• .*\bAM4\b.*USB cable/, 'the release notes’ cable line does not say an AM4 plugs in by USB cable')
    const withCable = [playLines[0], cableLine, ...playLines.slice(1).filter((l) => l !== outLine)].join('\n')
    assert.ok(characters(withCable) <= 500, `Google's release notes for 1.90.0 with the cable line are ${characters(withCable)} characters; Play takes 500`)
    assert.ok(flat(playProse).includes(`${characters(withCable)} of the 500 then`), `the release notes do not give their true length with the cable line, ${characters(withCable)}`)
    assert.doesNotMatch(cableLine, /Siri|iPhone|iPad|Apple|this phone/, 'the cable line names Apple’s things, or says this phone')
    /* GOOGLE'S APP ACCESS NOTE: the same labels and limits, and video 4, which exists before the build. */
    assert.match(access, /^This account has the full version\./)
    assert.match(paragraph(access, 'Edit over Bluetooth, new in this version'), /it does not save \(save on the unit itself\), move blocks, change modifiers or names, copy channels, or pick cabs on an FM3, FM9 or Axe-Fx III, and Edit says so at the top\. Not on a VP4\./, 'Google’s note does not say what Edit does not do')
    assert.match(paragraph(access, 'Edit over Bluetooth, new in this version'), /\[Bluetooth video link\]$/, 'Google’s note points at a video that does not exist when it is pasted')
    assert.ok(!/\[Edit video link\]/.test(access + accessShort), 'Google’s note waits for a video that was never filmed')
    assert.match(paragraph(access, 'Bluetooth, part of the full version'), /The row is there only on a device with both MIDI and Bluetooth LE/)
    for (const [where, text] of [['App access note', access], ['short App access note', accessShort], ['Play release notes', play]]) {
      assert.doesNotMatch(text, /\biPhone|\biPad|App Store|TestFlight|\bSiri\b/, `the 1.90.0 ${where} name Apple’s things`)
    }

    /* THE DAY, IN ORDER: both stores clear and Google's changes sent before the build, the trial item approved before the iPhone is released. */
    const day = flat(section.slice(section.indexOf('### Submission day for 1.90.0, step by step'), section.indexOf('### Live day for 1.90.0')))
    const at = (s) => {
      const i = day.indexOf(s)
      assert.ok(i >= 0, `the 1.90.0 submission steps no longer say ${s}`)
      return i
    }
    const order = [
      at('**App Store Connect → Business**'),
      at('**App Store Connect → App Privacy:**'),
      at('**App Store Connect → In-App Purchases → `7-day Trial`:**'),
      at('the Apple Vision Pro setting beside it'),
      at('Personal info → **Name → Optional**'),
      at('**Fraud prevention, security, and compliance**'),
      at('set the delete-account link to https://fractal.newbold.cloud/privacy.html#delete'),
      at('**Play Console → Publishing overview → Send changes for review**'),
      at('**Both stores clear, before the build:**'),
      at('**Justin: Play Console → App content → App access → "Any other information":**'),
      at('**Justin: the yes to the build pair**'),
      at('**GitHub: the ledger row**'),
      at('No Edit video was filmed'),
      at('**The guideline pass**'),
      at('**Version Release: Manually release this version**'),
      at('**Age rating:**'),
      at('**Add for Review → Submit.**'),
      at('**Release This Version only once `7-day Trial` is approved.**')
    ]
    assert.deepEqual([...order].sort((a, b) => a - b), order, 'the 1.90.0 submission steps are out of order')
    assert.match(day, /\*\*1\.90\.0 was added for review on 9 November 2026\*\* \(step 15\)/, 'the steps do not say 1.90.0 is in review')
    assert.match(day, /\*\*Android goes to every Android customer the moment Google approves it\*\*/, 'the steps do not say Android goes out when Google approves it, with Send ticked and Managed publishing off')
    assert.match(day, /While 1\.90\.0 is in review on either store, merge fixes only/, 'the steps do not keep big changes out while 1.90.0 is in review')
    assert.match(day, /"Editing over Bluetooth for customers: AM4, FM3, FM9 and Axe-Fx III"/, 'the steps do not say the row the first pull request after the build writes')
    assert.match(day, /16 November 2026 or later[^.]*Shared Location; Dating and Relationships[^.]*\*\*No\*\*/, 'the age rating step leaves out the new questions')
    assert.match(day, /Full description: \*Google Play Description, from 1\.90\.0\*/, 'the Play Description step does not paste Google’s own Description')
    assert.doesNotMatch(day, /video 5|video 6|five video links|Four things every time/i, 'the steps still wait for a video that was never filmed')

    /*
     * THE LIVE DAY: the website pages wait for it in both stores, and until
     * both stores have 1.90.0 they still say there is no editing over
     * Bluetooth. So the first store's live-day pull request moves only its
     * number (and CLAUDE.md), and the pages go with the second's, the way
     * /bluetooth waited for 1.89.3 in both.
     */
    const live = flat(section.slice(section.indexOf('### Live day for 1.90.0'), section.indexOf('### If Apple or Google says no to Edit')))
    for (const f of ['public/store-versions.json', 'public/bluetooth.html', 'public/bluetooth-guide.html', 'public/support.html', '`EDIT_IN_EMAILS`', 'CLAUDE.md']) assert.ok(live.includes(f), `the 1.90.0 live day leaves out ${f}`)
    assert.match(live, /The first store's moves only public\/store-versions\.json and CLAUDE\.md; the website's words go only in the pull request that brings the second store to 1\.90\.0/, 'the 1.90.0 live day puts the website’s words in the first store’s pull request, which this test refuses')
    assert.match(live, /\*\*The App Store promotional text\*\* went with 1\.90\.0/, 'the live day still waits to write a promotional text that went with the version')
    const stores = JSON.parse(read('public/store-versions.json'))
    const before = (v) => { const a = String(v).split('.').map(Number), b = [1, 90, 0]; for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false }
    const words = (f) => flat(read(f).replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' '))
    if (before(stores.ios) || before(stores.android)) {
      assert.ok(!/From version 1\.90\.0/.test(words('public/bluetooth.html') + words('public/bluetooth-guide.html') + words('public/support.html')), 'a website page says what 1.90.0 does before both stores have it: a merge publishes the website before review')
      /*
       * What's new is the one place the 1.90.0 words go before the live day:
       * the house rule puts the line in the build pull request, and every
       * copy and the website's page get it on that merge. "From version
       * 1.90.0 of the app" keeps it true on a 1.89.3 or 1.89.36 copy; telling
       * the player to update from the store would not be, while a store has
       * no 1.90.0 to give.
       */
      assert.doesNotMatch(words('public/whats-new.html') + ' ' + read('shared/whats-new.json'), /\bupdate\b[^.]{0,40}\bfrom (the )?(app store|play store|google play|store)\b|\bfrom the store to get it\b/i, 'What’s new tells players to update from the store before both stores have 1.90.0')
      /* The guide, short since 9 November 2026, says nothing of editing either way (its own test above). */
      assert.doesNotMatch(words('public/bluetooth-guide.html'), /\bedit/i, 'the guide speaks of editing before both stores have 1.90.0')
      assert.match(words('public/support.html'), /with no editing or saving\./)
    } else {
      /*
       * BOTH STORES HAVE 1.90.0 (the App Store since 9 November 2026,
       * Google Play since the 10th, by its own listing and Justin's
       * "Google's 1.9 0.0 is already live"), so the pages say what 1.90.0
       * does, in the live day's own words. The branch above stays for a
       * store number set back: with either store older, the pages must go
       * back to "no editing" with it.
       */
      const web = words('public/bluetooth.html') + ' ' + words('public/support.html')
      assert.match(words('public/bluetooth.html'), /From version 1\.90\.0 of the app, Edit opens over Bluetooth on an AM4, FM3, FM9 or Axe-Fx III too/, '/bluetooth does not say what 1.90.0 does, with 1.90.0 live in both stores')
      assert.match(words('public/support.html'), /from version 1\.90\.0 Edit opens over it on an AM4, FM3, FM9 or Axe-Fx III\./, 'the support page does not say what 1.90.0 does, with 1.90.0 live in both stores')
      assert.ok(!/no editing or saving/i.test(web), 'a website page still says there is no editing over Bluetooth, with 1.90.0 live in both stores')
      for (const line of web.match(/[^.]*\bEdit opens over[^.]*\./g) || []) assert.ok(!/VP4/.test(line), `a website page says a VP4 edits over Bluetooth: ${line}`)
      /* The guide is short since 9 November 2026 and no longer has the list the editing bullet was written for: it still says nothing of editing, either way. */
      assert.doesNotMatch(words('public/bluetooth-guide.html'), /\bedit/i, 'the guide speaks of editing; that is /bluetooth’s and the app’s')
      assert.match(live, /\*\*Done on 10 November 2026\.\*\*/, 'the live day does not say it was done')
      /* The email's sentence goes on in the repository the same day; the deployed function is the README's steps. */
      assert.match(read('supabase/functions/setup-reminder/index.ts'), /^export const EDIT_IN_EMAILS = true$/m, 'both stores have 1.90.0 and the setup emails’ editing sentence is still off in the repository')
    }
    /* And if a store says no, the What's new line that reached every copy by update comes out with the website's words. */
    assert.match(flat(section.slice(section.indexOf('### If Apple or Google says no to Edit'))), /the 9 November line in shared\/whats-new\.json, which says Edit opens from 1\.90\.0, comes out/)
  })

  test('the 2.0.0 texts fit every store box, name no VP4 to Apple, and promise only what the switches opened', async () => {
    /*
     * 2.0.0 is the store version that opens what had been the developer's
     * own (17 November 2026: "Enable all new features for all users that
     * were on my account. Except for the scroll wheel for presets"). No
     * build: the pair of 16 November, with the features opened by update on
     * 2.0.0 copies only. These are DRAFTS for pasting, so they are held to
     * the rules and not to a hash; the day they go to Apple they become the
     * record, as 1.90.0's did.
     */
    const store = read('docs/app-store.md')
    const { fenced } = await import('../scripts/store-text.mjs')
    const from = store.indexOf("## 2.0.0: What had been the developer's own, for customers")
    const to = store.indexOf('## Kept for the record: the 1.87.1 texts (not for pasting)')
    assert.ok(from > store.indexOf('## 1.90.0: Editing over Bluetooth for customers') && to > from, 'the 2.0.0 section is missing, or out of place')
    const section = store.slice(from, to)
    const block = (heading) => fenced(section, heading).trim()
    const notes = block('### Notes for App Review, 2.0.0')
    const whatsNew = block("### What's New in This Version, 2.0.0")
    const description = block('### Description, 2.0.0 (App Store): one paragraph, his to change')
    const play = block('### Google Play release notes, 2.0.0')
    const access = block('### Google Play App access, 2.0.0: what to change')
    for (const [name, text] of [['notes', notes], ['What’s New', whatsNew], ['Description paragraph', description], ['Play notes', play], ['App access', access]]) assert.ok(text.length > 100, `the 2.0.0 ${name} are missing`)

    /* Apple's boxes. The notes are measured with four links of the shape the real ones have, in the brackets' place. */
    const drive = 'https://drive.google.com/file/d/' + 'x'.repeat(33) + '/view?usp=drive_link'
    const sent = notes.replace(/\[[^\]\n]*video link\]/g, drive)
    assert.equal((notes.match(/\[[^\]\n]*video link\]/g) || []).length, 4, 'the notes do not carry the four videos as the house’s brackets')
    assert.doesNotMatch(notes, /https?:\/\//, 'a real link is in the notes: the repository is public and the review videos never are')
    assert.ok(Buffer.byteLength(sent) <= 4000, `the 2.0.0 notes are ${Buffer.byteLength(sent)} bytes with their links; Apple takes 4000`)
    assert.ok(Buffer.byteLength(sent) <= 3000, `the 2.0.0 notes are ${Buffer.byteLength(sent)} bytes with their links: "We really don't need that much"`)
    assert.ok([...whatsNew].length <= 4000 && [...whatsNew].length <= 1300, `What's New for 2.0.0 is ${[...whatsNew].length} characters`)
    assert.ok([...play].length <= 500, `the Play release notes are ${[...play].length} characters; Play takes 500`)

    /* "Leave out all the stuff on the VP4" (9 November 2026): nothing that goes to Apple names it. Google's App access may. */
    for (const [name, text] of [['notes', notes], ['What’s New', whatsNew], ['Description paragraph', description]]) {
      assert.doesNotMatch(text, /VP4/i, `the 2.0.0 ${name} name the VP4, which Apple's texts leave out`)
    }
    /* The house rules, in every text a store or a player reads. */
    for (const [name, text] of [['notes', notes], ['What’s New', whatsNew], ['Description paragraph', description], ['Play notes', play], ['App access', access]]) {
      assert.doesNotMatch(text, /\bbeta\b/i, `the 2.0.0 ${name} call something a beta`)
      assert.doesNotMatch(text, /\btried\b|\buntried\b|\btested\b(?! on:)/i, `the 2.0.0 ${name} say what has been tried`)
      assert.doesNotMatch(text, /\bofficial|certified|endorsed|\bsoon\b|coming/i, `the 2.0.0 ${name}: official, or a promise`)
      assert.doesNotMatch(text, /this phone/i, `the 2.0.0 ${name}: “this phone”`)
      /* Never the review login itself: App Store Connect and Play Console have their own boxes for it. */
      assert.doesNotMatch(text, /[\w.+-]+@[\w-]+\.[\w.-]+|password\s*[:=]/i, `the 2.0.0 ${name} carry a login`)
    }
    /* Apple's 2.3.10: no other platform in what an iPhone's listing says; and Play's notes name no Apple device. */
    for (const text of [whatsNew, description]) assert.doesNotMatch(text, /android|google play/i)
    assert.doesNotMatch(play, /iphone|ipad|apple watch|\bios\b|app store/i, 'the Play release notes name an Apple device')

    /* What the notes have to say (the guideline pass, above them in the section). */
    assert.match(notes, /New in 2\.0\.0:/)
    assert.match(notes, /close the app fully and open it again/, 'the notes do not say the build runs its own copy on its first launch')
    assert.match(notes, /TONE3000 \(tone3000\.com, a third-party library of NAM captures, shown with its permission\), Axe-Fx III only/, 'the notes do not say what TONE3000 is and where it shows')
    assert.match(notes, /Sign-in is TONE3000's own page, with a free TONE3000 account\. Once signed in, Settings, My rig, TONE3000 signs out of it, and so does the app's own Sign out\./, 'the notes do not say how TONE3000 is signed in to and out of')
    assert.match(notes, /The demo has no NAM block\./, 'the notes let a reviewer look for TONE3000 in the demo')
    assert.match(notes, /Services: [^\n]*TONE3000 \(captures, only when opened\)\. Bluetooth and USB use no server\./, 'the services line leaves TONE3000 out')
    assert.match(notes, /Developer pages and the Axiom switch in Settings show only on the developer's own account, checked by the server\./)
    assert.match(notes, /no background mode/, 'the watch’s check-in is not said to use no background mode')
    assert.match(notes, /Delete account: Settings, the account card, Delete account, "Delete my account"/)

    /* AND ONLY WHAT IS OPEN: each thing the texts promise has its switch on, so a text can never run ahead of the app. */
    const features = await import('../mobile/src/lib/features.js')
    const promised = [
      [/on its side/, 'PHONE_SIDEWAYS_FOR_EVERYONE'],
      [/\bSave\b/, 'SAVE_OVER_BLUETOOTH_FOR_EVERYONE'],
      [/Quick build/, 'QUICK_BUILD_FOR_EVERYONE'],
      [/Quick build/, 'CHAIN_OVER_BLUETOOTH_FOR_EVERYONE'],
      [/unit's own order/, 'BLOCK_ORDER_FROM_GRID_FOR_EVERYONE'],
      [/follow the unit/, 'LIVE_KNOBS_FOR_EVERYONE'],
      [/scene('s)? levels?/, 'OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE'],
      [/list settings/, 'EDIT_SETTINGS_FOR_EVERYONE'],
      [/TONE3000/, 'TONE3000_QUICK_FOR_EVERYONE'],
      [/Metronome/, 'METRONOME_FLASH_CHOICE_FOR_EVERYONE'],
      [/lin(e|ing) it up/, 'METRONOME_LINE_UP_FOR_EVERYONE'],
      [/quick edit/, 'WATCH_QUICK_EDIT_FOR_EVERYONE'],
    ]
    for (const [says, name] of promised) {
      assert.match(notes, says, `the notes no longer say what ${name} opens`)
      assert.equal(features[name], true, `the 2.0.0 notes promise what ${name} keeps to the developer's account`)
    }
    assert.match(whatsNew, /pick the NAM block's capture in Edit/)
    assert.equal(features.NAM_PICKER_FOR_EVERYONE, true, 'What’s New promises the capture picker, and it is the developer’s only')
    /* The sign-out the notes name is on Settings, for every account: its row and its question, by their own words. */
    const words = await import('../mobile/src/lib/tone3000Words.js')
    assert.equal(words.T3K_SIGN_OUT_ASK, 'Sign out of TONE3000?', 'the notes say Sign out of TONE3000 is in Settings, and the app asks something else')
    const settingsPage = read('mobile/src/screens/Settings.js').replace(/\s+/g, ' ')
    assert.match(settingsPage, /Alert\.alert\(T3K_SIGN_OUT_ASK, t3kSignOutBody\(t3kHere\.name\)/, 'the notes say Sign out of TONE3000 is in Settings, and Settings has none')
    assert.match(settingsPage, /\{t3kHere\.signedIn \? \(/, 'the TONE3000 row is not drawn by whether a TONE3000 sign-in is kept')
  })

  test('the licences of what we ship travel with it', () => {
    /*
     * THIS IS THE ONE THAT BECOMES A PROBLEM ONLY ONCE MONEY IS INVOLVED, which
     * is why it was missing: the app has been free and private, and neither
     * licence has ever been shipped anywhere.
     *
     * The desktop apps bundle two separate projects and they are not under the
     * same terms. ForgeFX is MIT — its copyright notice "shall be included in
     * all copies or substantial portions" — and we put a copy inside a signed
     * installer. forgefx-midi is Apache-2.0, which asks for three things: the
     * licence, the contents of its NOTICE file (section 4(d)), and prominent
     * notices stating that we changed the files (section 4(b)). We changed
     * both, heavily.
     *
     * So this checks that the texts are present and that the generated file
     * carries them, rather than that somebody remembered.
     */
    for (const [file, mustSay] of [
      ['licences/forgefx-MIT.txt', /MIT License/],
      ['licences/forgefx-midi-APACHE-2.0.txt', /Apache License/],
      ['licences/forgefx-midi-NOTICE.txt', /Apache License, Version 2\.0/],
      /* The web app's two fonts, carried as its own files since 2 November 2026 (src/fonts.css). */
      ['licences/archivo-OFL-1.1.txt', /SIL OPEN FONT LICENSE Version 1\.1/],
      ['licences/dm-mono-OFL-1.1.txt', /SIL OPEN FONT LICENSE Version 1\.1/]
    ]) {
      const text = read(file)
      assert.ok(text.trim().length > 200, `${file} is empty or a stub`)
      assert.match(text, mustSay, `${file} is not the licence it claims to be`)
      /* A licence with its copyright line stripped is the one failure mode
         that looks fine and satisfies nothing. */
      assert.match(text, /Copyright/i, `${file} has lost its copyright line`)
    }

    /* Section 4(b): say what we changed. The lock file records every change
       with the symptom that caused it; this is the notice that points at it. */
    const mods = read('licences/MODIFICATIONS.md')
    assert.match(mods, /forgefx-midi/, 'the modifications notice does not mention the codec')
    assert.match(mods, /Apache-2\.0 requires it|section 4\(b\)|Section 4\(b\)/, 'nothing says why the notice exists')
    for (const branch of ['claude/address-one-host']) {
      assert.ok(
        read('desktop/forgefx.lock.json').includes(branch),
        `the lock no longer pins ${branch}, so MODIFICATIONS.md describes something we do not ship`
      )
    }

    /*
     * And the generated file carries all of it. Checked by content rather than
     * by regenerating: the walk reads node_modules, which differs between a
     * machine that has vendored the device server and one that has not, so a
     * byte-for-byte staleness check would fail for a reason that is not a
     * fault.
     */
    const notices = read('NOTICES.md')
    assert.match(notices, /MIT License/, 'the notices file carries no MIT licence')
    assert.match(notices, /Apache License/, 'the notices file carries no Apache licence')
    assert.match(notices, /Stephen Staker/, "the codec's copyright holder is not named")
    assert.match(notices, /sKuhLight/, "the server's copyright holder is not named")

    /*
     * The trademark line, which is the upstream author's own and now ours. An
     * app sold under a name that includes somebody else's mark says plainly
     * that it is not theirs.
     */
    /* The wording itself is held by `the app says whose it is not` below,
       against shared/affiliation.mjs. Here it is only that the notices file
       carries a disclaimer at all — matched on the part of the sentence that
       is doing the work rather than on its opening words, which have already
       changed once. */
    assert.match(
      notices,
      /affiliated with, endorsed by, or supported by/i,
      'nothing disclaims affiliation with Fractal Audio Systems'
    )

    /*
     * EVERY PLACE THAT INSTALLS SOMETHING A USER RECEIVES, and the desktop
     * shell is the one that was missed: `desktop/package.json` brings
     * bonjour-service and electron-updater into the signed installer and
     * neither appeared in the first generated file. Electron itself is a
     * devDependency that ships anyway.
     */
    const gen = read('scripts/notices.mjs')
    for (const manifest of ['package.json', 'desktop/package.json', 'mobile/package.json']) {
      assert.ok(gen.includes(`'${manifest}'`), `the notices generator never walks ${manifest}`)
    }
    assert.match(notices, /### Electron/, 'Electron ships inside the apps and is not named')
    assert.match(notices, /serialport/, 'the compiled USB addon is not named')

    /* And it is reachable as a plain URL, which is what a store listing and an
       About screen can both be given. `public/` is served at the site root. */
    assert.ok(read('public/notices.txt').length > 1000, 'there is no plain-text copy to link to')
  })

  test('the web app’s fonts are its own files, so opening it asks Google for nothing and works with no internet', async () => {
    /*
     * index.html loaded Archivo and DM Mono from fonts.googleapis.com and
     * fonts.gstatic.com on every load (audit WEB-6, approved 2 November
     * 2026). The same page is the computer app's own window and the page a
     * phone on the same Wi-Fi opens from the computer, so each of those told
     * Google the player's address and browser, while the privacy page says
     * the computer app alone, or a phone on the same Wi-Fi, sends nothing
     * anywhere; and at a gig with no internet the fonts never came.
     */
    const html = read('index.html')
    const shipped = (dir) =>
      readdirSync(new URL(`../${dir}/`, import.meta.url), { recursive: true })
        .filter((f) => /\.(m?js|jsx|css|html)$/.test(f))
        .map((f) => `${dir}/${f}`)
    /* Comments out: src/fonts.css says where the fonts used to come from. */
    const uncommented = (text) => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
    for (const f of ['index.html', ...shipped('src'), ...shipped('shared')]) {
      assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(uncommented(read(f))), `${f} asks Google for a font again`)
    }
    /* Its attributes in either order: the Google link this replaced had href first. */
    const outside = /<link\b(?=[^>]*\brel="(?:stylesheet|preconnect|dns-prefetch|preload)")(?=[^>]*\bhref="(?:https?:)?\/\/)[^>]*>/i
    assert.ok(outside.test('<link href="https://fonts.googleapis.com/css2?family=Archivo" rel="stylesheet">') && outside.test('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'), 'the check misses a link to another site')
    assert.ok(!outside.test(html), 'index.html loads a stylesheet or opens a connection somewhere else again')

    /* Loaded before the styles that name them, from the bundle's entry. */
    const main = read('src/main.jsx')
    assert.ok(main.indexOf("import './fonts.css'") !== -1, 'the fonts are not part of the app')
    assert.ok(main.indexOf("import './fonts.css'") < main.indexOf("import './styles.css'"), 'the fonts come after the styles that use them')

    /* Every face points at a file that is there, and every file is used. */
    const css = read('src/fonts.css')
    const faces = [...css.matchAll(/@font-face \{([^}]*)\}/g)].map((m) => ({
      family: m[1].match(/font-family: '([^']+)'/)?.[1],
      weight: m[1].match(/font-weight: ([^;]+);/)?.[1],
      url: m[1].match(/url\('([^']+)'\)/)?.[1],
      range: m[1].match(/unicode-range: ([^;]+);/)?.[1]
    }))
    const files = readdirSync(new URL('../public/fonts/', import.meta.url)).sort()
    assert.deepEqual([...new Set(faces.map((f) => f.url))].sort(), files.map((f) => `/fonts/${f}`), 'a face points at a missing file, or a file in public/fonts is never used')
    for (const f of files) {
      assert.match(f, /\.woff2$/, `${f} is not a woff2`)
      const bytes = readFileSync(new URL(`../public/fonts/${f}`, import.meta.url))
      assert.equal(bytes.subarray(0, 4).toString('latin1'), 'wOF2', `public/fonts/${f} is not a font file`)
    }
    /* Exactly what Google served, so the app looks as it did: Archivo 400 to
       600 (the file goes to 900, which would make every bold heading heavier),
       DM Mono 400 and 500, no italic, and every face limited to its subset. */
    assert.deepEqual(
      [...new Set(faces.map((f) => `${f.family} ${f.weight}`))].sort(),
      ['Archivo 400 600', 'DM Mono 400', 'DM Mono 500'],
      'the weights are not the ones the app was drawn with'
    )
    assert.ok(faces.every((f) => f.range), 'a face has no unicode-range, so every page downloads it')
    assert.ok(!/font-style: italic/.test(css), 'an italic was added that the app never had')
    assert.equal(faces.length, (css.match(/font-display: swap;/g) || []).length, 'a face hides the words until its file arrives')
    /* Archivo Expanded was never served (Google Fonts has no such family), so
       headings have always been Archivo: no file for it, and --display still
       falls back to Archivo as it always did. */
    assert.match(read('src/styles.css'), /--display: 'Archivo Expanded', 'Archivo',/, 'the heading font stack changed')

    /* In the bundle the computer app carries, and on the website. */
    const fp = await import('../scripts/computer-fingerprint.mjs')
    const inside = fp.computerInputs()
    for (const want of ['src/fonts.css', ...files.map((f) => `public/fonts/${f}`)]) {
      assert.ok(inside.includes(want), `${want} is not in the computer app's fingerprint, so a change to it would not reach a computer`)
    }

    /* Their licences travel with them: the files, and the notices. */
    for (const [file, holder] of [
      ['licences/archivo-OFL-1.1.txt', 'Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)'],
      ['licences/dm-mono-OFL-1.1.txt', 'Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono)']
    ]) {
      assert.ok(read(file).startsWith(`${holder}\n`), `${file} does not start with its copyright line`)
      for (const notices of ['NOTICES.md', 'public/notices.txt']) {
        assert.ok(read(notices).includes(holder), `${notices} does not carry ${file}; run npm run notices`)
      }
      assert.ok(read('scripts/notices.mjs').includes(`file: '${file}'`), `the notices generator does not carry ${file}`)
    }
  })

  test('the Android page leads with Google Play, and says what the copy from outside it cannot do', async () => {
    /*
     * Every page's "Get the Android app" lands on /android, and so does
     * downloads.html for a visitor on Android. Its one big green button was
     * the APK from GitHub (audit WEB-5, approved 2 November 2026), which is
     * signed with the React Native template's key (apk.yml), so Android
     * refuses it over the Google Play copy; and a copy from outside Google
     * Play has no Google Play billing (mobile/src/lib/purchases.js), so it
     * could not buy the full version either.
     */
    const page = read('public/android.html')
    const { GOOGLE } = await import('../shared/stores.mjs')
    const green = [...page.matchAll(/<a class="get" href="([^"]+)"/g)].map((m) => m[1])
    assert.deepEqual(green, [GOOGLE.url], 'the big green button is not Google Play')
    assert.match(page, /a\.className = 'other'/, 'the copy from GitHub is drawn as the big green button again')
    assert.ok(!/className = 'get'/.test(page), 'the script draws a second green button')
    /* Google Play first, the copy from GitHub under it. */
    assert.ok(page.indexOf(GOOGLE.url) < page.indexOf('id="card"'), 'the copy from GitHub comes before Google Play')
    const words = page
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&rsquo;/g, '’')
      .replace(/&mdash;/g, '—')
      .replace(/\s+/g, ' ')
    assert.match(words, /A copy from outside Google Play/, 'the copy from GitHub is not labelled for what it is')
    assert.match(words, /It won’t install over the Google Play copy/, 'the page does not say the copy will not install over Google Play’s')
    assert.match(words, /buying the full version needs the Google Play copy/, 'the page does not say the copy cannot buy the full version')
    /* The old promise was true only over an earlier copy from this page, and now says so. */
    assert.ok(!/installs over an earlier one without removing anything/.test(words), 'the page promises it installs over any earlier copy again')
    assert.match(words, /installs over an earlier copy from this page/, 'the page no longer says when it does install over an earlier copy')
  })

  test('the Mac app has a face, and claims only entitlements it uses', () => {
    /*
     * The first real Mac build reported "default Electron icon is used —
     * application icon is not set", which is what ships if nobody looks: an
     * installer whose icon belongs to the framework it happens to be built on.
     *
     * The icon is a PNG rather than an .icns because electron-builder converts
     * one with its own bundled tool, so it can be generated from public/icon.svg
     * (npm run icon) on any machine instead of being a second hand-made copy of
     * the artwork that drifts from the first.
     */
    const png = readFileSync(new URL('../desktop/build/icon.png', import.meta.url))
    assert.deepEqual(
      [...png.subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      'the Mac icon is not a PNG'
    )
    // IHDR: 8 bytes of signature, a length and a type, then width and height.
    const width = png.readUInt32BE(16)
    const height = png.readUInt32BE(20)
    assert.ok(width >= 512 && height >= 512, `the Mac icon is ${width}x${height}; macOS wants 512 upwards`)
    assert.match(
      read('desktop/electron-builder.yml'),
      /^\s*icon: build\/icon\.png$/m,
      'the icon is committed but the build does not name it, which is the same as not having one'
    )

    /*
     * App Sandbox entitlements are inert without com.apple.security.app-sandbox,
     * and this app is not sandboxed — it opens a serial port and listens on the
     * LAN, neither of which the sandbox permits. It carried device.usb anyway,
     * which does nothing and reads as an oversight. Parsed as keys rather than
     * matched as text, because the file explains the absence in a comment.
     */
    const plist = read('desktop/entitlements.mac.plist')
    const keys = [...plist.matchAll(/<key>([^<]+)<\/key>/g)].map((m) => m[1])
    assert.ok(keys.includes('com.apple.security.network.client'), 'the entitlements moved')
    const sandboxOnly = keys.filter((k) => /^com\.apple\.security\.(device|files|personal-information|assets)\./.test(k))
    if (!keys.includes('com.apple.security.app-sandbox')) {
      assert.deepEqual(sandboxOnly, [], `sandbox-only entitlements in an app with no sandbox: ${sandboxOnly.join(', ')}`)
    }
  })

  test('the Mac app and the app it carries claim the same version', () => {
    /*
     * The desktop package sat at 0.1.0 through six major versions of the thing
     * it packages, and nothing noticed because nothing compares them — until
     * something does. electron-updater decides whether an installed app is out
     * of date by comparing exactly this number against the newest release, and
     * the DMG is named with it. Left frozen, every build claims to be the same
     * version as the last one and no update ever installs; worse, the number a
     * person reads in About is not the number of the app they are running.
     *
     * One version, stamped from the root at build time. This is the check that
     * the stamping happened.
     */
    const root = JSON.parse(read('package.json')).version
    const desktop = JSON.parse(read('desktop/package.json')).version
    assert.equal(
      desktop,
      root,
      `the Mac app says ${desktop} while the app inside it says ${root} — ` +
        'an update compares the first and a person reads the second'
    )
    /*
     * UP TO TWO DIGITS IN THE LAST PLACE, SINCE 2.7.3 (6 December 2026).
     * "Once we get closer to 3.0 software release, I wanna change the format
     * that we're doing the release numbers in ... to .01.02.03 increments",
     * and, told that one digit would roll into 3.0.0 by itself within a
     * couple of weeks and that a store drops a leading nought: "Yes make the
     * switch". So after x.y.9 comes x.y.10, and after x.y.99 comes x.(y+1).0.
     * Never a leading nought (2.7.03 is 2.7.3 to both stores and to npm).
     * 3.0.0 is his to call. What it replaced:
     *
     * ONE DIGIT IN THE LAST PLACE. "I want to eliminate the second digit from
     * the builds anyway. so instead of 1.9.89 and going up by .01 each change
     * would go up by .1 so 1.90.9 to 1.91.0 and so on." (Justin, 16 November
     * 2026.) Main went from 1.90.90 to 1.91.0 that day, and stays on 1.x
     * until the 2.0.0 store build is released ("dont change the build number
     * to 2.0.0 on the updartes currently going"). Each change moves the last
     * number up one, and after 9 the middle one: 1.91.9, then 1.92.0.
     */
    assert.match(root, /^\d+\.\d+\.(0|[1-9]\d?)$/, `${root}: the last place is 0 to 99 with no leading nought; after x.y.99 comes x.(y+1).0`)
  })


  /*
   * THE DEMO SHOWS EACH BLOCK'S OWN CONTROLS, AND EACH UNIT ITS OWN CHAIN.
   *
   * A ChatGPT play-through: "Input, Compressor, Wah, Cab, Delay, Reverb, and
   * Output all displayed the same generic controls: Mix, Drive 1, Tone, Bass,
   * Mid, Treble", and "the VP4 simulation displayed Amp and Cab blocks". The
   * lists are now the ones a real FM3 reported, and the VP4 and the AM4 get
   * their own four slots.
   */
  test('the demo shows each block its own controls, and each unit its own chain', async () => {
    const { createMockDevice } = await import('../src/lib/mockDevice.js')
    const fm3 = createMockDevice('fm3')
    const names = (eid) => fm3.blockParams(eid).named.map((p) => p.name)
    const blocks = fm3.presetBlocks()
    const list = Array.isArray(blocks) ? blocks : blocks.blocks
    const bySlug = Object.fromEntries(list.map((b) => [b.slug, b.page ?? b.effectId]))
    for (const slug of ['delay', 'reverb', 'cab', 'wah', 'comp', 'input', 'output']) {
      assert.ok(bySlug[slug], `the demo FM3 has no ${slug} block to check`)
      const said = names(bySlug[slug])
      assert.ok(said.length > 3, `the demo ${slug} has almost no controls`)
      assert.ok(!['Tone', 'Bass', 'Treble'].every((n) => said.includes(n)), `the demo ${slug} shows an amp's tone stack again`)
    }
    assert.ok(names(bySlug.delay).some((n) => /Time/.test(n)) && names(bySlug.delay).some((n) => /Feedback/.test(n)), 'the demo delay has no time or feedback')

    const chain = (unit) => {
      const got = createMockDevice(unit).presetBlocks()
      return (Array.isArray(got) ? got : got.blocks).map((b) => b.slug)
    }
    assert.deepEqual(chain('vp4'), ['comp', 'drive', 'delay', 'reverb'], 'the VP4 demo is not an effects-only four slots')
    assert.ok(!chain('vp4').includes('amp') && !chain('vp4').includes('cab'), 'the VP4 demo has an amp or a cab again')
    assert.deepEqual(chain('am4'), ['drive', 'amp', 'delay', 'reverb'], 'the AM4 demo is not its own four slots')
    const palette = (unit) => createMockDevice(unit).blockCatalog().map((b) => b.slug)
    assert.ok(!palette('vp4').includes('amp'), 'the VP4 demo can place an amp')
    assert.ok(!palette('am4').includes('cab') && !palette('vp4').includes('cab'), 'a unit whose amp carries its cab can place a separate one')
  })

  test('the slot box refuses what is not a slot, rather than turning it into one', async () => {
    /* "Slot -1 became slot 1… Slot 512 was accepted… Text such as abc became slot 0." */
    const { slotProblem } = await import('../src/lib/slots.js')
    assert.equal(slotProblem('', 512), null, 'an empty box no longer means the loaded slot')
    assert.equal(slotProblem('0', 512), null)
    assert.equal(slotProblem('511', 512), null)
    for (const bad of ['-1', 'abc', '1.5', '12a']) assert.ok(slotProblem(bad, 512), `"${bad}" is taken as a slot`)
    assert.match(slotProblem('512', 512), /0 to 511/, 'a slot past the end is not refused with the range')
    const sheet = read('src/components/SaveSheet.jsx')
    assert.ok(!/replace\(\/\[\^0-9\]\/g/.test(sheet), 'the slot box strips what was typed again')
    assert.match(sheet, /disabled=\{busy \|\| !!queued \|\| !!problem\}/, 'Save can be pressed with a bad slot in the box')
  })
}
