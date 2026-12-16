/**
 * Unit tests for the "/" menu in a journal note and the tooth and surface
 * fields in a dental text (composables/journalShortcutMatch.ts and
 * composables/journalToothFields.ts).
 *
 *   node --test tests/unit/journalShortcuts.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { matchShortcuts } from '../../composables/journalShortcutMatch.ts'
import {
    hasChewingSurface, resolveToothFields, surfaceCode, toothFieldTokens, toothLabel, toothFieldsIn, typedTeeth, unknownSurfaces,
} from '../../composables/journalToothFields.ts'

const texts = [
    { uuid: '1', name: 'Andet fyldningsnotat', shortcut: null, content: '' },
    { uuid: '2', name: 'Fyldning med bedøvelse', shortcut: 'fyldb', content: '' },
    { uuid: '3', name: 'Plastfyldning', shortcut: 'fyld', content: '' },
    { uuid: '4', name: 'Ekstraktion', shortcut: 'eks', content: '' },
]
const found = (term) => matchShortcuts(texts, term).map((text) => text.uuid)

describe('the "/" menu', () => {
    test('the shortcut typed in full comes first, so Enter takes it', () => {
        assert.deepEqual(found('fyld'), ['3', '2', '1'])
    })
    test('capitals do not matter', () => assert.deepEqual(found('FYLDB'), ['2']))
    test('texts with a shortcut lead when nothing is typed', () => assert.equal(found('').at(-1), '1'))
    test('a text is found by its name', () => assert.deepEqual(found('ekstra'), ['4']))
    test('nothing matches, nothing shows', () => assert.deepEqual(found('mg'), []))
})

describe('tooth and surface in a text', () => {
    test('both are found and replaced everywhere', () => {
        const text = '<p>Tand {tand}, flade {flade}. Kontrol af {Tand}.</p>'
        assert.deepEqual(toothFieldsIn(text), { tooth: true, surface: true })
        assert.equal(resolveToothFields(text, { tooth: '36', surface: 'MOD' }), '<p>Tand 36, flade MOD. Kontrol af 36.</p>')
    })
    test('every language reads its own fields', () => {
        for (const locale of ['dk', 'en', 'sv', 'no']) {
            const { tooth, surface } = toothFieldTokens(locale)
            assert.equal(resolveToothFields(`${tooth} ${surface}`, { tooth: '11', surface: 'M' }), '11 M')
        }
    })
    test('other braces and empty values are left alone', () => {
        assert.deepEqual(toothFieldsIn('{se bilag} {a | b}'), { tooth: false, surface: false })
        assert.equal(resolveToothFields('{tand}', { tooth: '', surface: '' }), '{tand}')
    })
    test('asking twice gives the same answer', () => {
        assert.deepEqual(toothFieldsIn('{tand}'), toothFieldsIn('{tand}'))
    })
    test('several teeth, each once', () => assert.deepEqual(typedTeeth('36, 37 36'), ['36', '37']))
    test('surfaces come out in capitals and in order', () => {
        assert.equal(surfaceCode('dom'), 'MOD')
        assert.equal(surfaceCode('m, o'), 'MO')
    })
    test('a letter that is no surface is caught', () => assert.deepEqual(unknownSurfaces(surfaceCode('mx')), ['X']))
    test('a tooth is labelled with the number on the chart', () => {
        assert.equal(toothLabel({ number: '19', fdi_number: 36, dk_name: '19. 1. Molar' }, 'dk'), '36 · 1. Molar')
        assert.equal(toothLabel({ number: '19', fdi_number: null, dk_name: '19. 1. Molar' }, 'dk'), '19. 1. Molar')
        assert.equal(toothLabel({ number: 'K', fdi_number: 75, en_name: '2. Molar' }, 'en'), '75 · 2. Molar')
    })
    test('front teeth have no chewing surface', () => {
        assert.equal(hasChewingSurface(13), false)
        assert.equal(hasChewingSurface(36), true)
    })
})
