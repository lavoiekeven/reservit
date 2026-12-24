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
exports.cleanUnattachedInvoices = exports.confirmReservationPayment = void 0;
const db_1 = __importDefault(require("../db"));
const InvoiceCreator_1 = require("../tools/InvoiceCreator");
const Serializer_1 = require("../tools/Serializer");
const NotificationManager_1 = require("./NotificationManager");
const ScheduleManager = __importStar(require("./ScheduleManager"));
const crypto_1 = __importDefault(require("crypto"));
const config_1 = __importDefault(require("../config"));
const confirmReservationPayment = async (params, client) => {
    let { paymentId, reservationSessionId, reservationSession, paymentResult, invoice, customer, paymentSource } = params;
    const newReservationId = crypto_1.default.randomUUID();
    if (!paymentId)
        paymentId = crypto_1.default.randomUUID();
    if (!reservationSession)
        reservationSession = await db_1.default.reservationSessions.findOne({ id: reservationSessionId }, client);
    if (!invoice)
        invoice = await db_1.default.invoices.findOne({ id: reservationSession.invoice_id }, client);
    if (!customer)
        customer = reservationSession.customer;
    if (paymentResult)
        paymentResult = (0, Serializer_1.bigIntToNumber)(paymentResult);
    let paidAmount = invoice.amount_remaining;
    let transactionId = '';
    if (paymentSource === 'square') {
        paidAmount = paymentResult.payment?.amountMoney?.amount ? paymentResult.payment.amountMoney.amount : 0;
        transactionId = paymentResult.payment?.id || '';
    }
    else if (paymentSource === 'stripe') {
        paidAmount = paymentResult.amount_received;
        transactionId = paymentResult.id || '';
    }
    else if (paymentSource === 'clover') {
        paidAmount = paymentResult.amount;
        transactionId = paymentResult.id || '';
    }
    invoice = (0, InvoiceCreator_1.applyPaymentToInvoice)(invoice, paidAmount);
    invoice.reservation_id = newReservationId;
    invoice.customer = customer;
    let payment = {
        id: paymentId,
        invoice_id: invoice.id,
        reservation_id: newReservationId,
        payment_source: paymentSource,
        payment_amount: paidAmount,
        transaction_id: transactionId,
        provider_payment_info: paymentResult
    };
    await db_1.default.payments.insert(payment, client);
    await db_1.default.invoices.update(invoice, { id: invoice.id }, client);
    let resource = await db_1.default.resources.findOne({ id: reservationSession.resource_id }, client);
    let reservation = await db_1.default.reservations.findOne({ reservation_session_id: reservationSession.id }, client);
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
        };
        if (reservationSession.approved_policy)
            reservation.approved_policy = reservationSession.approved_policy;
        await ScheduleManager.addReservationToSchedule(reservation, client);
        reservation.invoice = invoice;
    }
    await (0, NotificationManager_1.sendReservationConfirmedNotification)(reservation, resource, client, true);
    return newReservationId;
};
exports.confirmReservationPayment = confirmReservationPayment;
const cleanUnattachedInvoices = async (client) => {
    const schema = config_1.default.db.schemaName;
    const result = await client.query(`update ${schema}.invoice set status = 'cancelled' where id in (select i.id from ${schema}.invoice i left join ${schema}.reservation r on r.id = i.reservation_id where i.status = 'draft')`);
};
exports.cleanUnattachedInvoices = cleanUnattachedInvoices;
//# sourceMappingURL=PaymentManager.js.map