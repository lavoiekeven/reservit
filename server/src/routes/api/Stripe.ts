import { Notification } from './../../types/Notification.d';
import { Request, Response, Router } from 'express';

import db from '../../db';
import * as ScheduleManager from '../../service/ScheduleManager';

const router = Router();

import { PoolClient } from 'pg';
import logger from '../../tools/Logger';
import { sendHtmlMail } from '../../tools/MailJet';
import { Reservation } from '../../types/Reservation';

import Stripe from 'stripe';
import configs from '../../config';
import { replacePlaceholders } from '../../tools/DocumentEditor';
import moment from 'moment';



const paymentIntentSucceeded = async (paymentIntent: Stripe.PaymentIntent, client: PoolClient) => {
    let reservationSessionId = paymentIntent.metadata.reservation_session_id;
    logger.info("Receive Stripe feedback for reservation_session_id : " + reservationSessionId);

    let payment_total = paymentIntent.amount;
    let payment_deposit = paymentIntent.amount_received;
    let payment_taxes = 0;

    let reservationSession = await db.reservationSessions.findOne({ id: reservationSessionId }, client);
    let resource = await db.resources.findOne({ id: reservationSession.resource_id }, client);

    let reservation: Reservation = {
        ref: reservationSession.ref,
        reservation_session_id: reservationSession.id,
        resource_id: reservationSession.resource_id,
        resource_type_id: resource.resource_type_id,
        customer: reservationSession.customer,
        payment_status: 'paid',
        payment_total,
        payment_deposit,
        payment_taxes,
        card_ids: [],
        note: '',
        status: 'ordered',
        start_date: reservationSession.start_date,
        end_date: reservationSession.end_date,
        language: reservationSession.language || 'fr',
    }

    if (reservationSession.approved_policy)
        reservation.approved_policy = reservationSession.approved_policy;

    if (paymentIntent.metadata.line_items)
        reservation.line_items = JSON.parse(paymentIntent.metadata.line_items);

    ScheduleManager.addReservationToSchedule(reservation, client);
}

const invoiceCreated = async (invoice: Stripe.Invoice, client: PoolClient) => {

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
                ccEmail: notification.cc_emails ? notification.cc_emails : []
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
                    ccEmail: Notification.cc_emails ? Notification.cc_emails : []
                });
            } catch (err) { }
        }
    }
}

router.get('/public_key', (req: Request, res: Response) => {
    res.json({ publicKey: configs.fromDb.stripe.publicKey });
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
        else if (event.type == 'invoice.created') {
            const invoice: Stripe.Invoice = event.data.object;
            await invoiceCreated(invoice, client);
        }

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

export default router;
