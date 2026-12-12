import { useEffect, useRef, useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { color, font, space } from '../lib/theme'
import { getState, orStop, refreshSceneState, unitOnPreset, useRig, writeBlockBypass, writeChannel, writeScene } from '../lib/rig'
import { sceneState, vp4Here } from '../lib/device'
import { VP4_CANT_YET } from '../lib/vp4-safety'
import { copyScene } from '../lib/copy-tools'
import { heldSceneCopy } from '../lib/sceneCopyHeld'
import { logDebug } from '../lib/debugLog'
import { SCENE_HOLD, heldCopySaid } from '../lib/playHolds'
import { unsavedHere } from '../lib/playHoldsHere'
import Note from './Note'
import Press from './Press'

/**
 * COPY A SCENE ONTO ANOTHER — the browser's SceneCopy, on the phone. Every
 * block's on/off and channel go across (lib/copy-tools, the same copy the
 * browser runs); the name does not. The unit is left on the scene copied to.
 * Asked first, because the other scene's switches go.
 *
 * `onto` (a scene's index) is the same copy with the scene copied ONTO
 * fixed: a held scene's menu on Play (lib/playHolds, components/SceneHold),
 * where the scene is the one that was held and only "which scene from" is
 * left to choose. One row of the other scenes, the same confirm with one
 * more sentence (the unit goes to the scene copied from to read it, and
 * then to the one copied onto: a hold was promised to switch nothing, so
 * the copy says that it does). `onBusy` hears whether a copy is going, so
 * the menu is not closed under one.
 *
 * AND THERE THE COPY IS HELD TO THE PRESET IT WAS ASKED ON (`where`, which
 * answers the edit buffer loaded now: lib/playHolds holdKey). The confirm is
 * the phone's own alert, and it outlives the menu: a footswitch to the next
 * song closes the menu and leaves "Copy it" on the screen. So what is loaded
 * is taken when the confirm opens, and lib/sceneCopyHeld sends nothing
 * unless it is still that, the menu is still up, and the unit itself says
 * it is on that preset, asked again before every write; so it stops
 * part-way if the preset changes under it, on the screen or only at the
 * unit. What the menu says afterwards is lib/playHolds heldCopySaid: after a
 * copy that stopped, which scene the unit is on; "Tap Save" only where the
 * preset now counts as changed; nothing to save where nothing differed.
 *
 * With no `onto`, which is Edit's, every line below is what it was.
 */
export default function SceneCopy({ count = 8, onto = null, onBusy = null, where = null }) {
  const scene = useRig((st) => st.sceneIndex)
  const names = useRig((st) => st.sceneNames) || []
  const here = Number.isInteger(scene) ? scene : 0
  const [from, setFrom] = useState(null)
  const [working, setWorking] = useState(false)
  const [said, setSaid] = useState(null)
  const picked = from ?? here
  const label = (i) => `${i + 1}${names[i] ? ` ${names[i]}` : ''}`

  /* Whether a copy is going, said to whoever asked (a held scene's menu). Read from a ref, so a new function handed in on every draw tells nothing twice. */
  const heard = useRef(onBusy)
  heard.current = onBusy
  useEffect(() => {
    heard.current?.(working)
  }, [working])
  /* And as it goes away: whoever asked is never left believing a copy is still going. */
  useEffect(() => () => heard.current?.(false), [])
  /* Whether this copy of the component is still on screen: a confirm can be tapped after the menu it came from has gone. */
  const alive = useRef(true)
  useEffect(
    () => () => {
      alive.current = false
    },
    []
  )
  /* THE HELD MENU'S COPY: `asked` is what was loaded, and which preset, when its confirm opened. */
  const runHeld = async (to, source, asked) => {
    const log = (how) => logDebug('play', `copy scene ${source + 1} onto scene ${to + 1}, from a held scene’s menu`, how)
    if (vp4Here()) {
      setSaid({ bad: true, text: VP4_CANT_YET })
      return
    }
    setWorking(true)
    setSaid(null)
    try {
      const res = await heldSceneCopy({
        from: source,
        to,
        at: asked.at,
        where,
        alive: () => alive.current,
        unitOn: () => unitOnPreset(asked.number),
        /* Edit's own wire, below: each write stops the copy if it did not go. */
        wire: { setScene: orStop(writeScene), sceneState, setBypass: orStop(writeBlockBypass), setChannel: orStop(writeChannel) },
        says: { moved: SCENE_HOLD.copyMoved, quiet: SCENE_HOLD.copyWentQuiet, gone: SCENE_HOLD.copyMenuGone }
      })
      /* The scenes are read again after a copy that ran or stopped for its own reasons. Not after one a preset change stopped (the scenes on screen are the next preset's, and the rig reads those itself), and not after one that never began. */
      if (res.started && res.stopped !== 'moved') await refreshSceneState()
      log(
        !res.started
          ? `nothing sent: ${res.why === 'gone' ? 'the menu had closed' : res.why === 'moved' ? 'the preset changed after it was asked' : res.why === 'other' ? 'the unit is on another preset' : 'the unit did not say which preset it is on'}`
          : res.ok
            ? `copied, ${res.changed} change${res.changed === 1 ? '' : 's'}`
            : `stopped after ${res.changed} change${res.changed === 1 ? '' : 's'}: ${res.error}`
      )
      setSaid(heldCopySaid(res, { source, to, on: getState().sceneIndex, unsaved: unsavedHere() }))
    } catch (err) {
      log(`failed: ${err?.message || err}`)
      setSaid({ bad: true, text: err?.message || String(err) })
    } finally {
      setWorking(false)
    }
  }

  const run = async (to, source = picked) => {
    /* Not on a VP4, whose on/offs nothing reads: nothing sent. Edit does not offer this on one (RenameDoor); the browser's rule. */
    if (vp4Here()) {
      setSaid({ bad: true, text: VP4_CANT_YET })
      return
    }
    setWorking(true)
    setSaid(null)
    try {
      /* Each write stops the copy if it did not go (rig orStop): a dropped first switch would read the wrong scene and copy that. */
      /* The blocks themselves on and off, an AM4's amp included: a scene is what is on in it, not its boost (lib/am4-boost). */
      const res = await copyScene({
        from: source,
        to,
        wire: { setScene: orStop(writeScene), sceneState, setBypass: orStop(writeBlockBypass), setChannel: orStop(writeChannel) }
      })
      await refreshSceneState()
      setSaid(
        res.ok
          ? { bad: false, text: `Scene ${source + 1} copied onto scene ${to + 1} — ${res.changed} change${res.changed === 1 ? '' : 's'}. Tap Save to keep it.` }
          : { bad: true, text: `Copying stopped: ${res.error}` }
      )
    } catch (err) {
      setSaid({ bad: true, text: err?.message || String(err) })
    } finally {
      setWorking(false)
    }
  }
  const ask = (to, source = picked, more = '') => {
    /* From a held menu: what is loaded, and which preset the unit is on, as the question is put. The answer is held to both. */
    const asked = typeof where === 'function' ? { at: where(), number: getState().preset?.number } : null
    Alert.alert(
      `Copy scene ${source + 1} onto scene ${to + 1}?`,
      `Every block in scene ${to + 1} takes scene ${source + 1}’s on/off and channel. Its name stays.${more ? ` ${more}` : ''}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Copy it', onPress: () => (asked ? runHeld(to, source, asked) : run(to, source)) }
      ]
    )
  }

  /* ONTO ONE SCENE (a held scene's menu): which scene from, and nothing else. */
  if (Number.isInteger(onto)) {
    return (
      <View style={{ gap: space.sm }}>
        <Text style={{ color: color.silkDim, fontSize: font.micro, letterSpacing: 1.5, fontWeight: '700' }}>{SCENE_HOLD.copy.toUpperCase()}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {Array.from({ length: count }, (_, i) =>
            i === onto ? null : <Press key={i} label={label(i)} height={44} disabled={working} onPress={() => ask(onto, i, SCENE_HOLD.copySwitches(i, onto))} />
          )}
        </View>
        {working ? <Note>Copying…</Note> : null}
        {said ? <Note tone={said.bad ? 'warn' : undefined}>{said.text}</Note> : null}
      </View>
    )
  }

  return (
    <View style={{ gap: space.sm }}>
      <Text style={{ color: color.silkDim, fontSize: font.micro, letterSpacing: 1.5, fontWeight: '700' }}>COPY A SCENE</Text>
      <Text style={{ color: color.silkDim, fontSize: font.small }}>Copy from</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {Array.from({ length: count }, (_, i) => (
          <Press key={i} label={label(i)} height={44} tone="signal" on={i === picked} disabled={working} onPress={() => setFrom(i)} />
        ))}
      </View>
      <Text style={{ color: color.silkDim, fontSize: font.small }}>Onto</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {Array.from({ length: count }, (_, i) =>
          i === picked ? null : <Press key={i} label={label(i)} height={44} disabled={working} onPress={() => ask(i)} />
        )}
      </View>
      {working ? <Note>Copying…</Note> : null}
      {said ? <Note tone={said.bad ? 'warn' : undefined}>{said.text}</Note> : null}
    </View>
  )
}
