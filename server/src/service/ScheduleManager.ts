import { Resource } from './../types/Resource.d';
import { PricingModel } from './../types/PricingModel.d';
import { Schedule, ScheduleAvailability } from './../types/ScheduleAvailability.d';
import { Reservation } from './../types/Reservation';
import db from '../db';
import logger from '../tools/Logger';
import moment from 'moment';
import { PoolClient } from 'pg';

export const init = async () => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        let resources = await db.resources.find({}, { creation_date: 1 }, client);
        for (let resource of resources)
            await updateResourceSchedules(resource.id, client);

        await client.query('COMMIT');
    }
    catch (err: any) {
        logger.error(err);

        await client.query('ROLLBACK');
    } finally {
        if (client)
            client.release();
    }
}

export const updateResourceSchedules = async (resource_id: string, client: PoolClient): Promise<boolean> => {

    let resource = await db.resources.findOne({ id: resource_id }, client);
    if (resource && resource.pricing_model_ids.length) {
        let reservations = await db.reservations.find({
            resource_id: resource_id,
            end_date: { $gte: moment().subtract(30, 'day').startOf('day').toDate() },
            status: { $ne: 'canceled' }
        }, { start_date: 1 }, client);

        let pricingModels = await db.pricingModels.find({ id: { $in: resource.pricing_model_ids } }, { start_date: 1 }, client);

        if (pricingModels && pricingModels.length)
            await createSchedule(pricingModels, resource, reservations, client);

        return true;
    }
    else {
        await db.scheduleAvailabilities.delete({ resource_id: resource_id }, client);
    }
    return false;
}

const substractSchedule = (schedules: Schedule[], substractBy: Schedule): Schedule[] => {
    let newSchedules: Schedule[] = [];

    for (let schedule of schedules) {

        const scStartDate = moment(schedule.start_date);
        const scEndDate = moment(schedule.end_date);
        const subStartDate = moment(substractBy.start_date);
        const subEndDate = moment(substractBy.end_date);

        if (scStartDate >= subStartDate && scEndDate <= subEndDate) { //All
        }
        else if (scStartDate <= subStartDate && scEndDate >= subEndDate) { //Between
            if (scStartDate < subStartDate)
                newSchedules.push({ ...schedule, start_date: scStartDate.toDate(), end_date: moment(subStartDate).subtract(1, 's').toDate() });
            if (scEndDate > subEndDate) {
                const noIdSchedule: any = { ...schedule, start_date: moment(substractBy.end_date).add(1, 's').toDate(), end_date: scEndDate.toDate() };
                if (noIdSchedule.id)
                    delete noIdSchedule.id;
                newSchedules.push(noIdSchedule);
            }
        }
        else if (scStartDate >= subStartDate && scStartDate < subEndDate) { //At start
            newSchedules.push({ ...schedule, start_date: subEndDate.add(1, 's').toDate(), end_date: scEndDate.toDate() });
        }
        else if (scEndDate > subStartDate && scEndDate <= subEndDate) { //At end
            newSchedules.push({ ...schedule, start_date: scStartDate.toDate(), end_date: subStartDate.subtract(1, 's').toDate() });
        }
        else //No change
            newSchedules.push(schedule);
    }

    return newSchedules;
}

interface PricingSchedule extends Schedule {
    pricing_model_id: string,
    allow_online_reservation: boolean
}

