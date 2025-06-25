import { PricingModel } from '../types/PricingModel';
import Stripe from 'stripe';
import { Customer, Invoice, ReservationSession } from '../types/Reservation';
import moment from 'moment';
import configs from '../config';
import { create } from 'lodash';
import { createLineItems } from '../tools/InvoiceCreator';

const stripe = new Stripe(configs.fromDb.stripe.privateKey);
export let endpoint: Stripe.WebhookEndpoint | null = null;

const createWebhook = async () => {

    let webhookFound = false;
    const webhookEndpoints = await stripe.webhookEndpoints.list({});
    for (let webhook of webhookEndpoints.data) {
        webhookFound
        if (webhook.url === configs.fromDb.stripe.webhookUrl)
            endpoint = webhook;
        else if (webhook.url.includes('ngrok'))
            await stripe.webhookEndpoints.del(webhook.id);
    }

    if (!endpoint) {
        endpoint = await stripe.webhookEndpoints.create({
            url: configs.fromDb.stripe.webhookUrl,
            enabled_events: [
                'payment_intent.payment_failed',
                'payment_intent.succeeded',
                'invoice.created',
                'refund.created',
                'application_fee.created'
            ],
        });
    }
}
createWebhook();

export const createSession = async (formData: Customer, returnUrl: string, pricingModel: PricingModel, startDate: Date, quantity: number,
    reservationSession: ReservationSession) => {

    let line_items = createLineItems(pricingModel, startDate, quantity);
    const session = await stripe.checkout.sessions.create({
        invoice_creation:
        {
            enabled: true,
            invoice_data: {
                description: "Réservation de " + moment(reservationSession.start_date).format("YYYY-MM-DD") + " À " +
                    moment(reservationSession.end_date).format("YYYY-MM-DD"),
                metadata: {
                    reservation_session_id: reservationSession.id,
                },
            }
        },
        payment_intent_data: {
            metadata: {
                reservation_session_id: reservationSession.id,
                customer_email: formData.email,
                customer_first_name: formData.first_name,
                customer_last_name: formData.last_name,
                customer_phone: formData.phone,
                line_items: JSON.stringify(line_items),
            },
        },

        ui_mode: 'embedded',
        line_items,
        customer_email: formData.email,
        payment_method_types: [
            "card"
        ],
        allow_promotion_codes: true,
        mode: 'payment',
        return_url: returnUrl + '?reservation_session_id=' + reservationSession.id,
        automatic_tax: { enabled: true }
    });
    return [session, line_items];
}

export const retrieveCampFieldSession = async (sessionId: string) => {
    return await stripe.checkout.sessions.retrieve(sessionId as string);
}

export const retriveInvoice = async (customerId: string) => {
    return await stripe.invoices.search({
        query: `customer:"${customerId}"`,
    });
}

export default stripe;