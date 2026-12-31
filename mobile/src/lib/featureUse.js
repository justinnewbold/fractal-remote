import { AppState, Dimensions } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { bluetoothAdmin } from './bluetooth'
import { onCountUse } from './countUse'
import { bin, createUseTally } from './feature-use-rules'
import { onSharing, shareDb, sharingUse } from './gearShare'
import { loadFit } from './gigSize'
import { ALL, STARRED, listsFor, marksFor, sourceFor } from './lists'
import { metronome } from './metronome'
import { postureOf, viewKey } from './playView'
import { factsNow, inDemo } from './problemNotes'
import { purchaseState } from './purchases'
import { getState as rigState } from './rig'
import { sync } from './store'
import { getMode } from './theme'
import { loadTunerOnly } from './tunerWhere'
import { trialRunning } from './unlock-rule'
import { watchOrdersPages } from './watchPages'

/**
 * WHAT GETS USED, ON THE PHONE (lib/feature-use-rules has what is counted and
 * why). Hears each tap (lib/countUse) and is told by App which screens are in
 * front of the player, and sends the counts where the answer on this device is
 * a Yes to words that name them: as the app leaves the screen, and every half
 * hour while it is on. Never in the demo, where nothing is real. Through the
 * gear notes' own client, which has no session behind it, so a note cannot
 * carry the account even by accident.
 */
const LOOK_MS = 60 * 1000
const SEND_MS = 30 * 60 * 1000

const tally = createUseTally({
  storage: AsyncStorage,
  insert: async (row) => (await shareDb()).from('feature_use').insert(row)
})

/* One setting that will not be read is one word less in the note, and nothing else. */
const quietly = (read) => {
  try {
    return read()
  } catch {
    return undefined
  }
}

function choicesNow() {
  const slug = rigState().deviceSlug
  const { width = 0, height = 0 } = Dimensions.get('window') || {}
  const source = quietly(() => sourceFor(slug))
  return {
    layout: quietly(() => sync.getItem(viewKey(postureOf({ wide: Math.min(width, height) >= 600, across: width, tall: height }))) || 'rig'),
    fit: quietly(() => (loadFit(sync, true) ? 'on' : 'off')),
    theme: quietly(getMode),
    next: source === undefined ? undefined : source === ALL ? 'all' : source === STARRED ? 'starred' : 'setlist',
    setlists: quietly(() => bin(listsFor(slug).length)),
    starred: quietly(() => bin(marksFor(slug).favourites.length)),
    tuner: quietly(() => (loadTunerOnly(sync) ? 'unit' : 'both')),
    metronome: quietly(() => (metronome().on ? 'on' : 'off')),
    watch: quietly(() => (watchOrdersPages() ? 'yes' : 'no'))
  }
}

/* What somebody has: his own devices say so, so the page can leave them out. */
function planNow() {
  if (bluetoothAdmin()) return 'owner'
  const bought = purchaseState()
  return bought.unlocked ? 'full' : trialRunning(bought.trialEndsAt) ? 'trial' : 'none'
}

const useFacts = () => {
  const { unit, via, phone_os, phone_os_version, phone_model, app_version } = factsNow()
  return { unit, via, phone_os, phone_os_version, phone_model, app_version, plan: planNow(), choices: choicesNow() }
}

let on = false
let front = []
const show = () => tally.show(on && !inDemo() ? front : [])
/* Never throws at whoever asked: a note is worth less than anything it could interrupt. */
const send = async () => {
  try {
    if (on && !inDemo()) await tally.send(useFacts())
  } catch {
    /* Kept, and in the next one. */
  }
}

/** The screens in front of the player now (lib/feature-use-rules areasUp), told by App as they change; none while something stands in front of the app. */
export function showing(areas) {
  front = areas
  show()
}

let started = false
/** Start counting, once, for the life of the app. Counts and sends nothing unless the answer on this device says so. */
export async function startFeatureUse() {
  if (started) return
  started = true
  onCountUse((what) => {
    if (on && !inDemo()) tally.used(what)
  })
  const look = async () => {
    const yes = await sharingUse()
    if (yes === on) return
    on = yes
    if (yes) await tally.load()
    show()
    if (!yes) await tally.clear()
  }
  onSharing(() => look().catch(() => {}))
  let sentAt = Date.now()
  /* Whether the account is known, and whether it is the demo, both change under it: asked again each minute, and what is counted is kept. */
  setInterval(() => {
    if (AppState.currentState !== 'active') return
    look()
      .then(() => {
        if (!on) return
        show()
        if (Date.now() - sentAt >= SEND_MS) {
          sentAt = Date.now()
          send()
        } else tally.keep()
      })
      .catch(() => {})
  }, LOOK_MS)
  AppState.addEventListener('change', (status) => {
    /* "inactive" is a hand on the control center, and the app is still there. */
    if (status === 'inactive') return
    tally.awake(status === 'active')
    if (status !== 'active' && on) {
      send()
      tally.keep()
    }
  })
  await look().catch(() => {})
}
