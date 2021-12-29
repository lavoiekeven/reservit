export type TElectricity = "50" | "30" | "20" | "15" | "no"
export type TWater = "yes" | "no"
export type TSewer = "yes" | "no"
export type TUnit = "m" | "ft"
export type TPaymentStatus = "paid" | "unpaid_with_deposit" | "unpaid"
export type TRvType = "tent" | "tent_trailer" | "trailer" | "camping_car" | "camping_ready" | "chalet"

export interface IAddress {
    _id?: string,
    firstName: string
    lastName: string,
    street: string,
    email: string,
    city: string,
    state: string,
    zipcode: string,
    phone: string
}

export interface IResource {
    _id?: string,
    name: string,
    Description: string,
    price: number,
    electricity?: TElectricity,
    water?: TElectricity
    sewer?: TSewer
    rvType?: TRvType[]
    rvMaxlength?: number
    size?: { width: number, height: number, unit: TUnit }
}

export interface IReservation {
    _id?: string,
    from: Date,
    duration: number,
    resource: IResource,
    billingAddress: IAddress,
    paimentStatus: TPaymentStatus
}