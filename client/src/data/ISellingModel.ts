export interface ISellingModel {
    _id?: any,
    name: string,
    description: string,
    allowOnlineReservation: boolean,
    type: "daily" | "seasonal" | "hourly",
    startDate: Date,
    endDate: Date,
    startTime: Date,
    unavailableDates: { startDate: Date, endDate: Date }[],
    basePrice: number,
    dailyPrices: { startDayMonth: string, price: number }[],
    appliedOnResourceType_ids: any[]
}