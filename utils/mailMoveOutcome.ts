/**
 * After a bulk move (PUT /user/emails/move) the server answers with the mails
 * it did move. A mail that was already gone, or that the mail server refused,
 * is simply missing from that list. The inbox has already taken every selected
 * mail off the screen, so it needs to know how many did not move.
 *
 * An answer without a `moved` list (an older server) is read as "all moved",
 * which is what the inbox assumed before.
 */
export function notMovedCount(requestedIds: string[], moved: { id: string }[] | null | undefined): number {
    if (!moved || moved.length === 0) return 0

    const movedIds = new Set(moved.map((m) => String(m.id)))

    return [...new Set(requestedIds.map(String))].filter((id) => !movedIds.has(id)).length
}
