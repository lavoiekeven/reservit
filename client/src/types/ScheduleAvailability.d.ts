export interface Schedule {
    start_date: Date | string,
    end_date: Date | string,
}

export interface ScheduleAvailability extends Schedule {
    id?: string,
    resource_id: string,
    resource_type_id: string,
    allow_online_reservation: boolean,
    pricing_model_id: string,
    creation_date?: Date,
    team_id?: string
}