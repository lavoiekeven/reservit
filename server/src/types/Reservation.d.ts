import { Policy, PricingModel } from "./PricingModel";
import { Resource } from "./Resource";
import { Schedule } from "./ScheduleAvailability";

export type PaymentStatus = "paid" | "unpaid_with_deposit" | "unpaid" | "reimbursed";
export type PaymentMode = "auto" | "manual";
export type ReservationStatus = 'planning' | 'ordered' | 'in_use' | 'completed';
export type PaymentSource = 'stripe' | 'cash' | 'credit_card' | 'debit_card' | 'paypal' | 'interac' | 'cheque' | 'transfer' | 'other';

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

export interface PriceData {
    unit_amount: number,
    currency: 'CAD' | 'USD',
    product_data: {
        name: string
    },
}

export interface LineItem {
    description: string,
    amount_excluding_tax: number,
    unit_amount_excluding_tax: number,
    quantity: number
}

export interface Invoice {
    amount_paid: number,
    amount_remaining: number,
    total_excluding_tax: number,
    total: number,
    tax: number,
    status: string,
    number?: string,
    lines: {
        data: LineItem[]
    },
    hosted_invoice_url?: string,
    customer?: string
}

export interface PaymentHistory {
    reservation_id: string,
    payment_source: PaymentSource,
    payment_amount: number,
    status: PaymentStatus,
    transaction_id?: string,
    creation_date?: Date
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
    payment_deposit?: number,
    payment_total?: number,
    payment_taxes?: number,
    payment_mode?: PaymentMode,
    payment_history?: PaymentHistory[],
    card_ids: string[],
    note: string,
    invoice?: Invoice,
    line_items?: LineItem[],
    stripe_session_id?: string,
    status: ReservationStatus,
    creation_date?: Date,
    team_id?: string,
    approved_policy?: string,
    language?: string,
    search_params?: any,
    reminder_sent?: boolean
}

export interface ReservationSession extends Schedule {
    id?: string,
    ref?: number,
    resource_id: string,
    resource?: Resource,
    customer?: Customer,
    pricing_model_id: string,
    pricing_model?: PricingModel,
    client_ip_address: string,
    stripe_session_id?: string,
    expiration_date: Date,
    creation_date?: Date,
    policy?: Policy,
    approved_policy?: string,
    language?: string,
    search_params?: any,
    line_items?: LineItem[]
}

export interface ReservationAvailableResource extends Resource {
    unitPrice: number,
    weekendPrice: number,
    schedule_pricing_model_id: String
}