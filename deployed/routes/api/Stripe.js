"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const config_1 = __importDefault(require("../../config"));
const db_1 = __importDefault(require("../../db"));
const StripeManager = __importStar(require("../../service/StripeManager"));
const Logger_1 = __importDefault(require("../../tools/Logger"));
const PaymentManager_1 = require("../../service/PaymentManager");
const router = (0, express_1.Router)();
const paymentIntentSucceeded = async (paymentIntent, client) => {
    await (0, PaymentManager_1.confirmReservationPayment)({
        paymentSource: 'stripe',
        reservationSessionId: paymentIntent.metadata.reservation_session_id,
        paymentResult: paymentIntent
    }, client);
};
/*const invoiceCreated = async (invoice: Stripe.Invoice, client: PoolClient) => {

    let reservation = await db.reservations.findOne({ reservation_session_id: invoice.metadata.reservation_session_id }, client);
    if (reservation) {
        reservation.invoice = invoice as any;
        reservation.payment_total = invoice.total;
        reservation.payment_deposit = invoice.amount_paid;
        reservation.payment_taxes = invoice.tax;

        if (invoice.amount_remaining === 0)
            reservation.payment_status = 'paid';
        else if (invoice.amount_paid > 0)
            reservation.payment_status = 'unpaid_with_deposit';
        else
            reservation.payment_status = 'unpaid';

        await db.reservations.update(reservation, { id: reservation.id }, client);

        db.reservationPaymentHistory.insert({
            reservation_id: reservation.id,
            payment_source: 'stripe',
            payment_amount: reservation.payment_deposit,
            creation_date: new Date()
        }, client);

        let resource = await db.resources.findOne({ id: reservation.resource_id }, client);

        try {
            let notification = await db.notifications.findOne({ type: "confirmation" }, client);

            let subject = notification.subject;

            let htmlContent = notification.content_html;
            htmlContent = replacePlaceholders(htmlContent, {
                reservation: reservation,
                resource: resource
            });

            sendHtmlMail({
                emails: [reservation.customer.email],
                subject: subject,
                htmlText: htmlContent,
                cciEmails: notification.cc_emails ? notification.cc_emails : []
            });
        } catch (err) { }

        if (moment(reservation.start_date).isSame(moment(), 'day')) {
            try {
                let Notification = await db.notifications.findOne({ type: "internal_last_minute_reservation" }, client);
                let subject = Notification.subject;
                let htmlContent = Notification.content_html;
                htmlContent = replacePlaceholders(htmlContent, {
                    reservation: reservation,
                    resource: resource
                });
                sendHtmlMail({
                    emails: Notification.to_emails,
                    subject: subject,
                    htmlText: htmlContent,
                    cciEmails: Notification.cc_emails ? Notification.cc_emails : []
                });
            } catch (err) { }
        }
    }
}*/
router.get('/public_key', (req, res) => {
    res.json({ publicKey: config_1.default.fromDb.payment.stripe?.publicKey });
});
router.post('/webhook', async (req, res) => {
    const event = req.body;
    Logger_1.default.info("Receive Stripe feedback.");
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        // Handle the event
        if (event.type == 'payment_intent.succeeded') {
            const paymentIntent = event.data.object;
            await paymentIntentSucceeded(paymentIntent, client);
        }
        /*else if (event.type == 'invoice.created') {
            const invoice: Stripe.Invoice = event.data.object;
            await invoiceCreated(invoice, client);
        }*/
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
    }
    finally {
        if (client)
            client.release();
    }
    // Return a response to acknowledge receipt of the event
    res.json({ received: true });
});
router.post('/create-payment-intent', async (req, res) => {
    const { reservationSessionId, customer } = req.body;
    Logger_1.default.info("Receive Stripe feedback.");
    let client = null;
    try {
        client = await db_1.default.getConnection();
        let reservationSession = await db_1.default.reservationSessions.findOne({ id: reservationSessionId }, client);
        if (!reservationSession)
            return res.status(404).json({ error: 'Reservation session not found' });
        if (customer && !reservationSession.customer) {
            reservationSession.customer = customer;
            await db_1.default.reservationSessions.update(reservationSession, { id: reservationSession.id }, client);
        }
        let invoice = await db_1.default.invoices.findOne({ id: reservationSession.invoice_id }, client);
        if (!invoice)
            return res.status(404).json({ error: 'Invoice not found' });
        let amount = invoice.amount_remaining;
        let paymentIntent = await StripeManager.createPaymentIntent(amount, reservationSessionId);
        res.json({ clientSecret: paymentIntent.client_secret });
    }
    catch (err) {
        Logger_1.default.error(err);
        res.json({ error: true });
    }
    finally {
        if (client)
            client.release();
    }
});
exports.default = router;
//# sourceMappingURL=Stripe.js.map