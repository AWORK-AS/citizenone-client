// Roadmap #191: the company's own names for the 1-5 score levels.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
    SCORE_LEVEL_GROUPS, SCORE_LEVEL_KEYS, captureScoreLevelOriginals, readFromMessages, scoreLevelMessages, scoreLevelName,
} from '../../utils/scoreLevelTerms.ts'

const lang = (code) => JSON.parse(readFileSync(new URL(`../../lang/${code}.json`, import.meta.url), 'utf8'))
const locales = { en: lang('en'), dk: lang('dk'), no: lang('no'), sv: lang('sv') }
const get = (messages, path) => path.split('.').reduce((n, p) => n?.[p], messages)

describe('the translations', () => {
    test('every group holds all five levels in every language', () => {
        for (const [code, messages] of Object.entries(locales)) {
            for (const group of SCORE_LEVEL_GROUPS) {
                for (const key of SCORE_LEVEL_KEYS) {
                    assert.equal(typeof get(messages, `${group}.${key}`), 'string', `${code} ${group}.${key}`)
                }
            }
        }
    })
})

describe('scoreLevelMessages', () => {
    const originals = captureScoreLevelOriginals(Object.keys(locales), readFromMessages(locales))

    test('a key the translator cannot give back is never written over', () => {
        const partial = captureScoreLevelOriginals(['en'], (locale, path) => (path.startsWith('plansandgoals.table') ? 'Std' : path))
        const messages = scoreLevelMessages({ term_score_1: 'X' }, partial)
        assert.deepEqual(Object.keys(messages.en), ['plansandgoals'])
        assert.deepEqual(Object.keys(messages.en.plansandgoals), ['table'])
    })

    test('a company with no names gets exactly the standard texts back, in every language', () => {
        for (const company of [null, {}, { term_score_1: null, term_score_2: '', term_score_3: '   ' }]) {
            const messages = scoreLevelMessages(company, originals)
            for (const [code, source] of Object.entries(locales)) {
                for (const group of SCORE_LEVEL_GROUPS) {
                    for (const key of SCORE_LEVEL_KEYS) {
                        assert.equal(get(messages[code], `${group}.${key}`), get(source, `${group}.${key}`))
                    }
                }
            }
        }
    })

    test('a named level replaces that level everywhere, in every language, and only that level', () => {
        const messages = scoreLevelMessages({ term_score_1: 'Klarer selv', term_score_5: 'Fuld støtte' }, originals)
        for (const code of Object.keys(locales)) {
            for (const group of SCORE_LEVEL_GROUPS) {
                assert.equal(get(messages[code], `${group}.minorChallenges`), 'Klarer selv')
                assert.equal(get(messages[code], `${group}.verySubstantialChallenges`), 'Fuld støtte')
                assert.equal(get(messages[code], `${group}.moderateChallenges`), get(locales[code], `${group}.moderateChallenges`))
            }
        }
    })

    test('clearing a name brings the standard text back, from the copy taken first', () => {
        // The copy is taken once; later merges never change it.
        const named = scoreLevelMessages({ term_score_2: 'Lidt hjælp' }, originals)
        assert.equal(get(named.dk, 'plansandgoals.table.expectedLevels.moderateChallenges'), 'Lidt hjælp')
        const cleared = scoreLevelMessages({ term_score_2: null }, originals)
        assert.equal(get(cleared.dk, 'plansandgoals.table.expectedLevels.moderateChallenges'), 'Moderate udfordringer')
    })

    test('only the level texts are produced, nothing else in the translations', () => {
        const messages = scoreLevelMessages({ term_score_1: 'X' }, originals)
        assert.deepEqual(Object.keys(messages.en).sort(), ['citizens', 'plansandgoals'])
        assert.deepEqual(Object.keys(messages.en.plansandgoals.table), ['expectedLevels'])
    })
})

describe('scoreLevelName', () => {
    test('strips characters that would break the translations', () => {
        assert.equal(scoreLevelName({ term_score_3: '@:terms.citizen {x} a|b' }, 3), ':terms.citizen x ab')
        assert.equal(scoreLevelName({ term_score_3: '  Noget hjælp ' }, 3), 'Noget hjælp')
        assert.equal(scoreLevelName(undefined, 1), '')
    })
})
