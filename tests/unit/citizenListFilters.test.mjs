/**
 * Unit tests for utils/citizenListFilters.ts - the one list of filters the
 * citizen list offers, and what is sent and saved from it.
 *
 *   node --test tests/unit/citizenListFilters.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
const { CITIZEN_LIST_FILTERS, activeCitizenListFilters, availableCitizenListFilters } = await import('../../utils/citizenListFilters.ts')

describe('the offered filters', () => {
    test('each key appears once', () => {
        const keys = CITIZEN_LIST_FILTERS.map((filter) => filter.key)
        assert.equal(new Set(keys).size, keys.length)
    })

    test('a filter on a card field the person may not see is left out', () => {
        const all = availableCitizenListFilters(() => true).map((filter) => filter.key)
        const limited = availableCitizenListFilters((field) => field !== 'Address').map((filter) => filter.key)
        assert.ok(all.includes('region_uuid'))
        assert.ok(!limited.includes('region_uuid'))
        assert.equal(limited.length, all.length - 1)
    })
})

describe('the dental filters (Roadmap #643)', () => {
    const DENTAL = ['dental_risk_profile', 'sygesikring_group']

    test('are left out unless the company is a dental clinic', () => {
        const plain = availableCitizenListFilters(() => true).map((filter) => filter.key)
        const dental = availableCitizenListFilters(() => true, true).map((filter) => filter.key)
        for (const key of DENTAL) {
            assert.ok(!plain.includes(key), `${key} offered to a non-dental company`)
            assert.ok(dental.includes(key), `${key} not offered to a dental clinic`)
        }
        assert.equal(dental.length, plain.length + DENTAL.length)
    })

    test('are not the care sector\'s risk level', () => {
        const dental = availableCitizenListFilters(() => true, true).map((filter) => filter.key)
        assert.ok(dental.includes('risk_level'))
        assert.notEqual(
            CITIZEN_LIST_FILTERS.find((filter) => filter.key === 'risk_level').options,
            CITIZEN_LIST_FILTERS.find((filter) => filter.key === 'dental_risk_profile').options,
        )
    })

    test('a saved dental filter is dropped for a company that is not dental', () => {
        const saved = { dental_risk_profile: 'red', sygesikring_group: 'but', phase: 'active' }
        assert.deepEqual(activeCitizenListFilters(saved, availableCitizenListFilters(() => true)), { phase: 'active' })
        assert.deepEqual(activeCitizenListFilters(saved, availableCitizenListFilters(() => true, true)), saved)
    })

    test('their labels exist in every language', async () => {
        const { readFileSync } = await import('node:fs')
        for (const lang of ['en', 'dk', 'no', 'sv']) {
            const json = JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url), 'utf8'))
            const get = (key) => key.split('.').reduce((node, part) => node?.[part], json)
            for (const filter of CITIZEN_LIST_FILTERS.filter((item) => item.dental)) {
                assert.ok(get(filter.label), `${lang}: ${filter.label} is missing`)
            }
            for (const key of ['group1', 'group2', 'group4', 'but', 'foreignInsurance', 'other']) {
                assert.ok(get(`citizens.form.dental.sygesikringGroup.${key}`), `${lang}: sygesikringGroup.${key} is missing`)
            }
        }
    })
})

describe('the active filter', () => {
    test('keeps offered keys with a value and drops the rest', () => {
        const active = activeCitizenListFilters({
            phase: 'active',
            section_uuid: '',
            coordinator: null,
            requires_interpreter: false,
            has_case_number: 'false',
            not_offered: 'x',
        })
        assert.deepEqual(active, { phase: 'active', has_case_number: 'false' })
    })

    test('drops a saved key that is no longer offered to this person', () => {
        const offered = availableCitizenListFilters((field) => field !== 'Address')
        assert.deepEqual(activeCitizenListFilters({ region_uuid: 'r1', phase: 'ended' }, offered), { phase: 'ended' })
    })

    test('reads an empty saved filter, which the server returns as a list', () => {
        assert.deepEqual(activeCitizenListFilters([]), {})
        assert.deepEqual(activeCitizenListFilters(null), {})
    })
})
