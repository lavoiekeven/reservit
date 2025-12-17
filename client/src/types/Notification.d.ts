export type NotificationType = "confirmation" |
    "reminder" |
    "cancellation" |
    "internal_daily_new_reservations" |
    "internal_last_minute_reservation";

export interface Notification {
    id?: string,
    enabled?: boolean,
    type: NotificationType,
    resource_type_id?: string,
    subject: string,
    content_html: string
    cc_emails: string[],
    to_emails: string[],
    reminder_delay_days?: number
}