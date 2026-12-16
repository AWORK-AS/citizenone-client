/**
 * What Google may see of the app: the login and sign-up pages, and no page title
 * with someone's name in it.
 *
 *   node --test tests/unit/googleTagPages.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const { isGoogleTagPage } = await import('../../utils/googleTagPages.ts')
const root = new URL('../../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')

describe('Google Tag Manager', () => {
    test('runs where people log in and sign up', () => {
        for (const path of ['/', '/register', '/register/', '/signup', '/signup/complete', '/discover']) {
            assert.equal(isGoogleTagPage(path), true, path)
        }
    })

    test('stays off everywhere else', () => {
        for (const path of ['/citizens', '/citizens/abc/journals', '/inquiries/abc', '/overview', '/reset-password', '/setup-password', '/accept-company-invite', '/embed/duty-schedules/abc', '/registered', '/forms/fill/abc']) {
            assert.equal(isGoogleTagPage(path), false, path)
        }
    })

    test('is behind that list in the page head, with no second way in', () => {
        const config = read('nuxt.config.ts')

        assert.match(config, /if\(new RegExp\('\$\{GOOGLE_TAG_PAGES\}'\)\.test\(location\.pathname\)\)/)
        assert.doesNotMatch(config, /ns\.html/)
    })
})

describe('page titles', () => {
    // Titles reach browser history, shared screens and any tag that reads the page.
    // Only app data is refused: labels, counts and a company's own page names are fine.
    test('hold no record data', () => {
        const pages = readdirSync(new URL('pages', root), { recursive: true }).filter((file) => file.endsWith('.vue'))
        const offenders = []

        for (const file of pages) {
            for (const [, title] of read(`pages/${file}`).matchAll(/<Title>([\s\S]*?)<\/Title>/g)) {
                if (/state\.(?!unreadEmails)|\bheadline\b|feed\?|(citizen|patient|child|employee)Name/i.test(title)) offenders.push(file)
            }
        }

        assert.deepEqual(offenders, [])
    })
})
