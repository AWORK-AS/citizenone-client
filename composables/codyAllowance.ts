/**
 * The way from the day's included Cody AI answers to more of them: what the
 * notice near the limit says, and what someone can do about a limit they hit.
 *
 * Two limits stop a person, and the way out differs. The calculated one is
 * lifted by buying capacity. One the company chose itself is not - it is raised
 * in the settings, and offering a purchase against it would take money for
 * nothing.
 *
 * Kept free of Nuxt so it runs under `node --test`.
 */
export type CapacityAction = 'buy' | 'settings' | 'ask' | null

export interface AllowanceNotice {
    scope: 'user' | 'company'
    limit: number
    remaining: number
    can_manage: boolean
    own_limit_configured: boolean
}

interface Viewer {
    /** May buy capacity and set the limit per employee. */
    canManage: boolean
    /** The desktop app sells nothing (composables/purchaseAccess.ts). */
    inDesktopApp: boolean
}

function wayOut(chosenByCompany: boolean, viewer: Viewer): CapacityAction {
    if (chosenByCompany) return viewer.canManage ? 'settings' : null
    if (viewer.inDesktopApp) return null

    return viewer.canManage ? 'buy' : 'ask'
}

/** The notice from the answer, or null when it is missing or not one this client can read. */
export function readAllowance(raw: any): AllowanceNotice | null {
    if (!raw || typeof raw !== 'object' || !Number.isFinite(raw.remaining)) return null

    return {
        scope: raw.scope === 'company' ? 'company' : 'user',
        limit: Number(raw.limit) || 0,
        remaining: Math.max(0, Math.floor(raw.remaining)),
        can_manage: raw.can_manage === true,
        own_limit_configured: raw.own_limit_configured === true,
    }
}

/** What the notice links to. Staff are not told to ask for more before they have run out. */
export function noticeAction(notice: AllowanceNotice, inDesktopApp: boolean): 'buy' | 'settings' | null {
    const action = wayOut(notice.own_limit_configured, { canManage: notice.can_manage, inDesktopApp })

    return action === 'ask' ? null : action
}

/**
 * A person's own day is used up (429, limit "user_daily"). `messageKey` is null
 * when the server's own sentence says it best.
 */
export function ownLimit(error: any, viewer: Viewer): { messageKey: string | null, action: CapacityAction } {
    // A backend that does not say who set the limit: no button that may not help.
    if (typeof error?.user_limit_configured !== 'boolean') return { messageKey: null, action: null }

    const action = wayOut(error.user_limit_configured, viewer)
    if (action === null) return { messageKey: null, action }

    return { messageKey: action === 'settings' ? 'assistants.ownLimitChosen' : 'assistants.ownDayUsed', action }
}
