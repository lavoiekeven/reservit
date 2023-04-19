import { Schedule } from "./ScheduleAvailability";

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
    custom_unit_prices: { start_date: Date, end_date: Date, unit_price: number }[],
    creation_date?: Date,
    team_id?: string
}