import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { connectionLostKey, isConnectionLost } from '../../composables/codyFailure.ts'

test('every browser\'s own words for a lost connection are recognised', () => {
    for (const text of ['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.', 'network error', 'The network connection was lost.']) {
        assert.equal(isConnectionLost(new TypeError(text)), true, text)
    }
})

test('what the server said is left alone', () => {
    assert.equal(isConnectionLost({ status: 503, message: 'Failed to fetch' }), false)
    assert.equal(isConnectionLost(new Error('Jeres lager er fyldt')), false)
    assert.equal(isConnectionLost(new TypeError('x is undefined')), false)
    assert.equal(isConnectionLost(null), false)
})

test('a question with files gets advice about the file', () => {
    assert.equal(connectionLostKey(new TypeError('Failed to fetch'), true), 'assistants.connectionLostWithFiles')
    assert.equal(connectionLostKey(new TypeError('Failed to fetch'), false), 'assistants.connectionLost')
    assert.equal(connectionLostKey(new Error('andet'), true), null)
})

test('both texts exist in all four languages', () => {
    for (const lang of ['dk', 'en', 'no', 'sv']) {
        const { assistants } = JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url)))
        assert.ok(assistants.connectionLost && assistants.connectionLostWithFiles, lang)
    }
})
