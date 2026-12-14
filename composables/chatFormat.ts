import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

/**
 * Times and links in Chat, in the reader's own language.
 *
 * The chat used to print "09:40 AM" in a Danish interface and "5m", "2h", "3d"
 * and an English "Dec 12" in the list. These follow the language the user has
 * chosen in CitizenOne, 24-hour clock where that language uses it.
 */
const INTL_LOCALE: Record<string, string> = { dk: 'da-DK', da: 'da-DK', no: 'nb-NO', nb: 'nb-NO', sv: 'sv-SE', en: 'en-GB' }

export function useChatFormat() {
    const { t, locale } = useI18n()
    const intlLocale = computed(() => INTL_LOCALE[String(locale.value)] ?? 'da-DK')

    function startOfDay(date: Date): number {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
    }

    /** "10:46" */
    function clock(value: string | Date | null | undefined): string {
        if (!value) return ''
        const date = new Date(value)
        if (isNaN(date.getTime())) return ''
        // HH:mm with a colon in every language, the same as Mail and the calendar.
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    }

    /** In the conversation list: "10:46", "I går", "man.", "12. dec.", "12. dec. 2025". */
    function listTime(value: string | Date | null | undefined): string {
        if (!value) return ''
        const date = new Date(value)
        if (isNaN(date.getTime())) return ''
        const now = new Date()
        const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000)
        if (days <= 0) return clock(date)
        if (days === 1) return t('messages.yesterday')
        if (days < 7) return new Intl.DateTimeFormat(intlLocale.value, { weekday: 'short' }).format(date)
        const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
        if (date.getFullYear() !== now.getFullYear()) options.year = 'numeric'
        return new Intl.DateTimeFormat(intlLocale.value, options).format(date)
    }

    /**
     * "På vagt til 15:00", "Næste vagt kl. 07:00", "Næste vagt i morgen 07:00",
     * "Næste vagt fre. 07:00", or '' when there is nothing to say.
     */
    function shiftLabel(status: { on_shift?: boolean, until?: string | null, next_start?: string | null } | null | undefined): string {
        if (!status) return ''
        if (status.on_shift && status.until) return t('messages.shift.until', { time: clock(status.until) })
        if (!status.next_start) return ''
        const next = new Date(status.next_start)
        const days = Math.round((startOfDay(next) - startOfDay(new Date())) / 86400000)
        if (days <= 0) return t('messages.shift.nextToday', { time: clock(next) })
        if (days === 1) return t('messages.shift.nextTomorrow', { time: clock(next) })
        return t('messages.shift.nextOn', { day: new Intl.DateTimeFormat(intlLocale.value, { weekday: 'short' }).format(next), time: clock(next) })
    }

    /** A time ahead: "15:00" today, "i morgen 07:00", "fre. 07:00", "24. dec. 07:00". */
    function whenAhead(value: string | Date | null | undefined): string {
        if (!value) return ''
        const date = new Date(value)
        if (isNaN(date.getTime())) return ''
        const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000)
        if (days <= 0) return clock(date)
        // Used inside sentences ("sendes i morgen 07:00"), so lower case.
        if (days === 1) return t('messages.schedule.tomorrowInline', { time: clock(date) })
        const options: Intl.DateTimeFormatOptions = days < 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' }
        return `${new Intl.DateTimeFormat(intlLocale.value, options).format(date)} ${clock(date)}`
    }

    return { clock, listTime, shiftLabel, whenAhead }
}

/** "Mette Holm" -> "MH", "Dagholdet" -> "DA", "Sommerferie 2026" -> "SO". */
export function initialsOf(name: string | null | undefined): string {
    // Words that start with a letter: "Sommerferie 2026" is "SO", not "S2".
    const words = String(name ?? '').trim().split(/\s+/).filter((word) => /^\p{L}/u.test(word))
    if (words.length === 0) return '?'
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
    return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

const ESCAPE: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/**
 * A chat message as HTML: line breaks kept, web addresses made clickable and
 * *fed* / _kursiv_ / "- " bullets shown as such.
 * Only the text between tags is touched, so a link already in the message is
 * left alone. The result still goes through v-safe-html, which also makes every
 * link open in a new tab without access to this one.
 */
export function chatMessageHtml(message: string | null | undefined, mentions: MentionNames = {}): string {
    const html = String(message ?? '')
    let insideLink = 0

    return html.split(/(<[^>]+>)/g).map((part) => {
        if (part.startsWith('<')) {
            if (/^<a[\s>]/i.test(part)) insideLink++
            else if (/^<\/a>/i.test(part)) insideLink = Math.max(0, insideLink - 1)
            return part
        }
        if (insideLink) return part.replace(/\n/g, '<br>')
        // Web addresses first, so an underscore or star inside one is not read as formatting.
        return part.split(URL_PATTERN).map((piece, i) => {
            if (i % 2 === 1) {
                const href = piece.replace(/[&<>"']/g, (c) => ESCAPE[c])
                return `<a href="${href}" class="chat-link">${href}</a>`
            }
            return markMentions(formatText(piece), mentions).replace(/\n/g, '<br>')
        }).join('')
    }).join('')
}

export interface MentionNames {
    /** Full names of the people in the chat, so "@Lotte Vind" is shown as a mention. */
    names?: string[]
    /** Your own name: a mention of you stands out more. */
    me?: string
}

function markMentions(html: string, { names = [], me = '' }: MentionNames): string {
    const known = [...new Set(names.filter(Boolean))].sort((a, b) => b.length - a.length)
    if (known.length === 0 || !html.includes('@')) return html
    const pattern = new RegExp(`@(${known.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}])`, 'gu')
    return html.replace(pattern, (match, name) =>
        `<span class="chat-mention${name === me ? ' chat-mention--me' : ''}">${match}</span>`)
}

/** Does this message @mention this name? */
export function mentionsName(message: string | null | undefined, name: string): boolean {
    if (!name || !message) return false
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`@${escaped}(?![\\p{L}])`, 'u').test(message)
}

const URL_PATTERN = /(\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/gi

/**
 * The small bit of formatting people type out of habit, as in Slack:
 * *fed*, _kursiv_ and lines that start with "- " shown as bullets. The
 * markers must hug a word, so "5 * 3" or snake_case_names stay as they are.
 */
function formatText(text: string): string {
    return text
        .replace(/(^|[\s(])\*(?=\S)([^*\n]*?\S)\*(?=$|[\s.,;:!?)])/g, '$1<strong>$2</strong>')
        .replace(/(^|[\s(])_(?=\S)([^_\n]*?\S)_(?=$|[\s.,;:!?)])/g, '$1<em>$2</em>')
        .replace(/(^|\n)- (?=\S)/g, '$1• ')
}

/**
 * The first message you had not read when the chat was opened: walking back
 * from the newest, past as many messages from others as the chat had unread.
 * Null when nothing was unread or the unread ones are not loaded.
 */
export function firstUnreadUuidOf(messages: any[], unread: number, myId: unknown): string | null {
    if (!unread || unread < 1) return null
    let left = unread
    for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i]?.sender?.id === myId) continue
        left--
        if (left === 0) return messages[i]?.uuid ?? null
    }
    return null
}
