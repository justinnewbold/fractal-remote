import { useEffect, useRef, useState } from 'react'
import { showSaved } from '../lib/savedToast'

import { font } from '../lib/theme'
import { logDebug } from '../lib/debugLog'
import { currentPreset, parkSave, readSaveProgress, readSaveResult, saveInDemo, saveOnWire } from '../lib/device'
import { isDemo } from '../lib/demo'
import { startComputerSave } from '../lib/saveViaComputer'
import { savedWords } from '../lib/backups'
import { useAutoBackup } from '../lib/useBackups'
import { isVp4, VP4_NO_SAVE } from '../lib/vp4-safety'
import { SAVE_NOT_OPEN } from '../lib/bleSave'
import { SAVE_LATE_WORDS, SAVE_WORKING_WORDS, stillOnPreset } from '../lib/save-wait'
import { onConfigDoc, savedToSlot, useRig } from '../lib/rig'
import Note from './Note'
import Press from './Press'
import { deviceNoun } from '../lib/device-word'
import { markTwoSaveSaid } from '../lib/slots'

/*
 * How long "Saved to slot 12." stays up. It stayed until tapped, so a save
 * made an hour ago still said so over whatever came next. The browser's
 * "✓ Saved" goes after the same ten seconds.
 */
export const SAID_FOR_MS = 10000

const ofPreset = (s) => s.preset
const ofSlug = (s) => s.deviceSlug
const ofCaps = (s) => s.capabilities

/**
 * SAVE, and it asks twice.
 *
 * "There needs to be a save button that actually writes it and saves it to
 * the unit. Have it just say Save, then a pop up warning that says it will
 * override the current settings, and tap again to confirm."
 *
 * Everything this phone changes — a knob, a block, the chain, the preset's
 * name, a scene's name — lands in the unit's edit buffer and is gone on the
 * next preset change. This is what makes it stay. A phone cannot write a slot
 * itself (the computer refuses that from a handset, and should), so the
 * request is left for the computer, which writes it and answers. See
 * lib/saveViaComputer.
 *
 * One piece, used wherever something was changed: the Edit screen and the
 * naming section in Setup. "We need a way to save after editing either preset
 * names, parameters, adding blocks, editing the chain, things like that."
 */
