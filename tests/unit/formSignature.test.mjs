/**
 * Unit tests for utils/formSignature.ts (Roadmap #408): the signature sent
 * with a filled-in form.
 *
 *   node --test tests/unit/formSignature.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
    emptySignature,
    signatureFromUser,
    signatureIsComplete,
    appendSignature,
    signatureForJson,
    signatureMissing,
} from '../../utils/formSignature.ts'

const PNG = 'data:image/png;base64,iVBORw0KGgo='

describe('signatureFromUser', () => {
    test('fills in the staff member\'s name, phone and email', () => {
        assert.deepEqual(
            signatureFromUser({ firstname: 'Hanne', lastname: 'Hansen', phone: '12345678', email: 'h@example.com' }),
            { name: 'Hanne Hansen', phone: '12345678', email: 'h@example.com', image: '' },
        )
    })

    test('copes with a missing user or missing parts', () => {
        assert.deepEqual(signatureFromUser(null), emptySignature())
        assert.equal(signatureFromUser({ firstname: 'Hanne', lastname: null }).name, 'Hanne')
    })
})

describe('signatureIsComplete', () => {
    test('needs a name and a drawing', () => {
        assert.equal(signatureIsComplete({ ...emptySignature(), name: 'A', image: PNG }), true)
        assert.equal(signatureIsComplete({ ...emptySignature(), name: ' ', image: PNG }), false)
        assert.equal(signatureIsComplete({ ...emptySignature(), name: 'A', image: '' }), false)
        assert.equal(signatureIsComplete({ ...emptySignature(), name: 'A', image: 'data:image/png;base64,' }), false)
        assert.equal(signatureIsComplete(null), false)
    })
})

describe('appendSignature', () => {
    test('adds the four parts when the form asks for a signature', () => {
        const params = appendSignature(new FormData(), true, { name: ' A ', phone: '1', email: 'a@b.dk', image: PNG })
        assert.equal(params.get('signature[name]'), 'A')
        assert.equal(params.get('signature[phone]'), '1')
        assert.equal(params.get('signature[email]'), 'a@b.dk')
        assert.equal(params.get('signature[image]'), PNG)
    })

    test('adds nothing for a form without signing, or an untouched block', () => {
        assert.equal([...appendSignature(new FormData(), false, { name: 'A', phone: '', email: '', image: PNG }).keys()].length, 0)
        assert.equal([...appendSignature(new FormData(), true, emptySignature()).keys()].length, 0)
    })
})

describe('signatureForJson', () => {
    test('is left out unless the form asks and something was entered', () => {
        assert.equal(signatureForJson(false, { name: 'A', phone: '', email: '', image: PNG }), undefined)
        assert.equal(signatureForJson(true, emptySignature()), undefined)
        assert.deepEqual(signatureForJson(true, { name: 'A ', phone: '', email: '', image: PNG }), { name: 'A', phone: '', email: '', image: PNG })
    })
})

describe('signatureMissing', () => {
    test('never for a form without signing or a draft', () => {
        assert.equal(signatureMissing(false, emptySignature()), false)
        assert.equal(signatureMissing(true, emptySignature(), { isDraft: true }), false)
    })

    test('when the form asks and nothing was signed', () => {
        assert.equal(signatureMissing(true, emptySignature()), true)
        assert.equal(signatureMissing(true, { ...emptySignature(), name: 'A' }), true)
        assert.equal(signatureMissing(true, { ...emptySignature(), name: 'A', image: PNG }), false)
    })

    test('an edit keeps the signature the report already has', () => {
        assert.equal(signatureMissing(true, emptySignature(), { alreadySigned: true }), false)
        // Starting to sign again has to be finished.
        assert.equal(signatureMissing(true, { ...emptySignature(), name: 'B' }, { alreadySigned: true }), true)
    })
})
