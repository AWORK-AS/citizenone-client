/**
 * TKT-000167: four pages required the page 'Citizens', which has never been a
 * role page, so the guard sent every user - Admins too - to the overview.
 *
 * Run:  node --test tests/unit/requiredPageExists.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '../..')

// Role pages a route may require, as the backend seeds them (pages.name).
const ROLE_PAGES = new Set([
    'AI assistant', 'Attendance', 'Billing', 'Calendar', 'Contacts', 'Documents', 'Duty Schedule', 'Economy',
    'Emails', 'Employee Group', 'Findsocialetilbud', 'Health', 'Incidents', 'Inquiries', 'Invoicing', 'Journals',
    'Management & Economy', 'Medicine card', 'Plans and goals', 'Reports', 'Revenue report', 'Staff workload',
    'Use of force', 'View duty schedule', 'Wellbeing',
])

test('every page a route requires is one a role can be granted', () => {
    let checked = 0
    for (const file of readdirSync(join(root, 'pages'), { recursive: true })) {
        if (!file.endsWith('.vue')) continue
        for (const [, name] of readFileSync(join(root, 'pages', file), 'utf8').matchAll(/requiredPage:\s*['"]([^'"]+)['"]/g)) {
            checked++
            assert.ok(ROLE_PAGES.has(name), `pages/${file} requires '${name}', which no role can have`)
        }
    }
    assert.ok(checked > 0)
})
