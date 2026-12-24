"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const db_1 = __importDefault(require("../../db"));
const JwtTool_1 = require("../../tools/JwtTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
const router = (0, express_1.Router)();
//import { makeInvoice, updateInvoice } from '../../tools/InvoiceCreator';
const moment_1 = __importDefault(require("moment"));
const InvoiceCreator_1 = require("../../tools/InvoiceCreator");
const PaymentManager_1 = require("../../service/PaymentManager");
router.post('/recalculate', JwtTool_1.authenticateJWT, async (req, res) => {
    let resource_id = req.body.resource_id;
    let duration = parseInt(req.body.duration);
    let startDate = (0, moment_1.default)(req.body.start_date);
    let adultCount = req.body.adultCount ? parseInt(req.body.adultCount) : 0;
    let childCount = req.body.childCount ? parseInt(req.body.childCount) : 0;
    let invoice = req.body.invoice;
    let rebuildInvoice = req.body.rebuildInvoice;
    if (invoice && rebuildInvoice !== true) {
        invoice = (0, InvoiceCreator_1.updateInvoice)(invoice);
        res.json(invoice);
        return;
    }
    let client = null;
    try {
        client = await db_1.default.getConnection();
        let resource = await db_1.default.resources.findOne({ id: resource_id }, client);
        let pricingModel = null;
        for (let pricingModelId of resource?.pricing_model_ids || []) {
            let pm = await db_1.default.pricingModels.findOne({ id: pricingModelId }, client);
            if ((0, moment_1.default)(pm?.start_date) <= startDate && (0, moment_1.default)(pm?.end_date) >= startDate)
                pricingModel = pm;
        }
        if (pricingModel) {
            let newInvoice = (0, InvoiceCreator_1.createInvoice)({
                pricingModel,
                startDate: startDate.toDate(),
                quantity: duration,
                adultCount,
                childCount
            });
            if (invoice?.id) {
                newInvoice.id = invoice.id;
                newInvoice.short_id = invoice.short_id;
                newInvoice.amount_paid = invoice.amount_paid;
                newInvoice.payments = invoice.payments;
                newInvoice = (0, InvoiceCreator_1.updateInvoice)(newInvoice);
            }
            res.json(newInvoice);
        }
        else
            res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'Pricing model not found' });
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    const { fromDate, toDate } = req.query;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await (0, PaymentManager_1.cleanUnattachedInvoices)(client);
        if (req.params.id) {
            let invoice = await db_1.default.invoices.findOne({ id: req.params.id }, client);
            if (invoice)
                invoice.payments = await db_1.default.payments.find({ invoice_id: req.params.id }, { creation_date: 1 }, client);
            return res.json(invoice);
        }
        else {
            let params = {};
            if (fromDate)
                params.creation_date = { $gte: (0, moment_1.default)(fromDate).startOf('day').toDate() };
            if (toDate)
                params.creation_date = { ...(params.creation_date || {}), $lte: (0, moment_1.default)(toDate).endOf('day').toDate() };
            params.status = { $ne: 'cancelled' };
            let invoices = await db_1.default.invoices.find(params, { creation_date: 1 }, client);
            for (let invoice of invoices) {
                invoice.payments = await db_1.default.payments.find({ invoice_id: invoice.id }, { creation_date: 1 }, client);
            }
            res.json(invoices);
        }
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
exports.default = router;
//# sourceMappingURL=Invoice.js.map