/**
 * The seller sees how often an offer was opened, and a signatory stuck at the code.
 *
 *   node --test tests/unit/offerTracking.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

test('the offer panel shows openings, a stuck signatory and the reminder', () => {
    const panel = read('components/modules/superadmin/orders/offer-panel.vue')
    assert.ok(panel.includes('offer.view_count > 1'))
    assert.ok(panel.includes('formatDate(offer.last_viewed_at)'))
    assert.match(panel, /v-else-if="offer\.link_opened_at"/)
    assert.ok(panel.includes("'superadmin.companyOrders.offer.unviewedReminded'"))
})

test('the company offers list shows openings and a stuck signatory', () => {
    const list = read('pages/superadmin/companies/[company_uuid]/offers.vue')
    assert.ok(list.includes("'superadmin.companyOffers.viewedCount'"))
    assert.match(list, /v-else-if="order\.offer\.link_opened_at"/)
})

test('every language has the texts', () => {
    for (const lang of ['dk', 'en', 'sv', 'no']) {
        const { superadmin } = JSON.parse(read(`lang/${lang}.json`))
        for (const key of ['viewedOnce', 'viewedMany', 'linkOpened', 'unviewedReminded']) {
            assert.ok(superadmin.companyOrders.offer[key], `${lang} ${key}`)
        }
        assert.match(superadmin.companyOffers.viewedCount, /\{count\}.*\{date\}/, lang)
        assert.ok(superadmin.companyOffers.stuckAtCode, lang)
    }
})
