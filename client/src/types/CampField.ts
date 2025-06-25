import { ReservationAvailableResource } from "./Reservation";

export interface CampField extends ReservationAvailableResource {
    water: boolean,
    electricity: number,
    length: number,
    sewers: boolean,
}