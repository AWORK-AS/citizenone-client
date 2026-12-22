/**
 * Roadmap #251: "Notification will be sent to X employees" in the open-shift form.
 *
 * The backend counts who may take the shift (GET /user/schedule-slots/recipient-count),
 * the same people the push and email go to. These helpers only build the query and
 * pick the sentence, so they can be tested without the form.
 */

export type OpenShiftNotifyWhen = 'save' | 'publish'

export interface OpenShiftAudienceFields {
    department_uuid?: string[] | string | null
    is_free_for_all?: boolean | null
    job_title_uuid?: string[] | null
    job_specialty_uuid?: string[] | null
}

const uuids = (value: unknown): string[] =>
    (Array.isArray(value) ? value : value ? [value] : [])
        .filter((item): item is string => typeof item === 'string' && item.length > 0)

/**
 * Query for the count. Keys end in [] so Laravel reads a list ($fetch repeats the
 * key for each value, and PHP would otherwise keep only the last one).
 */
export function recipientCountQuery(form: OpenShiftAudienceFields): Record<string, string | string[]> {
    const query: Record<string, string | string[]> = {
        is_free_for_all: form.is_free_for_all === false ? 'false' : 'true',
        'department_uuid[]': uuids(form.department_uuid),
        'job_title_uuid[]': uuids(form.job_title_uuid),
        'job_specialty_uuid[]': uuids(form.job_specialty_uuid),
    }

    for (const key of Object.keys(query)) {
        if (Array.isArray(query[key]) && (query[key] as string[]).length === 0) delete query[key]
    }

    return query
}

/** The i18n key under dutySchedules.scheduleSlots.form for a count, or null while unknown. */
export function recipientCountKey(count: number | null | undefined): string | null {
    if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) return null
    if (count === 0) return 'notifyNobody'
    if (count === 1) return 'notifyOneEmployee'
    return 'notifyEmployees'
}
