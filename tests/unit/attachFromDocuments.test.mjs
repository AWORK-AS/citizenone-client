/**
 * Unit tests for utils/attachFromDocuments.ts -- Roadmap #172: attach files
 * from the citizen's documents to a journal note, a risk assessment, an
 * incident or a use-of-force report.
 *
 *   node --test tests/unit/attachFromDocuments.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const {
    attachFormData, escapeHtml, attachmentLinkHtml, searchParam, isStorageFullError, attachEach, attachFailure, canAttachFromDocuments,
} = await import('../../utils/attachFromDocuments.ts')

const STORAGE_FULL = { message: 'Du har ikke nok lagerplads til at uploade nye filer.' }

describe('attachFormData', () => {
    test('a file from the computer is sent as file', () => {
        const file = new File(['x'], 'a.pdf')
        const data = attachFormData(file, { citizen_uuid: 'c1' })
        assert.equal(data.get('file').name, 'a.pdf')
        assert.equal(data.get('citizen_file_uuid'), null)
        assert.equal(data.get('citizen_uuid'), 'c1')
    })

    test('a citizen document is sent by its uuid, never as a file', () => {
        const data = attachFormData({ uuid: 'd1', name: 'Plan.pdf' }, { citizen_uuid: 'c1' })
        assert.equal(data.get('citizen_file_uuid'), 'd1')
        assert.equal(data.get('file'), null)
        assert.equal(data.get('citizen_uuid'), 'c1')
    })
})

describe('the link a note gets', () => {
    test('name and address are escaped', () => {
        assert.equal(escapeHtml(`<b>"Tom" & 'Jerry'</b>`), '&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;')
        assert.equal(escapeHtml(null), '')
        assert.equal(
            attachmentLinkHtml('https://files.test/a.pdf?x=1&y=2', '<img src=x onerror=alert(1)>.pdf'),
            '<p><a href="https://files.test/a.pdf?x=1&amp;y=2" target="_blank">&lt;img src=x onerror=alert(1)&gt;.pdf</a></p>',
        )
    })
})

describe('searchParam', () => {
    test('the words as a JSON list, empty for none', () => {
        assert.equal(searchParam('  handle   plan '), '["handle","plan"]')
        assert.equal(searchParam(''), '')
        assert.equal(searchParam('   '), '')
        assert.equal(searchParam(null), '')
    })
})

describe('isStorageFullError', () => {
    test('the storage answer in Danish and English, and nothing else', () => {
        assert.ok(isStorageFullError(STORAGE_FULL))
        assert.ok(isStorageFullError({ message: 'You do not have enough storage space to upload new files.' }))
        assert.ok(!isStorageFullError({ message: 'Dokumentet hører til en anden borger.' }))
        assert.ok(!isStorageFullError(null))
    })
})

describe('attachEach', () => {
    const docs = [{ uuid: '1', name: 'a.pdf' }, { uuid: '2', name: 'b.pdf' }, { uuid: '3', name: 'c.pdf' }]

    test('one request per document, in order', async () => {
        const seen = []
        const result = await attachEach(docs, async (doc) => { seen.push(doc.uuid); return `ok ${doc.uuid}` })
        assert.deepEqual(seen, ['1', '2', '3'])
        assert.deepEqual(result, { attached: ['ok 1', 'ok 2', 'ok 3'], failed: [], storageFull: false })
    })

    test('a failure is reported and the rest go on', async () => {
        const result = await attachEach(docs, async (doc) => {
            if (doc.uuid === '2') throw { message: 'Forbidden' }
            return doc.uuid
        })
        assert.deepEqual(result.attached, ['1', '3'])
        assert.equal(result.failed.length, 1)
        assert.equal(result.failed[0].document.name, 'b.pdf')
        assert.equal(result.storageFull, false)
    })

    test('a full storage stops the rest', async () => {
        const seen = []
        const result = await attachEach(docs, async (doc) => {
            seen.push(doc.uuid)
            if (doc.uuid === '2') throw STORAGE_FULL
            return doc.uuid
        })
        assert.deepEqual(seen, ['1', '2'])
        assert.deepEqual(result.attached, ['1'])
        assert.equal(result.storageFull, true)
    })
})

describe('attachFailure', () => {
    const describeFailed = (names) => `Kunne ikke vedhæfte: ${names}.`

    test('nothing when all went well', () => {
        assert.equal(attachFailure({ failed: [], storageFull: false }, describeFailed), null)
    })

    test('the names and the first reason', () => {
        const failure = attachFailure({
            failed: [
                { document: { uuid: '1', name: 'a.pdf' }, error: { message: 'Ingen adgang.' } },
                { document: { uuid: '2', name: 'b.pdf' }, error: { message: 'Ikke fundet.' } },
            ],
            storageFull: false,
        }, describeFailed)
        assert.equal(failure.message, 'Kunne ikke vedhæfte: a.pdf, b.pdf. Ingen adgang.')
    })

    test('a full storage gives its own answer, for the upgrade dialog', () => {
        const failure = attachFailure({ failed: [{ document: { uuid: '1', name: 'a.pdf' }, error: STORAGE_FULL }], storageFull: true }, describeFailed)
        assert.equal(failure.message, STORAGE_FULL.message)
    })
})

describe('canAttachFromDocuments', () => {
    const user = (modules, pages = ['Documents']) => ({ company: { module_pages: modules }, pages: pages.map((name) => ({ name })) })

    test('the Documents page, a citizen and the download right', () => {
        assert.ok(canAttachFromDocuments(user([]), 'c1', true))
        assert.ok(canAttachFromDocuments(user(null), 'c1', true))
        assert.ok(canAttachFromDocuments(user(['Documents', 'Journal']), 'c1', true))
    })

    test('not without any of them', () => {
        assert.ok(!canAttachFromDocuments(user([]), 'c1', false), 'no download right')
        assert.ok(!canAttachFromDocuments(user([]), '', true), 'no citizen chosen yet')
        assert.ok(!canAttachFromDocuments(user([]), null, true))
        assert.ok(!canAttachFromDocuments(user(['Journal']), 'c1', true), 'module off for the company')
        assert.ok(!canAttachFromDocuments(user(['__none__']), 'c1', true))
        assert.ok(!canAttachFromDocuments(user([], ['Journal']), 'c1', true), 'role without the page')
        assert.ok(!canAttachFromDocuments(null, 'c1', true))
    })
})

describe('translations', () => {
    const load = (locale) => JSON.parse(readFileSync(new URL(`../../lang/${locale}.json`, import.meta.url), 'utf8'))
    const files = [
        'components/modules/user/citizen/documents/file-picker.vue',
        'components/modules/user/citizen/documents/attach-file-menu.vue',
        'components/modules/user/citizen/journal/form.vue',
        'components/modules/user/citizen/incidents/form.vue',
        'components/modules/user/daily-overview/quick-risk-assessment/form.vue',
    ]

    test('every attachFromDocuments key used exists in every language', () => {
        const used = new Set()
        for (const file of files) {
            const source = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')
            for (const [, key] of source.matchAll(/t\('attachFromDocuments\.(\w+)'/g)) used.add(key)
        }
        assert.ok(used.size >= 10, `found ${used.size} keys`)
        for (const locale of ['dk', 'en', 'no', 'sv']) {
            const strings = load(locale).attachFromDocuments
            for (const key of used) assert.ok(strings?.[key], `${locale}: attachFromDocuments.${key}`)
            assert.match(strings.selected, /\{count\}/, `${locale}: selected has {count}`)
            assert.match(strings.failed, /\{names\}/, `${locale}: failed has {names}`)
        }
    })
})
