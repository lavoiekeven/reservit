import { PaymentSource } from './../types/Reservation.d';
import db from "../db";
import { applyPaymentToInvoice } from "../tools/InvoiceCreator";
import { bigIntToNumber } from "../tools/Serializer";
import { PaymentProviderInfo, Reservation, ReservationSession, Invoice, Payment, Customer } from "../types/Reservation";
import { sendReservationConfirmedNotification } from "./NotificationManager";
import { PoolClient } from "pg";
import * as ScheduleManager from "./ScheduleManager";
import crypto from "crypto";
import { Square } from 'square';
import { Stripe } from 'stripe';

export const confirmReservationPayment = async (params: {
    paymentSource: PaymentSource,
    paymentId?: string,
    reservationSessionId: string,
    reservationSession?: ReservationSession,
    invoice?: Invoice,
    customer?: Customer,
    paymentResult?: PaymentProviderInfo
}, client: PoolClient): Promise<string> => {

    let { paymentId, reservationSessionId, reservationSession, paymentResult, invoice, customer, paymentSource } = params;

    const newReservationId = crypto.randomUUID();

    if (!paymentId)
        paymentId = crypto.randomUUID();

    if (!reservationSession)
        reservationSession = await db.reservationSessions.findOne({ id: reservationSessionId }, client);

    if (!invoice)
        invoice = await db.invoices.findOne({ id: reservationSession.invoice_id }, client);

    if (!customer)
        customer = reservationSession.customer;

    if (paymentResult)
        paymentResult = bigIntToNumber(paymentResult) as PaymentProviderInfo;

    let paidAmount = invoice.amount_remaining;
    let transactionId = '';
    if (paymentSource === 'square') {
        paidAmount = (paymentResult.payment as Square.Payment)?.amountMoney?.amount ? paymentResult.payment.amountMoney.amount : 0;
        transactionId = (paymentResult.payment as Square.Payment)?.id || '';
    }
    else if (paymentSource === 'stripe') {
        paidAmount = (paymentResult as Stripe.PaymentIntent).amount_received;
        transactionId = (paymentResult as Stripe.PaymentIntent).id || '';
    }

    invoice = applyPaymentToInvoice(invoice, paidAmount);

    invoice.reservation_id = newReservationId;
    invoice.customer = customer;

    let payment: Payment = {
        id: paymentId,
        invoice_id: invoice.id,
        reservation_id: newReservationId,
        payment_source: paymentSource,
        payment_amount: paidAmount,
        transaction_id: transactionId,
        provider_payment_info: paymentResult
    };
    await db.payments.insert(payment, client);
    await db.invoices.update(invoice, { id: invoice.id }, client);

    let resource = await db.resources.findOne({ id: reservationSession.resource_id }, client);

    let reservation = await db.reservations.findOne({ reservation_session_id: reservationSession.id }, client);

    if (!reservation) {
        reservation = {
            id: newReservationId,
            ref: reservationSession.ref,
            reservation_session_id: reservationSession.id,
            resource_id: reservationSession.resource_id,
            resource_type_id: resource.resource_type_id,
            customer: customer,
            card_ids: [],
            note: '',
            status: 'confirmed',
            start_date: reservationSession.start_date,
            end_date: reservationSession.end_date,
            language: reservationSession.language || 'fr',
            invoice_id: invoice.id,
            adult_count: reservationSession.adult_count,
            child_count: reservationSession.child_count,
            search_params: reservationSession.search_params
        }

        if (reservationSession.approved_policy)
            reservation.approved_policy = reservationSession.approved_policy;

        await ScheduleManager.addReservationToSchedule(reservation, client);

        reservation.invoice = invoice;
    }

    await sendReservationConfirmedNotification(reservation, resource, client, true);

    return newReservationId;
}