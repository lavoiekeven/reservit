import { Request, Response, Router } from 'express';
import { PoolClient } from 'pg';
import configs from '../../config';
import db from '../../db';
import * as StripeManager from '../../service/StripeManager';
import logger from '../../tools/Logger';
import { confirmReservationPayment } from '../../service/PaymentManager';
import Stripe from 'stripe';
const router = Router();

const paymentIntentSucceeded = async (paymentIntent: Stripe.PaymentIntent, client: PoolClient) => {

    await confirmReservationPayment({
        paymentSource: 'stripe',
        reservationSessionId: paymentIntent.metadata.reservation_session_id,
        paymentResult: paymentIntent
    }, client);

}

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

router.get('/public_key', (req: Request, res: Response) => {
    res.json({ publicKey: configs.fromDb.payment.stripe?.publicKey });
});

router.post('/webhook', async (req, res) => {
    const event = req.body;

    logger.info("Receive Stripe feedback.");

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        // Handle the event
        if (event.type == 'payment_intent.succeeded') {
            const paymentIntent: Stripe.PaymentIntent = event.data.object;
            await paymentIntentSucceeded(paymentIntent, client);
        }
        /*else if (event.type == 'invoice.created') {
            const invoice: Stripe.Invoice = event.data.object;
            await invoiceCreated(invoice, client);
        }*/

        await client.query('COMMIT');

    } catch (err: any) {
        logger.error(err);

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

    logger.info("Receive Stripe feedback.");

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();

        let reservationSession = await db.reservationSessions.findOne({ id: reservationSessionId }, client);
        if (customer && !reservationSession.customer) {
            reservationSession.customer = customer;
            await db.reservationSessions.update(reservationSession, { id: reservationSession.id }, client);
        }
        let invoice = await db.invoices.findOne({ id: reservationSession.invoice_id }, client);
        let amount = invoice.amount_remaining;

        let paymentIntent = await StripeManager.createPaymentIntent(amount, reservationSessionId);

        res.json({ clientSecret: paymentIntent.client_secret });

    } catch (err: any) {
        logger.error(err);
        res.json({ error: true });
    }
    finally {
        if (client)
            client.release();
    }
});

export default router;
