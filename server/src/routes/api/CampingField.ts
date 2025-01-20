import { PricingModel } from './../../types/PricingModel.d';
import { ReservationSession, Reservation, LineItem } from './../../types/Reservation.d';
import { getElectricityAmp } from '../../tools/ResourceHelper';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';

import * as myStripe from '../../service/StripeManager';

const requestIp = require('request-ip');

const router = Router();
import db from '../../db';
import moment from 'moment';
import { PoolClient } from 'pg';
import { CampField } from '../../types/CampField';
import { Resource, ResourceType } from '../../types/Resource';
import logger from '../../tools/Logger';
import { createLineItems } from '../../tools/InvoiceCreator';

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

router.get('/', async (req: Request, res: Response) => {

    const { arrivalDate, rvLength, rvLengthType, rvType, serviceType, sleepCount, type } = req.query;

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
});

router.post('/lock:id(*)', async (req: Request, res: Response) => {
    const { arrivalDate, serviceType, sleepCount, rvType, rvLengthType, campField } = req.body;

    const startDate = moment(arrivalDate as string).startOf('day').toDate();
    const endDate = moment(arrivalDate as string).subtract(1, 'days').endOf('day').add(parseInt(sleepCount as string), 'days').toDate();

    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        await db.reservationSessions.delete({ client_ip_address: requestIp.getClientIp(req) }, client);

        let reservationSessions = await db.reservationSessions.find({
            resource_id: campField.id,
            start_date: { $lte: endDate },
            end_date: { $gte: startDate },
            expiration_date: { $gte: new Date() }
        }, null, client);

        if (reservationSessions.length == 0) {
            let reservationSession: ReservationSession = {
                resource_id: campField.id,
                client_ip_address: requestIp.getClientIp(req),
                expiration_date: moment().add(10, 'minutes').toDate(),
                start_date: startDate,
                end_date: endDate,
                pricing_model_id: campField.schedule_pricing_model_id
            };

            let newReservationSessions = await db.reservationSessions.insert(reservationSession, client);

            let pricingModel: PricingModel = await db.pricingModels.findOne({ id: reservationSession.pricing_model_id }, client);
            if (pricingModel)
                newReservationSessions.policy = await db.policies.findOne({ id: pricingModel.policy_id }, client);

            res.status(StatusCodes.OK).json(newReservationSessions);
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

        let lineItems = createLineItems(pricingModel, quantity);

        let session = await myStripe.createCampFieldSession(customer, redirectUrl, pricingModel, quantity, reservationSession);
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
                reservation.resource = await resourceToCampField(reservation.resource, reservationSession.pricing_model_id, client);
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

export default router;
