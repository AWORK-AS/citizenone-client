import moment from 'moment'

/**
 * Roadmap #626: a treatment is overdue when it is still open and its planned
 * completion date (completion_date) has passed. Mirrors the backend's
 * TreatmentFilter::status('overdue').
 */
export function isTreatmentOverdue(treatment: any): boolean {
    if (!treatment || treatment.is_completed || !treatment.completion_date) return false
    return moment(treatment.completion_date).isBefore(moment(), 'day')
}

export type TreatmentState = 'active' | 'overdue' | 'completed'

export function treatmentState(treatment: any): TreatmentState {
    if (treatment?.is_completed) return 'completed'
    return isTreatmentOverdue(treatment) ? 'overdue' : 'active'
}
