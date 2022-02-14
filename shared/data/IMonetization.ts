import { IResource } from "./IResource";

export interface IHourlyAllocation {
    allocationType: "hourly",
    readyTime: string,
    releaseTime: string,
    dailyPrices: { startDayMonth: string, price: number }[],
}

export interface IDailyAllocation {
    allocationType: "daily",
    readyTime: string,
    releaseTime: string,
    dailyPrices: { startDayMonth: string, price: number }[],
}

export interface ISeasonalAllocation {
    allocationType: "seasonal",
    readyDate: string,
    releaseDate: string,
    price: number
}

export interface ISchedule {
    _id?: any,
    startDateTime: Date,
    endDateTime: Date,
    resource_id: string,
    reservation_id?: string,
    availableForReservation: boolean,
    prevMonetization_id: string | null,
    nextMonetization_id: string | null,
    monetizationDateRange_id: string,
    monetization_id: string
}

export interface IMonetizationDateRange {
    _id?: string,
    startDateTime: Date,
    endDateTime: Date,
}

export interface IMonetization {
    _id?: any,
    name: string,
    description: string,
    availableDates: IMonetizationDateRange[],
    availableForReservation: boolean,
    allocationType: IDailyAllocation | ISeasonalAllocation | IHourlyAllocation
    resource_ids: string[],
    resources?: IResource
}