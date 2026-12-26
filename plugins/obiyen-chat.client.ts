// plugins/obiyen-chat.client.ts
import { supportChatPage } from '~/composables/supportChatPage'
import { loadChatWidget } from '~/composables/obiyenChatLoader'

export default defineNuxtPlugin(() => {
    // No support chat inside the duty schedule embedded on a customer's website,
    // nor on the company-invitation page, whose link carries a signed grant,
    // nor on the info screen hanging in a common room.
    if (
        process.client
        && !window.location.pathname.startsWith('/embed/duty-schedules/')
        && !window.location.pathname.startsWith('/accept-company-invite')
        && window.location.pathname !== '/screen'
        && window.location.pathname !== '/kiosk'
        && !window.location.pathname.startsWith('/screen-vote/')
        && !window.location.pathname.startsWith('/screen-mood/')
    ) {
        const d = document
        loadChatWidget()

        // The widget mounts itself asynchronously into a Shadow DOM host, so
        // poll for the bubble rather than assuming it's ready after the script tag loads.
        // No time limit: it may first arrive on a later try, and must start hidden then too.
        const { isRevealedThisSession, hideBubble } = useObiyenChat()
        const interval = setInterval(() => {
            const bubble = d.getElementById('obiyen-chat-widget')?.shadowRoot?.querySelector('.cw-bubble')
            if (bubble) {
                // Read now, not at start: the user may have asked for the chat meanwhile.
                if (!isRevealedThisSession()) hideBubble()
                // The widget arrived after the first page was set: a start on a
                // superadmin page has to hide it now that there is a host.
                followPage(useRouter().currentRoute.value.path)
                clearInterval(interval)
            }
        }, 250)

        // A page's own questions belong to that page: leaving it gives Milo
        // the in-app support questions back (not the website's pricing and
        // demo ones), so the calendar's "?" never shows the duty schedule's.
        // The app's vue-i18n instance is provided as $i18nGlobal
        // (plugins/i18n.ts). The first set waits for the app to mount, and is
        // repeated when the locale changes: it starts as 'en' and becomes the
        // user's language once they are loaded. Best-effort: a failure here may
        // cost Milo his suggestions, never the app its start (an earlier
        // version took the whole app down with "reading 't'").
        const nuxtApp = useNuxtApp()
        const suggestInApp = () => {
            try {
                const i18n = (nuxtApp as any).$i18nGlobal
                if (!i18n?.t) return
                useObiyenChat().suggestInApp((key: string) => String(i18n.t(key)))
            } catch { /* leave Milo's defaults */ }
        }
        const followPage = (path: string) => {
            try {
                const chat = useObiyenChat()
                const { hidden, labelKey } = supportChatPage(path)
                chat.setHiddenHere(hidden)
                const i18n = (nuxtApp as any).$i18nGlobal
                chat.setPage(labelKey && i18n?.t ? String(i18n.t(labelKey)) : null)
            } catch { /* Milo just goes without the page name */ }
        }

        nuxtApp.hook('app:mounted', () => {
            suggestInApp()
            followPage(useRouter().currentRoute.value.path)
            const locale = (nuxtApp as any).$i18nGlobal?.locale
            if (locale && typeof locale === 'object' && 'value' in locale) watch(locale, suggestInApp)
        })
        useRouter().afterEach((to, from) => {
            if (to.path !== from.path) {
                suggestInApp()
                followPage(to.path)
            }
        })
    }
})
