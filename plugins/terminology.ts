import { useUserStore } from '@/store/user'
import { terminologyMessages } from '@/composables/useTerminology'
import { SCORE_LEVEL_FIELDS, captureScoreLevelOriginals, scoreLevelMessages } from '@/utils/scoreLevelTerms'

/**
 * Publishes the company's own citizen and journal words as i18n messages under terms.*.
 *
 * Every Danish string that mentions a citizen links to those keys, so they have
 * to exist before anything renders. On a cold load the store is still empty
 * here - layouts/user.vue fetches the user in onMounted, after plugins - so the
 * defaults go in first and the watcher replaces them the moment the company
 * arrives, on login and on a company switch alike. Merging is idempotent: it
 * only ever overwrites the same keys.
 *
 * Runs after plugins/i18n.ts, which provides the instance (plugins load in
 * filename order, and i18n sorts before terminology).
 */
export default defineNuxtPlugin((nuxtApp) => {
    const i18n = (nuxtApp as any).$i18nGlobal

    if (!i18n?.mergeLocaleMessage) {
        return
    }

    const userStore = useUserStore() as any

    // Roadmap #191: the standard score-level texts, copied before anything is
    // written over them, so a level without a company name always gets them back.
    // Read through t() with no fallback: the messages are pre-compiled, and a key
    // missing in one locale must stay missing rather than be filled from English.
    const scoreLevelOriginals = captureScoreLevelOriginals(
        i18n.availableLocales ?? [],
        (locale: string, path: string) => (i18n.te(path, locale) ? i18n.t(path, {}, { locale, fallbackWarn: false, missingWarn: false }) : undefined),
    )

    const apply = () => {
        const company = userStore.getUser?.company

        for (const [locale, messages] of Object.entries(terminologyMessages(company))) {
            i18n.mergeLocaleMessage(locale, messages)
        }

        for (const [locale, messages] of Object.entries(scoreLevelMessages(company, scoreLevelOriginals))) {
            i18n.mergeLocaleMessage(locale, messages)
        }
    }

    apply()

    watch(
        () => {
            const company = userStore.getUser?.company

            return [
                company?.term_citizen,
                company?.term_citizen_definite,
                company?.term_citizens,
                company?.term_citizens_definite,
                company?.term_journals,
                company?.term_journal,
                company?.term_journal_notes,
                ...SCORE_LEVEL_FIELDS.map((field) => company?.[field]),
            ].join(' ')
        },
        apply,
    )

    // The Glossary shows the standard level labels as placeholders, and by then
    // t() already returns the company's names.
    return { provide: { scoreLevelOriginals } }
})
