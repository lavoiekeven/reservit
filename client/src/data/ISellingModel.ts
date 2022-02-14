export interface IHourlySellingSchedule {
    type: "hourly",
    startTime: string,
    endTime: string,
    dailyPrices: { startDayMonth: string, price: number }[],
}

export interface IDailySellingSchedule {
    type: "daily",
    startDate: Date,
    endDate: Date,
    startTime: Date,
    unavailableDates: { startDate: Date, endDate: Date }[],
    basePrice: number,
    dailyPrices: { startDayMonth: string, price: number }[],
}

export interface ISeasonalSellingSchedule {
    type: "seasonal",
    startDate: string,
    endDate: string,
    price: number
}

export interface ISellingModel {
    _id?: any,
    name: string,
    description: string,
    allowOnlineReservation: boolean,
    sellingSchedule: IDailySellingSchedule | ISeasonalSellingSchedule | IHourlySellingSchedule
}