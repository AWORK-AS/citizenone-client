// Roadmap #280: scanning a citizen's medicine QR code must open the CitizenOne app.
// When the phone opens the browser instead (no app, or it "remembers" the browser),
// a logged-out mobile visitor gets a page that offers the app instead of a bare login.
// Pure helpers, no Nuxt imports, so they are unit tested with plain node.

/** The app in the stores (the same app as the store links on Discover). */
export const APP_STORE_ID = '6737061242'
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.aworkAS.CitizenOne'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
    return typeof value === 'string' && UUID.test(value)
}

/** iPhone, iPod or iPad, including an iPad that asks for the desktop site (it says "Macintosh" but has touch). */
export function isIosDevice(userAgent: string, maxTouchPoints = 0): boolean {
    if (/iPhone|iPad|iPod/i.test(userAgent)) return true
    return /Macintosh/i.test(userAgent) && maxTouchPoints > 1
}

export function isAndroidDevice(userAgent: string): boolean {
    return /Android/i.test(userAgent)
}

/** A phone or tablet that can have the app. The desktop app and desktop browsers are not. */
export function isMobileDevice(userAgent: string, maxTouchPoints = 0): boolean {
    if (/Electron|CitizenOneDesktop/i.test(userAgent)) return false
    return isIosDevice(userAgent, maxTouchPoints) || isAndroidDevice(userAgent)
}

/** Offer the app only to a logged-out visitor on a phone or tablet; everyone else keeps today's flow. */
export function shouldOfferApp(input: { userAgent: string; maxTouchPoints?: number; hasToken: boolean }): boolean {
    return !input.hasToken && isMobileDevice(input.userAgent, input.maxTouchPoints ?? 0)
}

/** The links for one citizen's medicine card: in the app, on the web, and the web login that returns to it. */
export function medicineLinks(citizenUuid: string, origin = '') {
    const path = `/citizens/${citizenUuid}/medicine-journals`
    return {
        app: `citizenone:/${path}`,
        web: `${origin}${path}`,
        login: `/?redirect=${encodeURIComponent(path)}`,
    }
}

/** Safari's own "open in the app" banner; app-argument is the link the app receives. */
export function smartAppBannerContent(citizenUuid: string, origin: string): string {
    return `app-id=${APP_STORE_ID}, app-argument=${medicineLinks(citizenUuid, origin).web}`
}

/** Which store buttons to show: the phone's own store first, both on an unknown device. */
export function storeButtons(userAgent: string, maxTouchPoints = 0): Array<'ios' | 'android'> {
    if (isIosDevice(userAgent, maxTouchPoints)) return ['ios', 'android']
    if (isAndroidDevice(userAgent)) return ['android', 'ios']
    return ['ios', 'android']
}