const createSchedule = async (pricingModels: PricingModel[], resource: Resource, reservations: Reservation[], client: PoolClient): Promise<ScheduleAvailability[]> => {
    try {
        let newSchedules: PricingSchedule[] = [];
        let lastEndDate: Date | null = null;
        for (let pricingModel of pricingModels) {
            if (!lastEndDate || lastEndDate < pricingModel.end_date) {

                if (pricingModel.type == 'daily') {
                    pricingModel.start_date = moment(pricingModel.start_date).startOf('day').toDate();
                    pricingModel.end_date = moment(pricingModel.end_date).endOf('day').toDate();
                }

                let startDate = pricingModel.start_date;

                if (lastEndDate && lastEndDate > pricingModel.start_date)
                    startDate = moment(lastEndDate).add(1, 's').toDate();

                if (pricingModel.end_date) {

                    let allow_online_reservation = true;
                    if (resource.allow_online_reservation === false || pricingModel.allow_online_reservation === false)
                        allow_online_reservation = false;

                    let schedule: PricingSchedule[] = [{
                        start_date: startDate,
                        end_date: pricingModel.end_date,
                        pricing_model_id: pricingModel.id,
                        allow_online_reservation: allow_online_reservation
                    }];

                    if (pricingModel.unavailable_dates.length) {
                        for (let unavailable_date of pricingModel.unavailable_dates)
                            schedule = newSchedules.concat(substractSchedule(schedule, unavailable_date) as PricingSchedule[]);
                    }
                    newSchedules = newSchedules.concat(schedule);
                }
            }
        }

        for (let reservation of reservations)
            newSchedules = substractSchedule(newSchedules, reservation) as PricingSchedule[];

        await db.scheduleAvailabilities.delete({ resource_id: resource.id }, client);

        let scheduleAvailabilities = newSchedules.map(newSchedule => {
            return {
                ...newSchedule,
                resource_id: resource.id,
                resource_type_id: resource.resource_type_id
            }
        });

        for (let scheduleAvailability of scheduleAvailabilities) {
            await db.scheduleAvailabilities.insert(scheduleAvailability, client);
        }

        return scheduleAvailabilities;
    } catch (err) {
        logger.error(err);
    }

    return [];
}

const addEventToScheduleAvailabilities = async (schedules: ScheduleAvailability[], event: Schedule, client: PoolClient) => {
    let newSchedules = substractSchedule(schedules, event);

    for (const oldSchedule of schedules)
        await db.scheduleAvailabilities.delete({ id: oldSchedule.id }, client);

    for (const newSchedule of newSchedules)
        await db.scheduleAvailabilities.insert(newSchedule, client);
}

export const addReservationToSchedule = async (reservation: Reservation, client: PoolClient): Promise<Reservation | null> => {

    try {
        let oldSchedules = await db.scheduleAvailabilities.find({
            start_date: { $lte: reservation.start_date },
            end_date: { $gte: reservation.end_date },
            resource_id: reservation.resource_id
        }, { start_date: 1 }, client);

        if (oldSchedules.length >= 1)
            await addEventToScheduleAvailabilities(oldSchedules, reservation, client);
        else {
            let beforeSchedules = await db.scheduleAvailabilities.find({
                start_date: { $lte: reservation.start_date },
                end_date: { $gt: reservation.start_date, $lt: reservation.end_date },
                resource_id: reservation.resource_id
            }, { start_date: 1 }, client);

            if (beforeSchedules.length >= 1)
                await addEventToScheduleAvailabilities(beforeSchedules, reservation, client);

            let whileSchedules = await db.scheduleAvailabilities.find({
                start_date: { $gt: reservation.start_date },
                end_date: { $lt: reservation.end_date },
                resource_id: reservation.resource_id
            }, { start_date: 1 }, client);

            if (whileSchedules.length >= 1) {
                for (const oldSchedule of whileSchedules)
                    await db.scheduleAvailabilities.delete({ id: oldSchedule.id }, client);
            }

            let afterSchedules = await db.scheduleAvailabilities.find({
                start_date: { $gt: reservation.start_date, $lt: reservation.end_date },
                end_date: { $gte: reservation.end_date },
                resource_id: reservation.resource_id
            }, { start_date: 1 }, client);

            if (afterSchedules.length >= 1)
                await addEventToScheduleAvailabilities(afterSchedules, reservation, client);
        }

        const newReservation = await db.reservations.insert(reservation, client);

        return newReservation;
    } catch (err) {
        logger.error(err);
    }
    return null;
}

export const removeReservationFromSchedule = async (reservation: Reservation, client: PoolClient): Promise<boolean> => {

    reservation.status = 'canceled';
    await db.reservations.update(reservation, { id: reservation.id }, client);

    //await db.reservations.delete({ id: reservation.id }, client);
    await updateResourceSchedules(reservation.resource_id, client);

    return false;
}
