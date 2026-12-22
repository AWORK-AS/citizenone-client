import { isUuid, shouldOfferApp } from '@/utils/openInApp'

/**
 * Roadmap #280: a medicine QR code that opened in a phone's browser while nobody is
 * logged in. Runs before the medicine page, so none of its API calls go out (they
 * would fail and bounce to a login with no explanation); the visitor gets the
 * "open in the app" page instead. A logged-in visitor and every desktop browser
 * keep today's flow.
 */
export default defineNuxtRouteMiddleware((to) => {
    if (import.meta.server) return
    const uuid = String(to.params.uuid ?? '')
    if (!isUuid(uuid)) return
    const offer = shouldOfferApp({
        userAgent: navigator.userAgent,
        maxTouchPoints: navigator.maxTouchPoints,
        hasToken: !!localStorage.getItem('_token'),
    })
    if (offer) return navigateTo(`/open-in-app/medicine/${uuid}`, { replace: true })
})
