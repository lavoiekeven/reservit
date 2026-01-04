import { Schedule } from "./ScheduleAvailability";

export interface Taxe {
    name: string,
    licenceNumber?: string,
    fixed_price?: number | null,
    ratio_price?: number | null
}

export interface CustomFee extends Taxe {
    taxable?: boolean
}

export interface CustomPrice {
    start_date: Date,
    end_date: Date,
    unit_price: number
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
    require_weekend_pair_booking?: boolean,
    require_full_weekend_booking?: boolean,
    weekend_price?: number,
    custom_unit_prices: CustomPrice[],
    custom_fees: CustomFee[],
    creation_date?: Date,
    team_id?: string,
    policy_id?: string,
    included_adult_count?: number,
    included_child_count?: number
    additional_adult_price?: number,
    additional_child_price?: number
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