import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { followTarget, glideStep, nearEnd, TOP_MARGIN } from '../../composables/codyScroll.ts'

describe('followTarget', () => {
    const at = (o) => followTarget({ scrollHeight: 1000, clientHeight: 400, questionTop: 500, answerTop: 560, ...o })

    it('stays put while everything fits', () => {
        assert.equal(at({ scrollHeight: 300, questionTop: 20, answerTop: 80 }), 0)
    })
    it('goes to the end of a short answer', () => {
        assert.equal(at({ scrollHeight: 800 }), 400)
    })
    it('stops with the question at the top of a long one', () => {
        assert.equal(at({ scrollHeight: 5000 }), 500 - TOP_MARGIN)
    })
    it('keeps the answer in view under a question longer than the panel', () => {
        assert.equal(at({ scrollHeight: 5000, answerTop: 1500 }), 1300)
    })
    it('goes to the end when nothing was asked', () => {
        assert.equal(at({ questionTop: null, answerTop: null }), 600)
    })
})

describe('glideStep', () => {
    it('gets there, and never goes back up', () => {
        let y = 0, steps = 0
        while (y < 1000 && steps < 200) { y = glideStep(y, 1000); steps++ }
        assert.equal(y, 1000)
        assert.ok(steps < 60, `${steps} frames`)
        assert.equal(glideStep(700, 400), 700)
    })
})

describe('nearEnd', () => {
    it('allows a few pixels', () => {
        assert.equal(nearEnd(580, 1000, 400), true)
        assert.equal(nearEnd(500, 1000, 400), false)
    })
})

it('names the button in every language', () => {
    for (const l of ['dk', 'en', 'sv', 'no']) {
        const { actions } = JSON.parse(readFileSync(new URL(`../../lang/${l}.json`, import.meta.url))).assistants
        assert.ok(actions.newAnswer && actions.toLatest, l)
    }
})
