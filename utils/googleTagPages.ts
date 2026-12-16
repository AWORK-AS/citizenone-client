/**
 * The only pages Google Tag Manager may run on: logging in and signing up.
 *
 * Everything behind the login is health and social care data. On 2026-12-16 we
 * found that the container ran on every page, so Google was sent the page titles,
 * and some of those named a citizen. A list of what is allowed is used instead of
 * a list of exceptions: a new page is then left out until someone adds it.
 */
export const GOOGLE_TAG_PAGES = '^/(register|signup|signup/complete|discover)?/?$'

export const isGoogleTagPage = (path: string): boolean => new RegExp(GOOGLE_TAG_PAGES).test(path)

/** GA4's own off switch, read by gtag before every hit. */
export const GA_DISABLE_KEY = 'ga-disable-G-MJK9F1CTGT'
