import { useEffect, useState } from 'react'

import { laptopWatch } from './duoLaptop'
import { onFoldReading } from './foldSensor'

/**
 * Whether the iPhone Duo is standing half folded like a laptop, as it
 * changes (lib/duoLaptop laptopWatch). `on` is whether anybody is asking:
 * the account and the switch. False, and the sensor is not listened to; and
 * false on every device and build without the sensor, which never says so.
 */
export function useLaptopFold(on) {
  const [folded, setFolded] = useState(false)
  useEffect(() => {
    if (!on) {
      setFolded(false)
      return undefined
    }
    const watch = laptopWatch({ onFolded: setFolded })
    const stop = onFoldReading((r) => watch.seen(r))
    return () => {
      stop()
      watch.stop()
    }
  }, [on])
  return on && folded
}
