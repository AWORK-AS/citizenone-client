/**
 * Unit tests for composables/surveyResults.ts (Roadmap #192): the period
 * presets and the graphs of a questionnaire's results per question.
 *
 *   node --test tests/unit/surveyResults.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

const {
    resultsPeriod, percent, resultKind, optionsChartOption, ratingChartOption, timelineChartOption,
} = await import('../../composables/surveyResults.ts')

const day = (s) => new Date(`${s}T12:00:00`)

describe('resultsPeriod', () => {
    test('last 12 months ends today and starts the day after a year ago, as the server', () => {
        assert.deepEqual(resultsPeriod('12m', day('2026-11-30')), { from: '2025-12-01', to: '2026-11-30' })
    })

    test('last 3 months', () => {
        assert.deepEqual(resultsPeriod('3m', day('2026-11-15')), { from: '2026-08-16', to: '2026-11-15' })
    })

    test('a month without the day falls back to its last day, then the day after', () => {
        // 31 May minus 3 months is 28 Feb (2026 is no leap year), so the period starts 1 March.
        assert.deepEqual(resultsPeriod('3m', day('2026-05-31')), { from: '2026-03-01', to: '2026-05-31' })
        assert.deepEqual(resultsPeriod('12m', day('2028-02-29')), { from: '2027-03-01', to: '2028-02-29' })
    })

    test('this year starts on 1 January', () => {
        assert.deepEqual(resultsPeriod('year', day('2026-11-30')), { from: '2026-01-01', to: '2026-11-30' })
    })

    test('a custom period passes through, the end defaulting to today', () => {
        assert.deepEqual(resultsPeriod('custom', day('2026-11-30'), { from: '2026-01-05', to: '2026-02-01' }), { from: '2026-01-05', to: '2026-02-01' })
        assert.deepEqual(resultsPeriod('custom', day('2026-11-30'), { from: '2026-01-05' }), { from: '2026-01-05', to: '2026-11-30' })
        assert.equal(resultsPeriod('custom', day('2026-11-30')).from, '')
    })
})

describe('what each question type gets', () => {
    test('choices and ratings get bars, text a list, dates nothing', () => {
        assert.equal(resultKind('choice'), 'options')
        assert.equal(resultKind('checkbox'), 'options')
        assert.equal(resultKind('rating'), 'rating')
        assert.equal(resultKind('textfield'), 'text')
        assert.equal(resultKind('textarea'), 'text')
        assert.equal(resultKind('datefield'), 'none')
    })

    test('percent of those who answered, rounded, and 0 with no answers', () => {
        assert.equal(percent(1, 3), 33)
        assert.equal(percent(2, 3), 67)
        assert.equal(percent(0, 0), 0)
    })
})

describe('optionsChartOption', () => {
    const question = {
        uuid: 'q', label: 'Hvordan har du det?', type: 'choice', current: true, shown: 4, answered: 4,
        options: [{ label: 'Godt', count: 3 }, { label: 'Okay', count: 1 }, { label: 'Dårligt', count: 0 }],
    }

    test('one bar per option, the first option on top, options nobody picked included', () => {
        const option = optionsChartOption(question)
        assert.deepEqual(option.yAxis.data, ['Dårligt', 'Okay', 'Godt'])
        assert.deepEqual(option.series[0].data, [0, 1, 3])
    })

    test('each bar says how many and the share of those who answered', () => {
        const label = optionsChartOption(question).series[0].label.formatter
        assert.equal(label({ value: 3 }), '3 (75%)')
        assert.equal(label({ value: 0 }), '0 (0%)')
    })
})

describe('ratingChartOption', () => {
    test('one bar per step of the scale, empty steps unlabelled', () => {
        const option = ratingChartOption({
            uuid: 'r', label: 'Søvn', type: 'rating', current: true, shown: 3, answered: 3, levels: 5, average: 3.67,
            values: [1, 2, 3, 4, 5].map((value) => ({ value, count: value === 4 ? 2 : value === 3 ? 1 : 0 })),
        })
        assert.deepEqual(option.xAxis.data, ['1', '2', '3', '4', '5'])
        assert.deepEqual(option.series[0].data, [0, 0, 1, 2, 0])
        assert.equal(option.series[0].label.formatter({ value: 0 }), '')
        assert.equal(option.series[0].label.formatter({ value: 2 }), '2')
    })
})

describe('timelineChartOption (one citizen over time)', () => {
    test('a rating is a line on its scale', () => {
        const option = timelineChartOption({
            uuid: 'r', label: 'Søvn', type: 'rating', current: true, shown: 2, answered: 2, levels: 5,
            timeline: [{ date: '2026-10-01 10:00:00', value: 2 }, { date: '2026-11-01 10:00:00', value: 4 }],
        })
        assert.equal(option.series[0].type, 'line')
        assert.deepEqual(option.series[0].data, [['2026-10-01 10:00:00', 2], ['2026-11-01 10:00:00', 4]])
        assert.equal(option.yAxis.max, 5)
    })

    test('a single choice is a point on the option picked, earlier wording added after the current options', () => {
        const option = timelineChartOption({
            uuid: 'c', label: 'Humør', type: 'choice', current: true, shown: 2, answered: 2,
            options: [{ label: 'Godt', count: 1 }, { label: 'Dårligt', count: 0 }],
            timeline: [{ date: '2026-10-01', value: 'Okay' }, { date: '2026-11-01', value: 'Godt' }],
        })
        assert.deepEqual(option.yAxis.data, ['Godt', 'Dårligt', 'Okay'])
        assert.deepEqual(option.series[0].data, [['2026-10-01', 'Okay'], ['2026-11-01', 'Godt']])
    })

    test('multiple choice and text have no graph over time, and nothing without answers', () => {
        assert.equal(timelineChartOption({ uuid: 'x', label: '', type: 'checkbox', current: true, shown: 1, answered: 1, timeline: [{ date: '2026-10-01', value: ['A'] }] }), null)
        assert.equal(timelineChartOption({ uuid: 'x', label: '', type: 'textarea', current: true, shown: 1, answered: 1, timeline: [{ date: '2026-10-01', value: 'Hej' }] }), null)
        assert.equal(timelineChartOption({ uuid: 'x', label: '', type: 'rating', current: true, shown: 0, answered: 0, timeline: [] }), null)
    })
})
