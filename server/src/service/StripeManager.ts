import { PricingModel } from '../types/PricingModel';
import Stripe from 'stripe';
import { Customer, ReservationSession } from '../types/Reservation';
import moment from 'moment';
import configs from '../config';

const stripe = new Stripe(configs.stripe.privateKey);
export let endpoint: Stripe.WebhookEndpoint | null = null;

const createWebhook = async () => {
    const webhookEndpoints = await stripe.webhookEndpoints.list({});
    for (let webhook of webhookEndpoints.data) {
        if (webhook.url.indexOf('api/stripe/webhook') > -1)
            await stripe.webhookEndpoints.del(webhook.id);
    }

    endpoint = await stripe.webhookEndpoints.create({
        url: configs.stripe.webhookUrl,
        enabled_events: [
            'payment_intent.payment_failed',
            'payment_intent.succeeded',
            'invoice.created',
            'refund.created',
            'application_fee.created'
        ],
    });
}
createWebhook();


const getOrCreateCampFieldProduct = async (pricingModel: PricingModel) => {
    let res = await stripe.products.list({ active: true, });

    for (let product of res.data) {
        if (product.metadata.pricingModel_id == pricingModel.id && product.metadata.price == pricingModel!.default_unit_price.toString()) {
            return product;
        }
    }

    let product = await stripe.products.create({
        name: pricingModel!.name,
        metadata: {
            pricingModel_id: pricingModel!.id,
            price: pricingModel!.default_unit_price
        },
        default_price_data: {
            currency: 'CAD',
            unit_amount: pricingModel!.default_unit_price * 100,
        },
    });

    return product;
}

export const createCampFieldSession = async (formData: Customer, returnUrl: string, pricingModel: PricingModel, quantity: number,
    reservationSession: ReservationSession) => {

    const campFieldproduct = await getOrCreateCampFieldProduct(pricingModel);

    const session = await stripe.checkout.sessions.create({
        invoice_creation:
        {
            enabled: true,
            invoice_data: {
                description: "Réservation de " + moment(reservationSession.start_date).format("YYYY-MM-DD") + " À " +
                    moment(reservationSession.end_date).format("YYYY-MM-DD"),
                metadata: {
                    reservation_session_id: reservationSession.id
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
        line_items: [
            {
                price: campFieldproduct.default_price as string,
                quantity: quantity,
            },
        ],
        customer_email: formData.email,
        payment_method_types: [
            "card"
        ],
        allow_promotion_codes: true,
        mode: 'payment',
        return_url: returnUrl + '?session_id={CHECKOUT_SESSION_ID}',
        automatic_tax: { enabled: true }
    });
    return session;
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