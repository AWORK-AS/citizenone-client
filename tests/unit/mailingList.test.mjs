/**
 * Unit tests for utils/mailingList.ts - the "Mailingliste" app's copy and CSV.
 *
 *   node --test tests/unit/mailingList.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { leftOutTotal, mailingListCsv, outlookAddresses } from '../../utils/mailingList.ts'

const people = [
    { name: 'Anne Ørsted', email: 'anne@example.dk' },
    { name: 'Bo "Bobby" Lund', email: 'bo@example.dk' },
]

describe('outlookAddresses', () => {
    test('joins addresses with semicolons, as Outlook expects', () => {
        assert.equal(outlookAddresses(people), 'anne@example.dk; bo@example.dk')
    })

    test('an empty list gives an empty string', () => {
        assert.equal(outlookAddresses([]), '')
    })
})

describe('mailingListCsv', () => {
    const csv = mailingListCsv(people, { name: 'Navn', email: 'E-mail' })

    test('starts with a byte-order mark so Excel reads æ, ø and å', () => {
        assert.equal(csv.charCodeAt(0), 0xfeff)
    })

    test('has a header and one quoted, semicolon-separated row per person', () => {
        const lines = csv.slice(1).trimEnd().split('\r\n')
        assert.deepEqual(lines, [
            '"Navn";"E-mail"',
            '"Anne Ørsted";"anne@example.dk"',
            '"Bo ""Bobby"" Lund";"bo@example.dk"',
        ])
    })

    test('a value Excel would run as a formula is made plain text', () => {
        const out = mailingListCsv([{ name: '=HYPERLINK("x")', email: 'a@b.dk' }], { name: 'N', email: 'E' })
        assert.match(out, /"'=HYPERLINK\(""x""\)";"a@b\.dk"/)
    })
})

describe('leftOutTotal', () => {
    test('adds up every reason', () => {
        assert.equal(leftOutTotal({ terminated: 2, do_not_contact: 1, no_email: 3, duplicate: 1 }), 7)
    })

    test('missing counts are zero', () => {
        assert.equal(leftOutTotal(null), 0)
        assert.equal(leftOutTotal({ terminated: 1 }), 1)
    })
})
