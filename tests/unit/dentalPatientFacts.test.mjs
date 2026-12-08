/**
 * Unit tests for utils/dentalPatientFacts.ts -- the journal number, payer and
 * risk profile shown in the patient header and on the tooth chart strip
 * (Roadmap #643).
 *
 *   node --test tests/unit/dentalPatientFacts.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { payerSummary, hasDentalFacts, dentalRiskColor, sygesikringKey, danmarkKey } =
    await import('../../utils/dentalPatientFacts.ts')

// Resolves keys against the real English texts, so a key that does not exist
// shows up as the key itself and fails the test.
const en = JSON.parse(readFileSync(new URL('../../lang/en.json', import.meta.url), 'utf8'))
const t = (key) => key.split('.').reduce((node, part) => node?.[part], en) ?? key

describe('payerSummary', () => {
    test('nothing on file, nothing to say', () => {
        assert.equal(payerSummary(null, t), '')
        assert.equal(payerSummary({}, t), '')
    })

    test('every sygesikring group has a text', () => {
        for (const group of ['group_1', 'group_2', 'group_4', 'but', 'foreign_insurance', 'other']) {
            const summary = payerSummary({ sygesikring_group: group }, t)
            assert.ok(summary && !summary.startsWith('citizens.'), `${group} gave "${summary}"`)
        }
    })

    test('group, "danmark" and municipal subsidy on one line', () => {
        assert.equal(
            payerSummary({
                sygesikring_group: 'group_1',
                is_member_of_sygeforsikring_danmark: true,
                danmark_group: 'group_5',
                municipal_subsidy: 'Yes',
            }, t),
            `${t('citizens.form.dental.sygesikringGroup.group1')} · "danmark" ${t('citizens.form.dental.danmarkGroup.group5')} · ${t('citizens.form.dental.municipalSubsidy')}`,
        )
    })

    test('a "danmark" flag sent as 1 or "1" still counts', () => {
        assert.equal(payerSummary({ is_member_of_sygeforsikring_danmark: 1 }, t), '"danmark"')
        assert.equal(payerSummary({ is_member_of_sygeforsikring_danmark: '1' }, t), '"danmark"')
        assert.equal(payerSummary({ is_member_of_sygeforsikring_danmark: 0 }, t), '')
    })
})

describe('hasDentalFacts', () => {
    test('no profile, or an empty one, shows nothing (every other industry)', () => {
        assert.equal(hasDentalFacts(null), false)
        assert.equal(hasDentalFacts(undefined), false)
        assert.equal(hasDentalFacts({ is_member_of_sygeforsikring_danmark: false }), false)
    })

    test('any one fact is enough', () => {
        assert.equal(hasDentalFacts({ patient_number: 'J-1042' }), true)
        assert.equal(hasDentalFacts({ risk_profile: 'red' }), true)
        assert.equal(hasDentalFacts({ sygesikring_group: 'group_2' }), true)
        assert.equal(hasDentalFacts({ is_member_of_sygeforsikring_danmark: true }), true)
    })
})

describe('dentalRiskColor', () => {
    test('green, yellow and red, grey when unknown', () => {
        assert.equal(dentalRiskColor({ risk_profile: 'green' }), '#16a34a')
        assert.equal(dentalRiskColor({ risk_profile: 'yellow' }), '#eab308')
        assert.equal(dentalRiskColor({ risk_profile: 'red' }), '#dc2626')
        assert.equal(dentalRiskColor({ risk_profile: null }), '#d1d5db')
        assert.equal(dentalRiskColor(null), '#d1d5db')
    })
})

describe('keys', () => {
    test('unknown stored values fall back instead of breaking', () => {
        assert.equal(sygesikringKey('group_9'), 'other')
        assert.equal(danmarkKey('group_9'), 'basis')
    })

    test('the labels the header uses exist in every language', () => {
        for (const lang of ['en', 'dk', 'no', 'sv']) {
            const json = JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url), 'utf8'))
            const get = (key) => key.split('.').reduce((node, part) => node?.[part], json)
            for (const key of [
                'citizens.form.dental.patientNumber',
                'citizens.toothChart.strip.payer',
                'citizens.form.dental.riskProfile.label',
                'citizens.form.dental.riskProfile.green',
                'citizens.form.dental.riskProfile.yellow',
                'citizens.form.dental.riskProfile.red',
            ]) {
                assert.ok(get(key), `${lang}: ${key} is missing`)
            }
        }
    })
})
