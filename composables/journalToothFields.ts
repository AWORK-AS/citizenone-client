/**
 * Tooth and surface in a predefined journal text, for dental clinics:
 *
 *   Tand {tand}, flade {flade}: plastfyldning.
 *
 * Both are asked for when the text is inserted and replaced everywhere they
 * stand, so a note never stores a field. Other industries do not get them:
 * there "{tand}" is ordinary text, as braces without a `|` always were.
 *
 * Each field is written in the clinic's own language and read in all of them.
 */

const TOOTH = /\{\s*(?:tand|tooth|tann)\s*\}/gi
const SURFACE = /\{\s*(?:flade|surface|yta|flate)\s*\}/gi

const TOKENS: Record<string, { tooth: string; surface: string }> = {
    dk: { tooth: '{tand}', surface: '{flade}' },
    en: { tooth: '{tooth}', surface: '{surface}' },
    sv: { tooth: '{tand}', surface: '{yta}' },
    no: { tooth: '{tann}', surface: '{flate}' },
}

/** The letters a dentist writes for a surface, in the order they are written. */
export const SURFACE_LETTERS = [
    { letter: 'M', surface: 'mesial' },
    { letter: 'O', surface: 'occlusal' },
    { letter: 'D', surface: 'distal' },
    { letter: 'B', surface: 'buccal' },
    { letter: 'L', surface: 'lingual' },
]

export function toothFieldTokens(locale: string): { tooth: string; surface: string } {
    return TOKENS[locale] ?? TOKENS.en
}

export function toothFieldsIn(content: string | null | undefined): { tooth: boolean; surface: boolean } {
    const text = content ?? ''
    return { tooth: text.search(TOOTH) >= 0, surface: text.search(SURFACE) >= 0 }
}

export function resolveToothFields(content: string | null | undefined, values: { tooth: string; surface: string }): string {
    return (content ?? '')
        .replace(TOOTH, (field) => values.tooth || field)
        .replace(SURFACE, (field) => values.surface || field)
}

/**
 * "36 · 1. Molar": the number on the tooth chart and the name. Notes used to
 * show the American number, "19. 1. Molar", under a text that said tooth 36.
 */
export function toothLabel(tooth: any, locale: string): string {
    const name = (locale === 'en' ? tooth?.en_name : tooth?.dk_name) ?? ''
    const american = `${tooth?.number}. `
    const bare = name.startsWith(american) ? name.slice(american.length) : name
    // A log from before the chart number was stored only has the American one.
    return tooth?.fdi_number ? `${tooth.fdi_number} · ${bare}` : `${american}${bare}`
}

/** "36, 37" or "36 37" as the numbers typed, each once. */
export function typedTeeth(input: string): string[] {
    return [...new Set(input.split(/[\s,;+]+/).filter(Boolean))]
}

/** A front tooth has no chewing surface, the same rule as on the tooth chart. */
export function hasChewingSurface(fdiNumber: number): boolean {
    return fdiNumber % 10 >= 4
}

/** "mod" as "MOD": the letters typed, in capitals, each once, in the order dentists write them. */
export function surfaceCode(input: string): string {
    const typed = input.toUpperCase().replace(/[\s,;+-]/g, '')
    const known = SURFACE_LETTERS.map(({ letter }) => letter).filter((letter) => typed.includes(letter))
    const unknown = [...new Set(typed)].filter((letter) => !known.includes(letter))
    return [...known, ...unknown].join('')
}

/** The letters that are not surfaces, so a typing error never ends up in a note. */
export function unknownSurfaces(code: string): string[] {
    return [...code].filter((letter) => !SURFACE_LETTERS.some((known) => known.letter === letter))
}
