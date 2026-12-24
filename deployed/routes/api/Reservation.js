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
const ScheduleManager = __importStar(require("../../service/ScheduleManager"));
const CompareHelper_1 = require("../../tools/CompareHelper");
const JwtTool_1 = require("../../tools/JwtTool");
const Logger_1 = __importDefault(require("../../tools/Logger"));
const router = (0, express_1.Router)();
router.get('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            let reservation = await db_1.default.reservations.findOne({ id: req.params.id }, client);
            if (!reservation)
                return res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'Reservation not found' });
            if (reservation.invoice_id) {
                reservation.invoice = await db_1.default.invoices.findOne({ id: reservation.invoice_id }, client);
                if (reservation.invoice)
                    reservation.invoice.payments = await db_1.default.payments.find({ invoice_id: reservation.invoice.id }, { creation_date: 1 }, client);
            }
            if (!reservation.customer) {
                reservation.customer = { first_name: '', last_name: '', email: '', phone: '' };
            }
            return res.json(reservation);
        }
        else {
            if (req.query.allowedCancelled)
                delete req.query.allowedCancelled;
            else
                req.query.status = { $ne: 'canceled' };
            let reservations = await db_1.default.reservations.find(req.query, null, client);
            for (let reservation of reservations) {
                reservation.resource = await db_1.default.resources.findOne({ id: reservation.resource_id }, client);
                if (reservation.invoice_id)
                    reservation.invoice = await db_1.default.invoices.findOne({ id: reservation.invoice_id }, client);
            }
            res.json(reservations);
        }
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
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
router.post('/', JwtTool_1.authenticateJWT, async (req, res) => {
    let reservation = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        //delete unwanted values
        delete reservation.resource;
        const invoice = reservation.invoice;
        delete reservation.invoice;
        if (reservation.id) {
            let oldReservation = await db_1.default.reservations.findOne({ id: reservation.id }, client);
            if (oldReservation) {
                await db_1.default.reservations.update(reservation, { id: reservation.id }, client);
                if (!(0, CompareHelper_1.equalDateTime)(oldReservation.start_date, reservation.start_date) || !(0, CompareHelper_1.equalDateTime)(oldReservation.end_date, reservation.end_date) ||
                    oldReservation.resource_id != reservation.resource_id) {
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
            reservation = (await db_1.default.reservations.insert(reservation, client));
            ScheduleManager.addReservationToSchedule(reservation, client);
        }
        if (invoice) {
            invoice.reservation_id = reservation.id;
            invoice.customer = reservation.customer;
            if (invoice.payments)
                delete invoice.payments;
            if (invoice.id)
                reservation.invoice = await db_1.default.invoices.update(invoice, { id: invoice.id }, client);
            else
                reservation.invoice = await db_1.default.invoices.insert(invoice, client);
            await db_1.default.reservations.update({ invoice_id: reservation.invoice.id }, { id: reservation.id }, client);
            reservation.invoice_id = reservation.invoice.id;
        }
        res.json(reservation);
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.delete('/:id(*)', JwtTool_1.authenticateJWT, async (req, res) => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        if (req.params.id) {
            const reservation = await db_1.default.reservations.findOne({ id: req.params.id }, client);
            if (!reservation)
                return res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'Reservation not found' });
            reservation.status = 'canceled';
            let sqlRes = await db_1.default.reservations.update(reservation, { id: req.params.id }, client);
            if (reservation)
                await ScheduleManager.removeReservationFromSchedule(reservation, client);
            res.status(http_status_codes_1.StatusCodes.OK).send('Done');
        }
        else
            return res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: "No Id" });
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
exports.default = router;
//# sourceMappingURL=Reservation.js.map