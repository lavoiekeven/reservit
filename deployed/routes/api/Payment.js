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
const http_status_codes_1 = require("http-status-codes");
const db_1 = __importDefault(require("../../db"));
const squareManager = __importStar(require("../../service/SquareManager"));
const stripeManager = __importStar(require("../../service/StripeManager"));
const cloverManager = __importStar(require("../../service/CloverManager"));
const InvoiceCreator_1 = require("../../tools/InvoiceCreator");
const JwtTool_1 = require("../../tools/JwtTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
const Serializer_1 = require("../../tools/Serializer");
const router = (0, express_1.Router)();
router.post('/pay', JwtTool_1.authenticateJWT, async (req, res) => {
    const { invoiceId, reservationId, amount, source, cardToken, squareVerifiedBuyer, description } = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        if (invoiceId) {
            let invoice = await db_1.default.invoices.findOne({ id: invoiceId }, client);
            if (!invoice)
                return res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'Invoice not found' });
            let paymentDone = false;
            let paymentResult = null;
            let transactionId = '';
            let paymentId = crypto.randomUUID();
            if (source === 'square') {
                paymentResult = await squareManager.createPayment(paymentId, invoice.id, cardToken.token, amount);
                paymentResult = (0, Serializer_1.bigIntToNumber)(paymentResult);
                transactionId = paymentResult.payment?.id;
                paymentDone = paymentResult.payment != null;
            }
            else if (source === 'clover') {
                const cardTokenized = await cloverManager.tokenizeCard(cardToken);
                paymentResult = await cloverManager.createPayment(invoice.id, cardTokenized, amount);
                paymentId = paymentResult.id;
                transactionId = paymentResult.id;
                paymentDone = paymentResult.status === 'succeeded';
            }
            else if (source === 'cash') {
                paymentDone = true;
            }
            if (paymentDone) {
                invoice = (0, InvoiceCreator_1.applyPaymentToInvoice)(invoice, amount);
                let payment = {
                    id: paymentId,
                    invoice_id: invoice.id,
                    reservation_id: reservationId,
                    payment_source: source,
                    payment_amount: amount,
                    transaction_id: transactionId,
                    provider_payment_info: paymentResult
                };
                await db_1.default.payments.insert(payment, client);
                await db_1.default.invoices.update(invoice, { id: invoice.id }, client);
                return res.json({ invoice, payment });
            }
            else
                return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Payment failed' });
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
router.post('/refund', JwtTool_1.authenticateJWT, async (req, res) => {
    const { paymentId, amount } = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        let payment = await db_1.default.payments.findOne({ id: paymentId }, client);
        if (!payment)
            return res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'Payment not found' });
        let refundDone = false;
        if (payment.payment_source === 'square') {
            const refundResult = await squareManager.refundPayment(payment.transaction_id, amount);
            refundDone = refundResult.refund != null;
        }
        else if (payment.payment_source === 'stripe') {
            const refundResult = await stripeManager.refundPayment(payment.transaction_id, amount);
            refundDone = refundResult.amount > 0;
        }
        else if (payment.payment_source === 'clover') {
            const refundResult = await cloverManager.refundPayment(payment.transaction_id, amount);
            refundDone = refundResult.amount > 0;
        }
        else if (payment.payment_source === 'cash') {
            refundDone = true;
        }
        if (refundDone) {
            await db_1.default.payments.update({ payment_refund_amount: (payment.payment_refund_amount ?? 0) + amount, refund_date: new Date() }, { id: payment.id }, client);
            if (payment.invoice_id) {
                let invoice = await db_1.default.invoices.findOne({ id: payment.invoice_id }, client);
                if (invoice) {
                    invoice = (0, InvoiceCreator_1.applyRefundToInvoice)(invoice, amount);
                    await db_1.default.invoices.update(invoice, { id: invoice.id }, client);
                }
            }
            return res.json({ success: true });
        }
        else
            return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Refund failed' });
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
//# sourceMappingURL=Payment.js.map