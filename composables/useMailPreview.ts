/**
 * A one-line text preview of a mail for the message list, like Outlook's
 * bodyPreview (which Entra mailboxes already get from Graph). Built from the
 * body the API already sends, so IMAP mailboxes need no extra request.
 */
const cache = new WeakMap<object, string>()

export function mailPreview(email: any, max = 140): string {
    if (!email || typeof email !== 'object') return ''
    const hit = cache.get(email)
    if (hit !== undefined) return hit

    const html = String(email?.bodies?.html ?? '')
    let text = ''
    if (html && typeof DOMParser !== 'undefined') {
        // DOMParser never runs scripts or loads images, so it is safe on raw mail HTML.
        // A space after each block and line break, or "Hej Mette</p><p>Tak" reads "Hej MetteTak".
        const spaced = html.replace(/<br\s*\/?>|<\/(p|div|li|tr|td|h[1-6]|blockquote)>/gi, '$& ')
        const doc = new DOMParser().parseFromString(spaced, 'text/html')
        doc.querySelectorAll('style, script, head, title').forEach((node) => node.remove())
        text = doc.body?.textContent ?? ''
    }
    text = text.replace(/\s+/g, ' ').trim()
    if (text.length > max) text = text.slice(0, max).trimEnd() + '…'

    cache.set(email, text)
    return text
}
