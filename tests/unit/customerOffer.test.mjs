/**
 * Unit tests for composables/customerOffer.ts.
 *
 *   node --test tests/unit/customerOffer.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
    previewOfferPayload,
    canSubmitAcceptance,
    offerStartBounds,
    daysLeft,
    emailLooksValid,
    expiryBounds,
    expiryValid,
    offerSetupKey,
    offerStatusKey,
    offerStatusVariant,
    sendOfferPayload,
    sortOffers,
} from '../../composables/customerOffer.ts'

const today = new Date(2026, 11, 4) // 4 Dec 2026, local time

test('expiry defaults to 14 days and allows tomorrow to 90 days', () => {
    assert.deepEqual(expiryBounds(today), { min: '2026-12-05', max: '2027-03-04', default: '2026-12-18' })
    assert.equal(expiryValid('2026-12-18', today), true)
    assert.equal(expiryValid('2026-12-05', today), true)
    assert.equal(expiryValid('2027-03-04', today), true)
    assert.equal(expiryValid('2026-12-04', today), false)
    assert.equal(expiryValid('2027-03-05', today), false)
    assert.equal(expiryValid('18-12-2026', today), false)
    assert.equal(expiryValid(undefined, today), false)
})

test('send payload for an administrator needs the user', () => {
    const form = { recipientType: 'admin', recipientUserUuid: '', expiresOn: '2026-12-18', message: '  ' }
    assert.equal(sendOfferPayload(form, today), null)
    assert.deepEqual(sendOfferPayload({ ...form, recipientUserUuid: 'u1' }, today), {
        recipient_type: 'admin', recipient_user_uuid: 'u1', expires_on: '2026-12-18',
    })
})

test('send payload for a signatory needs a name and an email', () => {
    const form = { recipientType: 'signatory', signatoryName: ' Jens ', signatoryEmail: 'jens@', expiresOn: '2026-12-18', message: ' Hej ' }
    assert.equal(sendOfferPayload(form, today), null)
    assert.deepEqual(sendOfferPayload({ ...form, signatoryEmail: ' jens@firma.dk ' }, today), {
        recipient_type: 'signatory', signatory_name: 'Jens', signatory_email: 'jens@firma.dk',
        expires_on: '2026-12-18', message: 'Hej',
    })
    assert.equal(sendOfferPayload({ ...form, signatoryEmail: 'jens@firma.dk', expiresOn: '2027-06-01' }, today), null)
    assert.equal(sendOfferPayload({ ...form, recipientType: 'other' }, today), null)
})

test('email check is only a typo guard', () => {
    assert.equal(emailLooksValid('a@b.dk'), true)
    assert.equal(emailLooksValid('a@b'), false)
    assert.equal(emailLooksValid('a b@c.dk'), false)
    assert.equal(emailLooksValid(null), false)
})

test('status key and variant', () => {
    assert.equal(offerStatusKey('accepted'), 'offers.status.accepted')
    assert.equal(offerStatusKey('nope'), 'offers.status.sent')
    assert.equal(offerStatusVariant('accepted'), 'success')
    assert.equal(offerStatusVariant('expired'), 'warning')
    assert.equal(offerStatusVariant('declined'), 'danger')
    assert.equal(offerStatusVariant('sent'), 'info')
    assert.equal(offerStatusVariant(undefined), 'neutral')
})

test('days left rounds up and stops at 0', () => {
    const now = new Date('2026-12-04T12:00:00Z')
    assert.equal(daysLeft('2026-12-05T00:00:00Z', now), 1)
    assert.equal(daysLeft('2026-12-18T12:00:00Z', now), 14)
    assert.equal(daysLeft('2026-12-01T00:00:00Z', now), 0)
    assert.equal(daysLeft(null, now), null)
    assert.equal(daysLeft('garbage', now), null)
})

test('accept needs terms and a six digit code', () => {
    assert.equal(canSubmitAcceptance(true, '123456'), true)
    assert.equal(canSubmitAcceptance(true, ' 123456 '), true)
    assert.equal(canSubmitAcceptance(false, '123456'), false)
    assert.equal(canSubmitAcceptance(true, '12345'), false)
    assert.equal(canSubmitAcceptance(true, 123456), false)
})

test('open offers first, newest first', () => {
    const sorted = sortOffers([
        { uuid: 'a', status: 'accepted', sent_at: '2026-12-03' },
        { uuid: 'b', status: 'sent', sent_at: '2026-11-01' },
        { uuid: 'c', status: 'expired', sent_at: '2026-12-01' },
        { uuid: 'd', status: 'sent', sent_at: '2026-12-02' },
    ])
    assert.deepEqual(sorted.map(offer => offer.uuid), ['d', 'b', 'a', 'c'])
})

test('the seller is told how accepting is paid', () => {
    assert.equal(offerSetupKey({ creates_customer: false, pays_by_card: true }), 'superadmin.companyOrders.offer.setupCard')
    assert.equal(offerSetupKey({ creates_customer: true, pays_by_card: false }), 'superadmin.companyOrders.offer.setupCustomer')
    assert.equal(offerSetupKey({ creates_customer: false, pays_by_card: false }), null)
    assert.equal(offerSetupKey(null), null)
})

test('an accepted offer waiting for the card counts as open and has its own status', () => {
    assert.equal(offerStatusKey('awaiting_payment'), 'offers.status.awaiting_payment')
    assert.equal(offerStatusVariant('awaiting_payment'), 'warning')
    const sorted = sortOffers([
        { status: 'accepted', sent_at: '2026-12-03' },
        { status: 'awaiting_payment', sent_at: '2026-12-01' },
    ])
    assert.equal(sorted[0].status, 'awaiting_payment')
})

test('instalments go along only as a whole number from 2 to 12', () => {
    const form = { recipientType: 'admin', recipientUserUuid: 'u1', expiresOn: '2026-12-18' }
    assert.equal(sendOfferPayload({ ...form, installments: '4' }, today).installments, '4')
    assert.equal(sendOfferPayload({ ...form, installments: 12 }, today).installments, '12')
    for (const none of ['', null, 1, 13, '2.5']) {
        assert.equal('installments' in sendOfferPayload({ ...form, installments: none }, today), false)
    }
})

test('a later start goes along only from tomorrow to a year ahead; a bad date holds the form back', () => {
    const form = { recipientType: 'admin', recipientUserUuid: 'u1', expiresOn: '2026-12-18' }
    const { min, max } = offerStartBounds(today)
    assert.equal(sendOfferPayload({ ...form, startsOn: min }, today).starts_on, min)
    assert.equal(sendOfferPayload({ ...form, startsOn: max }, today).starts_on, max)
    assert.equal('starts_on' in sendOfferPayload({ ...form, startsOn: '' }, today), false)
    assert.equal(sendOfferPayload({ ...form, startsOn: isoDay(today) }, today), null)
    assert.equal(sendOfferPayload({ ...form, startsOn: '2099-01-01' }, today), null)
    assert.equal(offerStatusKey('scheduled'), 'offers.status.scheduled')
    assert.equal(offerStatusVariant('scheduled'), 'success')
})

function isoDay(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

test('the preview takes the send form as it stands, the recipient only once it is complete', () => {
    const today = new Date('2026-12-14T12:00:00')
    const form = { recipientType: 'admin', recipientUserUuid: '', expiresOn: '2026-12-28', message: ' Hej ', installments: '3', startsOn: '' }
    assert.deepEqual(previewOfferPayload(form, today), { expires_on: '2026-12-28', message: 'Hej', installments: '3' })
    assert.deepEqual(previewOfferPayload({ ...form, recipientUserUuid: 'u1' }, today),
        { recipient_type: 'admin', expires_on: '2026-12-28', message: 'Hej', installments: '3', recipient_user_uuid: 'u1' })
    assert.deepEqual(previewOfferPayload({ ...form, recipientType: 'signatory', signatoryName: 'Karen', signatoryEmail: 'not-mail' }, today),
        { expires_on: '2026-12-28', message: 'Hej', installments: '3' })
})

test('the preview waits for a valid expiry and start date, as sending does', () => {
    const today = new Date('2026-12-14T12:00:00')
    const form = { recipientType: 'admin', recipientUserUuid: 'u1', expiresOn: '2026-12-14', message: '' }
    assert.equal(previewOfferPayload(form, today), null)
    assert.equal(previewOfferPayload({ ...form, expiresOn: '2026-12-28', startsOn: '2026-12-14' }, today), null)
    assert.equal(previewOfferPayload({ ...form, expiresOn: '2026-12-28', startsOn: '2027-01-01' }, today).starts_on, '2027-01-01')
})
