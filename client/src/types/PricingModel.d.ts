import { Schedule } from "./ScheduleAvailability";

export interface CustomFee {
    name: string,
    fixed_price: number | null,
    ratio_price: number | null
}

export interface CustomPrice {
    start_date: Date,
    end_date: Date,
    unit_price: number
}

export interface LineItem {
    price_data: {
        unit_amount: number,
        currency: 'CAD' | 'USD',
        product_data: {
            name: string
        },
    },
    quantity: number
}

export interface PricingModel {
    id?: string,
    name: string,
    description: string,
    allow_online_reservation: boolean,
    type: "daily" | "seasonal" | "hourly",
    start_date: Date,
    end_date: Date,
    unavailable_dates: Schedule[],
    default_unit_price: number,
    custom_unit_prices: CustomPrice[],
    custom_fees: CustomFee[],
    creation_date?: Date,
    team_id?: string,
    policy_id?: string
}

export interface MarkdownContent {
    fr?: string,
    en?: string
}

export interface Policy {
    id?: string,
    name: string,
    description: string,
    markdown_content: MarkdownContent
    creation_date?: Date,
}