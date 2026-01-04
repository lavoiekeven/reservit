import { PaymentHistory } from './Reservation.d';
import { Policy, PricingModel } from "./PricingModel";
import { Resource } from "./Resource";
import { Schedule } from "./ScheduleAvailability";
import Stripe from 'stripe';

export type InvoiceStatus = "draft" | "unpaid" | "paid" | "partially_paid" | "partially_refunded" | "refunded";
export type ReservationStatus = 'confirmed' | 'checked_in' | 'checked_out' | 'completed' | 'canceled';
export type PaymentSource = 'square' | 'stripe' | 'cash' | 'credit_card' | 'debit_card' | 'paypal' | 'interac' | 'cheque' | 'transfer' | 'other';
export type WarningType = 'none' | 'weekend_pair_booking' | 'full_weekend_booking';
export type PaymentProviderInfo = Square.PaymentResponse | Stripe.PaymentIntent;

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
    quantity: number,
    taxable?: boolean
}

export interface Invoice {
    id?: string,
    reservation_session_id?: string,
    reservation_id?: string,
    discount: number,
    amount_paid: number,
    amount_remaining: number,
    total_excluding_tax: number,
    total: number,
    tax: number,
    taxes: { taxe: Taxe, amount: number }[],
    status: InvoiceStatus,
    short_id?: number,
    line_items: LineItem[],
    hosted_invoice_url?: string,
    customer?: Customer,
    creation_date?: Date,
    payments?: Payment[]
}

export interface Payment {
    id?: string,
    invoice_id: string,
    reservation_id?: string,
    description?: string,
    payment_source: PaymentSource,
    payment_amount: number,
    payment_refund_amount?: number,
    transaction_id?: string,
    creation_date?: Date,
    refund_date?: Date,
    provider_payment_info?: PaymentProviderInfo
}

export interface Reservation extends Schedule {
    id?: string,
    ref?: number,
    reservation_session_id?: string,
    resource_id: string,
    resource?: Resource,
    resource_type_id: string,
    customer: Customer,
    card_ids: string[],
    note: string,
    invoice_id?: string,
    invoice?: Invoice,
    stripe_session_id?: string,
    status: ReservationStatus,
    creation_date?: Date,
    team_id?: string,
    approved_policy?: string,
    language?: string,
    search_params?: any,
    reminder_sent?: boolean,
    adult_count?: number,
    child_count?: number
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
    invoice_id?: string,
    invoice?: Invoice,
    policy?: Policy,
    approved_policy?: string,
    language?: string,
    search_params?: any,
    line_items?: LineItem[],
    adult_count?: number,
    child_count?: number,
    warning?: WarningType
}

export interface ReservationAvailableResource extends Resource {
    unitPrice: number,
    weekendPrice: number,
    schedule_pricing_model_id: string
}