import { PricingModel } from './../../types/PricingModel';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/JwtTool'
const router = Router();
import db from '../../db';
import { PaymentHistory, Reservation, Invoice } from '../../types/Reservation';
import * as ScheduleManager from '../../service/ScheduleManager'
import { PoolClient } from 'pg';
import { equalDateTime } from '../../tools/CompareHelper';
import logger from '../../tools/Logger';
//import { makeInvoice, updateInvoice } from '../../tools/InvoiceCreator';
import moment from 'moment';

/*router.get('/invoice/recalculate', authenticateJWT, async (req: Request, res: Response) => {
    let resource_id: string = req.query.resource_id as string;
    let duration: number = parseInt(req.query.duration as string);
    let startDate = moment(req.query.start_date as string);
    let paymentStatus: PaymentStatus = 'unpaid';

    if (req.query.paymentStatus)
        paymentStatus = req.query.paymentStatus as PaymentStatus

    let paymentDeposit = 0;
    if (req.query.paymentDeposit)
        paymentDeposit = parseInt(req.query.paymentDeposit as string);


    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();

        let resource = await db.resources.findOne({ id: resource_id }, client);
        let pricingModel: PricingModel | null = null;
        for (let pricingModelId of resource.pricing_model_ids) {
            let pm = await db.pricingModels.findOne({ id: pricingModelId }, client);
            if (moment(pm.start_date) <= startDate && moment(pm.end_date) >= startDate)
                pricingModel = pm;
        }

        let invoice: any = {};
        if (pricingModel) {
            invoice = makeInvoice(pricingModel, startDate.toDate(), duration, paymentStatus, paymentDeposit);
            res.json(invoice);
        }
        else
            res.status(StatusCodes.NOT_FOUND).json({ error: 'Pricing model not found' });
    }
    catch (err: any) {
        logger.error(err);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});*/

/*router.post('/invoice', authenticateJWT, async (req: Request, res: Response) => {
    let invoice = req.body.invoice as Invoice;
    let paymentStatus = req.body.paymentStatus as PaymentStatus;

    let client: null | PoolClient = null;
    try {

        if (invoice) {
            invoice = updateInvoice(invoice, paymentStatus);
            res.json(invoice);
        }
        else
            res.status(StatusCodes.NOT_FOUND).json({ error: 'Invoice not found' });
    }
    catch (err: any) {
        logger.error(err);
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});*/

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (req.params.id) {
            let reservation = await db.reservations.findOne({ id: req.params.id }, client);

            if (reservation.invoice_id)
                reservation.invoice = await db.invoices.findOne({ id: reservation.invoice_id }, client);

            return res.json(reservation);
        }
        else {
            req.query.status = { $ne: 'canceled' };
            let reservations = await db.reservations.find(req.query, null, client);

            for (let reservation of reservations) {
                reservation.resource = await db.resources.findOne({ id: reservation.resource_id }, client);
                if (reservation.invoice_id)
                    reservation.invoice = await db.invoices.findOne({ id: reservation.invoice_id }, client);
            }

            res.json(reservations);
        }
        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

/*router.post('/payment/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let payment: PaymentHistory = req.body.payment;
    let invoice: Invoice | undefined = req.body.invoice;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (req.params.id) {
            let reservation = await db.reservations.findOne({ id: req.params.id }, client);
            if (reservation) {
                const paymentHistories = await db.reservationPaymentHistory.find({ reservation_id: reservation.id }, { creation_date: 1 }, client);

                reservation.payment_deposit = payment.payment_amount;
                for (let paymentHistory of paymentHistories)
                    reservation.payment_deposit += paymentHistory.payment_amount;

                if (reservation.payment_deposit === reservation.payment_total)
                    reservation.payment_status = 'paid';
                else if (reservation.payment_deposit > 0)
                    reservation.payment_status = 'unpaid_with_deposit';
                else
                    reservation.payment_status = 'unpaid';

                if (!invoice && reservation.invoice)
                    invoice = reservation.invoice;

                if (invoice) {
                    invoice.amount_paid = reservation.payment_deposit;
                    invoice.amount_remaining = reservation.payment_total - reservation.payment_deposit;
                    invoice.status = reservation.payment_status;
                    reservation.invoice = invoice;
                }

                await db.reservations.update(reservation, { id: reservation.id }, client);
                await db.reservationPaymentHistory.insert({ payment }, client);
                //reservation.payment_history = await db.reservationPaymentHistory.find({ reservation_id: reservation.id }, { creation_date: 1 }, client);

                res.json(reservation);

                await client.query('COMMIT');
            }
            else
                res.status(StatusCodes.NOT_FOUND).json({ error: 'Reservation not found' });
        }
        else
            return res.status(StatusCodes.BAD_REQUEST).json({ error: "No Id" });

    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});*/

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let reservation: Reservation = req.body;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        //delete unwanted values
        delete reservation.resource;

        const invoice = reservation.invoice;
        delete reservation.invoice;

        if (reservation.id) {
            let oldReservation = await db.reservations.findOne({ id: reservation.id }, client);
            if (oldReservation) {
                await db.reservations.update(reservation, { id: reservation.id }, client);
                if (!equalDateTime(oldReservation.start_date, reservation.start_date) || !equalDateTime(oldReservation.end_date, reservation.end_date)) {
                    ScheduleManager.updateResourceSchedules(reservation.resource_id, client);

                    if (oldReservation.resource_id != reservation.resource_id)
                        ScheduleManager.updateResourceSchedules(oldReservation.resource_id, client);
                }
            }
            else
                throw new Error('Reservation not found');
        }
        else {
            if (reservation.id !== undefined)
                delete reservation.id;
            reservation = await db.reservations.insert(reservation, client);
            ScheduleManager.addReservationToSchedule(reservation, client);

        }

        if (invoice) {
            invoice.reservation_id = reservation.id;
            invoice.customer = reservation.customer;

            if (invoice.id)
                reservation.invoice = await db.invoices.update(invoice, { id: invoice.id }, client);
            else
                reservation.invoice = await db.invoices.insert(invoice, client);

            await db.reservations.update({ invoice_id: reservation.invoice.id }, { id: reservation.id }, client);
            reservation.invoice_id = reservation.invoice.id;
        }

        res.json(reservation);

        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (req.params.id) {
            const reservation = await db.reservations.findOne({ id: req.params.id }, client);
            reservation.status = 'canceled';

            let sqlRes = await db.reservations.update(reservation, { id: req.params.id }, client);
            if (reservation)
                await ScheduleManager.removeReservationFromSchedule(reservation, client);
            res.status(StatusCodes.OK).send('Done');
        }
        else
            return res.status(StatusCodes.BAD_REQUEST).json({ error: "No Id" });
        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});


export default router;
