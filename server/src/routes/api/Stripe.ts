import { Request, Response, Router } from 'express';

import db from '../../db';
import * as ScheduleManager from '../../service/ScheduleManager';

const router = Router();

import { PoolClient } from 'pg';
import logger from '../../tools/Logger';
import { sendHtmlMail } from '../../tools/MailJet';
import { Reservation } from '../../types/Reservation';

import * as fs from 'fs';
import moment from 'moment';
import * as path from 'path';
import Stripe from 'stripe';
import configs from '../../config';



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
    }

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

        const htmlFilePath = path.join(configs.workingDirectory, '/template/email_confirmation.html');
        let htmlContent = fs.readFileSync(htmlFilePath, 'utf-8');
        let customerName = '';
        if (reservation.customer)
            customerName = reservation.customer.first_name + " " + reservation.customer.last_name;

        htmlContent = htmlContent.replaceAll('[customer_name]', customerName);
        htmlContent = htmlContent.replaceAll('[company_name]', configs.company.name);
        htmlContent = htmlContent.replaceAll('[company_email]', configs.company.email);
        htmlContent = htmlContent.replaceAll('[company_website]', configs.company.website);
        htmlContent = htmlContent.replaceAll('[company_phone]', configs.company.phone);
        htmlContent = htmlContent.replaceAll('[reservation_ref]', reservation.ref.toString());
        htmlContent = htmlContent.replaceAll('[reservation_start_date]', moment(reservation.start_date).format("YYYY-MM-DD"));
        htmlContent = htmlContent.replaceAll('[reservation_end_date]', moment(reservation.end_date).add(1, 'days').format("YYYY-MM-DD"));
        htmlContent = htmlContent.replaceAll('[resource_name]', resource.name);
        htmlContent = htmlContent.replaceAll('[resource_note]', resource.description);
        htmlContent = htmlContent.replaceAll('[invoice_number]', reservation.invoice.number);
        htmlContent = htmlContent.replaceAll('[invoice_url]', reservation.invoice.hosted_invoice_url);

        try {
            sendHtmlMail(reservation.customer.email, configs.email.reservationSubject, htmlContent);
        } catch (err) { }
    }
}

router.get('/public_key', (req: Request, res: Response) => {
    res.json({ publicKey: configs.stripe.publicKey });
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
