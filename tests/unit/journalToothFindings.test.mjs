/**
 * Unit tests for composables/journalToothFindings.ts - what a dental text puts
 * on the tooth chart when the note is saved.
 *
 *   node --test tests/unit/journalToothFindings.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { findingsFor, replacedOnChart, surfaceLetters } from '../../composables/journalToothFindings.ts'

const t36 = { uuid: 'a', fdi_number: 36 }
const t37 = { uuid: 'b', fdi_number: 37 }
const recorded = [
    { tooth_uuid: 'a', surface: 'occlusal', status: 'caries' },
    { tooth_uuid: 'a', surface: 'distal', status: 'sealant' },
    { tooth_uuid: 'b', surface: 'whole', status: 'crown' },
]
const replaced = (findings) => replacedOnChart(recorded, findings).map((row) => `${row.fdi_number} ${row.surface}`)

describe('findings', () => {
    test('one per tooth, with the surfaces as the chart names them', () => {
        assert.deepEqual(findingsFor([t36, t37], 'MO', 'filling'), [
            { tooth_uuid: 'a', fdi_number: 36, status: 'filling', surfaces: ['mesial', 'occlusal'] },
            { tooth_uuid: 'b', fdi_number: 37, status: 'filling', surfaces: ['mesial', 'occlusal'] },
        ])
    })
    test('no surfaces is the whole tooth', () => assert.deepEqual(findingsFor([t36], '', 'extracted')[0].surfaces, []))
    test('surfaces are shown as letters in order', () => assert.equal(surfaceLetters(['distal', 'mesial']), 'MD'))
})

describe('what is replaced', () => {
    test('only the surfaces in the finding', () => assert.deepEqual(replaced(findingsFor([t36], 'MO', 'filling')), ['36 occlusal']))
    test('every surface when it is the whole tooth', () => {
        assert.deepEqual(replaced(findingsFor([t36], '', 'extracted')), ['36 occlusal', '36 distal'])
    })
    test('a status for the whole tooth when surfaces are recorded', () => {
        assert.deepEqual(replaced(findingsFor([t37], 'O', 'filling')), ['37 whole'])
    })
    test('the same status again replaces nothing', () => {
        assert.deepEqual(replaced(findingsFor([t36], 'D', 'sealant')), [])
        assert.deepEqual(replaced(findingsFor([t37], '', 'crown')), [])
    })
})
