/**
 * Roadmap #191: a company's own names for the 1-5 score levels.
 *
 * The five labels (Minor challenges ... Very substantial challenges) are read
 * from 13 places in the translations and used in 180+ spots. Rather than
 * touch each spot, the company's names are written over those translation
 * texts, the same way the citizen and journal words are (plugins/terminology.ts).
 *
 * A level without a name gets the standard text back from `originals`, the
 * copy taken before anything was overwritten. So a company that never names
 * a level, a cleared name, and a switch to another company all show today's
 * labels in the reader's own language.
 *
 * No imports, so it can be tested without Nuxt.
 */

/** The translation key name of each level, score 1 first. */
export const SCORE_LEVEL_KEYS = [
    'minorChallenges',
    'moderateChallenges',
    'significantChallenges',
    'severeChallenges',
    'verySubstantialChallenges',
] as const

/** Every group in the translations that holds the five level labels. */
export const SCORE_LEVEL_GROUPS = [
    'citizens.citizenJournals.currentLevels',
    'citizens.citizenJournals.form.currentLevels',
    'citizens.incidents.statuses.currentLevels',
    'citizens.nursingAreas.statuses.expectedLevels',
    'citizens.nursingAreas.statuses.form.currentLevels',
    'citizens.statuses.currentLevels',
    'citizens.treatments.form.expectedLevels',
    'citizens.treatments.statuses.expectedLevels',
    'citizens.treatments.statuses.form.currentLevels',
    'citizens.treatments.table.expectedLevels',
    'citizens.useOfForce.statuses.currentLevels',
    'plansandgoals.form.expectedLevels',
    'plansandgoals.table.expectedLevels',
] as const

export const SCORE_LEVEL_FIELDS = ['term_score_1', 'term_score_2', 'term_score_3', 'term_score_4', 'term_score_5'] as const

/** vue-i18n syntax; the backend refuses these too (App\Rules\TerminologyWord). */
const COMPILER_SYNTAX = /[@{}|%<>$]/g

type Messages = Record<string, any>
/** locale -> "group.key" -> text */
export type ScoreLevelOriginals = Record<string, Record<string, string>>

function lookup(messages: Messages, path: string): unknown {
    return path.split('.').reduce<any>((node, part) => (node && typeof node === 'object' ? node[part] : undefined), messages)
}

/** The company's name for score 1-5, cleaned, or '' when it has none. */
export function scoreLevelName(company: any, score: number): string {
    const raw = company?.[`term_score_${score}`]
    return raw ? String(raw).replace(COMPILER_SYNTAX, '').trim() : ''
}

/**
 * The standard level texts, per locale, before anything is written over them.
 *
 * Read through `read` (in the app: the translator itself) rather than from the
 * message objects, because the build pre-compiles lang/*.json into functions,
 * so the stored messages are not plain strings. Only non-empty strings are
 * kept: a key `read` cannot give back is left alone, never overwritten.
 */
export function captureScoreLevelOriginals(locales: string[], read: (locale: string, path: string) => unknown): ScoreLevelOriginals {
    const originals: ScoreLevelOriginals = {}
    for (const locale of locales) {
        originals[locale] = {}
        for (const group of SCORE_LEVEL_GROUPS) {
            for (const key of SCORE_LEVEL_KEYS) {
                const path = `${group}.${key}`
                const text = read(locale, path)
                if (typeof text === 'string' && text !== '' && text !== path) originals[locale][path] = text
            }
        }
    }
    return originals
}

/** Reads a dotted path from plain message objects, e.g. lang/*.json in tests. */
export function readFromMessages(messagesByLocale: Record<string, Messages>) {
    return (locale: string, path: string) => lookup(messagesByLocale[locale] ?? {}, path)
}

/**
 * The level texts to merge into each locale: the company's name where it has
 * one, the original otherwise. Built as nested objects, as mergeLocaleMessage
 * expects, and only for keys that exist in that locale already.
 */
export function scoreLevelMessages(company: any, originals: ScoreLevelOriginals): Record<string, Messages> {
    const out: Record<string, Messages> = {}
    for (const [locale, texts] of Object.entries(originals)) {
        const messages: Messages = {}
        for (const [path, original] of Object.entries(texts)) {
            const key = path.split('.').pop() as string
            const score = SCORE_LEVEL_KEYS.indexOf(key as typeof SCORE_LEVEL_KEYS[number]) + 1
            const text = scoreLevelName(company, score) || original
            const parts = path.split('.')
            let node = messages
            for (const part of parts.slice(0, -1)) node = node[part] ??= {}
            node[parts[parts.length - 1]] = text
        }
        out[locale] = messages
    }
    return out
}
