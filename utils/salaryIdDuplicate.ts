// AW-2026-11035: a salary ID used by another employee no longer blocks the
// save. The backend answers with salary_id_duplicate (who else has it); the
// form asks, and on yes saves again with salary_id_confirmed.
export function salaryIdDuplicateMessage(error: any): string | null {
    return error?.errors?.salary_id_duplicate?.[0] ?? null
}
