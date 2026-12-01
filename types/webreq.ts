/** Shapes returned by the WebReq endpoints (WebReqService in the backend). */
export interface WebReqSettings {
    url: string
    custom_url: string | null
    default_url: string
    provider_number: string | null
    location_number: string | null
}

export interface WebReqOrder {
    uuid: string
    citizen: { uuid: string, name: string } | null
    ordered_on: string
    sample_on: string | null
    analyses: string
    note: string | null
    ordered_by: string | null
    answered_at: string | null
    answered_by: string | null
    answer_note: string | null
}