export function useSaveToSlot() {
  const preset = useRig(ofPreset)
  const slug = useRig(ofSlug)
  const caps = useRig(ofCaps)
  const autoBackup = useAutoBackup()
  const [armed, setArmed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [said, setSaid] = useState(null)
  /* The computer has not answered in a while, and has not picked it up. */
  const [late, setLate] = useState(false)
  /* …and when it is late, whether the computer has picked it up. */
  const [picked, setPicked] = useState(false)
  /* The save in flight, so Cancel can reach it. */
  const job = useRef(null)

  /* A save that landed is shown in a card over the middle of the screen too (lib/savedToast). */
  useEffect(() => {
    if (said?.done) showSaved(said.text)
  }, [said])

  /* A good answer goes on its own; a problem stays until it is put away. */
  useEffect(() => {
    if (!said?.done) return undefined
    const timer = setTimeout(() => setSaid((now) => (now === said ? null : now)), SAID_FOR_MS)
    return () => clearTimeout(timer)
  }, [said])

  /* The write itself, for a caller that has already asked "are you sure" its
     own way — the top bar asks in a pop-up rather than with a second tap. */
  const write = async () => {
    setArmed(false)
    setSaving(true)
    /*
     * THE DEMO SAVES ON THE PHONE. There is no computer in the demo to leave
     * the request for, and asking one said "The demo has no answer for PUT
     * /store/config/fractal.pendingSave…". So the simulated unit keeps the
     * preset here instead, and it is still there next time the app opens.
     */
    if (isDemo()) {
      let said
      try {
        const slot = await saveInDemo(preset?.number)
        savedToSlot(slot)
        said = { tone: 'hint', text: `Saved to slot ${slot} on this ${deviceNoun()}.`, done: true }
      } catch (err) {
        said = { tone: 'warn', text: err?.message || String(err) }
      }
      setSaving(false)
      logDebug('write', `demo save to slot ${preset?.number}`, said.tone === 'hint' ? 'saved' : `failed — ${said.text}`)
      setSaid(said)
      return
    }
    /*
     * NOT ON A VP4. The only save a VP4 has been seen to accept writes Y1,
     * whatever slot was picked, and the computer apps out there send exactly
     * that. Said here, and nothing is left for the computer. See
     * lib/vp4-safety.
     */
    if (isVp4(slug)) {
      setSaving(false)
      logDebug('write', `save to slot ${preset?.number}`, 'not on a VP4')
      setSaid({ tone: 'warn', text: VP4_NO_SAVE })
      return
    }
    /*
     * "Saving…" on the button, and nothing else unless it runs late.
     *
     * It used to open with a sentence about the computer doing the writing,
     * every time, over a save that usually lands in a second. Plain "Saving…
     * then Saved" is what was asked for; the computer gets a mention only
     * when it has been quiet long enough to be worth one, and that is also
     * when Cancel appears.
     */
    setSaid(null)
    setLate(false)
    /*
     * "You're on preset X." The unit is asked where it is before anything is
     * sent: if it has moved since the edits, saving now would write the other
     * preset over this one. See shared/save-wait.mjs.
     */
    const here = await stillOnPreset(currentPreset, preset?.number)
    if (!here.ok) {
      setSaving(false)
      logDebug('write', `save to slot ${preset?.number}`, `stopped — the unit is on ${here.on}`)
      setSaid({ tone: 'warn', text: here.error })
      return
    }
    /*
     * WITH NO COMPUTER, ON THE UNIT'S OWN WIRE (over Bluetooth or its USB
     * cable, where the wire says the app can save: lib/bleSave). There is no
     * request to leave and nobody to wait for: the phone sends the unit its
     * save, over the preset it was just asked about, and the wire asks it
     * once more itself before the frame goes. Never reached where the wire
     * cannot save: nothing is marked unsaved there (rig.noteEdited), so
     * there is no Save to press.
     */
    if (caps?.via === 'bluetooth') {
      let said
      try {
        const res = caps?.supportsSave === true ? await saveOnWire(preset?.number) : null
        if (!res?.ok) throw new Error(SAVE_NOT_OPEN)
        savedToSlot(res.number)
        said = { tone: 'hint', text: `Saved to slot ${res.number}.`, done: true }
      } catch (err) {
        said = { tone: 'warn', text: err?.message || String(err) }
      }
      setSaving(false)
      logDebug('write', `save to slot ${preset?.number} on the unit’s own wire`, said.done ? 'saved' : `failed — ${said.text}`)
      setSaid(said)
      return
    }
    const run = startComputerSave({
      park: (req) => parkSave(slug, req),
      readResult: () => readSaveResult(slug),
      slot: preset?.number,
      name: preset?.name || '',
      keepFirst: autoBackup,
      slug,
      readProgress: () => readSaveProgress(slug),
      /* The computer's store says the moment the answer is written. */
      listen: onConfigDoc,
      onState: (now) => {
        setLate(now.late)
        setPicked(now.picked)
        /* Where the wait is, for the log: "Saving…" alone said nothing. */
        logDebug('write', `save to slot ${preset?.number}`, now.picked ? 'the computer has it' : now.late ? 'the computer has not answered yet' : 'waiting')
      }
    })
    job.current = run
    const res = await run.done
    if (job.current === run) job.current = null
    setSaving(false)
    setLate(false)
    setPicked(false)
    logDebug('write', `save to slot ${preset?.number}`, res.ok ? 'saved' : `failed — ${res.error}`)
    if (res.ok) savedToSlot(res.slot)
    /* A computer app from before it knew of a Mark II's upper presets refuses in its old words: what to do is said after them (lib/slots markTwoSaveSaid). */
    if (!res.ok && !res.cancelled) res.error = markTwoSaveSaid(res.error, preset?.number, caps)
    setSaid(
      res.ok
        ? { tone: 'hint', text: savedWords(res.slot, res.kept), done: true }
        : { tone: res.cancelled ? 'hint' : 'warn', text: res.error }
    )
  }

  /* A VP4 cannot be saved on from the app: see lib/vp4-safety. Never in the demo. */
  const notHere = !isDemo() && isVp4(slug)
  const save = async () => {
    /* A VP4 is told at the first tap, not warned about an overwrite that will not happen. */
    if (notHere) {
      setArmed(false)
      setSaid({ tone: 'warn', text: VP4_NO_SAVE })
      return
    }
    if (!armed) {
      setArmed(true)
      setSaid(null)
      return
    }
    await write()
  }

  return {
    slot: Number.isInteger(preset?.number) ? preset.number : null,
    armed,
    saving,
    said,
    late,
    picked,
    save,
    write,
    cancel: () => job.current?.cancel(),
    notHere,
    can: !saving && Number.isInteger(preset?.number),
    disarm: () => setArmed(false),
    /* The warning brought up and nothing written, whatever state Save was in: for a button elsewhere that stands in for the first tap (Quick build's Save the preset). `save` on a Save armed earlier would write at once, on a tap that never showed its warning. */
    arm: () => {
      if (notHere) {
        setArmed(false)
        setSaid({ tone: 'warn', text: VP4_NO_SAVE })
        return
      }
      setArmed(true)
      setSaid(null)
    },
    dismiss: () => setSaid(null)
  }
}

/**
 * The button: Save, then Confirm changes.
 *
 * FILLED THE MOMENT THERE IS SOMETHING TO LOSE. `waiting` is "this phone has
 * changed something that is not written yet" — a renamed preset, a moved
 * knob — and while that is true this is the only thing on the screen worth
 * pressing, so it stops being an outline among outlines.
 *
 * "If a user has changed the preset name, make the save button yellow and
 * obvious that that's how they save it."
 *
 * It matters more here than anywhere else in the app, because the thing it
 * protects is invisible: a new name is on the unit the instant it is typed
 * and is gone at the next preset change. Somebody who types a name, sees it
 * take, and walks away has lost it and will not find out until the gig.
 *
 * Armed keeps the same fill rather than a louder one. The step between "you
 * have unsaved work" and an overwrite is carried by the words — on the button
 * and in the warning above it — because two ambers would have to be told
 * apart at a glance on a dark stage, and they would not be.
 */
export function SaveButton({ s, height = 40, grow = false, waiting = false }) {
  return (
    <Press
      label={s.saving ? 'Saving…' : s.armed ? 'Confirm changes' : 'Save'}
      tone="signal"
      on={s.armed || waiting}
      height={height}
      grow={grow}
      disabled={!s.can}
      onPress={s.save}
    />
  )
}

/** The warning while it is armed, and what became of it afterwards. */
export function SaveNotes({ s }) {
  return (
    <>
      {s.armed ? (
        /*
          HIS WORDS, AND ONLY HIS WORDS. It used to name the slot and then
          explain the gesture: "This writes what the unit is playing now over
          slot 3, replacing what was saved there. Tap Save again to confirm."
          Three sentences to read while standing over the one button that can
          lose a preset — and the second half only repeated what the button
          under it already said.

          Larger, because this is the one note in the app that has to be read
          rather than skimmed.
        */
        <Note tone="warn" size={font.lead} onDismiss={s.disarm}>
          This will overwrite the current preset
        </Note>
      ) : null}
      {s.saving && s.late ? (
        <>
          <Note tone="hint">{s.picked ? SAVE_WORKING_WORDS : SAVE_LATE_WORDS}</Note>
          <Press label="Cancel" height={40} onPress={s.cancel} />
        </>
      ) : null}
      {s.said ? (
        <Note tone={s.said.tone} onDismiss={s.dismiss}>
          {s.said.text}
        </Note>
      ) : null}
    </>
  )
}
