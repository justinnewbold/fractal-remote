/*
 * A block's name as a title: one that came all in small letters (an AM4's
 * blocks through a computer come by their code word, "amp", "chorus") is
 * given its capital; any other is left as it came. "Make the work NAM be
 * capitalized" was the same thing in the pop-up. The knobs panel's title
 * (components/BlockSide), the hold pop-up's (screens/Stage ChannelSheet)
 * and the swap list's (components/SwapBlock) all go by it.
 */
export const titled = (name) => (name && name === name.toLowerCase() ? name.charAt(0).toUpperCase() + name.slice(1) : name || '')
