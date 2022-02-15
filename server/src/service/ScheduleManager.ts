import { IReservation } from './../data/IReservation';
import { ISellingModel } from './../data/ISellingModel';
import { ISchedule } from './../data/ISchedule';
import { IResource } from './../data/IResource';
import { ObjectId } from "mongodb";
import db from '../service/db';
import logger from '../tools/Logger';
import moment from 'moment';

export const createOrUpdateSchedules = async (resource_id: string): Promise<boolean> => {

    try {
        // We reset schedule
        await db.sellingModels().deleteMany({ resource_id: resource_id.toString() });

        let resource: IResource = await db.resources().findOne({ _id: new ObjectId(resource_id) });
        let reservations: IReservation[] = await db.reservations().find({ resource_id: resource_id.toString(), scheduledDate: { $gte: moment().startOf('day').toDate() } })
            .sort({ scheduledDate: 1 }).toArray();

        let updateResource = false;
        for (let i = resource.sellingModel_ids.length - 1; i >= 0; i--) {
            let sellingModel_id = resource.sellingModel_ids[i];
            let sellingModel: ISellingModel = await db.sellingModels().findOne({ _id: new ObjectId(sellingModel_id) });

            if (sellingModel) {
                if (moment().startOf('day') < moment(sellingModel.endDate))
                    createSchedule(sellingModel, resource, reservations);
            }
            else {
                resource.sellingModel_ids.splice(i, 1);
                updateResource = true;
            }
        }

        if (updateResource)
            await db.resources().updateOne({ _id: resource._id }, { $set: resource });

        return true;
    } catch (err) {
        logger.error(err);
    }

    return false;

}

const combineDateTime = (date: Date, time: Date): Date => {
    let mDate = moment(date);
    let mTime = moment(time);
    return mDate.add(mTime.hours(), 'hours').add(mTime.minutes(), 'minutes').toDate();
}


const createSchedule = async (sellingModel: ISellingModel, resource: IResource, reservations: IReservation[]): Promise<boolean> => {
    try {

        if (sellingModel.type === 'daily') {

            const startDate = combineDateTime(sellingModel.startDate, sellingModel.startTime);
            const endDate = combineDateTime(sellingModel.endDate, sellingModel.startTime);

            let schedule: ISchedule = {
                _id: new ObjectId(),
                startDateTime: startDate,
                endDateTime: endDate,
                allowOnlineReservation: sellingModel.allowOnlineReservation,
                prevSellingModel_id: null,
                nextSellingModel_id: null,
                resource_id: resource._id,
                sellingModel_id: sellingModel._id
            };

            await db.schedules().insertOne(schedule);

            await sellingModel.unavailableDates.forEach(async (item) => {
                if (sellingModel.type === 'daily') {
                    const unAvailableStartDate = combineDateTime(item.startDate, sellingModel.startTime);
                    const unAvailableEndDate = combineDateTime(item.endDate, sellingModel.startTime);

                    let scheduleEvent: ISchedule = {
                        _id: new ObjectId(),
                        startDateTime: unAvailableStartDate,
                        endDateTime: unAvailableEndDate,
                        allowOnlineReservation: false,
                        prevSellingModel_id: null,
                        nextSellingModel_id: null,
                        resource_id: resource._id,
                        sellingModel_id: sellingModel._id
                    };

                    await addScheduleEvent(resource._id, scheduleEvent);
                }
            });
        }
    } catch (err) {
        logger.error(err);
    }

    return false;
}

