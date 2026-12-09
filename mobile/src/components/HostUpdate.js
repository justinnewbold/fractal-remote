import { useState, useSyncExternalStore } from 'react'
import { Alert, View } from 'react-native'

import { anywayWords, computerUpdateWords, confirmWords, factsAt, hostCardVersion, notAskedWords, runSays, sameNameTwice, stillSo } from '../lib/hostUpdate'
import { updateNow, useComputerUpdate, useHostFacts, useOwnComputer, useUpdateRun, whyNotNow } from '../lib/hostUpdateHere'
import { linkState, subscribeLink } from '../lib/link'
import { remoteHosts } from '../lib/relay'
import { space } from '../lib/theme'
import Note from './Note'
import Press from './Press'
import UnitCard from './UnitCard'

/**
 * THE COMPUTER APP'S OWN UPDATE, under the computer's card on Phone &
 * computer: how it is going, as the computer says it (lib/hostUpdate
 * computerUpdateWords), and Update now when a Raspberry Pi has one ready.
 *
 * Every account since features COMPUTER_UPDATE_FOR_EVERYONE (2.0.0); with
 * it off, his account only, and for every other account this draws nothing. Never over Bluetooth or in the
 * demo, where there is no computer to update. The tap asks the rules again
 * (two computers by this name, something still being sent), then asks the
 * person, then writes (lib/hostUpdateHere updateNow).
 *
 * SINCE 2.7.10: under a ready update that has not gone in by itself, a
 * second line says why, as the computer says it (computerUpdateWords'
 * `waits`); and where the computer answered that somebody is using it, and
 * its app knows the word, Update anyway is offered beside trying again
 * (`anyway`), with a confirm of its own.
 */
export default function HostUpdate({ demo = false, throughAdapter = false, onOpenUpdating = null }) {
  const on = useComputerUpdate()
  const owner = useOwnComputer()
  const s = useSyncExternalStore(subscribeLink, linkState, linkState)
  const run = useUpdateRun()
  /* Why the last tap was not asked ({ text, at }), said only while the computer it was about is still as it was (hostUpdate stillSo). */
  const [notAsked, setNotAsked] = useState(null)
  if (!on || demo || throughAdapter || s.link !== 'connected' || !s.macName) return null
  const name = s.macName
  /* Two computers answering to this one's name: neither is asked, so no button is drawn and no line names one (computerUpdateWords' `twice`). */
  const clash = sameNameTwice(remoteHosts(), name)
  const words = computerUpdateWords({ name, version: s.hostVersion, os: s.hostOs, update: s.hostUpdate, owner, twice: clash, ...runSays(run, s) })
  const said = notAsked && stillSo(notAsked.at, s) ? notAsked.text : null
  const twice = words.button && clash
  /* One Update now at a time, for any computer: no button while one is out. */
  const offer = words.button && !twice && !run.phase
  const tap = async (force = false) => {
    setNotAsked(null)
    const why = await whyNotNow(name)
    if (why) {
      setNotAsked({ text: notAskedWords(why, name), at: factsAt(linkState()) })
      return
    }
    const ask = force ? anywayWords(name) : confirmWords(name)
    Alert.alert(ask.title, ask.body, [
      { text: ask.no, style: 'cancel' },
      { text: ask.yes, onPress: () => updateNow(name, { force }) }
    ])
  }
  if (!words.line && !said) return null
  return (
    <View style={{ gap: space.sm }}>
      {words.line ? <Note tone={words.tone}>{words.line}</Note> : null}
      {words.waits ? <Note>{words.waits}</Note> : null}
      {words.link === 'updating' && onOpenUpdating ? <Press label="How to update it" height={44} onPress={onOpenUpdating} /> : null}
      {twice ? <Note tone="warn">{notAskedWords('clash', name)}</Note> : null}
      {offer ? <Press label="Update now" tone="live" height={48} onPress={() => tap(false)} /> : null}
      {offer && words.anyway ? <Press label={anywayWords(name).button} height={44} onPress={() => tap(true)} /> : null}
      {said ? <Note tone="warn">{said}</Note> : null}
    </View>
  )
}

/**
 * ONE COMPUTER'S CARD IN WHICH UNIT, WITH ITS VERSION ON IT (Settings and the
 * sheet off the unit's name): the computer app's version beside the
 * computer's name, inside the card, and no line of its own under it. How the
 * update is going, and Update now, are on Phone & computer. Behind the same
 * switch as the rest: closed, the card as it always was.
 */
export function HostUnitCard({ card, driven = false, ...rest }) {
  const on = useComputerUpdate()
  const s = useSyncExternalStore(subscribeLink, linkState, linkState)
  const facts = useHostFacts(on)
  const name = card?.name
  let version = null
  if (on && name) {
    const fresh = driven && s.macName === name && s.link === 'connected'
    const fact = fresh ? { name, version: s.hostVersion } : facts.find((f) => f.name === name)
    version = hostCardVersion(fact, { twice: sameNameTwice(remoteHosts(), name) })
  }
  return <UnitCard card={card} version={version} {...rest} />
}
