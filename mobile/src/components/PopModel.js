/*
 * ANOTHER MODEL, FROM A HELD PEDAL: one of the two buttons under its card
 * (components/GearNow; beside it where the card is slim), and the list a tap
 * on it brings up.
 *
 * "It lets you swap it, but doesn't let you change what type of effects
 * pedal ... you can swap it between a different pedal quickly, like a
 * different drive pedal I mean, if I'm on drive" (Justin, 26 December 2026,
 * a held Drive on Micro Boost).
 *
 * It draws and asks. The list is the one Edit offers for the block and a
 * pick is Edit's own (screens/Edit BlockPanel `swap`): read, changed, read
 * back, with the same Undo. The list is a sheet of its own over the pop-up,
 * at its full height, so the find box is never behind the keyboard, as the
 * swap list's is (components/BlockMenu).
 */
import { TextInput } from 'react-native'

import { color, font, radius, space, TAP } from '../lib/theme'
import { CHANGE_SHORT, changeLabel } from '../lib/gearNow'
import ModelRows from './ModelRows'
import Press from './Press'
import Sheet from './Sheet'

/**
 * @param {string} slug       the block's kind
 * @param {object[]} models   every model it can be
 * @param {{ value: number, name: string }} current  the one it is on
 * @param {string} note       one line under the list's title: what a pick does
 * @param {boolean} slim      the button is beside a slim card
 */
export default function PopModel({ slug, models, current, hunt, onHunt, open, onOpen, disabled = false, note, onPick, slim = false }) {
  return (
    <>
      <Press grow={!slim} label={slim ? CHANGE_SHORT : changeLabel(slug)} accessibilityLabel={changeLabel(slug)} height={44} disabled={disabled} onPress={() => onOpen(true)} />
      <Sheet
        open={open}
        onClose={() => onOpen(false)}
        title={changeLabel(slug)}
        note={note}
        tall
        fill
        head={
          <TextInput
            value={hunt}
            onChangeText={onHunt}
            placeholder="The real name or your unit’s"
            placeholderTextColor={color.silkFaint}
            autoCorrect={false}
            autoCapitalize="none"
            accessibilityLabel="Find by the real name or your unit’s"
            style={{ minHeight: TAP, paddingHorizontal: space.md, borderWidth: 1, borderColor: color.live, borderRadius: radius.md, backgroundColor: color.chassis, color: color.silk, fontSize: font.body }}
          />
        }
      >
        <ModelRows slug={slug} models={models} current={current} hunt={hunt} onPick={(m) => (m.value === current?.value ? onOpen(false) : onPick(m))} />
      </Sheet>
    </>
  )
}
