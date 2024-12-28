import { Resource } from "./Resource";
import { Schedule } from "./ScheduleAvailability";

export type PaymentStatus = "paid" | "unpaid_with_deposit" | "unpaid" | "reimbursed";
export type PaymentMode = "cash" | "credit" | "paypal" | "other";
export type ReservationStatus = 'planning' | 'ordered' | 'in_use' | 'completed'

export interface Customer { // Remplacer par Contact
    id?: string,
    first_name: string
    last_name: string,
    address1?: string,
    address2?: string,
    email: string,
    country?: string,
    city?: string,
    state?: string,
    zipcode?: string,
    phone: string
}

export interface Price {
    unit_amount: number
}

export interface LineItem {
    description: string,
    price: Price
    quantity: number
}

export interface Invoice {
    total_excluding_tax: number,
    total: number,
    tax: number,
    status: string,
    number: string,
    lines: {
        data: LineItem[]
    },
    hosted_invoice_url: string,
    customer: string
}

export interface Reservation extends Schedule {
    id?: string,
    ref?: number,
    reservation_session_id?: string,
    resource_id: string,
    resource?: Resource,
    resource_type_id: string,
    customer: Customer,
    payment_status: PaymentStatus,
    card_ids: string[],
    note: string,
    invoice?: Invoice,
    stripe_session_id?: string,
    status: ReservationStatus,
    creation_date?: Date,
    team_id?: string
}

export interface ReservationSession extends Schedule {
    id?: string,
    ref?: number,
    resource_id: string,
    resource?: Resource,
    customer?: Customer,
    pricing_model_id: string,
    client_ip_address: string,
    stripe_session_id?: string,
    expiration_date: Date,
    creation_date?: Date
}