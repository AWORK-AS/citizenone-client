/**
 * Tilbud i CitizenOne: accepting with MitID Erhverv leaves the page for the
 * MitID broker, and the API sends the person back with ?mitid=accepted or
 * ?mitid=<why not>. This reads that once and takes it off the address.
 */
import { useI18n } from 'vue-i18n'

export function useOfferMitIdReturn() {
    const route = useRoute()
    const router = useRouter()
    const { t } = useI18n()
    const { successAlert, errorAlert } = useAlert()

    /** 'accepted', a refusal's code, or null when the page was not opened by the broker. */
    function consume(): string | null {
        const result = route.query.mitid
        if (typeof result !== 'string' || !result) return null

        const query = { ...route.query }
        delete query.mitid
        router.replace({ query })

        if (result === 'accepted') {
            successAlert(`${t('alert.success')}!`, t('offers.mitid.accepted'))
        } else {
            const key = `offers.mitid.errors.${result}`
            errorAlert(t('alert.warning'), t(key) !== key ? t(key) : t('offers.mitid.errors.customer_offer_mitid_failed'))
        }

        return result
    }

    return { consume }
}

/** Sends the browser to the broker's MitID Erhverv: over https, or a broker on this machine when testing. */
export function goToMitId(url: string | undefined | null) {
    if (url && /^(https:\/\/|http:\/\/localhost(:\d+)?\/)/.test(url)) window.location.assign(url)
}
