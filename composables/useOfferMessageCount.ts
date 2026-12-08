import { companyOrderService } from '@/components/api/superadmin/CompanyOrderService'

/**
 * The number beside "Tilbud" in the superadmin sidebar: customer messages on
 * the offers this colleague sent that they have not read yet.
 *
 * Shared through `useState` so the order page can clear it once the thread is
 * read. A failed or forbidden request leaves the badge empty.
 */
export function useOfferMessageCount() {
    const count = useState<number>('offerMessageCount', () => 0)
    const { can } = usePermissions()

    async function refresh() {
        if (!can('view_financials')) {
            count.value = 0
            return
        }

        try {
            const response = await companyOrderService.offerUnreadCount()
            count.value = Number(response?.data?.unread ?? 0)
        } catch (_) {
            count.value = 0
        }
    }

    return { count, refresh }
}
