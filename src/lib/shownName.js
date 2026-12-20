/**
 * THE UNIT'S NAME AS A PERSON READS IT. A VP4 driven as an AM4 (ForgeFX drivers/modelSwap.ts)
 * answers detect as an AM4, so every rule that asks what the unit IS goes on reading `short`
 * ('AM4'). Only what is shown says the unit's own name, `capabilities.shownAs` ('VP4'): "Why
 * would the window at the top of the VP4 say AM4??" (Justin, 19 December 2026).
 *
 * Never use this to decide anything: shared/vp4-safety isVp4 must still see 'AM4' there, or the
 * VP4's plain limits (no save, no knobs) come back.
 */
export const shownName = (device) => device?.capabilities?.shownAs || device?.short || device?.name || ''
