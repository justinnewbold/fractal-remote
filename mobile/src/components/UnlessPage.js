import { useSyncExternalStore } from 'react'

import { onPageInTheWay, pageInTheWay, pageWords } from '../lib/accountFetch'

/**
 * What to do when no computer answers, unless a web page is answering in the
 * account service's place (lib/accountFetch): the computer is reached through
 * the account service, so then no advice about a computer helps, and what is
 * in the way is said. Inside a Note, as NoComputerWords is, in the three
 * places that give that advice: the waiting screen, Play's card, and Settings
 * → Phone & computer.
 */
export default function UnlessPage({ children }) {
  return useSyncExternalStore(onPageInTheWay, pageInTheWay) ? pageWords() : children
}
