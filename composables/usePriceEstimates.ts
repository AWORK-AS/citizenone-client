import { useUserStore } from '@/store/user'

/** Whether this clinic quotes prices: a dental feature the company can switch off (see journal-tabs). */
export function usePriceEstimates() {
    const { industryHasFeature } = useIndustryFeatures()
    const userStore = useUserStore() as any

    return computed(() => industryHasFeature('priceEstimates')
        && userStore.getUser?.company?.onboarding_preferences?.modules?.priceEstimates !== false)
}
