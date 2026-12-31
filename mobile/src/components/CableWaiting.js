/*
 * A UNIT ON A USB CABLE, ON THE WAITING SCREEN (lib/cableWait has the report
 * and the rule): its button over everything else, and used by itself once no
 * computer has answered; or, where this device lists none, that it doesn't
 * see one and what to try. The Bluetooth page draws the same help
 * (CableHelp), for a player who goes there to connect the cable.
 */
import { useEffect, useState } from 'react'
import { Platform, Text, View } from 'react-native'

import { color, font, space } from '../lib/theme'
import { unitName, useBluetoothUnit, useCableNow } from '../lib/bluetooth'
import { acceptCable, takeCableAlone, useCablePlugIn, useCableSeen } from '../lib/cablePlugIn'
import { CABLE_ALONE_MS, cableWait } from '../lib/cableWait'
import { CABLE_ASK, CABLE_STILL_NOTHING, CABLE_USE, cableHereSub, cableSteps, cableUnseen, cableUnseenKept } from '../lib/cableWords'
import { deviceNoun } from '../lib/device-word'
import Note from './Note'
import Press from './Press'

/* The computer has had its time: counted from this screen coming up. */
function useWaited() {
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), CABLE_ALONE_MS)
    return () => clearTimeout(t)
  }, [])
  return waited
}

/** The unit that is there: its button, and used by itself in its time. */
export function CableOffered() {
  const { offer } = useCablePlugIn()
  const waited = useWaited()
  const { button, take } = cableWait({ offer, waited })
  useEffect(() => {
    if (take) takeCableAlone()
  }, [take])
  if (!button) return null
  return (
    <Press label={CABLE_USE} sub={cableHereSub(offer.name, deviceNoun())} labelSize={font.lead} height={64} tone="live" style={{ alignSelf: 'stretch' }} onPress={() => acceptCable()} />
  )
}

/** None seen: said, once the computer has had its time. */
export function CableUnseen() {
  const { offer } = useCablePlugIn()
  const seen = useCableSeen()
  const kept = useCableNow()
  const unit = useBluetoothUnit()
  const waited = useWaited()
  const { say } = cableWait({ offer, seen, waited, kept, unit })
  return say ? <CableHelp kept={say === 'kept'} unit={unit} /> : null
}

/** What this device doesn't see, and what to try, one tap away. `still`: the line over it has said so already. */
export function CableHelp({ kept = false, still = kept, unit = null }) {
  const [open, setOpen] = useState(false)
  const noun = deviceNoun()
  return (
    <View style={{ alignSelf: 'stretch', gap: space.sm }}>
      {kept ? <Note tone="warn">{cableUnseenKept(noun, unit ? unitName(unit) : null)}</Note> : null}
      <Press label={still ? CABLE_STILL_NOTHING : CABLE_ASK} sub={still ? undefined : cableUnseen(noun)} height={52} onPress={() => setOpen((o) => !o)} />
      {open
        ? cableSteps(noun, { os: Platform.OS }).map((line, i) => (
            <View key={line} style={{ flexDirection: 'row', gap: space.sm }}>
              <Text style={{ color: color.silkDim, fontSize: font.body, lineHeight: 22, minWidth: 22 }}>{`${i + 1}.`}</Text>
              <Text style={{ flex: 1, color: color.silk, fontSize: font.body, lineHeight: 22 }}>{line}</Text>
            </View>
          ))
        : null}
    </View>
  )
}
