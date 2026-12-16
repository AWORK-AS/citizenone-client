/**
 * Unit tests for utils/recentNotes.ts -- Roadmap #187: the citizen's latest
 * journal notes beside a status report or "Rapport", quoted into it.
 *
 *   node --test tests/unit/recentNotes.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const {
    noteDate, noteSource, noteBody, plainQuote, htmlQuote, appendText, appendHtml,
    fieldIndexFromName, insertTargetIndex, insertIntoFields, defaultPeriod,
    planGoalSubgoalUuid, sinceQueryForStatusReport, sinceQueryForRapport,
} = await import('../../utils/recentNotes.ts')

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')

const note = { uuid: 'n1', date: '2026-11-12', title: 'Besøg', text: 'Gik en tur.\nSov godt.', author: 'Anne Hansen' }
const field = (type, responses = '') => ({ field: JSON.stringify({ type }), responses })

describe('how a note is quoted', () => {
    test('date and author', () => {
        assert.equal(noteDate('2026-11-12'), '12-11-2026')
        assert.equal(noteDate(null), '')
        assert.equal(noteSource(note), '12-11-2026 – Anne Hansen')
        assert.equal(noteSource({ date: '2026-11-12', author: null }), '12-11-2026')
    })

    test('a note without text is quoted by its title', () => {
        assert.equal(noteBody({ title: 'Kun titel', text: '' }), 'Kun titel')
        assert.equal(noteBody(note), 'Gik en tur.\nSov godt.')
    })

    test('plain text keeps lines in a text area and joins them in a one-line field', () => {
        assert.equal(plainQuote(note), '[12-11-2026 – Anne Hansen]\nGik en tur.\nSov godt.')
        assert.equal(plainQuote(note, false), '[12-11-2026 – Anne Hansen] Gik en tur. Sov godt.')
    })

    test('the Rapport quote is a blockquote with the note escaped', () => {
        const html = htmlQuote({ ...note, author: 'A <b>B</b>', text: 'x < y & "z"\n\nny linje' })
        assert.equal(html, '<blockquote><p><strong>12-11-2026 – A &lt;b&gt;B&lt;/b&gt;</strong></p><p>x &lt; y &amp; &quot;z&quot;</p><p>ny linje</p></blockquote>')
        assert.ok(!htmlQuote({ text: '<script>alert(1)</script>' }).includes('<script>'))
    })

    test('a quote goes after what is already written', () => {
        assert.equal(appendText('', 'Q'), 'Q')
        assert.equal(appendText(undefined, 'Q'), 'Q')
        assert.equal(appendText('Skrevet  \n', 'Q'), 'Skrevet\n\nQ')
        assert.equal(appendHtml('<p>Før</p>', '<blockquote>Q</blockquote>'), '<p>Før</p><blockquote>Q</blockquote>')
        assert.equal(appendHtml(null, '<b>Q</b>'), '<b>Q</b>')
    })
})

describe('where the quote goes in a status report', () => {
    test('field names give the field index', () => {
        assert.equal(fieldIndexFromName('textarea_3'), 3)
        assert.equal(fieldIndexFromName('text_field_0'), 0)
        assert.equal(fieldIndexFromName('date_field_2'), null)
        assert.equal(fieldIndexFromName(undefined), null)
    })

    test('the text field last used, else the first text area, else the first text field', () => {
        const fields = [field('datefield'), field('textfield'), field('textarea'), field('textarea')]
        assert.equal(insertTargetIndex(fields, 3), 3)
        assert.equal(insertTargetIndex(fields, 1), 1)
        assert.equal(insertTargetIndex(fields, null), 2)
        assert.equal(insertTargetIndex(fields, 0), 2, 'a date field is not a text field')
        assert.equal(insertTargetIndex(fields, 99), 2)
        assert.equal(insertTargetIndex([field('datefield'), field('textfield')], null), 1)
        assert.equal(insertTargetIndex([field('choice')], null), -1)
        assert.equal(insertTargetIndex([{ field: 'not json' }], null), -1)
    })

    test('inserting writes into the field the report saves', () => {
        const fields = [field('textfield', 'Kort'), field('textarea', 'Allerede skrevet')]
        assert.equal(insertIntoFields(fields, null, note), 1)
        assert.equal(fields[1].responses, 'Allerede skrevet\n\n[12-11-2026 – Anne Hansen]\nGik en tur.\nSov godt.')
        assert.equal(insertIntoFields(fields, 0, note), 0)
        assert.equal(fields[0].responses, 'Kort\n\n[12-11-2026 – Anne Hansen] Gik en tur. Sov godt.')
        assert.equal(insertIntoFields([field('choice')], null, note), -1)
    })
})

describe('the period and the previous report', () => {
    const today = new Date(2026, 11, 16)

    test('from the previous report until today, else the last 30 days', () => {
        assert.deepEqual(defaultPeriod('2026-10-01', today), { start_date: '2026-10-01', end_date: '2026-12-16' })
        assert.deepEqual(defaultPeriod(null, today), { start_date: '2026-11-16', end_date: '2026-12-16' })
        assert.deepEqual(defaultPeriod('2027-01-01', today), { start_date: '2026-11-16', end_date: '2026-12-16' }, 'a date after today is ignored')
        assert.deepEqual(defaultPeriod('rubbish', today), { start_date: '2026-11-16', end_date: '2026-12-16' })
    })

    test('a status report is filed on the most specific of sub-goal, goal and plan', () => {
        assert.equal(planGoalSubgoalUuid({ plan_uuid: 'p', goal_uuid: 'g', subgoal_uuid: 's' }), 's')
        assert.equal(planGoalSubgoalUuid({ plan_uuid: 'p', goal_uuid: 'g', subgoal_uuid: '' }), 'g')
        assert.equal(planGoalSubgoalUuid({ plan_uuid: 'p' }), 'p')
        assert.equal(planGoalSubgoalUuid({}), '')
    })

    test('the "since" queries', () => {
        assert.deepEqual(sinceQueryForStatusReport({ form_uuid: 'f', plan_uuid: 'p' }), { form_uuid: 'f', plan_goal_subgoal_uuid: 'p' })
        assert.deepEqual(sinceQueryForStatusReport({ form_uuid: 'f' }, 'a1'), { form_uuid: 'f', exclude_uuid: 'a1' })
        assert.deepEqual(sinceQueryForStatusReport({ form_uuid: 'f' }, 'null'), { form_uuid: 'f' }, "the document edit window's 'null'")
        assert.deepEqual(sinceQueryForRapport('t', 'r'), { report: '1', report_template_uuid: 't', exclude_uuid: 'r' })
        assert.deepEqual(sinceQueryForRapport('', undefined), { report: '1' })
    })
})

describe('where the panel is shown', () => {
    const windows = [
        'components/modules/user/citizen/plan/status-template/modal-respond.vue',
        'components/modules/user/citizen/plan/status-template/modal-edit.vue',
        'components/modules/user/citizen/document/status-template/modal-respond.vue',
        'components/modules/user/citizen/document/status-template/modal-edit-respond.vue',
    ]

    for (const file of windows) {
        test(`${file.split('/').slice(-3).join('/')} shows the notes beside the report`, () => {
            const src = read(file)
            assert.match(src, /<ModalSideBySide/)
            assert.match(src, /<ModulesUserCitizenJournalRecentNotesPanel/)
            assert.match(src, /@focusin="rememberField"/)
            assert.match(src, /@insert="insertNote"/)
            assert.match(src, /resetRecentNotes\(\)/)
            assert.doesNotMatch(src, /<Modal size=/)
        })
    }

    test('the edit windows leave out the report being edited', () => {
        assert.match(read(windows[1]), /sinceQueryForStatusReport\(state\.formStatusTemplate, props\.selectedStatus\?\.uuid\)/)
        assert.match(read(windows[3]), /selectedFormStatusTemplate\?\.attachment_uuid\)/)
    })

    test('the plan edit window shows the notes only while the report is written', () => {
        assert.match(read(windows[1]), /scaleCitizenUuid && state\.currentStep !== 1"/)
    })

    test('a Rapport quotes as HTML, but not into a new report whose text comes from a template', () => {
        const src = read('components/modules/user/report/form.vue')
        assert.match(src, /<ModulesUserCitizenJournalRecentNotesPanel/)
        assert.match(src, /appendHtml\(state\.form\.body, htmlQuote\(note\)\)/)
        assert.match(src, /props\.formType === 'create' && !!state\.form\.report_template_uuid/)
    })

    test('all four languages have the texts', () => {
        for (const lang of ['dk', 'en', 'no', 'sv']) {
            const texts = JSON.parse(read(`lang/${lang}.json`)).recentNotes
            for (const key of ['title', 'show', 'search', 'start', 'end', 'sinceLast', 'noEarlierReport', 'insert', 'inserted', 'noTarget', 'empty', 'more', 'readMore', 'readLess', 'error', 'templateNotice']) {
                assert.ok(texts?.[key], `${lang}.recentNotes.${key}`)
            }
            assert.match(texts.sinceLast, /\{date\}/)
        }
    })
})
