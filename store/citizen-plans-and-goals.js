import { defineStore } from 'pinia'

export const useCitizenPlansAndGoalsStore = defineStore('citizenPlansAndGoalsStore',
    {
        persist: true,
        state: () => ({
            filterIsCompleted: false,
            filterView: 'Plans and goals',
            filterCitizenUuid: null,
        }),
        actions: {
            // The filter is remembered between tabs and visits, but only for the
            // same citizen: carried over, it hides the next citizen's active plans.
            useForCitizen(citizenUuid) {
                if (this.filterCitizenUuid === citizenUuid) return
                this.filterCitizenUuid = citizenUuid
                this.resetFilterIsCompleted()
                this.resetFilterView()
            },
            setFilterIsCompleted(status) {
                this.filterIsCompleted = status
            },
            setFilterView(view) {
                this.filterView = view
            },
            resetFilterIsCompleted() {
                this.filterIsCompleted = false
            },
            resetFilterView() {
                this.filterView = 'Plans and goals'
            },
        },
        getters: {
            getFilterIsCompleted: (state) => state.filterIsCompleted,
            getFilterView: (state) => state.filterView,
        },
    },
)
