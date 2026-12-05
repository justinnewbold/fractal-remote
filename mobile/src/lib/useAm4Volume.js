import { editOverBluetooth, useAm4VolumeHere, useBluetoothOn } from './bluetooth'
import { useRig } from './rig'
import { am4VolumeWay } from './am4Volume'

const ofSlug = (s) => s.deviceSlug
const ofSimulated = (s) => s.simulated

/**
 * Whether, and which way, an AM4's volume is offered here (lib/am4Volume
 * am4VolumeWay): 'wire' over Bluetooth or the unit's USB cable, for an
 * account lib/bluetooth am4VolumeHere opens (his, until lib/features
 * AM4_VOLUME_FOR_EVERYONE), on an AM4 that is not the demo's, where Edit is
 * open over the wire. Null everywhere else, and then the top bar's speaker
 * and the volume pop-up are exactly what they were. The wire asks its own
 * (bleWire levelOn).
 */
export const useAm4VolumeWay = () =>
  am4VolumeWay({
    slug: useRig(ofSlug),
    open: useAm4VolumeHere(),
    demo: useRig(ofSimulated),
    bluetooth: useBluetoothOn(),
    editOpen: editOverBluetooth('am4'),
    version: null,
    older: null
  })
