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
const moment_1 = __importDefault(require("moment"));
const config_1 = __importDefault(require("../../config"));
const db_1 = __importDefault(require("../../db"));
const PaymentManager_1 = require("../../service/PaymentManager");
const mySquare = __importStar(require("../../service/SquareManager"));
const myStripe = __importStar(require("../../service/StripeManager"));
const myClover = __importStar(require("../../service/CloverManager"));
const InvoiceCreator_1 = require("../../tools/InvoiceCreator");
const Logger_1 = __importDefault(require("../../tools/Logger"));
const ResourceHelper_1 = require("../../tools/ResourceHelper");
const requestIp = require('request-ip');
const router = (0, express_1.Router)();
router.get('/info', async (req, res) => {
    let availableResourceTypes = [];
    let client = null;
    try {
        client = await db_1.default.getConnection();
        availableResourceTypes = await db_1.default.resourceTypes.find({}, { name: 1 }, client);
    }
    catch (err) {
    }
    finally {
        if (client)
            client.release();
    }
    res.status(http_status_codes_1.StatusCodes.OK).json({
        reservationType: config_1.default.fromDb.reservation.reservationType,
        reservationBackgroundImageUid: config_1.default.fromDb.reservation.backgroundImageUid,
        reservationInfoMessage: config_1.default.fromDb.reservation.infoMessage,
        availableResourceTypes,
        campsiteMapImageUid: config_1.default.fromDb.campsite?.mapImageUid,
        campsiteLicenceNumber: config_1.default.fromDb.campsite?.licenceNumber,
        companyName: config_1.default.fromDb.company.name,
        companyEmail: config_1.default.fromDb.company.email,
        companyWebsite: config_1.default.fromDb.company.website,
        companyPhone: config_1.default.fromDb.company.phone,
        companyLogoImageUid: config_1.default.fromDb.company.logoImageUid,
        paymentPlatform: config_1.default.fromDb.payment.platform,
        currency: config_1.default.fromDb.payment.currency,
        taxes: config_1.default.fromDb.payment.taxes
    });
});
let waterSpecUid = null;
let electricitySpecUid = null;
let sewersSpecUid = null;
let lengthSpecUid = null;
let campingFieldType = null;
const init = async (client) => {
    if (!waterSpecUid || !electricitySpecUid || !sewersSpecUid || !lengthSpecUid || !campingFieldType) {
        campingFieldType = await db_1.default.resourceTypes.findOne({ alias: 'campingField' }, client);
        if (campingFieldType) {
            waterSpecUid = campingFieldType.data_models.find(item => item.alias === 'rvWater')?.uuid;
            electricitySpecUid = campingFieldType.data_models.find(item => item.alias === 'rvElectricity')?.uuid;
            sewersSpecUid = campingFieldType.data_models.find(item => item.alias === 'rvSewers')?.uuid;
            lengthSpecUid = campingFieldType.data_models.find(item => item.alias === 'rvLength')?.uuid;
        }
    }
};
const resourceToCampField = async (resource, pricingModelId, client) => {
    let pricingModel = await db_1.default.pricingModels.findOne({ id: pricingModelId }, client);
    let waterSpec = resource.specs[waterSpecUid].value;
    let electricitySpec = (0, ResourceHelper_1.getElectricityAmp)(resource.specs[electricitySpecUid].value);
    let sewersSpec = resource.specs[sewersSpecUid].value;
    let lengthSpec = parseInt(resource.specs[lengthSpecUid].value);
    return {
        ...resource,
        water: waterSpec,
        electricity: electricitySpec,
        length: lengthSpec,
        sewers: sewersSpec,
        unitPrice: pricingModel.default_unit_price,
        schedule_pricing_model_id: pricingModel.id
    };
};
const resourceToReservationAvailableResource = async (resource, pricingModelId, client) => {
    let pricingModel = await db_1.default.pricingModels.findOne({ id: pricingModelId }, client);
    return {
        ...resource,
        unitPrice: pricingModel.default_unit_price,
        weekendPrice: pricingModel.weekend_price ?? 0,
        schedule_pricing_model_id: pricingModel.id
    };
};
const handleBaseReservation = async (req, res) => {
    const startDate = (0, moment_1.default)(req.query.startDate).startOf('day').toDate();
    const endDate = (0, moment_1.default)(req.query.startDate).subtract(1, 'days').endOf('day').add(parseInt(req.query.dayCount), 'days').toDate();
    let client = null;
    try {
        client = await db_1.default.getConnection();
        let filter = {
            start_date: { $lte: startDate },
            end_date: { $gte: endDate },
            allow_online_reservation: true
        };
        if (req.query.resourceTypeId)
            filter.resource_type_id = req.query.resourceTypeId;
        let scheduleAvailabilities = await db_1.default.scheduleAvailabilities.find(filter, null, client);
        let reservationAvailableResource = [];
        for (let schedule of scheduleAvailabilities) {
            let resource = await db_1.default.resources.findOne({ id: schedule.resource_id }, client);
            let campField = await resourceToReservationAvailableResource(resource, schedule.pricing_model_id, client);
            // Ensure reservation is available
            let reservationSessions = await db_1.default.reservationSessions.find({
                resource_id: resource.id,
                start_date: { $lte: endDate },
                end_date: { $gte: startDate },
                expiration_date: { $gte: new Date() },
                client_ip_address: { $ne: requestIp.getClientIp(req) }
            }, null, client);
            if (reservationSessions.length == 0)
                reservationAvailableResource.push(campField);
        }
        reservationAvailableResource.sort((a, b) => a.name.localeCompare(b.name));
        res.status(http_status_codes_1.StatusCodes.OK).json(reservationAvailableResource);
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
};
const handleCampFieldReservation = async (req, res) => {
    const { arrivalDate, rvLength, rvLengthType, rvType, serviceType, sleepCount, type, adultCount, childCount } = req.query;
    if (type != 'campingField')
        res.sendStatus(http_status_codes_1.StatusCodes.BAD_REQUEST);
    const startDate = (0, moment_1.default)(arrivalDate).startOf('day').toDate();
    const endDate = (0, moment_1.default)(arrivalDate).subtract(1, 'days').endOf('day').add(parseInt(sleepCount), 'days').toDate();
    let minLength = 0;
    let minElectricity = 0;
    let minWater = false;
    let minSewers = false;
    switch (serviceType) {
        case "service3":
            minWater = true;
            minSewers = true;
            minElectricity = 30;
            break;
        case "service2":
            minWater = true;
            minElectricity = 15;
            break;
    }
    if (rvLength)
        minLength = parseInt(rvLength);
    else if (rvLengthType) {
        switch (rvLengthType) {
            case 'rvLength15':
                minLength = 15;
                break;
            case 'rvLength25':
                minLength = 25;
                break;
            case 'rvLength35':
                minLength = 35;
                break;
            case 'rvLength50':
                minLength = 36;
                break;
        }
    }
    // Adjust to add a car length
    switch (rvType) {
        case 'rvTypeTent':
            minLength = 15;
            break;
        case 'rvTypeFifthwheel':
        case 'rvTypeTentTrailer':
        case 'rvTypeTrailer':
            minLength += 15;
            break;
        case 'rvTypeCampingCar':
            break;
    }
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await init(client);
        let scheduleAvailabilities = await db_1.default.scheduleAvailabilities.find({
            resource_type_id: campingFieldType.id,
            start_date: { $lte: startDate },
            end_date: { $gte: endDate },
            allow_online_reservation: true
        }, null, client);
        let campFields = [];
        for (let schedule of scheduleAvailabilities) {
            let resource = await db_1.default.resources.findOne({ id: schedule.resource_id }, client);
            let campField = await resourceToCampField(resource, schedule.pricing_model_id, client);
            if ((campField.water || campField.water == minWater) && (campField.sewers || campField.sewers == minSewers) && campField.electricity >= minElectricity &&
                campField.length >= minLength) {
                let reservationSessions = await db_1.default.reservationSessions.find({
                    resource_id: resource.id,
                    start_date: { $lte: endDate },
                    end_date: { $gte: startDate },
                    expiration_date: { $gte: new Date() },
                    client_ip_address: { $ne: requestIp.getClientIp(req) }
                }, null, client);
                if (reservationSessions.length == 0)
                    campFields.push(campField);
            }
        }
        campFields.sort((a, b) => a.name.localeCompare(b.name));
        res.status(http_status_codes_1.StatusCodes.OK).json(campFields);
    }
    catch (err) {
        Logger_1.default.error(err);
        return res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
};
router.get('/', async (req, res) => {
    if (config_1.default.fromDb.reservation.reservationType === 'campingField')
        handleCampFieldReservation(req, res);
    else
        handleBaseReservation(req, res);
});
router.post('/lock:id(*)', async (req, res) => {
    let { resourceId, pricingModelId, dayCount, language, adultCount, childCount } = req.body;
    const startDate = (0, moment_1.default)(req.body.startDate).startOf('day').toDate();
    const endDate = (0, moment_1.default)(req.body.startDate).subtract(1, 'days').endOf('day').add(parseInt(dayCount), 'days').toDate();
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        let warning = 'none';
        let pricingModel = await db_1.default.pricingModels.findOne({ id: pricingModelId }, client);
        if (pricingModel.require_weekend_pair_booking && dayCount < 2) {
            if ((0, moment_1.default)(startDate).day() == 5 || (0, moment_1.default)(startDate).day() == 6) {
                dayCount = 2;
                endDate.setDate(endDate.getDate() + 1);
                warning = 'weekend_pair_booking';
            }
            else if ((0, moment_1.default)(startDate).day() == 0) {
                dayCount = 2;
                if ((0, moment_1.default)() > (0, moment_1.default)(startDate).subtract(1, 'days').endOf('day'))
                    endDate.setDate(endDate.getDate() + 1);
                else
                    startDate.setDate(startDate.getDate() - 1);
                warning = 'weekend_pair_booking';
            }
        }
        if (pricingModel.require_full_weekend_booking) {
            if ((0, moment_1.default)(startDate).day() == 0) {
                startDate.setDate(startDate.getDate() - 1);
                dayCount++;
                warning = 'full_weekend_booking';
            }
            if ((0, moment_1.default)(endDate).day() == 6) {
                endDate.setDate(endDate.getDate() + 1);
                dayCount++;
                warning = 'full_weekend_booking';
            }
        }
        await db_1.default.reservationSessions.delete({ client_ip_address: requestIp.getClientIp(req) }, client);
        let reservationSessions = await db_1.default.reservationSessions.find({
            resource_id: resourceId,
            start_date: { $lte: endDate },
            end_date: { $gte: startDate },
            expiration_date: { $gte: new Date() }
        }, null, client);
        if (reservationSessions.length == 0) {
            let reservationSession = {
                resource_id: resourceId,
                client_ip_address: requestIp.getClientIp(req),
                expiration_date: (0, moment_1.default)().add(10, 'minutes').toDate(),
                start_date: startDate,
                end_date: endDate,
                pricing_model_id: pricingModelId,
                language: language || 'fr',
                search_params: req.body,
                adult_count: adultCount || 0,
                child_count: childCount || 0,
                warning
            };
            let newReservationSession = await db_1.default.reservationSessions.insert(reservationSession, client);
            if (newReservationSession) {
                if (pricingModel) {
                    var policy = await db_1.default.policies.findOne({ id: pricingModel.policy_id }, client);
                    if (policy)
                        newReservationSession.policy = policy;
                }
                var quantity = (0, moment_1.default)(reservationSession.end_date).diff((0, moment_1.default)(reservationSession.start_date), 'days');
                quantity++;
                newReservationSession.pricing_model = pricingModel;
                newReservationSession.invoice = (0, InvoiceCreator_1.createInvoice)({
                    pricingModel: pricingModel,
                    startDate: reservationSession.start_date,
                    quantity,
                    adultCount: reservationSession.adult_count,
                    childCount: reservationSession.child_count,
                });
                newReservationSession.invoice.status = 'draft';
                newReservationSession.invoice = await db_1.default.invoices.insert(newReservationSession.invoice, client);
                await db_1.default.reservationSessions.update({ invoice_id: newReservationSession.invoice.id }, { id: newReservationSession.id }, client);
                res.status(http_status_codes_1.StatusCodes.OK).json(newReservationSession);
            }
        }
        else
            res.status(http_status_codes_1.StatusCodes.CONFLICT).json({ error: 'This camp field is already reserved' });
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/approvepolicy', async (req, res) => {
    const { reservationSessionId, customer, policy } = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        await db_1.default.reservationSessions.update({ approved_policy: policy, customer }, { id: reservationSessionId }, client);
        res.send(reservationSessionId);
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/checkout', async (req, res) => {
    const { customer, redirectUrl } = req.body;
    const ipr = req.body.reservationSession;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        let reservationSession = await db_1.default.reservationSessions.findOne({ id: ipr.id }, client);
        if (reservationSession) {
            var quantity = (0, moment_1.default)(reservationSession.end_date).diff((0, moment_1.default)(reservationSession.start_date), 'days');
            quantity++;
            let pricingModel = await db_1.default.pricingModels.findOne({ id: reservationSession.pricing_model_id }, client);
            let [session, line_items] = await myStripe.createSession(customer, redirectUrl, pricingModel, reservationSession.start_date, quantity, reservationSession);
            reservationSession.stripe_session_id = session.id;
            reservationSession.customer = customer;
            await db_1.default.reservationSessions.update(reservationSession, { id: reservationSession.id }, client);
            res.send({ clientSecret: session.client_secret });
            await client.query('COMMIT');
        }
        else
            res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'Reservation session not found' });
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.post('/pay', async (req, res) => {
    const { source, card, squareToken, squareVerifiedBuyer, customer, reservationSessionId } = req.body;
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        let reservationSession = await db_1.default.reservationSessions.findOne({ id: reservationSessionId }, client);
        let invoice = await db_1.default.invoices.findOne({ id: reservationSession.invoice_id }, client);
        let paymentId = crypto.randomUUID();
        let paymentRes = null;
        if (source === 'square')
            paymentRes = await mySquare.createPayment(paymentId, invoice.id, squareToken.token, invoice.amount_remaining);
        else if (source === 'clover') {
            const cardTokenized = await myClover.tokenizeCard(card);
            paymentRes = await myClover.createPayment(invoice.id, cardTokenized, invoice.amount_remaining);
            paymentId = paymentRes.id;
        }
        let newReservationId = await (0, PaymentManager_1.confirmReservationPayment)({
            paymentSource: source,
            paymentId,
            reservationSessionId,
            reservationSession,
            paymentResult: paymentRes,
            invoice,
            customer
        }, client);
        res.send({ newReservationId });
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
        res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});
router.get('/checkout-status', async (req, res) => {
    const { reservation_session_id } = req.query;
    if (reservation_session_id) {
        let client = null;
        try {
            client = await db_1.default.getConnection();
            let reservationSession = await db_1.default.reservationSessions.findOne({ id: reservation_session_id }, client);
            if (reservationSession) {
                let reservation = await db_1.default.reservations.findOne({ reservation_session_id: reservationSession.id }, client);
                //if (reservation && session.payment_status == 'paid' || session.payment_status == 'no_payment_required') {
                if (reservation) {
                    reservation.resource = await db_1.default.resources.findOne({ id: reservation.resource_id }, client);
                    if (reservation.resource?.resource_type_id == campingFieldType?.id)
                        reservation.resource = await resourceToCampField(reservation.resource, reservationSession.pricing_model_id, client);
                    else
                        reservation.resource = await resourceToReservationAvailableResource(reservation.resource, reservationSession.pricing_model_id, client);
                    res.send({ reservation });
                }
                else
                    res.send({ reservationSession });
            }
            else
                res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'Reservation session not found' });
        }
        catch (err) {
            Logger_1.default.error(err);
            res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
        }
        finally {
            if (client)
                client.release();
        }
    }
    else
        res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: "Missing session_id" });
});
router.get('/invoice', async (req, res) => {
    const { invoiceId } = req.query;
    if (invoiceId) {
        let client = null;
        try {
            client = await db_1.default.getConnection();
            let invoice = await db_1.default.invoices.findOne({ id: invoiceId }, client);
            let reservation = null;
            if (!invoice)
                return res.status(http_status_codes_1.StatusCodes.NOT_FOUND).json({ error: 'Invoice not found' });
            if (invoice.reservation_id)
                reservation = await db_1.default.reservations.findOne({ id: invoice.reservation_id }, client);
            let payments = await db_1.default.payments.find({ invoice_id: invoice.id }, null, client);
            invoice.payments = payments;
            const publicPayments = payments.map(payment => ({
                paymentAmount: payment.payment_amount,
                paymentDate: payment.creation_date,
                paymentSource: payment.payment_source,
                refundAmount: payment.payment_refund_amount || 0,
                cardId: payment.provider_payment_info?.cardDetails?.card?.id || '',
            }));
            const publicInvoice = {
                invoiceNumber: invoice.short_id,
                invoiceUrl: '',
                company: {
                    name: config_1.default.fromDb.company.name,
                    address1: config_1.default.fromDb.company.address1,
                    address2: config_1.default.fromDb.company.address2,
                    city: config_1.default.fromDb.company.city,
                    state: config_1.default.fromDb.company.state,
                    zipcode: config_1.default.fromDb.company.zipcode,
                    country: config_1.default.fromDb.company.country,
                    phone: config_1.default.fromDb.company.phone,
                    email: config_1.default.fromDb.company.email,
                    website: config_1.default.fromDb.company.website
                },
                customer: invoice.customer,
                creationDate: invoice.creation_date,
                ReservationStartDate: reservation?.start_date,
                ReservationEndDate: reservation?.end_date,
                total_excluding_tax: invoice.total_excluding_tax,
                total: invoice.total,
                tax: invoice.tax,
                amount_paid: invoice.amount_paid,
                taxes: invoice.taxes,
                lineItems: invoice.line_items,
                payments: publicPayments
            };
            res.send({ invoice: publicInvoice });
        }
        catch (err) {
            Logger_1.default.error(err);
            res.status(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
        }
        finally {
            if (client)
                client.release();
        }
    }
    else
        res.status(http_status_codes_1.StatusCodes.BAD_REQUEST).json({ error: "Missing invoiceId" });
});
exports.default = router;
//# sourceMappingURL=Public.js.map