/*
 * WRITES THE WATCH'S COMMANDS FIXTURE, mobile/watch-ci/Tests/WatchModelTests/
 * commands.json: every command a watch sends, as the exact JSON the Apple
 * Watch sends it, with the phone's own answer beside it, and the commands
 * the phone refuses (test/wear-link.mjs `commandsFixture` builds it, from
 * shared/watch-link.mjs and pages.json's picture).
 *
 * The Wear OS watch's Kotlin tests read it, as the Swift reads state.json
 * and pages.json, so the watch is held to the phone's own rules rather than
 * to a copy of them. Run it only when watch-link's commands change on
 * purpose, and read the change: npm test fails while the file is not what
 * this writes, so a rule moved by accident is seen.
 *
 *   node scripts/wear-commands.mjs
 */
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { commandsText, COMMANDS_AT } from '../test/wear-link.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
writeFileSync(join(root, COMMANDS_AT), await commandsText())
console.log(`Wrote ${COMMANDS_AT}.`)
