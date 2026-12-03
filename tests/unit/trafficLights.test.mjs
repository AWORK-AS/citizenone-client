/**
 * Unit tests for utils/trafficLights.ts -- Roadmap #560: the citizen's traffic
 * lights shown read-only from the master record.
 *
 *   node --test tests/unit/trafficLights.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

const { filledLights, activeLight, trafficLightsVisible } = await import('../../utils/trafficLights.ts')

describe('filledLights', () => {
    test('only lights with text, in green → yellow → red order', () => {
        const lights = filledLights({ green: 'Calm', yellow: null, red: 'Call 112' })
        assert.deepEqual(lights.map((l) => l.light), ['green', 'red'])
        assert.deepEqual(lights.map((l) => l.active), [false, false])
    })

    test('empty and whitespace-only texts are hidden', () => {
        assert.deepEqual(filledLights({ green: '', yellow: '   \n ', red: undefined }), [])
    })

    test('no lights → nothing to show (no button)', () => {
        assert.deepEqual(filledLights({}), [])
        assert.deepEqual(filledLights(null), [])
    })

    test('the light matching the latest risk assessment comes first and is marked', () => {
        const lights = filledLights({
            green: 'g', yellow: 'y', red: 'r',
            latest_risk_assessment: { assessment: 'increased risk' },
        })
        assert.deepEqual(lights.map((l) => l.light), ['yellow', 'green', 'red'])
        assert.deepEqual(lights.map((l) => l.active), [true, false, false])
    })

    test('a risk level whose light is empty highlights nothing', () => {
        const lights = filledLights({ green: 'g', red: 'r', latest_risk_assessment: { assessment: 'increased risk' } })
        assert.deepEqual(lights.map((l) => l.light), ['green', 'red'])
        assert.ok(lights.every((l) => !l.active))
    })

    test('text is trimmed but keeps its inner line breaks', () => {
        assert.equal(filledLights({ red: '  line 1\nline 2  ' })[0].text, 'line 1\nline 2')
    })
})

describe('activeLight', () => {
    test('maps the three assessments', () => {
        assert.equal(activeLight({ assessment: 'no risk' }), 'green')
        assert.equal(activeLight({ assessment: 'increased risk' }), 'yellow')
        assert.equal(activeLight('acute increased risk'), 'red')
    })

    test('no assessment → null', () => {
        assert.equal(activeLight(null), null)
        assert.equal(activeLight({ assessment: 'something else' }), null)
    })
})

describe('trafficLightsVisible', () => {
    test('shown when the company never configured its form', () => {
        assert.equal(trafficLightsVisible(null), true)
        assert.equal(trafficLightsVisible({}), true)
    })

    test('hidden only when the company switched the fields off', () => {
        assert.equal(trafficLightsVisible({ traffic_lights: false, note: true }), false)
        assert.equal(trafficLightsVisible({ traffic_lights: true }), true)
        assert.equal(trafficLightsVisible({ note: true }), true)
    })
})
