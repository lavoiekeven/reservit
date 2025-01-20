import { Resource } from "./Resource";

export interface CampField extends Resource {
    water: boolean,
    electricity: number,
    length: number,
    sewers: boolean,
    unitPrice?: number,
    schedule_pricing_model_id?: String
}