import { useEffect, useState } from 'react'
import { onFoldReading } from './foldSensor'
import { railSideOf } from './barEdge'

/** Which side an iPhone Duo keeps its side bar on, as it changes (lib/barEdge). */
export function useBarSide() {
  const [side, setSide] = useState(null)
  useEffect(() => onFoldReading((r) => setSide(railSideOf(r?.verticalBarEdge))), [])
  return side
}
