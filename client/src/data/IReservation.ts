export type TPaymentStatus = "paid" | "unpaid_with_deposit" | "unpaid" | "reimbursed";
export type TPaymentMode = "cash" | "credit" | "paypal" | "other";
export type IReservationStatus = 'planning' | 'ordered' | 'in_use' | 'completed'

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

export interface IReservation {
    _id?: any,
    from: Date,
    duration: number,
    resource_id: string,
    billingAddress: IAddress,
    paymentHistory: IPayment[],
    paymentStatus: TPaymentStatus,
    cardIds: string[],
    note: string,
    totalPriceBeforeTaxes: number,
    totalPrice: number,
    appliedTaxes: ITaxes[],
    status: IReservationStatus,
    planningDate?: Date,
    orderedDate?: Date,
    useStartDate?: Date,
    useEndDate?: Date,
}