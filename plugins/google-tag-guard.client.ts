import { GA_DISABLE_KEY, isGoogleTagPage } from '@/utils/googleTagPages'

/**
 * The app is one document, so a tag loaded on the login page is still there after
 * logging in. This switches GA4 off before the next page opens.
 */
export default defineNuxtPlugin(() => {
    useRouter().beforeEach((to) => {
        (window as unknown as Record<string, boolean>)[GA_DISABLE_KEY] = !isGoogleTagPage(to.path)
    })
})
