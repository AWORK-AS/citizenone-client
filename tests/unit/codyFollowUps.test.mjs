import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { citizenOfAnswer, followUpsFor, mayReplaceDraft } from '../../composables/codyFollowUps.ts'
import { starterMode } from '../../composables/codyStarters.ts'

const all = { hasModule: () => true, tasksEnabled: true }
const ingrid = { uuid: 'i', label: 'Ingrid' }
const karl = { uuid: 'k', label: 'Karl' }
const keys = (message, access = all) => followUpsFor({ type: 'bot', ...message }, access).map((f) => f.key)

describe('citizenOfAnswer', () => {
    it('takes the one the user tagged', () => {
        assert.deepEqual(citizenOfAnswer([ingrid], [{ uuid: 'k', name: 'Karl' }]), ingrid)
    })
    it('falls back to the one record the search read', () => {
        assert.deepEqual(citizenOfAnswer([], [{ uuid: 'k', name: 'Karl' }]), karl)
    })
    it('never picks between several, and never an employee', () => {
        assert.equal(citizenOfAnswer([ingrid, karl], []), null)
        assert.equal(citizenOfAnswer([], [{ uuid: 'i', name: 'Ingrid' }, { uuid: 'k', name: 'Karl' }]), null)
        assert.equal(citizenOfAnswer([], [{ uuid: 'e', name: 'Anne', type: 'employee' }]), null)
        assert.equal(citizenOfAnswer([], undefined), null)
        assert.equal(citizenOfAnswer([], [{ uuid: 'x' }]), null)
    })
})

describe('followUpsFor', () => {
    it('offers a note, a task and a message about one citizen', () => {
        assert.deepEqual(keys({ about: ingrid }), ['citizenNote', 'newTask', 'message'])
    })
    it('offers no note when the answer went through many citizens', () => {
        assert.deepEqual(keys({ receipts: [{ tool: 'since_last_shift', ok: true }] }), ['newTask', 'message'])
        assert.deepEqual(keys({ receipts: [{ tool: 'since_last_shift', ok: false }] }), [])
    })
    it('offers nothing under other answers, a failure, a card or a question', () => {
        assert.deepEqual(keys({}), [])
        assert.deepEqual(keys({ receipts: [{ tool: 'my_shifts', ok: true }] }), [])
        assert.deepEqual(keys({ about: ingrid, failed: true }), [])
        assert.deepEqual(keys({ about: ingrid, cards: [{ type: 'task_proposal' }] }), [])
        assert.deepEqual(keys({ about: ingrid, type: 'user' }), [])
        assert.deepEqual(followUpsFor(undefined, all), [])
    })
    it('leaves out what the company does not have', () => {
        assert.deepEqual(keys({ about: ingrid }, { hasModule: () => true, tasksEnabled: false }), ['citizenNote', 'message'])
        assert.deepEqual(keys({ about: ingrid }, { hasModule: (m) => m !== 'Journals', tasksEnabled: true }), ['newTask', 'message'])
        assert.deepEqual(keys({ about: ingrid }, { hasModule: () => false, tasksEnabled: true }), [])
    })
    it('only starts a sentence, never sends one, in every language', () => {
        for (const l of ['dk', 'en', 'sv', 'no']) {
            const a = JSON.parse(readFileSync(new URL(`../../lang/${l}.json`, import.meta.url))).assistants
            assert.ok(a.quick.nextStep && a.tools.since_last_shift && a.tools.draft_chat_message, l)
            for (const key of keys({ about: ingrid })) {
                assert.equal(starterMode(a.quickPrompts[key].replace(/\{'([^']*)'\}/g, '$1')), 'fill', `${l}: ${key}`)
            }
        }
    })
})

describe('mayReplaceDraft', () => {
    it('keeps what the user is writing', () => {
        assert.equal(mayReplaceDraft('', ['A ']), true)
        assert.equal(mayReplaceDraft('A ', ['A ', 'B ']), true)
        assert.equal(mayReplaceDraft('A om medicin', ['A ']), false)
    })
})
