import { useEffect, useState } from 'react'

import { goToUnitOverBluetooth, useBluetoothOn, useBluetoothUnit, useUnitsOnBluetooth } from '../lib/bluetooth'
import { color } from '../lib/theme'
import { bluetoothCards } from '../lib/unitSwitch'
import UnitCard from './UnitCard'

/*
 * THE UNITS THIS DEVICE REACHES OVER BLUETOOTH, each a card under Which unit
 * beside the computers' (lib/unitSwitch bluetoothCards says why and what the
 * tags mean), on the sheet off the unit's name and in Settings → Phone &
 * computer alike.
 *
 * `up` and `here`: whether the one in use is connected, and what it is on.
 * `onGone` once a tap is on its way there; `onPage` where Connect is next,
 * the Bluetooth page with that unit picked. Which adapters are connected is
 * asked again every two seconds while the cards are drawn: one connected in
 * the phone's own Settings says nothing to the app.
 */
export default function BluetoothUnits({ up = false, here = null, disabled = false, onGone, onPage }) {
  const kept = useUnitsOnBluetooth()
  const on = useBluetoothOn()
  const unit = useBluetoothUnit()
  const [, again] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => again((n) => n + 1), 2000)
    return () => clearInterval(timer)
  }, [])
  return bluetoothCards({ kept, using: on ? unit : null, up, here }).map((card) => (
    <UnitCard
      key={card.key}
      card={card}
      hue={color.ble}
      disabled={disabled}
      onPress={() => {
        const went = goToUnitOverBluetooth(card.unit)
        if (went === 'on') onGone?.()
        else if (went === 'off') onPage?.()
      }}
    />
  ))
}
