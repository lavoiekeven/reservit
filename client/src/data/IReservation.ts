export type TPaymentStatus = "paid" | "unpaid_with_deposit" | "unpaid" | "reimbursed";
export type TPaymentMode = "cash" | "credit" | "paypal" | "other";
export type IReservationStatus = 'planning' | 'ordered' | 'in_use' | 'completed'

export interface IAddress {
    _id?: any,
    firstName: string
    lastName: string,
    address1: string,
    address2: string,
    email: string,
    country: string,
    city: string,
    state: string,
    zipcode: string,
    phone: string
}

export interface IPayment {
    date: Date,
    mode: TPaymentMode,
    cardNumber?: string,
    amount: number;
}

export interface ITaxes {
    name: string,
    addValue?: number,
    ratioValue?: number
}

export interface IAppliedTaxes extends ITaxes {
    price: number
}

export interface itemPriceLine {
    label: string, count: number, price: number, sumPrice: number
}

export interface IBill {
    itemLines: itemPriceLine[],
    appliedTaxes: IAppliedTaxes[],
    totalPriceBeforeTaxes: number,
    totalPrice: number
}

export interface IReservation {
    _id?: any,
    scheduledDate?: Date,
    duration: number,
    resource_id: any,
    resourceType_id: any,
    billingAddress: IAddress,
    paymentHistory: IPayment[],
    paymentStatus: TPaymentStatus,
    cardIds: string[],
    note: string,
    bill: IBill
    status: IReservationStatus,
    orderedDate?: Date,
    releaseDate?: Date,
}