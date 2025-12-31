import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import moment from 'moment';
import { PoolClient } from 'pg';
import configs from '../../config';
import db from '../../db';
import * as ScheduleManager from '../../service/ScheduleManager';
import { applyPaymentToInvoice, createInvoice } from '../../tools/InvoiceCreator';
import logger from '../../tools/Logger';
import { PricingModel } from '../../types/PricingModel';
import { Invoice, Payment, Reservation, ReservationAvailableResource, ReservationSession, WarningType } from '../../types/Reservation';

const requestIp = require('request-ip');

import * as mySquare from '../../service/SquareManager';
import * as myStripe from '../../service/StripeManager';
import { getElectricityAmp } from '../../tools/ResourceHelper';
import { CampField } from '../../types/CampField';
import { Resource, ResourceType } from '../../types/Resource';
import { bigIntToNumber } from '../../tools/Serializer';
import { PublicInvoice, PublicPayment } from '../../types/PublicInvoice';
import { sendReservationConfirmedNotification } from '../../service/NotificationManager';

const router = Router();

router.get('/info', async (req: Request, res: Response) => {

    let availableResourceTypes: ResourceType[] = [];

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        availableResourceTypes = await db.resourceTypes.find({}, { name: 1 }, client);
    }
    catch (err: any) {
    } finally {
        if (client)
            client.release();
    }

    res.status(StatusCodes.OK).json({
        reservationType: configs.fromDb.reservation.reservationType,
        reservationBackgroundImageUid: configs.fromDb.reservation.backgroundImageUid,
        reservationInfoMessage: configs.fromDb.reservation.infoMessage,
        availableResourceTypes,
        campsiteMapImageUid: configs.fromDb.campsite?.mapImageUid,
        campsiteLicenceNumber: configs.fromDb.campsite?.licenceNumber,
        companyName: configs.fromDb.company.name,
        companyEmail: configs.fromDb.company.email,
        companyWebsite: configs.fromDb.company.website,
        companyPhone: configs.fromDb.company.phone,
        companyLogoImageUid: configs.fromDb.company.logoImageUid,
        paymentPlatform: configs.fromDb.payment.platform
    });
});

let waterSpecUid: string | null = null;
let electricitySpecUid: string | null = null;
let sewersSpecUid: string | null = null;
let lengthSpecUid: string | null = null;
let campingFieldType: ResourceType | null = null;

const init = async (client: PoolClient) => {
    if (!waterSpecUid || !electricitySpecUid || !sewersSpecUid || !lengthSpecUid || !campingFieldType) {
        campingFieldType = await db.resourceTypes.findOne({ alias: 'campingField' }, client);

        waterSpecUid = campingFieldType.data_models.find(item => item.alias === 'rvWater')?.uuid;
        electricitySpecUid = campingFieldType.data_models.find(item => item.alias === 'rvElectricity')?.uuid;
        sewersSpecUid = campingFieldType.data_models.find(item => item.alias === 'rvSewers')?.uuid;
        lengthSpecUid = campingFieldType.data_models.find(item => item.alias === 'rvLength')?.uuid;
    }
}

const resourceToCampField = async (resource: Resource, pricingModelId: string, client: PoolClient): Promise<CampField> => {

    let pricingModel = await db.pricingModels.findOne({ id: pricingModelId }, client);

    let waterSpec: boolean = resource.specs[waterSpecUid].value;
    let electricitySpec = getElectricityAmp(resource.specs[electricitySpecUid].value);
    let sewersSpec: boolean = resource.specs[sewersSpecUid].value;
    let lengthSpec: number = parseInt(resource.specs[lengthSpecUid].value);

    return {
        ...resource,
        water: waterSpec,
        electricity: electricitySpec,
        length: lengthSpec,
        sewers: sewersSpec,
        unitPrice: pricingModel.default_unit_price,
        schedule_pricing_model_id: pricingModel.id
    }
}

const resourceToReservationAvailableResource = async (resource: Resource, pricingModelId: string, client: PoolClient): Promise<ReservationAvailableResource> => {

    let pricingModel = await db.pricingModels.findOne({ id: pricingModelId }, client);
    return {
        ...resource,
        unitPrice: pricingModel.default_unit_price,
        weekendPrice: pricingModel.weekend_price ?? 0,
        schedule_pricing_model_id: pricingModel.id
    }
}

