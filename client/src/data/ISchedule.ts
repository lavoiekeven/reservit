export interface ISchedule {
    _id?: any,
    startDateTime: Date,
    endDateTime: Date,
    resource_id: string,
    reservation_id?: string,
    allowOnlineReservation: boolean,
    prevSellingModel_id: string | null,
    nextSellingModel_id: string | null,
    sellingModel_id: string
}