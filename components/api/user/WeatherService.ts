import BaseAPIService from '@/components/api/BaseAPIService'

// Roadmap #252: the company's forecast for the calendar and the duty schedule.
class WeatherService extends BaseAPIService {
    async daily(params: { start_date: string; end_date: string; department_uuid?: string }): Promise<any> {
        return await this.request(`/user/weather/daily`, 'GET', params)
    }

    async hourly(params: { date: string; department_uuid?: string }): Promise<any> {
        return await this.request(`/user/weather/hourly`, 'GET', params)
    }
}

export const weatherService = new WeatherService()
