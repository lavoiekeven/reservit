import { PaymentSource, Reservation } from './Reservation.d';
export interface PublicPayment {
    paymentAmount: number,
    paymentDate: Date,
    paymentSource: PaymentSource,
    refundAmount?: number
}

export interface PublicInvoice {
    invoiceNumber: number,
    invoiceUrl: string,
    company: {
        name: string,
        address1?: string,
        address2?: string,
        city?: string,
        state?: string,
        zipcode?: string,
        country?: string,
        phone?: string,
        email?: string,
        website?: string
    }
    customer: Customer,
    creationDate: Date,
    ReservationStartDate?: Date,
    ReservationEndDate?: Date,
    total_excluding_tax: number,
    total: number,
    tax: number,
    amount_paid: number,
    taxes: { taxe: Taxe, amount: number }[],
    lineItems: LineItem[],
    payments: PublicPayment[],
}