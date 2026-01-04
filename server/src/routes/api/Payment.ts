import { Invoice } from './../../types/Reservation.d';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import db from '../../db';
import * as squareManager from '../../service/SquareManager';
import * as stripeManager from '../../service/StripeManager';
import { applyPaymentToInvoice, applyRefundToInvoice } from '../../tools/InvoiceCreator';
import { authenticateJWT } from '../../tools/JwtTool';
import logger from '../../tools/Logger';
import { bigIntToNumber } from '../../tools/Serializer';
import { Payment } from '../../types/Reservation';
const router = Router();

router.post('/pay', authenticateJWT, async (req: Request, res: Response) => {
    const { invoiceId, reservationId, amount, source, squareToken, squareVerifiedBuyer, description } = req.body;

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();

        if (invoiceId) {

            let invoice = await db.invoices.findOne({ id: invoiceId }, client);
            if (!invoice)
                return res.status(StatusCodes.NOT_FOUND).json({ error: 'Invoice not found' });

            let paymentDone = false;
            let paymentResult: any = null;
            let transactionId: string = '';
            const paymentId = crypto.randomUUID();

            if (source === 'square') {
                paymentResult = await squareManager.createPayment(paymentId, invoice.id, squareToken.token, amount);
                paymentResult = bigIntToNumber(paymentResult);
                transactionId = paymentResult.payment?.id;
                paymentDone = paymentResult.payment != null;
            }
            else if (source === 'cash') {
                paymentDone = true;
            }

            if (paymentDone) {
                invoice = applyPaymentToInvoice(invoice, amount);

                let payment: Payment = {
                    id: paymentId,
                    invoice_id: invoice.id,
                    reservation_id: reservationId,
                    payment_source: source,
                    payment_amount: amount,
                    transaction_id: transactionId,
                    provider_payment_info: paymentResult
                };
                await db.payments.insert(payment, client);
                await db.invoices.update(invoice, { id: invoice.id }, client);

                return res.json({ invoice, payment });
            }
            else
                return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Payment failed' });
        }
    }
    catch (err: any) {
        logger.error(err);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.post('/refund', authenticateJWT, async (req: Request, res: Response) => {
    const { paymentId, amount } = req.body;

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();

        let payment = await db.payments.findOne({ id: paymentId }, client);
        if (!payment)
            return res.status(StatusCodes.NOT_FOUND).json({ error: 'Payment not found' });

        let refundDone = false;

        if (payment.payment_source === 'square') {
            const refundResult = await squareManager.refundPayment(payment.transaction_id, amount);
            refundDone = refundResult.refund != null;
        }
        else if (payment.payment_source === 'stripe') {
            const refundResult = await stripeManager.refundPayment(payment.transaction_id, amount);
            refundDone = refundResult.amount > 0;
        }
        else if (payment.payment_source === 'cash') {
            refundDone = true;
        }

        if (refundDone) {

            await db.payments.update({ payment_refund_amount: (payment.payment_refund_amount ?? 0) + amount, refund_date: new Date() }, { id: payment.id }, client);

            if (payment.invoice_id) {
                let invoice = await db.invoices.findOne({ id: payment.invoice_id }, client);
                if (invoice) {
                    invoice = applyRefundToInvoice(invoice, amount);
                    await db.invoices.update(invoice, { id: invoice.id }, client);
                }
            }

            return res.json({ success: true });
        }
        else
            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Refund failed' });


    }
    catch (err: any) {
        logger.error(err);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

export default router;
