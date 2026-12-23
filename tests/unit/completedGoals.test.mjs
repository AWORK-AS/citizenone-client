/**
 * Completed goals must be findable on a citizen's Plans and goals page, while
 * the journal-note pop-up keeps offering only goals still in progress.
 *
 * Run:  node --test tests/unit/completedGoals.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
const PAGES = ['pages/citizens/[uuid]/plans-and-goals', 'pages/citizens/[uuid]/children/[child_uuid]/plans-and-goals']
const panels = (source) => source.match(/<ModulesUserCitizenPlan(Single)?GoalSlideOver[^>]*>/g) ?? []

// pinia is not resolvable outside Nuxt here, so the store's own options are run
// against a plain object: state, actions and getters behave the same.
function makeStore() {
    const source = read('store/citizen-plans-and-goals.js')
        .replace(/^import .*$/m, '')
        .replace(/export const \w+ =/, 'return')
    const options = new Function('defineStore', source)((name, definition) => definition)
    const store = Object.assign(options.state(), options.actions)
    for (const [name, getter] of Object.entries(options.getters)) {
        Object.defineProperty(store, name, { get: () => getter(store) })
    }
    return store
}

test('the filter is kept for the same citizen and reset for the next one', () => {
    const store = makeStore()

    store.useForCitizen('a')
    store.setFilterIsCompleted(true)
    store.setFilterView('Single goals')
    store.useForCitizen('a')
    assert.equal(store.getFilterIsCompleted, true)
    assert.equal(store.getFilterView, 'Single goals')

    store.useForCitizen('b')
    assert.equal(store.getFilterIsCompleted, false)
    assert.equal(store.getFilterView, 'Plans and goals')
})

test('all three tabs show completed goals inside a plan', () => {
    for (const dir of PAGES) for (const tab of ['all', 'active', 'archived']) {
        const found = panels(read(`${dir}/${tab}.vue`))
        assert.equal(found.length, 2, `${dir}/${tab}`)
        for (const panel of found) assert.match(panel, /includeCompleted/, `${dir}/${tab}`)
    }
})

test('All and Archived include completed items, Active does not', () => {
    for (const dir of PAGES) {
        assert.match(read(`${dir}/all.vue`), /include_completed: true/)
        assert.match(read(`${dir}/archived.vue`), /include_completed: true/)
        assert.doesNotMatch(read(`${dir}/active.vue`), /include_completed/)
    }
})

test('the journal-note pop-ups and the Daily Overview do not ask for completed goals', () => {
    for (const file of ['citizen/journal/modal-new.vue', 'journal-notes/modal-new.vue', 'daily-overview/plans-and-goals.vue']) {
        const found = panels(read(`components/modules/user/${file}`))
        assert.ok(found.length > 0, file)
        for (const panel of found) assert.doesNotMatch(panel, /includeCompleted/, file)
    }
})
