/**
 * Results per question for a questionnaire (Roadmap #192): the period
 * presets and the ECharts options for each question's graph.
 *
 * Kept free of Vue and i18n (texts are passed in), so it can be unit tested
 * with plain node and shared by the questionnaire page and the citizen's tab.
 */

export type ResultsPreset = '12m' | '3m' | 'year' | 'custom'

export interface ResultOption { label: string, count: number }
export interface ResultValue { value: number, count: number }
export interface ResultPoint { date: string | null, value: any }

export interface QuestionResult {
    uuid: string
    label: string
    type: string
    current: boolean
    shown: number
    answered: number
    options?: ResultOption[]
    levels?: number | null
    values?: ResultValue[]
    average?: number | null
    texts?: { answer: string, citizen: string | null, citizen_uuid?: string | null, date: string | null }[]
    texts_total?: number
    timeline?: ResultPoint[]
}

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/**
 * The dates a preset stands for, both ends included. "Last 12 months" ending
 * 30 Nov 2026 starts 1 Dec 2025, as the server does when nothing is asked.
 */
export function resultsPeriod(preset: ResultsPreset, today: Date, custom: { from?: string, to?: string } = {}): { from: string, to: string } {
    const to = isoDate(today)
    if (preset === 'custom') {
        return { from: custom.from || '', to: custom.to || to }
    }
    if (preset === 'year') {
        return { from: `${today.getFullYear()}-01-01`, to }
    }
    // N months back without running into the next month (31 May - 3 months is
    // 28/29 Feb), then the day after: the same rule as the server.
    const months = preset === '3m' ? 3 : 12
    const firstOfTarget = new Date(today.getFullYear(), today.getMonth() - months, 1)
    const lastDay = new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth() + 1, 0).getDate()
    const back = new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth(), Math.min(today.getDate(), lastDay))
    return { from: isoDate(new Date(back.getFullYear(), back.getMonth(), back.getDate() + 1)), to }
}

/** A whole-number percentage of those who answered the question. */
export function percent(count: number, answered: number): number {
    return answered > 0 ? Math.round((count / answered) * 100) : 0
}

/** Which graph a question gets: bars for choices and ratings, a list for text, nothing for dates. */
export function resultKind(type: string): 'options' | 'rating' | 'text' | 'none' {
    if (type === 'choice' || type === 'checkbox') return 'options'
    if (type === 'rating') return 'rating'
    if (type === 'textfield' || type === 'textarea') return 'text'
    return 'none'
}

const PRIMARY = '#0f4c75'

/** Horizontal bars, one per option, with the count and share of those who answered. */
export function optionsChartOption(question: QuestionResult) {
    const options = question.options ?? []
    // ECharts draws the first category at the bottom of a horizontal bar chart.
    const rows = [...options].reverse()
    return {
        grid: { left: 10, right: 60, top: 10, bottom: 10, containLabel: true },
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        xAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { type: 'dashed' } } },
        yAxis: { type: 'category', data: rows.map(o => o.label), axisLabel: { width: 180, overflow: 'truncate' } },
        series: [{
            type: 'bar',
            data: rows.map(o => o.count),
            itemStyle: { color: PRIMARY, borderRadius: [0, 4, 4, 0] },
            barMaxWidth: 28,
            label: {
                show: true,
                position: 'right',
                formatter: (p: any) => `${p.value} (${percent(p.value, question.answered)}%)`,
            },
        }],
    }
}

/** Vertical bars, one per step of the scale. */
export function ratingChartOption(question: QuestionResult) {
    const values = question.values ?? []
    return {
        grid: { left: 10, right: 10, top: 25, bottom: 10, containLabel: true },
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        xAxis: { type: 'category', data: values.map(v => String(v.value)) },
        yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { type: 'dashed' } } },
        series: [{
            type: 'bar',
            data: values.map(v => v.count),
            itemStyle: { color: PRIMARY, borderRadius: [4, 4, 0, 0] },
            barMaxWidth: 40,
            label: { show: true, position: 'top', formatter: (p: any) => (p.value > 0 ? String(p.value) : '') },
        }],
    }
}

/**
 * One citizen's answers over time. A rating is a line on its scale; a single
 * choice is a point on the option it picked. Null when the question has no
 * graph over time (multiple choice and text are listed instead).
 */
export function timelineChartOption(question: QuestionResult) {
    const points = (question.timeline ?? []).filter(p => p.date)
    if (points.length === 0) return null

    if (question.type === 'rating') {
        return {
            grid: { left: 10, right: 20, top: 20, bottom: 10, containLabel: true },
            tooltip: { trigger: 'axis' },
            xAxis: { type: 'time', axisLabel: { fontSize: 11 } },
            yAxis: { type: 'value', min: 0, max: question.levels || undefined, minInterval: 1, splitLine: { lineStyle: { type: 'dashed' } } },
            series: [{
                type: 'line',
                data: points.map(p => [p.date, p.value]),
                symbolSize: 9,
                lineStyle: { width: 3, color: PRIMARY },
                itemStyle: { color: PRIMARY },
            }],
        }
    }

    if (question.type === 'choice') {
        // The current options in order, then any earlier wording the citizen picked.
        const labels = (question.options ?? []).map(o => o.label)
        points.forEach(p => { if (!labels.includes(p.value)) labels.push(p.value) })
        return {
            grid: { left: 10, right: 20, top: 20, bottom: 10, containLabel: true },
            tooltip: { trigger: 'item', formatter: (p: any) => `${String(p.value[0]).slice(0, 10)}: ${p.value[1]}` },
            xAxis: { type: 'time', axisLabel: { fontSize: 11 } },
            // Inverse: the first option on top, as in the questionnaire.
            yAxis: { type: 'category', data: labels, inverse: true, axisLabel: { width: 160, overflow: 'truncate' } },
            series: [{
                type: 'line',
                data: points.map(p => [p.date, p.value]),
                symbolSize: 10,
                lineStyle: { width: 2, type: 'dashed', color: PRIMARY },
                itemStyle: { color: PRIMARY },
            }],
        }
    }

    return null
}
