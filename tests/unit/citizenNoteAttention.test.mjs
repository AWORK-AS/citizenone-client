/**
 * Unit tests for utils/citizenNoteAttention.ts -- Roadmap #403: the citizen's
 * note marked "Opmærksomhed" is shown clearly on the profile and in the list.
 *
 *   node --test tests/unit/citizenNoteAttention.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { notePlainText, noteHasText, showAttentionNote, attentionTooltip } = await import('../../utils/citizenNoteAttention.ts')
const { buildCitizenUpdateFormData } = await import('../../utils/citizenUpdateFormData.ts')

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')

describe('the note as text', () => {
    test('tags out, entities decoded, spaces collapsed', () => {
        assert.equal(notePlainText('<p>Allergisk over for <strong>nødder</strong></p><p>Ring&nbsp;først &amp; vent</p>'),
            'Allergisk over for nødder Ring først & vent')
        assert.equal(notePlainText('<ul><li>Et</li><li>To</li></ul>'), 'Et To')
        assert.equal(notePlainText(null), '')
    })

    test('an emptied editor is no note', () => {
        for (const empty of [null, undefined, '', '<p></p>', '<p>&nbsp;</p>', '<p>  </p>', '<p><br></p>']) {
            assert.equal(noteHasText(empty), false, JSON.stringify(empty))
        }
        assert.equal(noteHasText('<p>x</p>'), true)
    })
})

describe('showAttentionNote', () => {
    const marked = { note: '<p>Ring til pårørende</p>', note_attention: true }

    test('a marked note with text, for someone who may see the note', () => {
        assert.equal(showAttentionNote(marked, true), true)
    })

    test('not without the mark, the text or the access', () => {
        assert.equal(showAttentionNote({ ...marked, note_attention: false }, true), false, 'not marked')
        assert.equal(showAttentionNote({ ...marked, note: '<p>&nbsp;</p>' }, true), false, 'empty note')
        assert.equal(showAttentionNote({ note_attention: true }, true), false, 'note withheld by the API')
        assert.equal(showAttentionNote(marked, false), false, 'Note field hidden from the role')
        assert.equal(showAttentionNote(null, true), false)
    })
})

describe('attentionTooltip', () => {
    test('plain text, cut with an ellipsis', () => {
        assert.equal(attentionTooltip('<p>Kort</p>'), 'Kort')
        const long = attentionTooltip(`<p>${'a'.repeat(300)}</p>`, 50)
        assert.equal(long.length, 50)
        assert.ok(long.endsWith('…'))
    })
})

describe('the forms send and load the mark', () => {
    test('an edit sends it as true/false', () => {
        const send = (value) => buildCitizenUpdateFormData({
            note: '<p>x</p>', note_attention: value, departments: [], rooms: [], inquiryData: {}, stayData: { accompanying_children: [], consent_declarations: [] },
        },
            { locale: 'dk', parseLocaleNumber: (_l, v) => v }).get('note_attention')
        assert.equal(send(true), 'true')
        assert.equal(send(false), 'false')
        assert.equal(send(undefined), 'false')
    })

    test('a new citizen sends it', () => {
        assert.match(read('pages/citizens/new.vue'), /params\.append\('note_attention', citizenDetails\.note_attention \? 'true' : 'false'\)/)
    })

    test('both edit pages load it, and the form keeps it', () => {
        for (const page of ['pages/citizens/[uuid]/edit.vue', 'pages/citizens/[uuid]/view-edit.vue']) {
            assert.match(read(page), /note_attention: !!response\?\.data\?\.note_attention/, page)
        }
        const form = read('components/modules/user/citizen/details/form.vue')
        assert.match(form, /note_attention: !!selectedCitizen\.note_attention/)
        // The checkbox sits inside the note's own block, so it is hidden with it.
        const noteBlock = form.split(`v-if="isFieldVisible('note') && !isHidden('note')"`)[1].split('v-model="state.formCitizen.note"')[0]
        assert.match(noteBlock, /data-testid="note-attention"/)
    })
})

describe('translations', () => {
    test('every language has the label, the hint and the profile label', () => {
        for (const locale of ['dk', 'en', 'no', 'sv']) {
            const citizens = JSON.parse(read(`lang/${locale}.json`)).citizens
            assert.ok(citizens.form.noteAttention, `${locale}: citizens.form.noteAttention`)
            assert.ok(citizens.form.noteAttentionHint, `${locale}: citizens.form.noteAttentionHint`)
            assert.ok(citizens.noteAttention, `${locale}: citizens.noteAttention`)
        }
    })
})
