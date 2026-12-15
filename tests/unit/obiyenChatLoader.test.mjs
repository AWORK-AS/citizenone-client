/**
 * Getting the support chat onto the page, and the buttons that open it.
 *
 *   node --test tests/unit/obiyenChatLoader.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { loadChatWidget, waitUntil } from '../../composables/obiyenChatLoader.ts'

const read = (file) => fs.readFileSync(path.resolve(import.meta.dirname, '../..', file), 'utf8')

test('a script that failed is added again, one that is loading or loaded is not', () => {
    const added = []
    const doc = {
        createElement: () => ({ attributes: {}, setAttribute(k, v) { this.attributes[k] = v }, remove() { this.removed = true } }),
        head: { appendChild: (s) => added.push(s) },
    }
    loadChatWidget(doc)
    loadChatWidget(doc)
    assert.equal(added.length, 1)
    assert.equal(added[0].attributes['data-proactive'], 'off')

    added[0].onerror()
    assert.equal(added[0].removed, true)
    loadChatWidget(doc)
    assert.equal(added.length, 2)

    added[1].onload()
    loadChatWidget(doc)
    assert.equal(added.length, 2)
})

test('waiting ends when the chat is there, or when the time is up', async () => {
    let calls = 0
    assert.equal(await waitUntil(() => ++calls === 3, 100, 1), true)
    assert.equal(await waitUntil(() => false, 5, 1), false)
})

test('a button that only opens the chat never fails without a word', () => {
    for (const file of [
        'components/modules/user/support/slide-over.vue',
        'components/modules/user/assistant/milo-card.vue',
        'components/modules/user/new-updates/release-note-popup.vue',
        'components/modules/user/onboarding/first-steps.vue',
    ]) {
        assert.doesNotMatch(read(file), /revealAndOpenChat\(/, file)
        assert.match(read(file), /openChat\(\)/, file)
    }
})
