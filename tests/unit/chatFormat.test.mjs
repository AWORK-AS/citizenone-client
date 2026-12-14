// Chat list and conversation text: initials for a missing photo and clickable web addresses.
//   node --test tests/unit/chatFormat.test.mjs
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { chatMessageHtml, initialsOf } from '../../composables/chatFormat.ts'

describe('initialsOf', () => {
    it('takes the first and last name', () => {
        assert.equal(initialsOf('Mette Holm'), 'MH')
        assert.equal(initialsOf('Anne Marie Lund'), 'AL')
    })
    it('uses two letters of a one-word name and skips numbers', () => {
        assert.equal(initialsOf('Dagholdet'), 'DA')
        assert.equal(initialsOf('Sommerferie 2026'), 'SO')
        assert.equal(initialsOf('Ærø'), 'ÆR')
    })
    it('falls back to a question mark', () => {
        assert.equal(initialsOf(''), '?')
        assert.equal(initialsOf(null), '?')
        assert.equal(initialsOf('2026'), '?')
    })
})

describe('chatMessageHtml', () => {
    it('keeps line breaks', () => {
        assert.equal(chatMessageHtml('a\nb'), 'a<br>b')
    })
    it('makes a web address clickable without the full stop after it', () => {
        assert.equal(chatMessageHtml('Se https://x.dk/a?b=1&c=2.'),
            'Se <a href="https://x.dk/a?b=1&amp;c=2" class="chat-link">https://x.dk/a?b=1&amp;c=2</a>.')
    })
    it('leaves an existing link alone', () => {
        const html = '<a href="https://x.dk">https://x.dk</a>'
        assert.equal(chatMessageHtml(html), html)
    })
    it('does not turn other schemes into links', () => {
        assert.equal(chatMessageHtml('javascript:alert(1)'), 'javascript:alert(1)')
    })
    it('handles an empty message', () => {
        assert.equal(chatMessageHtml(null), '')
    })
})
