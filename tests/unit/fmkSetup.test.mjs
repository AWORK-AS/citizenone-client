/**
 * FMK's setup guide: which steps are locked, when the customer is done, and the
 * line superadmin reads.
 *
 *   node --test tests/unit/fmkSetup.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { FMK_STEPS, fmkCustomerDone, fmkGuideAfterPurchase, fmkHelpUrl, fmkMailedText, fmkProgressText, fmkStepLocked } from '../../composables/fmkSetup.ts'

const root = path.resolve(import.meta.dirname, '../..')
const at = '2026-12-17T16:00:00+01:00'
const base = {
    status: 'ordered', needs_seb_form: true, form_open: false,
    administrator_ready_at: null, form_ready_at: null, form_sent_at: null, seb_created_at: null,
}

test('the form cannot be marked as sent before we open for it', () => {
    assert.equal(fmkStepLocked(base, 'administrator_ready'), false)
    assert.equal(fmkStepLocked(base, 'form_ready'), false)
    assert.equal(fmkStepLocked(base, 'form_sent'), true)
    assert.equal(fmkStepLocked({ ...base, form_open: true }, 'form_sent'), false)
})

test('created in SEB comes after sent, and a done step can always be undone', () => {
    assert.equal(fmkStepLocked({ ...base, form_open: true }, 'seb_created'), true)
    assert.equal(fmkStepLocked({ ...base, form_sent_at: at }, 'seb_created'), false)
    assert.equal(fmkStepLocked({ ...base, form_sent_at: at }, 'form_sent'), false)
})

test('done when no form is needed or SEB has created the customer', () => {
    assert.equal(fmkCustomerDone({ ...base, needs_seb_form: null }), false)
    assert.equal(fmkCustomerDone({ ...base, needs_seb_form: false }), true)
    assert.equal(fmkCustomerDone(base), false)
    assert.equal(fmkCustomerDone({ ...base, seb_created_at: at }), true)
})

test('superadmin sees how far the customer has come', () => {
    assert.match(fmkProgressText({ ...base, needs_seb_form: null }), /ikke svaret/)
    assert.match(fmkProgressText({ ...base, needs_seb_form: false }), /ikke nødvendig/)
    assert.match(fmkProgressText({ ...base, form_sent_at: at }), /sendt/)
    assert.match(fmkProgressText({ ...base, form_sent_at: at, seb_created_at: at }), /oprettet/)
})

test('every language has the guide, and the help article in its own language', () => {
    const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]).sort()
    const langs = Object.fromEntries(['dk', 'en', 'sv', 'no'].map((l) => [l, JSON.parse(fs.readFileSync(path.join(root, `lang/${l}.json`), 'utf8'))]))
    for (const l of ['en', 'sv', 'no']) {
        assert.deepEqual(keys(langs[l].settings.fmkSetup), keys(langs.dk.settings.fmkSetup), l)
        assert.deepEqual(keys(langs[l].apps.fmkOrder), keys(langs.dk.apps.fmkOrder), l)
        assert.notEqual(fmkHelpUrl(l), fmkHelpUrl('dk'))
    }
    for (const step of FMK_STEPS) assert.ok(langs.dk.settings.fmkSetup.steps[step].title)
    // A bare @ is a link in vue-i18n and breaks the text.
    assert.ok(!/[^']@[^']/.test(JSON.stringify(langs.dk.settings.fmkSetup)))
})

test('the seller sees which mail went out, when and to whom', () => {
    assert.equal(fmkMailedText(null), null)
    assert.equal(fmkMailedText({ customer_mailed_at: null }), null)

    const sent = fmkMailedText({ customer_mailed_at: '2026-12-18T09:02:00+00:00', customer_mailed_kind: 'guide', customer_mailed_to: ['a@example.com', 'b@example.com'] })
    assert.equal(sent.warning, false)
    assert.match(sent.text, /^Mail med guiden sendt 18\. december 2026 kl\. 10[.:]02 til a@example\.com, b@example\.com$/)

    const nobody = fmkMailedText({ customer_mailed_at: '2026-12-18T09:02:00+00:00', customer_mailed_kind: 'pay', customer_mailed_to: [] })
    assert.equal(nobody.warning, true)
})

test('after buying FMK only an administrator is sent to the guide', () => {
    assert.equal(fmkGuideAfterPurchase('fmk-setup', [{ name: 'Admin' }]), true)
    assert.equal(fmkGuideAfterPurchase('fmk-setup', [{ name: 'Leder' }]), false)
    assert.equal(fmkGuideAfterPurchase('fmk-setup', null), false)
    assert.equal(fmkGuideAfterPurchase(undefined, [{ name: 'Admin' }]), false)
    assert.equal(fmkGuideAfterPurchase(['fmk-setup'], [{ name: 'Admin' }]), false)
})
