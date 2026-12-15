/**
 * Puts the support chat (Milo) on the page, again if the first try failed.
 *
 * The widget's script used to be added once, when the app started. Was it
 * unreachable just then (no connection, a server restart), the app had no chat
 * until it was reloaded, and "Chat med support" closed the panel and did nothing.
 */
const SRC = 'https://appserver.obiyen.com/browser-ui/chat-widget-loader.js'

type ScriptState = 'none' | 'loading' | 'loaded'
let script: ScriptState = 'none'

/** Adds the script unless it is on its way or already here. */
export function loadChatWidget(doc: Document = document) {
    if (script !== 'none') return
    script = 'loading'

    const s = doc.createElement('script')
    s.src = SRC
    s.setAttribute('data-widget-id', '86a7f852-f64d-49f8-a43a-c11c76fd862e')
    s.setAttribute('data-api-base', 'https://appserver.obiyen.com/api')
    // Milo is here for when someone asks, never on his own: this widget id
    // also serves citizenone.dk, and a trigger set up for the website
    // would otherwise open him over someone's journal.
    s.setAttribute('data-proactive', 'off')
    s.onload = () => { script = 'loaded' }
    // Only a script that never arrived may be added again: a second copy of
    // one that runs would put two chats on the page.
    s.onerror = () => {
        script = 'none'
        s.remove()
    }
    doc.head.appendChild(s)
}

/** Calls `isReady` until it is true or the time is up, and says which it was. */
export async function waitUntil(isReady: () => boolean, timeoutMs: number, stepMs = 250): Promise<boolean> {
    for (let waited = 0; ; waited += stepMs) {
        if (isReady()) return true
        if (waited >= timeoutMs) return false
        await new Promise((resolve) => setTimeout(resolve, stepMs))
    }
}