const handleBaseReservation = async (req: Request, res: Response) => {
    const startDate = moment(req.query.startDate as string).startOf('day').toDate();
    const endDate = moment(req.query.startDate as string).subtract(1, 'days').endOf('day').add(parseInt(req.query.dayCount as string), 'days').toDate();

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();

        let filter: any = {
            start_date: { $lte: startDate },
            end_date: { $gte: endDate },
            allow_online_reservation: true
        }

        if (req.query.resourceTypeId)
            filter.resource_type_id = req.query.resourceTypeId;

        let scheduleAvailabilities = await db.scheduleAvailabilities.find(filter, null, client);

        let reservationAvailableResource: ReservationAvailableResource[] = [];

        for (let schedule of scheduleAvailabilities) {
            let resource = await db.resources.findOne({ id: schedule.resource_id }, client);

            let campField = await resourceToReservationAvailableResource(resource, schedule.pricing_model_id, client);

            // Ensure reservation is available
            let reservationSessions = await db.reservationSessions.find({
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
        res.status(StatusCodes.OK).json(reservationAvailableResource);
    }
    catch (err: any) {
        logger.error(err);

        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
};

const handleCampFieldReservation = async (req: Request, res: Response) => {
    const { arrivalDate, rvLength, rvLengthType, rvType, serviceType, sleepCount, type, adultCount, childCount } = req.query;

    if (type != 'campingField')
        res.sendStatus(StatusCodes.BAD_REQUEST);

    const startDate = moment(arrivalDate as string).startOf('day').toDate();
    const endDate = moment(arrivalDate as string).subtract(1, 'days').endOf('day').add(parseInt(sleepCount as string), 'days').toDate();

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
        minLength = parseInt(rvLength as string);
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
                minLength = 36
                break;
        }
    }

    // Adjust to add a car length
    switch (rvType) {
        case 'rvTypeTent':
            minLength = 20;
            break;
        case 'rvTypeFifthwheel':
        case 'rvTypeTentTrailer':
        case 'rvTypeTrailer':
            minLength += 20;
            break;
        case 'rvTypeCampingCar':
            break;
    }

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();

        await init(client);

        let scheduleAvailabilities = await db.scheduleAvailabilities.find({
            resource_type_id: campingFieldType.id,
            start_date: { $lte: startDate },
            end_date: { $gte: endDate },
            allow_online_reservation: true
        }, null, client);

        let campFields: CampField[] = [];

        for (let schedule of scheduleAvailabilities) {
            let resource = await db.resources.findOne({ id: schedule.resource_id }, client);

            let campField = await resourceToCampField(resource, schedule.pricing_model_id, client);

            if ((campField.water || campField.water == minWater) && (campField.sewers || campField.sewers == minSewers) && campField.electricity >= minElectricity &&
                campField.length >= minLength) {

                let reservationSessions = await db.reservationSessions.find({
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
        res.status(StatusCodes.OK).json(campFields);
    }
    catch (err: any) {
        logger.error(err);

        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
};

router.get('/', async (req: Request, res: Response) => {
    if (configs.fromDb.reservation.reservationType === 'campingField')
        handleCampFieldReservation(req, res);
    else
        handleBaseReservation(req, res);
});

router.post('/lock:id(*)', async (req: Request, res: Response) => {
    let { resourceId, pricingModelId, dayCount, language, adultCount, childCount } = req.body;

    const startDate = moment(req.body.startDate as string).startOf('day').toDate();
    const endDate = moment(req.body.startDate as string).subtract(1, 'days').endOf('day').add(parseInt(dayCount as string), 'days').toDate();

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        let warning: WarningType = 'none';
        let pricingModel: PricingModel = await db.pricingModels.findOne({ id: pricingModelId }, client);

        if (pricingModel.require_weekend_pair_booking && dayCount < 2) {
            if (moment(startDate).day() == 6) {
                dayCount = 2;
                endDate.setDate(endDate.getDate() + 1);
                warning = 'weekend_pair_booking';
            }
            else if (moment(startDate).day() == 0) {
                dayCount = 2;
                if (moment() > moment(startDate).subtract(1, 'days').endOf('day'))
                    endDate.setDate(endDate.getDate() + 1);
                else
                    startDate.setDate(startDate.getDate() - 1);
                warning = 'weekend_pair_booking';
            }
        }

        if (pricingModel.require_full_weekend_booking) {
            if (moment(startDate).day() == 0) {
                startDate.setDate(startDate.getDate() - 1);
                dayCount++;
                warning = 'full_weekend_booking';
            }

            if (moment(endDate).day() == 6) {
                endDate.setDate(endDate.getDate() + 1);
                dayCount++;
                warning = 'full_weekend_booking';
            }
        }

        await db.reservationSessions.delete({ client_ip_address: requestIp.getClientIp(req) }, client);

        let reservationSessions = await db.reservationSessions.find({
            resource_id: resourceId,
            start_date: { $lte: endDate },
            end_date: { $gte: startDate },
            expiration_date: { $gte: new Date() }
        }, null, client);

        if (reservationSessions.length == 0) {
            let reservationSession: ReservationSession = {
                resource_id: resourceId,
                client_ip_address: requestIp.getClientIp(req),
                expiration_date: moment().add(10, 'minutes').toDate(),
                start_date: startDate,
                end_date: endDate,
                pricing_model_id: pricingModelId,
                language: language || 'fr',
                search_params: req.body,
                adult_count: adultCount || 0,
                child_count: childCount || 0,
                warning
            };

            let newReservationSession = await db.reservationSessions.insert(reservationSession, client);

            if (pricingModel)
                newReservationSession.policy = await db.policies.findOne({ id: pricingModel.policy_id }, client);

            var quantity = moment(reservationSession.end_date).diff(moment(reservationSession.start_date), 'days');
            quantity++;

            newReservationSession.pricing_model = pricingModel;

            newReservationSession.invoice = createInvoice({
                pricingModel,
                startDate: reservationSession.start_date,
                quantity,
                adultCount: reservationSession.adult_count,
                childCount: reservationSession.child_count,
            });
            newReservationSession.invoice.status = 'draft';
            newReservationSession.invoice = await db.invoices.insert(newReservationSession.invoice, client);

            await db.reservationSessions.update({ invoice_id: newReservationSession.invoice.id }, { id: newReservationSession.id }, client);

            res.status(StatusCodes.OK).json(newReservationSession);
        }
        else
            res.status(StatusCodes.CONFLICT).json({ error: 'This camp field is already reserved' });

        await client.query('COMMIT');
    } catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});

router.post('/approvepolicy', async (req: Request, res: Response) => {

    const { reservationSessionId, customer, policy } = req.body;

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        await db.reservationSessions.update({ approved_policy: policy, customer }, { id: reservationSessionId }, client);

        res.send(reservationSessionId);

        await client.query('COMMIT');
    } catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});

router.post('/checkout', async (req: Request, res: Response) => {

    const { customer, redirectUrl } = req.body;
    const ipr: ReservationSession = req.body.reservationSession;

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        let reservationSession: ReservationSession = await db.reservationSessions.findOne({ id: ipr.id }, client);

        var quantity = moment(reservationSession.end_date).diff(moment(reservationSession.start_date), 'days');
        quantity++;

        let pricingModel = await db.pricingModels.findOne({ id: reservationSession.pricing_model_id }, client);

        let [session, line_items] = await myStripe.createSession(customer, redirectUrl, pricingModel, reservationSession.start_date, quantity, reservationSession);
        reservationSession.stripe_session_id = session.id;
        reservationSession.customer = customer;

        await db.reservationSessions.update(reservationSession, { id: reservationSession.id }, client);

        res.send({ clientSecret: session.client_secret });

        await client.query('COMMIT');
    } catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});

router.post('/pay', async (req: Request, res: Response) => {

    const { squareToken, squareVerifiedBuyer, customer, reservationSessionId } = req.body;


    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        const newReservationId = crypto.randomUUID();

        let reservationSession: ReservationSession = await db.reservationSessions.findOne({ id: reservationSessionId }, client);
        let invoice = await db.invoices.findOne({ id: reservationSession.invoice_id }, client);

        const paymentId = crypto.randomUUID();
        let paymentRes: any = await mySquare.createPayment(paymentId, invoice.id, squareToken.token, invoice.amount_remaining);
        paymentRes = bigIntToNumber(paymentRes);
        invoice = applyPaymentToInvoice(invoice, paymentRes.payment?.amountMoney?.amount ? paymentRes.payment.amountMoney.amount : 0);
        invoice.reservation_id = newReservationId;
        invoice.customer = customer;

        let payment: Payment = {
            id: paymentId,
            invoice_id: invoice.id,
            reservation_id: newReservationId,
            payment_source: 'square',
            payment_amount: paymentRes.payment?.amountMoney?.amount ? Number(paymentRes.payment.amountMoney.amount) : 0,
            transaction_id: paymentRes.payment?.id,
            provider_payment_info: paymentRes
        };
        await db.payments.insert(payment, client);
        await db.invoices.update(invoice, { id: invoice.id }, client);

        let resource = await db.resources.findOne({ id: reservationSession.resource_id }, client);

        let reservation: Reservation = {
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

        await sendReservationConfirmedNotification(reservation, resource, client, true);

        res.send({});

        await client.query('COMMIT');
    } catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
    finally {
        if (client)
            client.release();
    }
});

router.get('/checkout-status', async (req: Request, res: Response) => {
    const { reservation_session_id } = req.query;
    if (reservation_session_id) {

        let client: null | PoolClient = null;
        try {
            client = await db.getConnection();

            let reservationSession: ReservationSession = await db.reservationSessions.findOne({ id: reservation_session_id }, client);

            if (reservationSession) {
                let reservation: Reservation = await db.reservations.findOne({ reservation_session_id: reservationSession.id }, client);
                //if (reservation && session.payment_status == 'paid' || session.payment_status == 'no_payment_required') {

                reservation.resource = await db.resources.findOne({ id: reservation.resource_id }, client);

                if (reservation.resource.resource_type_id == campingFieldType?.id)
                    reservation.resource = await resourceToCampField(reservation.resource, reservationSession.pricing_model_id, client);
                else
                    reservation.resource = await resourceToReservationAvailableResource(reservation.resource, reservationSession.pricing_model_id, client);

                res.send({ reservation });
                return;
                //}
            }
            res.send({ reservationSession });
        } catch (err: any) {
            logger.error(err);

            res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
        }
        finally {
            if (client)
                client.release();
        }
    }
    else
        res.status(StatusCodes.BAD_REQUEST).json({ error: "Missing session_id" });
});

router.get('/invoice', async (req: Request, res: Response) => {
    const { invoiceId } = req.query;
    if (invoiceId) {

        let client: null | PoolClient = null;
        try {
            client = await db.getConnection();
            let invoice: Invoice = await db.invoices.findOne({ id: invoiceId }, client);
            let reservation: Reservation | null = null;

            if (invoice.reservation_id)
                reservation = await db.reservations.findOne({ id: invoice.reservation_id }, client);

            let payments = await db.payments.find({ invoice_id: invoice.id }, null, client);
            invoice.payments = payments;

            const publicPayments: PublicPayment[] = payments.map(payment => ({
                paymentAmount: payment.payment_amount,
                paymentDate: payment.creation_date!,
                paymentSource: payment.payment_source,
                refundAmount: payment.payment_refund_amount || 0,
                cardId: payment.provider_payment_info.cardDetails?.card?.id || '',
            }));

            const publicInvoice: PublicInvoice = {
                invoiceNumber: invoice.short_id!,
                invoiceUrl: '',
                company: {
                    name: configs.fromDb.company.name,
                    address1: configs.fromDb.company.address1,
                    address2: configs.fromDb.company.address2,
                    city: configs.fromDb.company.city,
                    state: configs.fromDb.company.state,
                    zipcode: configs.fromDb.company.zipcode,
                    country: configs.fromDb.company.country,
                    phone: configs.fromDb.company.phone,
                    email: configs.fromDb.company.email,
                    website: configs.fromDb.company.website
                },
                customer: invoice.customer!,
                creationDate: invoice.creation_date!,
                ReservationStartDate: reservation?.start_date,
                ReservationEndDate: reservation?.end_date,
                total_excluding_tax: invoice.total_excluding_tax,
                total: invoice.total,
                tax: invoice.tax,
                amount_paid: invoice.amount_paid,
                taxes: invoice.taxes,
                lineItems: invoice.line_items!,
                payments: publicPayments
            };

            res.send({ invoice: publicInvoice });
        } catch (err: any) {
            logger.error(err);
            res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
        }
        finally {
            if (client)
                client.release();
        }
    }
    else
        res.status(StatusCodes.BAD_REQUEST).json({ error: "Missing invoiceId" });
});


export default router;