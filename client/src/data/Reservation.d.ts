import { Schedule } from "./ScheduleAvailability";

export type PaymentStatus = "paid" | "unpaid_with_deposit" | "unpaid" | "reimbursed";
export type PaymentMode = "cash" | "credit" | "paypal" | "other";
export type ReservationStatus = 'planning' | 'ordered' | 'in_use' | 'completed'

export interface Address {
    id?: string,
    first_name: string
    last_name: string,
    address1: string,
    address2: string,
    email: string,
    country: string,
    city: string,
    state: string,
    zipcode: string,
    phone: string
}

export interface Payment {
    date: Date,
    mode: PaymentMode,
    card_number?: string,
    amount: number;
}

export interface Taxes {
    name: string,
    add_value?: number,
    ratio_value?: number
}

export interface AppliedTaxes extends Taxes {
    price: number
}

export interface ItemPriceLine {
    label: string, count: number, price: number, sumPrice: number
}

export interface Bill {
    lines: ItemPriceLine[],
    applied_taxes: AppliedTaxes[],
    total_price_before_taxes: number,
    total_price: number
}

export interface Reservation extends Schedule {
    id?: string,
    resource_id: string,
    resource_type_id: string,
    billing_address: string | Address,
    payment_status: PaymentStatus,
    card_ids: string[],
    note: string,
    bill: string | Bill,
    status: ReservationStatus,
    creation_date?: Date,
    team_id?: string
}