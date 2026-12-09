/**
 * What other care homes say, shown to a new customer on their offer.
 *
 * Quoted word for word, with permission (confirmed 2026-12-08). Danish only:
 * the quotes are in Danish. No star score on purpose: with few reviews and
 * none invited recently, a number would say more than it should, so the link
 * goes to the whole Trustpilot profile instead.
 */
export const OFFER_TESTIMONIALS_LOCALE = 'dk'

export const OFFER_TRUSTPILOT_URL = 'https://dk.trustpilot.com/review/citizenone.dk'

export interface OfferTestimonial {
    quote: string
    name: string
    role: string
}

export const OFFER_TESTIMONIALS: OfferTestimonial[] = [
    {
        quote: 'Det har været dejligt at komme over til CitizenOne da det bare virker. Det er lettilgængeligt og man skal ikke sidde og gruble over hvad man skal gøre. Det har virkelig effektiviseret vores dagligdag.',
        name: 'Rolf Hauritz',
        role: 'Direktør og faglig leder, Tranerne Sørupvej',
    },
    {
        quote: 'Vi valgte CitizenOne, fordi det kan tilpasses præcist til vores behov. Sammenlignet med vores tidligere journalsystem er CitizenOne mere brugervenligt og intuitivt.',
        name: 'Iben Würtz',
        role: 'Daglig leder, Lykkehuset',
    },
    {
        quote: 'Selvom nyt altid er svært i starten, så får man hjælp uanset om det så er 10. gang man spørger om det samme. Det sammenholdt med at det er et program der indeholder alt på et sted, så vi ikke skal ind i forskellige programmer hele tiden.',
        name: 'Marianne Rasmussen',
        role: 'Anmeldelse på Trustpilot',
    },
]
