/**
 * Unit tests for composables/codyFiles.ts - files attached in Cody AI.
 *
 * The server keeps each attached file in the company's storage and says which
 * ones Cody could read. The cases that would quietly go wrong: a chip linked to
 * the wrong stored file (two files with the same name), an unreadable file
 * shown as read, and a selection the server will refuse anyway.
 *
 *   node --test tests/unit/codyFiles.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
    fileSelectionProblem, isStorageFull,
    filesFromHistory,
    markKeptFiles,
    MAX_FILES,
    MAX_FILE_SIZE,
} from '../../composables/codyFiles.ts'

describe('fileSelectionProblem', () => {
    test('five files within 20 MB each are fine', () => {
        assert.equal(fileSelectionProblem(2, [{ size: 1 }, { size: 2 }, { size: MAX_FILE_SIZE }]), null)
    })

    test('a sixth file is too many, counting those already attached', () => {
        assert.equal(MAX_FILES, 5)
        assert.equal(fileSelectionProblem(4, [{ size: 1 }, { size: 1 }]), 'too_many')
    })

    test('one file over 20 MB is too large, even if the total is small', () => {
        assert.equal(fileSelectionProblem(0, [{ size: MAX_FILE_SIZE + 1 }]), 'too_large')
    })

    test('many small files are no longer refused for their total size', () => {
        assert.equal(fileSelectionProblem(0, Array(5).fill({ size: MAX_FILE_SIZE })), null)
    })
})

describe('filesFromHistory', () => {
    test('maps the stored attachments of a prompt', () => {
        assert.deepEqual(filesFromHistory([
            { uuid: 'u1', file_name: 'forslag.pdf', size: 300, readable: true },
            { uuid: 'u2', file_name: 'scan.pdf', size: 200, readable: false },
        ]), [
            { name: 'forslag.pdf', size: 300, uuid: 'u1', readable: true },
            { name: 'scan.pdf', size: 200, uuid: 'u2', readable: false },
        ])
    })

    test('an answer, or a server without the field, has no files', () => {
        assert.deepEqual(filesFromHistory(undefined), [])
        assert.deepEqual(filesFromHistory([]), [])
    })

    test('a malformed entry is skipped rather than shown nameless', () => {
        assert.deepEqual(filesFromHistory([null, { uuid: 'x' }]), [])
    })
})

describe('markKeptFiles', () => {
    test('links each chip to its kept file and marks what Cody could not read', () => {
        const files = [{ name: 'forslag.pdf', size: 1 }, { name: 'scan.pdf', size: 1 }]

        markKeptFiles(files, [
            { uuid: 'u2', file_name: 'scan.pdf', readable: false },
            { uuid: 'u1', file_name: 'forslag.pdf', readable: true },
        ])

        assert.deepEqual(files, [
            { name: 'forslag.pdf', size: 1, uuid: 'u1', readable: true },
            { name: 'scan.pdf', size: 1, uuid: 'u2', readable: false },
        ])
    })

    test('two files with the same name each get their own stored file', () => {
        const files = [{ name: 'notat.pdf', size: 1 }, { name: 'notat.pdf', size: 2 }]

        markKeptFiles(files, [
            { uuid: 'a', file_name: 'notat.pdf', readable: true },
            { uuid: 'b', file_name: 'notat.pdf', readable: true },
        ])

        assert.deepEqual(files.map(f => f.uuid), ['a', 'b'])
    })

    test('a file the server did not keep stays without a download', () => {
        const files = [{ name: 'forslag.pdf', size: 1 }]

        markKeptFiles(files, [])
        markKeptFiles(files, undefined)

        assert.equal(files[0].uuid, undefined)
    })

    test('no question to mark is not an error', () => {
        assert.doesNotThrow(() => markKeptFiles(undefined, [{ uuid: 'u', file_name: 'x' }]))
    })
})

describe('isStorageFull', () => {
    test('knows the refusal from the server and nothing else', () => {
        assert.equal(isStorageFull({ code: 'storage_quota_exceeded', upgrade_url: '/storage/upgrade' }), true)
        for (const other of [null, undefined, new Error('x'), { status: 400 }, { code: 'other' }]) assert.equal(isStorageFull(other), false)
    })
})
