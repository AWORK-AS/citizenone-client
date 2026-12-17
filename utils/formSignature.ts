/**
 * Roadmap #408: the signature on a filled-in form: name, phone, email and the
 * drawn signature (a PNG data URI from the signature pad).
 *
 * Sent with the answers as signature[name], signature[phone], signature[email]
 * and signature[image] in a form post, or as a `signature` object in JSON.
 */
export type FormSignature = {
    name: string
    phone: string
    email: string
    image: string
}

const PNG_PREFIX = 'data:image/png;base64,'

export function emptySignature(): FormSignature {
    return { name: '', phone: '', email: '', image: '' }
}

/** Staff sign as themselves: their name, phone and email are filled in for them. */
export function signatureFromUser(user: any): FormSignature {
    const name = [user?.firstname, user?.lastname].filter((part) => part && String(part).trim()).join(' ').trim()

    return {
        name,
        phone: user?.phone ? String(user.phone) : '',
        email: user?.email ? String(user.email) : '',
        image: '',
    }
}

/** A name and a drawing: what the server needs before a signed form is saved. */
export function signatureIsComplete(signature: FormSignature | null | undefined): boolean {
    return !!signature
        && signature.name.trim() !== ''
        && signature.image.startsWith(PNG_PREFIX)
        && signature.image.length > PNG_PREFIX.length
}

/** Whether anything was entered at all: an untouched block is not sent. */
export function signatureIsStarted(signature: FormSignature | null | undefined): boolean {
    return !!signature && (signature.name.trim() !== '' || signature.image !== '')
}

/**
 * Adds the signature to a form post. Nothing is added when the form does not
 * ask for one or nothing was entered, so other forms post exactly as before.
 */
export function appendSignature(params: FormData, enabled: boolean, signature: FormSignature | null | undefined): FormData {
    if (!enabled || !signature || !signatureIsStarted(signature)) {
        return params
    }

    params.append('signature[name]', signature.name.trim())
    params.append('signature[phone]', signature.phone.trim())
    params.append('signature[email]', signature.email.trim())
    params.append('signature[image]', signature.image)

    return params
}

/** The `signature` value for a JSON body, or undefined to leave it out. */
export function signatureForJson(enabled: boolean, signature: FormSignature | null | undefined): FormSignature | undefined {
    if (!enabled || !signature || !signatureIsStarted(signature)) {
        return undefined
    }

    return {
        name: signature.name.trim(),
        phone: signature.phone.trim(),
        email: signature.email.trim(),
        image: signature.image,
    }
}

/**
 * Whether saving has to wait for a signature: the form asks for one, this is
 * not a draft, and the report has no signature yet (an edit keeps its old one).
 */
export function signatureMissing(enabled: boolean, signature: FormSignature | null | undefined, options: { isDraft?: boolean, alreadySigned?: boolean } = {}): boolean {
    if (!enabled || options.isDraft) {
        return false
    }

    if (signatureIsStarted(signature)) {
        return !signatureIsComplete(signature)
    }

    return !options.alreadySigned
}
