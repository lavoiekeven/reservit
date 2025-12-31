import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { PoolClient } from 'pg';
import db from '../../db';
import { authenticateJWT } from '../../tools/JwtTool';
import logger from '../../tools/Logger';
import { PricingModel } from '../../types/PricingModel';
const router = Router();
//import { makeInvoice, updateInvoice } from '../../tools/InvoiceCreator';
import moment from 'moment';
import { createInvoice, updateInvoice } from '../../tools/InvoiceCreator';
import { Invoice } from '../../types/Reservation';

router.post('/recalculate', authenticateJWT, async (req: Request, res: Response) => {
    let resource_id: string = req.body.resource_id as string;
    let duration: number = parseInt(req.body.duration as string);
    let startDate = moment(req.body.start_date as string);
    let adultCount: number = req.body.adultCount ? parseInt(req.body.adultCount as string) : 0;
    let childCount: number = req.body.childCount ? parseInt(req.body.childCount as string) : 0;
    let invoice = req.body.invoice as Invoice;

    if (invoice) {
        invoice = updateInvoice(invoice);
        res.json(invoice);
        return;
    }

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

        if (pricingModel) {
            const invoice = createInvoice({

                pricingModel,
                startDate: startDate.toDate(),
                quantity: duration,
                adultCount,
                childCount
            });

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
});

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    const { fromDate, toDate } = req.query;

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();

        if (req.params.id) {
            let invoice = await db.invoices.findOne({ id: req.params.id }, client);

            if (invoice)
                invoice.payments = await db.payments.find({ invoice_id: req.params.id }, { creation_date: 1 }, client);

            return res.json(invoice);
        }
        else {
            let params: any = {};

            if (fromDate)
                params.creation_date = { $gte: moment(fromDate as string).startOf('day').toDate() };
            if (toDate)
                params.creation_date = { ...(params.creation_date || {}), $lte: moment(toDate as string).endOf('day').toDate() };

            let invoices = await db.invoices.find(params, { creation_date: 1 }, client);

            for (let invoice of invoices) {
                invoice.payments = await db.payments.find({ invoice_id: invoice.id }, { creation_date: 1 }, client);
            }

            res.json(invoices);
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

export default router;
