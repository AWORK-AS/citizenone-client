// Roadmap #560: a citizen's traffic lights (green / yellow / red free texts),
// shown read-only from the master record.
//
// Kept free of Vue and the store so it runs under node --test.

export type TrafficLight = 'green' | 'yellow' | 'red'

export const TRAFFIC_LIGHTS: TrafficLight[] = ['green', 'yellow', 'red']

// The risk assessment a journal note records, as the light it matches. The
// same mapping as the backend's CitizenRiskAssessmentHistoryResource.
const RISK_TO_LIGHT: Record<string, TrafficLight> = {
    'no risk': 'green',
    'increased risk': 'yellow',
    'acute increased risk': 'red',
}

/**
 * The light matching a citizen's latest risk assessment, or null when there is
 * none. Takes the assessment string or the `latest_risk_assessment` object.
 */
export function activeLight(assessment: any): TrafficLight | null {
    const value = typeof assessment === 'string' ? assessment : assessment?.assessment
    return RISK_TO_LIGHT[String(value ?? '').toLowerCase()] ?? null
}

function hasText(value: unknown): boolean {
    return typeof value === 'string' && value.trim() !== ''
}

/**
 * The lights that have text, green → yellow → red, with the one matching the
 * latest risk assessment moved to the top. An empty list means nothing to show
 * (and no button).
 */
export function filledLights(citizen: any): { light: TrafficLight, text: string, active: boolean }[] {
    const active = activeLight(citizen?.latest_risk_assessment)
    const lights = TRAFFIC_LIGHTS
        .filter((light) => hasText(citizen?.[light]))
        .map((light) => ({ light, text: String(citizen[light]).trim(), active: light === active }))

    return [...lights.filter((l) => l.active), ...lights.filter((l) => !l.active)]
}

/**
 * Whether the company shows the traffic-light fields. A company that never
 * configured its form, or a config that could not be loaded, shows them - the
 * same rule as the citizen form.
 */
export function trafficLightsVisible(formFields: Record<string, boolean> | null | undefined): boolean {
    if (!formFields || Object.keys(formFields).length === 0) return true
    return formFields.traffic_lights !== false
}
