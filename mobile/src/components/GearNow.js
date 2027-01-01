import { useEffect } from 'react'
import { Image, Text, View } from 'react-native'

import { color, font } from '../lib/theme'
import { captureHead, nameCapture, useCaptures } from '../lib/captureListHere'
import { gearCard, unbroken } from '../lib/gearNow'
import CardPress from './CardPress'
import GearPicture from './GearPicture'
import chevronIcon from '../../assets/icons/chevron.png'

/* The picture's side: of the real thing, of a block that has only its drawing, and on the slim card. */
const TALL = 80
const SHORT = 56
const SLIM = 44

/**
 * The card over a held block's knobs: what it is on, with its picture
 * (lib/gearNow, which has every word). A tap opens the story behind it
 * (`onStory`) where there is one to read.
 *
 * `slot` is the capture a NAM block is on; its name is asked of the unit by
 * itself where the captures' list does not have it, one question.
 *
 * `slim` (lib/gearNow slimCard): the name and the unit's own, in a row it
 * shares with Change. The channel goes unsaid: its button is lit beside it.
 */
export default function GearNow({ slot = null, onStory, slim = false, channel = '', ...what }) {
  /* Says when what is known of a slot changes, so the name comes up as it is read. */
  useCaptures()
  const has = Number.isInteger(slot)
  useEffect(() => {
    if (has) nameCapture(slot)
  }, [has, slot])
  const card = gearCard({ ...what, channel: slim ? '' : channel, capture: has ? { slot, head: captureHead(slot) } : null })
  if (!card) return null
  const size = slim ? SLIM : card.tall ? TALL : SHORT
  return (
    <CardPress
      says={`the card, ${card.big}`}
      use="gear-story"
      onPress={onStory}
      pad={slim ? 8 : 10}
      grow={slim}
      disabled={!card.story}
      accessibilityRole={card.story ? 'button' : 'text'}
      accessibilityLabel={[card.big, card.second, card.third].filter(Boolean).join('. ')}
      accessibilityHint={card.story ? 'Opens what it really is' : undefined}
    >
      <GearPicture picture={card.picture} slug={what.slug} size={size} />
      <View style={{ flex: 1, minHeight: size, justifyContent: 'center', gap: 2 }}>
        <Text numberOfLines={2} adjustsFontSizeToFit={slim} minimumFontScale={0.8} style={{ color: color.silk, fontSize: slim ? font.body : font.lead, fontWeight: '700' }}>
          {unbroken(card.big)}
        </Text>
        {card.second ? (
          <Text numberOfLines={slim ? 1 : 2} adjustsFontSizeToFit={slim} minimumFontScale={0.8} style={{ color: color.live, fontSize: font.small, fontWeight: '700' }}>
            {card.second}
          </Text>
        ) : null}
        {card.third && !slim ? (
          <Text numberOfLines={2} style={{ color: color.silkDim, fontSize: font.micro }}>
            {card.third}
          </Text>
        ) : null}
      </View>
      {card.story ? <Image source={chevronIcon} accessible={false} style={{ width: 14, height: 14, tintColor: color.silkDim }} /> : null}
    </CardPress>
  )
}
