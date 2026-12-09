import { useSyncExternalStore } from 'react'
import { editOverBluetooth, useAm4VolumeHere, useBluetoothOn } from './bluetooth'
import { linkState, subscribeLink } from './link'
import { useRig } from './rig'
import { isOlder } from './versions'
import { AM4_VOLUME_FROM, am4VolumeShut, am4VolumeWay } from './am4Volume'
import { pairTitle } from './device-word'

const ofSlug = (s) => s.deviceSlug
const ofSimulated = (s) => s.simulated
const versionNow = () => linkState().hostVersion ?? null
const computerNow = () => linkState().macName ?? null

/**
 * Whether, and which way, an AM4's volume is offered here (lib/am4Volume
 * am4VolumeWay): 'wire' over Bluetooth or the unit's USB cable, for an
 * account lib/bluetooth am4VolumeHere opens (his, until lib/features
 * AM4_VOLUME_FOR_EVERYONE), on an AM4 that is not the demo's, where Edit is
 * open over the wire; 'computer' through a computer or a Raspberry Pi for
 * the same account, unless the computer app has said a version older than
 * lib/am4Volume AM4_VOLUME_FROM (one that has said none is let try). Null
 * everywhere else; and then the top bar's speaker and the volume pop-up are
 * exactly what they were, except where useAm4VolumeShut below says why (an
 * old computer app: the speaker stays and the pop-up says which computer
 * and version). The wire asks its own (bleWire levelOn), and
 * through a computer lib/device writes only after a read the new engine
 * marked (am4LevelShut).
 */
export const useAm4VolumeWay = () => {
  const version = useSyncExternalStore(subscribeLink, versionNow, versionNow)
  return am4VolumeWay({
    slug: useRig(ofSlug),
    open: useAm4VolumeHere(),
    demo: useRig(ofSimulated),
    bluetooth: useBluetoothOn(),
    editOpen: editOverBluetooth('am4'),
    version,
    older: isOlder(version, AM4_VOLUME_FROM)
  })
}

/** The driven computer's name, for the pop-up's sentence about a computer app from before the AM4's volume (lib/am4Volume am4NoneComputer). */
export const useAm4VolumeComputer = () => useSyncExternalStore(subscribeLink, computerNow, computerNow)

/**
 * Why an AM4's volume is shut here where it would otherwise be offered
 * (lib/am4Volume am4VolumeShut): 'old' through a computer whose app has said
 * a version from before it. The top bar keeps its speaker for it and the
 * pop-up says which computer and which version; nothing is read or sent.
 */
export const useAm4VolumeShut = () => {
  const version = useSyncExternalStore(subscribeLink, versionNow, versionNow)
  return am4VolumeShut({ slug: useRig(ofSlug), open: useAm4VolumeHere(), demo: useRig(ofSimulated), bluetooth: useBluetoothOn(), older: isOlder(version, AM4_VOLUME_FROM) })
}

/** The version the driven computer's app has said, for that sentence (lib/am4Volume am4OldComputer). */
export const useAm4VolumeVersion = () => useSyncExternalStore(subscribeLink, versionNow, versionNow)

/** What Settings calls the page with the computer's card on the device in hand ("Phone & computer", "iPad & computer", "Tablet & computer"), for that sentence. */
export const am4VolumePage = () => pairTitle()
