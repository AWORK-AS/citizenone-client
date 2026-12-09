/**
 * Roadmap #124: moving and resizing the boxes on the Daily Overview.
 *
 *   node --test tests/unit/dailyOverviewArrangement.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
    DEFAULT_ORDER,
    buildArrangement,
    defaultSize,
    moveKey,
    orderedKeys,
    shiftKey,
    sizeOf,
    snapHeight,
    snapWidth,
} from '../../composables/dailyOverviewArrangement.ts'

const root = path.resolve(import.meta.dirname, '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

test('with nothing saved the page keeps its old order and sizes', () => {
    const visible = ['custom:a', ...DEFAULT_ORDER]
    assert.deepEqual(orderedKeys(visible, null), visible)
    assert.deepEqual(sizeOf(null, 'showLatestJournal'), { w: 'half', h: 'auto' })
    assert.deepEqual(sizeOf(null, 'showTreatments'), { w: 'third', h: 'auto' })
    assert.deepEqual(defaultSize('custom:a'), { w: 'half', h: 'auto' })
})

test('the saved order wins, and boxes it never named keep their default neighbours', () => {
    const visible = ['custom:new', 'showNextShift', 'showLatestJournal', 'showReminders', 'showTreatments']
    const saved = { order: ['showReminders', 'showNextShift', 'showTreatments', 'showGone'] }
    // custom:new has no earlier neighbour: first. showLatestJournal follows showNextShift.
    assert.deepEqual(orderedKeys(visible, saved), [
        'custom:new', 'showReminders', 'showNextShift', 'showLatestJournal', 'showTreatments',
    ])
})

test('a hidden box drops out of the order without moving the others', () => {
    const saved = { order: ['showReminders', 'showNextShift', 'showTreatments'] }
    assert.deepEqual(orderedKeys(['showNextShift', 'showTreatments'], saved), ['showNextShift', 'showTreatments'])
})

test('saved sizes apply, and unknown values fall back to the default', () => {
    const arrangement = { sizes: { showReminders: { w: 'full', h: 'tall' }, showTreatments: { w: '900px' } } }
    assert.deepEqual(sizeOf(arrangement, 'showReminders'), { w: 'full', h: 'tall' })
    assert.deepEqual(sizeOf(arrangement, 'showTreatments'), { w: 'third', h: 'auto' })
    // PHP sends an empty map as [].
    assert.deepEqual(sizeOf({ order: [], sizes: [] }, 'showReminders'), { w: 'half', h: 'auto' })
})

test('dragging onto a box takes its place; the arrows move one step and stop at the ends', () => {
    const keys = ['a', 'b', 'c', 'd']
    assert.deepEqual(moveKey(keys, 'a', 'c'), ['b', 'c', 'a', 'd'])
    assert.deepEqual(moveKey(keys, 'd', 'b'), ['a', 'd', 'b', 'c'])
    assert.deepEqual(moveKey(keys, 'a', 'missing'), keys)
    assert.deepEqual(shiftKey(keys, 'b', -1), ['b', 'a', 'c', 'd'])
    assert.deepEqual(shiftKey(keys, 'b', 1), ['a', 'c', 'b', 'd'])
    assert.deepEqual(shiftKey(keys, 'a', -1), keys)
    assert.deepEqual(shiftKey(keys, 'd', 1), keys)
})

test('a resize snaps to the nearest width and height', () => {
    assert.equal(snapWidth(300, 1200), 'third')
    assert.equal(snapWidth(610, 1200), 'half')
    assert.equal(snapWidth(780, 1200), 'two_thirds')
    assert.equal(snapWidth(1150, 1200), 'full')
    assert.equal(snapWidth(100, 0), 'full')
    assert.equal(snapHeight(200), 'compact')
    assert.equal(snapHeight(500), 'tall')
    assert.equal(snapHeight(700), 'tall')
    assert.equal(snapHeight(1000), 'auto')
})

test('only sizes that differ from the default are saved', () => {
    const keys = ['showReminders', 'showTreatments', 'showLatestJournal']
    const saved = buildArrangement(keys, {
        showReminders: { w: 'full', h: 'auto' },
        showTreatments: { w: 'third', h: 'auto' },
        showLatestJournal: { w: 'half', h: 'compact' },
    })
    assert.deepEqual(saved, {
        order: keys,
        sizes: { showReminders: { w: 'full' }, showLatestJournal: { h: 'compact' } },
    })
})

test('the sizes match the backend', () => {
    const backend = path.join(root, '../citizenone-backend/app/DailyOverview/DailyOverviewBoxes.php')
    if (!fs.existsSync(backend)) return
    const php = fs.readFileSync(backend, 'utf8')
    assert.match(php, /ARRANGEMENT_WIDTHS = \['third', 'half', 'two_thirds', 'full'\]/)
    assert.match(php, /ARRANGEMENT_HEIGHTS = \['auto', 'compact', 'tall'\]/)
})

test('the overview page renders its boxes through the arrangement and saves to the API', () => {
    const page = read('pages/overview/index.vue')
    assert.match(page, /<ModulesUserDailyOverviewArrangeableBox v-for="\(key, index\) in arrangedKeys"/)
    assert.match(page, /data-arrangement-grid/)
    assert.match(read('components/api/user/DailyOverviewService.ts'), /\/user\/daily-overview\/arrangement`, 'PUT'/)
})

test('every string exists in all four languages', () => {
    const flatten = (value, prefix = '') => Object.entries(value).flatMap(([key, child]) =>
        typeof child === 'object' ? flatten(child, `${prefix}${key}.`) : [`${prefix}${key}`])
    const keys = flatten(JSON.parse(read('lang/dk.json')).overview.arrange)
    assert.ok(keys.length >= 18)
    for (const lang of ['en', 'no', 'sv']) {
        assert.deepEqual(flatten(JSON.parse(read(`lang/${lang}.json`)).overview.arrange).sort(), [...keys].sort(), lang)
    }
})
