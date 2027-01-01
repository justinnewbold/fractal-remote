import { useWindowDimensions } from 'react-native'
import { slimCard } from './gearNow'

/** Whether the card over a held block's knobs is the slim one on this window (lib/gearNow slimCard). `pop`: in Play's hold pop-up; else the big screen's panel. */
export const useSlimCard = (pop) => slimCard(useWindowDimensions().height, pop)
