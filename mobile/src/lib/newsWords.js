/**
 * EMAIL ME ABOUT UPDATES: every word of the switch in Settings → Account
 * (components/NewsSwitch), in one place.
 *
 * "And yes, on the send me news switch" (Justin, 13 December 2026). Off
 * unless the account turns it on; nobody is emailed news who has not. The
 * privacy page says the same (public/privacy.html, "News about the app").
 */
/* "Change the email opt in to not say big updates. Just say updates and don't mention how many times per year" (Justin, 20 December 2026). */
export const NEWS_ROW = 'Email me about updates'
export const newsLine = (on) =>
  on
    ? 'On. You get an email when an update comes out, like a new version. Every email has a link to stop them.'
    : 'Off. Turn it on to get an email when an update comes out, like a new version.'
export const NEWS_NOT_SAVED = 'That didn’t save. Check the internet and try again.'
