import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { adapterName, bluetoothSettings, cableNow } from './bluetooth'
import { getDebugLog, onDebugLog } from './debugLog'
import { onSharing, shareDb, sharingProblems } from './gearShare'
import { ownerless } from './gear-share-rules'
import { everConnected } from './howConnect'
import { linkLostAt, linkState, linkVia } from './link'
import { createAway, createTally, problemOf, putAway } from './problem-rules'
import { remoteEverCounted } from './relay'
import { getState as rigState } from './rig'
import { deviceFacts } from './thisDevice'
import { APP_VERSION } from './version'

/**
 * THE PROBLEM NOTES, ON THE PHONE (lib/problem-rules has what they are and
 * why). Hears the app's own log, counts what went wrong, and sends the
 * counts where the answer on this device is a Yes to words that name
 * problems: soon after the app opens, every few minutes while something new
 * has gone wrong, and as it leaves the screen, since somebody who gives up
 * on it may not be back. Never in the demo, where nothing is real.
 */
const FIRST_MS = 30 * 1000
const AGAIN_MS = 5 * 60 * 1000

const tally = createTally({
  storage: AsyncStorage,
  insert: async (row) => (await shareDb()).from('problem_notes').insert(row)
})

export const inDemo = () => rigState().simulated === true || linkVia() === 'demo'

/* Nothing there to answer: the cable or the adapter has just gone, and there has never been a computer (problem-rules putAway). */
export const nobodyThere = () => putAway({ connected: everConnected(), computer: remoteEverCounted(), lookingMs: linkLostAt() ? Date.now() - linkLostAt() : 0 })

export function factsNow() {
  const phone = deviceFacts()
  const via = linkVia() === 'bluetooth' && cableNow() ? 'usb' : linkVia()
  const on = rigState().unit === 'present'
  const adapter = via === 'bluetooth' || via === 'usb' ? bluetoothSettings()?.adapter : null
  return {
    unit: on ? rigState().deviceName : null,
    via,
    adapter: adapter ? ownerless(adapterName(adapter)) : null,
    computer_version: via === 'computer' ? linkState().hostVersion : null,
    phone_os: phone.os,
    phone_os_version: phone.osVersion,
    phone_model: phone.model,
    app_version: APP_VERSION
  }
}

/* Every name the app is holding that somebody chose, to be taken out of an error's words. */
function namesNow() {
  const rig = rigState()
  const link = linkState()
  const adapter = bluetoothSettings()?.adapter
  return [
    rig.preset?.name,
    ...(Array.isArray(rig.sceneNames) ? rig.sceneNames : Object.values(rig.sceneNames || {})),
    link.macName,
    link.chosenHost,
    ...(Array.isArray(link.hosts) ? link.hosts.map((h) => (typeof h === 'string' ? h : h?.name)) : []),
    adapter ? adapterName(adapter) : null
  ].filter((n) => typeof n === 'string')
}

let on = false
const away = createAway()
/* Never throws: it is called from inside the log. */
function hear(entry) {
  try {
    const asleep = away(entry)
    if (!on || !entry || inDemo()) return
    const problem = problemOf(entry, namesNow(), asleep || nobodyThere())
    if (problem) tally.add(problem, factsNow())
  } catch {
    /* A problem that could not be counted is not another problem. */
  }
}
const send = () => {
  if (on && !inDemo()) tally.send(factsNow()).catch(() => {})
}

let started = false
/** Start counting, once, for the life of the app. Counts and sends nothing unless the answer on this device says so. */
export async function startProblemNotes() {
  if (started) return
  started = true
  onDebugLog(hear)
  const look = async (first = false) => {
    const yes = await sharingProblems()
    if (yes === on) return
    if (!yes) {
      on = false
      await tally.clear()
      return
    }
    await tally.load()
    on = true
    /* What this launch had already written by the time the answer was read. */
    if (first) for (const entry of getDebugLog()) hear(entry)
  }
  await look(true).catch(() => {})
  onSharing(() => look().catch(() => {}))
  setTimeout(send, FIRST_MS)
  setInterval(() => {
    if (AppState.currentState === 'active') send()
  }, AGAIN_MS)
  AppState.addEventListener('change', (status) => {
    if (status === 'background') send()
  })
}
