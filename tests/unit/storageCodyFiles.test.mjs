// The storage card shows what files attached in Cody AI take up, as part of
// the documents total, and says it in every language. No Danish left in sv/no.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
const langs = Object.fromEntries(['dk', 'en', 'sv', 'no'].map((l) => [l, JSON.parse(read(`lang/${l}.json`))]))

test('the storage card lists Cody AI files only when there are some', () => {
    const card = read('components/modules/user/storage/indicator.vue')
    assert.match(card, /v-if="state\.usage\?\.cody_uploads_bytes > 0"/)
    assert.match(card, /\$t\('storage\.ofWhichCodyFiles', \{ size: formatBytes\(state\.usage\.cody_uploads_bytes\) \}\)/)
    assert.doesNotMatch(card, /OneDrive dokumenter/, 'no hardcoded Danish')
})

for (const [l, d] of Object.entries(langs)) {
    test(`${l}: storage strings for Cody AI files and OneDrive exist`, () => {
        assert.match(d.storage.ofWhichCodyFiles, /Cody AI.*\{size\}/)
        assert.ok(d.storage.oneDriveDocuments)
        assert.ok(d.assistants.history.justNow)
    })
}

for (const l of ['sv', 'no']) {
    test(`${l}: the storage page is not in Danish`, () => {
        for (const k of ['storage', 'upgrade', 'upgradeOptions']) {
            assert.notEqual(langs[l].storage[k], langs.dk.storage[k], `${l} storage.${k}`)
        }
    })
}

test('the history says "just now" in the user\'s language', () => {
    const helper = read('composables/compactRelativeTime.ts')
    assert.match(helper, /t\('assistants\.history\.justNow'\)/)
    assert.doesNotMatch(helper, /return 'now'/)
})
