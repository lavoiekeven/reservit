
export interface Notification {
    id?: string,
    type: "confirmation" | "reminder" | "cancellation",
    resource_type_id?: string,
    subject: {
        fr: string,
        en: string
    },
    content_html: {
        fr: string,
        en: string
    },
    sender_email: string,
    cc_email: string,
}