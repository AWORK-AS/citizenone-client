import BaseAPIService from '@/components/api/BaseAPIService'

/** Roadmap #187: the citizen's latest journal notes beside a status report or "Rapport". */
class RecentNotesService extends BaseAPIService {
    /** search, start_date, end_date (YYYY-MM-DD) and page; 20 notes a page, newest first, no drafts. */
    async getRecentNotes(citizenUuid: string, params: object): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/recent-notes`, 'GET', params)
    }

    /** { data: { date } }: when the previous report of the same kind was written, or null. */
    async getSince(citizenUuid: string, params: object): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/recent-notes/since`, 'GET', params)
    }
}

export const recentNotesService = new RecentNotesService()
