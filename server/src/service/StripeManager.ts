import { PricingModel } from '../types/PricingModel';
import Stripe from 'stripe';
import { Customer, Invoice, ReservationSession } from '../types/Reservation';
import moment from 'moment';
import configs from '../config';
import logger from '../tools/Logger';

let stripe: Stripe | null = null;
let loadedPrivateKey = '';
let loadedWebhookUrl = '';
export let endpoint: Stripe.WebhookEndpoint | null = null;

const checkConfigs = async () => {
    try {

        let webhookUrl = configs.fromDb.payment.stripe?.webhookUrl;
        const regex = /\/api\/stripe\/webhook\/?$/;
        if (!regex.test(webhookUrl))
            webhookUrl = webhookUrl?.endsWith('/') ? webhookUrl + 'api/stripe/webhook' : webhookUrl + '/api/stripe/webhook';

        if (configs.fromDb.payment.stripe?.privateKey != loadedPrivateKey) {
            stripe = new Stripe(configs.fromDb.payment.stripe?.privateKey);
            loadedPrivateKey = configs.fromDb.payment.stripe?.privateKey;
        }

        if (webhookUrl != loadedWebhookUrl) {
            let webhookFound = false;
            const webhookEndpoints = await stripe.webhookEndpoints.list({});
            for (let webhook of webhookEndpoints.data) {
                webhookFound
                if (webhook.url === webhookUrl)
                    endpoint = webhook;
                else if (webhook.url.includes('ngrok'))
                    await stripe.webhookEndpoints.del(webhook.id);
            }

            if (!endpoint) {
                endpoint = await stripe.webhookEndpoints.create({
                    url: webhookUrl,
                    enabled_events: [
                        'payment_intent.payment_failed',
                        'payment_intent.succeeded',
                        'invoice.created',
                        'refund.created',
                        'application_fee.created'
                    ],
                });

                loadedWebhookUrl = webhookUrl;
            }
        }
    } catch (error) {
        logger.error("Stripe initialization failed: ", error);
    }
}

export const init = () => {
    if (configs.fromDb.payment.platform === 'stripe')
        checkConfigs();
}

export const createSession = async (formData: Customer, returnUrl: string, pricingModel: PricingModel, startDate: Date, quantity: number,
    reservationSession: ReservationSession) => {

    checkConfigs();

    let line_items: any = [];//createLineItems(pricingModel, startDate, quantity);
    let stripeLineItems: any = [];//cleanLineItems(line_items) as any;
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
            },
        },

        ui_mode: 'embedded',
        line_items: stripeLineItems,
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

export const createPaymentIntent = async (amount: number, reservationSessionId: string) => {
    checkConfigs();
    return await stripe.paymentIntents.create({
        amount,
        currency: configs.fromDb.payment.currency,
        metadata: {
            reservation_session_id: reservationSessionId,
        },
    });
}

export const retrieveCampFieldSession = async (sessionId: string) => {
    checkConfigs();

    return await stripe.checkout.sessions.retrieve(sessionId as string);
}

export const retriveInvoice = async (customerId: string) => {
    checkConfigs();

    return await stripe.invoices.search({
        query: `customer:"${customerId}"`,
    });
}

export default stripe;

export const refundPayment = async (transaction_id: string, amount: any) => {
    checkConfigs();

    const refund = await stripe.refunds.create({
        payment_intent: transaction_id,
        amount: amount, // en cents, optionnel pour remboursement total
    });

    return refund;
}
