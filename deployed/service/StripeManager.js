"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.refundPayment = exports.retriveInvoice = exports.retrieveCampFieldSession = exports.createPaymentIntent = exports.createSession = exports.init = exports.endpoint = void 0;
const stripe_1 = __importDefault(require("stripe"));
const moment_1 = __importDefault(require("moment"));
const config_1 = __importDefault(require("../config"));
const Logger_1 = __importDefault(require("../tools/Logger"));
let stripe = null;
let loadedPrivateKey = '';
let loadedWebhookUrl = '';
exports.endpoint = null;
const checkConfigs = async () => {
    try {
        let webhookUrl = config_1.default.fromDb.payment.stripe?.webhookUrl;
        const regex = /\/api\/stripe\/webhook\/?$/;
        if (!regex.test(webhookUrl))
            webhookUrl = webhookUrl?.endsWith('/') ? webhookUrl + 'api/stripe/webhook' : webhookUrl + '/api/stripe/webhook';
        if (config_1.default.fromDb.payment.stripe?.privateKey != loadedPrivateKey) {
            stripe = new stripe_1.default(config_1.default.fromDb.payment.stripe?.privateKey);
            loadedPrivateKey = config_1.default.fromDb.payment.stripe?.privateKey;
        }
        if (!stripe) {
            throw new Error('Stripe client not initialized');
        }
        if (webhookUrl != loadedWebhookUrl) {
            let webhookFound = false;
            const webhookEndpoints = await stripe.webhookEndpoints.list({});
            for (let webhook of webhookEndpoints.data) {
                webhookFound;
                if (webhook.url === webhookUrl)
                    exports.endpoint = webhook;
                else if (webhook.url.includes('ngrok'))
                    await stripe.webhookEndpoints.del(webhook.id);
            }
            if (!exports.endpoint) {
                exports.endpoint = await stripe.webhookEndpoints.create({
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
    }
    catch (error) {
        Logger_1.default.error("Stripe initialization failed: ", error);
    }
};
const init = () => {
    if (config_1.default.fromDb.payment.platform === 'stripe') {
        try {
            checkConfigs();
        }
        catch (err) {
        }
    }
};
exports.init = init;
const createSession = async (formData, returnUrl, pricingModel, startDate, quantity, reservationSession) => {
    checkConfigs();
    let line_items = []; //createLineItems(pricingModel, startDate, quantity);
    let stripeLineItems = []; //cleanLineItems(line_items) as any;
    if (!stripe)
        throw new Error('Stripe client not initialized');
    const session = await stripe.checkout.sessions.create({
        invoice_creation: {
            enabled: true,
            invoice_data: {
                description: "Réservation de " + (0, moment_1.default)(reservationSession.start_date).format("YYYY-MM-DD") + " À " +
                    (0, moment_1.default)(reservationSession.end_date).format("YYYY-MM-DD"),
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
};
exports.createSession = createSession;
const createPaymentIntent = async (amount, reservationSessionId) => {
    checkConfigs();
    if (!stripe)
        throw new Error('Stripe client not initialized');
    return await stripe.paymentIntents.create({
        amount,
        currency: config_1.default.fromDb.payment.currency,
        metadata: {
            reservation_session_id: reservationSessionId,
        },
    });
};
exports.createPaymentIntent = createPaymentIntent;
const retrieveCampFieldSession = async (sessionId) => {
    checkConfigs();
    if (!stripe)
        throw new Error('Stripe client not initialized');
    return await stripe.checkout.sessions.retrieve(sessionId);
};
exports.retrieveCampFieldSession = retrieveCampFieldSession;
const retriveInvoice = async (customerId) => {
    checkConfigs();
    if (!stripe)
        throw new Error('Stripe client not initialized');
    return await stripe.invoices.search({
        query: `customer:"${customerId}"`,
    });
};
exports.retriveInvoice = retriveInvoice;
exports.default = stripe;
const refundPayment = async (transaction_id, amount) => {
    checkConfigs();
    if (!stripe)
        throw new Error('Stripe client not initialized');
    const refund = await stripe.refunds.create({
        payment_intent: transaction_id,
        amount: amount, // en cents, optionnel pour remboursement total
    });
    return refund;
};
exports.refundPayment = refundPayment;
//# sourceMappingURL=StripeManager.js.map