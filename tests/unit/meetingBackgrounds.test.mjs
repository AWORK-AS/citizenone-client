/**
 * Meeting backgrounds: the choice and the own picture are remembered in this
 * browser only, a broken or missing value never leaves the camera with a
 * background nobody chose, and full or blocked storage never throws.
 *
 *   node --test tests/unit/meetingBackgrounds.test.mjs
 */
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
    BUILT_IN_BACKGROUNDS, backgroundImage, backgroundThumb, loadBackgroundChoice, prepareCustomBackground,
    removeCustomBackground, saveBackgroundChoice, saveCustomBackground,
} from '../../utils/meetingBackgrounds.ts'

const CHOICE_KEY = 'citizenone.meeting.background'
const CUSTOM_KEY = 'citizenone.meeting.background.custom'

/** A localStorage stand-in; `failing` makes every call throw like Safari private mode or a full quota. */
function storage({ failing = false } = {}) {
    const items = new Map()
    const guard = () => { if (failing) throw new DOMException('quota', 'QuotaExceededError') }
    return {
        items,
        getItem: (key) => { guard(); return items.has(key) ? items.get(key) : null },
        setItem: (key, value) => { guard(); items.set(key, String(value)) },
        removeItem: (key) => { guard(); items.delete(key) },
    }
}

beforeEach(() => {
    globalThis.localStorage = storage()
})

test('nothing stored means no background', () => {
    assert.deepEqual(loadBackgroundChoice(), { choice: 'none', custom: '' })
})

test('a stored built-in choice is restored', () => {
    for (const choice of ['blur', ...BUILT_IN_BACKGROUNDS]) {
        localStorage.setItem(CHOICE_KEY, choice)
        assert.equal(loadBackgroundChoice().choice, choice)
    }
})

test('an unknown stored value falls back to no background', () => {
    localStorage.setItem(CHOICE_KEY, 'beach')
    assert.equal(loadBackgroundChoice().choice, 'none')
    localStorage.setItem(CHOICE_KEY, '')
    assert.equal(loadBackgroundChoice().choice, 'none')
})

test('own picture is restored together with the choice', () => {
    localStorage.setItem(CUSTOM_KEY, 'data:image/jpeg;base64,AAAA')
    localStorage.setItem(CHOICE_KEY, 'custom')
    assert.deepEqual(loadBackgroundChoice(), { choice: 'custom', custom: 'data:image/jpeg;base64,AAAA' })
})

test('choice "custom" without a stored picture falls back to no background', () => {
    localStorage.setItem(CHOICE_KEY, 'custom')
    assert.deepEqual(loadBackgroundChoice(), { choice: 'none', custom: '' })
})

test('a stored picture is offered even when another background is chosen', () => {
    localStorage.setItem(CUSTOM_KEY, 'data:image/jpeg;base64,BBBB')
    localStorage.setItem(CHOICE_KEY, 'blur')
    assert.deepEqual(loadBackgroundChoice(), { choice: 'blur', custom: 'data:image/jpeg;base64,BBBB' })
})

test('saving and removing write the expected keys', () => {
    saveBackgroundChoice('teal')
    assert.equal(localStorage.items.get(CHOICE_KEY), 'teal')

    assert.equal(saveCustomBackground('data:image/jpeg;base64,CCCC'), true)
    assert.equal(localStorage.items.get(CUSTOM_KEY), 'data:image/jpeg;base64,CCCC')

    removeCustomBackground()
    assert.equal(localStorage.items.has(CUSTOM_KEY), false)
})

test('blocked or full storage never throws', () => {
    globalThis.localStorage = storage({ failing: true })
    assert.deepEqual(loadBackgroundChoice(), { choice: 'none', custom: '' })
    assert.doesNotThrow(() => saveBackgroundChoice('blur'))
    assert.doesNotThrow(() => removeCustomBackground())
    assert.equal(saveCustomBackground('data:image/jpeg;base64,DDDD'), false)
})

test('no localStorage at all (server render) means no background', () => {
    delete globalThis.localStorage
    assert.deepEqual(loadBackgroundChoice(), { choice: 'none', custom: '' })
})

test('picture paths point at the shipped files', () => {
    assert.equal(backgroundImage('citizenone'), '/img/meeting-backgrounds/citizenone.jpg')
    assert.equal(backgroundThumb('warm'), '/img/meeting-backgrounds/warm-thumb.jpg')
})

test('own picture path is the stored data URL, never a server path', () => {
    assert.equal(backgroundImage('custom', 'data:image/jpeg;base64,EEEE'), 'data:image/jpeg;base64,EEEE')
})

test('a file that is not a picture is refused before it is read', async () => {
    const pdf = new File(['%PDF-1.4'], 'contract.pdf', { type: 'application/pdf' })
    await assert.rejects(prepareCustomBackground(pdf), /not_an_image/)
    const unknown = new File(['x'], 'noext', { type: '' })
    await assert.rejects(prepareCustomBackground(unknown), /not_an_image/)
})