const addScheduleEvent = async (resource_id: string, scheduleEvent: ISchedule) => {
    try {
        let cursor = db.schedules().find({ resource_id: resource_id.toString() }).sort({ startDateTime: 1 });
        while (await cursor.hasNext()) {
            let schedule: ISchedule = await cursor.next();
            //Event bigger than schedule
            if (moment(schedule.startDateTime) >= moment(scheduleEvent.startDateTime) && moment(schedule.endDateTime) <= moment(scheduleEvent.endDateTime)) {
                schedule = {
                    ...scheduleEvent, _id: schedule._id,
                    prevSellingModel_id: schedule.prevSellingModel_id,
                    nextSellingModel_id: schedule.nextSellingModel_id
                }
                await db.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
            }
            //Start before
            else if (moment(schedule.startDateTime) > moment(scheduleEvent.startDateTime) && moment(schedule.endDateTime) > moment(scheduleEvent.endDateTime)) {
                schedule.prevSellingModel_id = scheduleEvent._id;
                schedule.startDateTime = moment(scheduleEvent.endDateTime).startOf('hour').add(1, 'hours').toDate();
                scheduleEvent.nextSellingModel_id = schedule._id;
                await db.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
                await db.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
            }
            //Between
            else if (moment(schedule.startDateTime) < moment(scheduleEvent.startDateTime) && moment(schedule.endDateTime) > moment(scheduleEvent.endDateTime)) {
                let endSchedule = { ...schedule, _id: new ObjectId() };

                schedule.nextSellingModel_id = scheduleEvent._id;
                schedule.endDateTime = moment(scheduleEvent.startDateTime).subtract(1, 'hours').endOf('hour').toDate();

                scheduleEvent.prevSellingModel_id = schedule._id;
                scheduleEvent.nextSellingModel_id = endSchedule._id.toString();

                endSchedule.prevSellingModel_id = scheduleEvent._id;
                endSchedule.startDateTime = moment(scheduleEvent.endDateTime).startOf('hour').add(1, 'hours').toDate();

                await db.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
                await db.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
                await db.schedules().updateOne({ _id: endSchedule._id }, { $set: endSchedule }, { upsert: true });
            }
            //End after
            else if (moment(schedule.startDateTime) < moment(scheduleEvent.startDateTime) && moment(schedule.endDateTime) < moment(scheduleEvent.endDateTime)) {
                schedule.nextSellingModel_id = scheduleEvent._id;
                schedule.endDateTime = moment(scheduleEvent.startDateTime).subtract(1, 'hours').endOf('hour').toDate();
                scheduleEvent.prevSellingModel_id = schedule._id;
                await db.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
                await db.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
            }

            return true;
        }
    } catch (err) {
        logger.error(err);
    }

    return false;
}

export const removeReservation = async (reservation: IReservation): Promise<boolean> => {
    try {
        let cursor = db.schedules().find({ reservation_id: reservation._id.toString() });
        while (await cursor.hasNext()) {
            let schedule: ISchedule = await cursor.next();

            let schedulePrev: ISchedule | null = null;
            let scheduleNext: ISchedule | null = null;

            if (schedule.prevSellingModel_id)
                schedulePrev = await db.schedules().findOne({ _id: new ObjectId(schedule.prevSellingModel_id) });

            if (schedule.nextSellingModel_id)
                scheduleNext = await db.schedules().findOne({ _id: new ObjectId(schedule.nextSellingModel_id) });

            if (schedulePrev && scheduleNext && schedulePrev.allowOnlineReservation && !schedulePrev.reservation_id && scheduleNext.allowOnlineReservation && !scheduleNext.reservation_id) {
                schedulePrev.endDateTime = scheduleNext.endDateTime;
                schedulePrev.nextSellingModel_id = scheduleNext.nextSellingModel_id;
                await db.schedules().updateOne({ _id: schedulePrev._id }, { $set: schedulePrev });
                await db.schedules().deleteOne({ _id: schedule._id });
                await db.schedules().deleteOne({ _id: scheduleNext._id });
            }
            else if (schedulePrev && schedulePrev.allowOnlineReservation && !schedulePrev.reservation_id) {
                schedulePrev.endDateTime = schedule.endDateTime;
                schedulePrev.nextSellingModel_id = schedule.nextSellingModel_id;
                await db.schedules().updateOne({ _id: schedulePrev._id }, { $set: schedulePrev });
                await db.schedules().deleteOne({ _id: schedule._id });
            }
            else if (scheduleNext && scheduleNext.allowOnlineReservation && !scheduleNext.reservation_id) {
                scheduleNext.startDateTime = schedule.startDateTime;
                scheduleNext.prevSellingModel_id = schedule.prevSellingModel_id;
                await db.schedules().updateOne({ _id: scheduleNext._id }, { $set: scheduleNext });
                await db.schedules().deleteOne({ _id: schedule._id });
            }
            else {
                schedule.allowOnlineReservation = true;
                delete schedule.reservation_id;
                await db.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
            }
        }

        return true;
    } catch (err) {
        logger.error(err);
    }

    return false;

}
