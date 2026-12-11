/*
 * Meeting backgrounds: blur, a few built-in pictures, or the person's own
 * picture. Everything runs in the browser; the own picture is kept in this
 * browser only (localStorage) and is never uploaded.
 */

export type MeetingBackground = 'none' | 'blur' | 'citizenone' | 'light' | 'teal' | 'warm' | 'custom'

export const BUILT_IN_BACKGROUNDS = ['citizenone', 'light', 'teal', 'warm'] as const

const CHOICE_KEY = 'citizenone.meeting.background'
const CUSTOM_KEY = 'citizenone.meeting.background.custom'
const ALL: MeetingBackground[] = ['none', 'blur', ...BUILT_IN_BACKGROUNDS, 'custom']

export const BLUR_RADIUS = 12

export function backgroundImage(choice: MeetingBackground, custom = ''): string {
    if (choice === 'custom') return custom
    return `/img/meeting-backgrounds/${choice}.jpg`
}

export function backgroundThumb(choice: string): string {
    return `/img/meeting-backgrounds/${choice}-thumb.jpg`
}

export function loadBackgroundChoice(): { choice: MeetingBackground, custom: string } {
    try {
        const custom = localStorage.getItem(CUSTOM_KEY) ?? ''
        const stored = localStorage.getItem(CHOICE_KEY) as MeetingBackground | null
        const choice = stored && ALL.includes(stored) && (stored !== 'custom' || custom) ? stored : 'none'
        return { choice, custom }
    } catch {
        return { choice: 'none', custom: '' }
    }
}

export function saveBackgroundChoice(choice: MeetingBackground) {
    try {
        localStorage.setItem(CHOICE_KEY, choice)
    } catch {
        // Private mode or full storage: the choice just is not remembered.
    }
}

/** Returns false when the browser has no room for the picture. */
export function saveCustomBackground(dataUrl: string): boolean {
    try {
        localStorage.setItem(CUSTOM_KEY, dataUrl)
        return true
    } catch {
        return false
    }
}

export function removeCustomBackground() {
    try {
        localStorage.removeItem(CUSTOM_KEY)
    } catch {
        // Nothing stored.
    }
}

/**
 * Scales and crops a picture to 16:9 (at most 1280x720) and returns it as a
 * JPEG data URL, small enough to keep in localStorage.
 */
export async function prepareCustomBackground(file: File): Promise<string> {
    if (!file.type.startsWith('image/')) throw new Error('not_an_image')
    const bitmap = await createImageBitmap(file)
    const width = 1280
    const height = 720
    const scale = Math.max(width / bitmap.width, height / bitmap.height)
    const drawWidth = bitmap.width * scale
    const drawHeight = bitmap.height * scale
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('no_canvas')
    context.drawImage(bitmap, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
    bitmap.close()
    return canvas.toDataURL('image/jpeg', 0.85)
}
