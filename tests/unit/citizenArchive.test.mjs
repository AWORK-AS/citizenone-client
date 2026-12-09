/**
 * Unit tests for composables/citizenArchive.ts - who sees "Archive citizen" on
 * the citizen edit pages and "Reopen" under Settings → Archived → Citizens
 * (AW-2026-11672).
 *
 * The rule matches the backend's archive endpoint: an Admin always may (Admin
 * roles don't store the permission, and the web's can() doesn't let Admins
 * through by itself), anyone else needs archive_citizen. Update citizen alone
 * is no longer enough.
 *
 * No server, no browser, no build step: Node 22+ strips the composable's type
 * annotations at import time. Run with:
 *
 *   node --test tests/unit/citizenArchive.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { canArchiveCitizen } from '../../composables/citizenArchive.ts'

// The same shapes usePermissions() returns: isAtLeast(roleName) and can(permissionName).
const userWith = ({ admin = false, permissions = [] } = {}) => ({
    isAtLeast: (role) => admin && role === 'Admin',
    can: (name) => permissions.includes(name),
})

describe('canArchiveCitizen', () => {
    test('an Admin may archive and reopen without the permission stored', () => {
        const { isAtLeast, can } = userWith({ admin: true })
        assert.equal(canArchiveCitizen(isAtLeast, can), true)
    })

    test('staff with archive_citizen may archive and reopen', () => {
        const { isAtLeast, can } = userWith({ permissions: ['update_citizen', 'archive_citizen'] })
        assert.equal(canArchiveCitizen(isAtLeast, can), true)
    })

    test('staff with only update_citizen may not', () => {
        const { isAtLeast, can } = userWith({ permissions: ['update_citizen', 'update'] })
        assert.equal(canArchiveCitizen(isAtLeast, can), false)
    })

    test('a user with no permissions may not', () => {
        const { isAtLeast, can } = userWith()
        assert.equal(canArchiveCitizen(isAtLeast, can), false)
    })
})
