/**
 * Unit tests for composables/journalEstimateLines.ts - what a dental text puts
 * on the price estimate when the note is saved.
 *
 *   node --test tests/unit/journalEstimateLines.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { alreadyOnEstimate, estimateLinesFor, openDraft } from '../../composables/journalEstimateLines.ts'

const service = { uuid: 's', name: 'Plastfyldning', unit_price: 950 }
const t36 = { uuid: 'a', fdi_number: 36 }
const t37 = { uuid: 'b', fdi_number: 37 }

describe('lines', () => {
    test('one per tooth', () => assert.deepEqual(estimateLinesFor(service, [t36, t37]).map((line) => line.fdi_number), [36, 37]))
    test('one without a tooth', () => {
        assert.deepEqual(estimateLinesFor(service, []), [{ service_uuid: 's', name: 'Plastfyldning', tooth_uuid: null, fdi_number: null }])
    })
})

describe('the draft it goes on', () => {
    const draft = (over) => ({ status: 'draft', sent_at: null, valid_until: null, estimate_number: 'x', ...over })
    const number = (...estimates) => openDraft(estimates, '2026-12-16')?.estimate_number ?? null
    test('the newest open one', () => assert.equal(number(draft({ estimate_number: '2' }), draft({ estimate_number: '1' })), '2'))
    test('not one the patient has seen', () => {
        assert.equal(number(draft({ status: 'sent' }), draft({ status: 'accepted' }), draft({ sent_at: '2026-12-01' })), null)
    })
    test('not one that ran out, but the last day counts', () => {
        assert.equal(number(draft({ valid_until: '2026-12-15' })), null)
        assert.equal(number(draft({ valid_until: '2026-12-16' })), 'x')
    })
})

describe('already there', () => {
    const on = (status, line) => alreadyOnEstimate(
        [{ status, estimate_number: '7', lines: [{ service_uuid: 's', tooth_uuid: 'a', status: 'planned', ...line }] }],
        estimateLinesFor(service, [t36]),
    )
    test('the same service on the same tooth', () => assert.deepEqual(on('accepted'), ['7']))
    test('not another tooth, service or finished work', () => {
        assert.deepEqual([on('draft', { tooth_uuid: 'b' }), on('draft', { service_uuid: 'q' }), on('accepted', { status: 'done' })], [[], [], []])
    })
    test('not one the patient declined', () => assert.deepEqual(on('declined'), []))
})
