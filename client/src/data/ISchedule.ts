export interface ISchedule {
    _id?: any,
    startDateTime: Date,
    endDateTime: Date,
    resource_id: any,
    resourceType_id: any,
    reservation_id?: any,
    allowOnlineReservation: boolean,
    prevSellingModel_id: any,
    nextSellingModel_id: any,
    sellingModel_id: any
}