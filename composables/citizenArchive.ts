/**
 * Who may archive a citizen and reopen an archived one (AW-2026-11672): an
 * Admin, or anyone whose role (or own grant) has "Archive and reopen citizen".
 * "Update citizen" alone is not enough. The backend's archive endpoint applies
 * the same rule and answers 403 otherwise; this only decides whether the
 * buttons are shown.
 *
 * Admins are let through by level because the web's can() doesn't do that by
 * itself and Admin roles don't store the permission.
 *
 * Pass usePermissions()'s isAtLeast and can. No imports, on purpose: the unit
 * test loads this file directly (node --test tests/unit/citizenArchive.test.mjs).
 */
export function canArchiveCitizen(isAtLeast: (role: string) => boolean, can: (permission: string) => boolean): boolean {
    return isAtLeast('Admin') || can('archive_citizen')
}
