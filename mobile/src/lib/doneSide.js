import { createContext, useContext } from 'react'

/*
 * DONE ON THE OUTER EDGE OF A SIDE: with two sides up and the tool on the left, its Done goes on the
 * left, by the screen's edge, not by the line between the sides ("In Splitview, move the word done to
 * the left side of the screen", Justin, 22 December 2026). components/Sides says where the tool is;
 * each tool's header asks.
 */
export const DoneLeft = createContext(false)
export const useDoneLeft = () => useContext(DoneLeft)
