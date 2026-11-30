import { useEffect } from 'react'
import { Text } from 'react-native'

import { color, font } from '../lib/theme'
import { captureSaid } from '../lib/captureList'
import { captureHead, nameCapture, useCaptures } from '../lib/captureListHere'
import { popNowLine } from '../lib/popNow'

/*
 * What the channel is playing, over the knobs of Play's hold pop-up
 * (lib/popNow): a NAM block's capture by the slot its own read named, or
 * any other block's model by that read's own word.
 */
export default function PopNow({ channel = '', slot = null, model = '' }) {
  /* Says when what is known of a slot changes, so the name comes up as it is read. */
  useCaptures()
  const has = Number.isInteger(slot)
  /* The slot's name, asked by itself where the list does not have it: one question. */
  useEffect(() => {
    if (has) nameCapture(slot)
  }, [has, slot])
  const line = popNowLine({ channel, capture: has ? captureSaid(slot, captureHead(slot)) : '', model })
  if (!line) return null
  return (
    <Text accessibilityRole="text" numberOfLines={2} style={{ color: color.live, fontSize: font.body, fontWeight: '700' }}>
      {line}
    </Text>
  )
}
