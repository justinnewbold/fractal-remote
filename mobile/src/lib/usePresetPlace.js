import { useBluetoothAdmin } from './bluetooth'
import { PRESET_AT_BOTTOM_FOR_EVERYONE } from './features'

/** Whether the preset's place on Play (lib/presetPlace) is offered to whoever is signed in here: his account until the switch. */
export const usePresetPlaceOpen = () => {
  const his = useBluetoothAdmin()
  return PRESET_AT_BOTTOM_FOR_EVERYONE || his
}
