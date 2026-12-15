// A reload comes back to the open conversation with Cody AI.
//   node --test tests/unit/codyResume.test.mjs
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { RESUME_TTL_MS, forgetConversations, rememberConversation, rememberedConversation } from '../../composables/codyResume.ts'

const NOW = Date.UTC(2026, 11, 15, 9)

function memoryStorage() {
    const map = new Map()
    return {
        get length() { return map.size },
        key: (i) => [...map.keys()][i] ?? null,
        getItem: (k) => map.get(k) ?? null,
        setItem: (k, v) => { map.set(k, String(v)) },
        removeItem: (k) => { map.delete(k) },
    }
}

describe('codyResume', () => {
    it('gives the conversation back to the same user only', () => {
        const storage = memoryStorage()
        rememberConversation(storage, 'u-1', 'c-1', NOW)
        assert.equal(rememberedConversation(storage, 'u-1', NOW + 1000), 'c-1')
        assert.equal(rememberedConversation(storage, 'u-2', NOW + 1000), null)
        assert.equal(rememberedConversation(storage, null, NOW), null)
    })
    it('forgets it after a shift', () => {
        const storage = memoryStorage()
        rememberConversation(storage, 'u-1', 'c-1', NOW)
        assert.equal(rememberedConversation(storage, 'u-1', NOW + RESUME_TTL_MS + 1), null)
        assert.equal(storage.length, 0)
    })
    it('forgets it on a new chat and on log out, and leaves the rest alone', () => {
        const storage = memoryStorage()
        storage.setItem('other', 'x')
        rememberConversation(storage, 'u-1', 'c-1', NOW)
        rememberConversation(storage, 'u-1', null, NOW)
        assert.equal(rememberedConversation(storage, 'u-1', NOW), null)
        rememberConversation(storage, 'u-1', 'c-1', NOW)
        rememberConversation(storage, 'u-2', 'c-2', NOW)
        forgetConversations(storage)
        assert.equal(storage.length, 1)
        assert.equal(storage.getItem('other'), 'x')
    })
    it('survives rubbish and blocked storage', () => {
        const storage = memoryStorage()
        storage.setItem('cody-open-conversation:u-1', '{oops')
        assert.equal(rememberedConversation(storage, 'u-1', NOW), null)
        const blocked = { get length() { throw new Error('blocked') }, getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
        assert.doesNotThrow(() => { rememberConversation(blocked, 'u-1', 'c-1', NOW); forgetConversations(blocked) })
        assert.equal(rememberedConversation(blocked, 'u-1', NOW), null)
    })
    it('keeps nothing but the uuid and the time', () => {
        const storage = memoryStorage()
        rememberConversation(storage, 'u-1', 'c-1', NOW)
        assert.deepEqual(JSON.parse(storage.getItem(storage.key(0))), { uuid: 'c-1', savedAt: NOW })
    })
})
