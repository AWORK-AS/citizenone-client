// Why Cody did not answer, when the server never got to say. Pure, for node --test.
//
// A dropped connection reaches the browser as a TypeError whose text is the
// browser's own: "Failed to fetch" (Chrome), "Load failed" (Safari), "NetworkError
// when attempting to fetch resource." (Firefox). It was shown as Cody's answer.

const BROWSER_NETWORK_TEXT = /^(failed to fetch|load failed|network ?error|network connection was lost|the network connection was lost)/i

export function isConnectionLost(error: any): boolean {
    // A status means the server answered, whatever it said.
    if (!error || error.status) return false

    return typeof error.message === 'string' && BROWSER_NETWORK_TEXT.test(error.message.trim())
}

/** The translation key for a lost connection, or null when it was something else. */
export function connectionLostKey(error: any, hadFiles: boolean): string | null {
    if (!isConnectionLost(error)) return null

    return hadFiles ? 'assistants.connectionLostWithFiles' : 'assistants.connectionLost'
}
