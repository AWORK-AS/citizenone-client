/**
 * composables/codyAllowance.ts - the way out of a used-up Cody AI day. What
 * would quietly go wrong: selling capacity against a limit it does not lift,
 * an offer in the desktop app, and an administrator told to ask themselves.
 *
 *   node --test tests/unit/codyAllowance.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { noticeAction, ownLimit, readAllowance } from '../../composables/codyAllowance.ts'

const admin = { canManage: true, inDesktopApp: false }
const staff = { canManage: false, inDesktopApp: false }
const desktop = { canManage: true, inDesktopApp: true }

test('a calculated limit: an administrator can buy, staff are told who to ask', () => {
    const error = { limit: 'user_daily', user_limit_configured: false }
    assert.deepEqual(ownLimit(error, admin), { messageKey: 'assistants.ownDayUsed', action: 'buy' })
    assert.deepEqual(ownLimit(error, staff), { messageKey: 'assistants.ownDayUsed', action: 'ask' })
    assert.deepEqual(ownLimit(error, desktop), { messageKey: null, action: null })
})

test('a limit the company chose is never sold against', () => {
    const error = { limit: 'user_daily', user_limit_configured: true }
    assert.deepEqual(ownLimit(error, admin), { messageKey: 'assistants.ownLimitChosen', action: 'settings' })
    assert.deepEqual(ownLimit(error, desktop), { messageKey: 'assistants.ownLimitChosen', action: 'settings' })
    assert.deepEqual(ownLimit(error, staff), { messageKey: null, action: null })
})

test('an older backend that does not say gets no button', () => {
    assert.deepEqual(ownLimit({ limit: 'user_daily' }, admin), { messageKey: null, action: null })
})

test('the notice is read defensively', () => {
    for (const raw of [null, undefined, 'x', {}, { remaining: null }]) assert.equal(readAllowance(raw), null)
    assert.equal(readAllowance({ scope: 'user', limit: 80, remaining: 0, can_manage: true }).remaining, 0)
})

test('the notice links to what helps, and staff see only the count', () => {
    const notice = (over) => readAllowance({ scope: 'user', limit: 80, remaining: 5, can_manage: true, own_limit_configured: false, ...over })
    assert.equal(noticeAction(notice(), false), 'buy')
    assert.equal(noticeAction(notice(), true), null)
    assert.equal(noticeAction(notice({ own_limit_configured: true }), false), 'settings')
    assert.equal(noticeAction(notice({ can_manage: false }), false), null)
})

test('the texts exist in every language', () => {
    for (const lang of ['dk', 'en', 'sv', 'no']) {
        const messages = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../lang/${lang}.json`), 'utf8'))
        for (const key of ['limitAdjust', 'ownDayUsed', 'ownLimitChosen']) assert.ok(messages.assistants[key], `${lang} ${key}`)
        assert.equal(messages.assistants.allowanceLeft.split(' | ').length, 3, `${lang}: none, one, many`)
        assert.ok(messages.superadmin.funnel.codyCapacity.columns.daysFull, lang)
    }
})
