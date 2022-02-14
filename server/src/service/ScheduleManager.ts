import { ISchedule } from './../data/ISchedule';
import { IResource } from './../data/IResource';
import { ObjectId } from "mongodb";
import { IReservation } from "../data/IReservation"
import db from '../service/db';
import { ISellingModel } from '../data/ISellingModel';
import logger from '../tools/Logger';
import { ISchedule } from '../data/ISchedule';
import moment from 'moment';

export const createSchedule = async (sellingModel_id: string, resource_id: string): Promise<boolean> => {
    try {
        const sellingModel: ISellingModel = await db.sellingModels().findOne({ _id: new ObjectId(sellingModel_id) });
        const resource: IResource = await db.resources().findOne({ _id: new ObjectId(resource_id) });

        if (sellingModel) {
            if (resource) {
                if (sellingModel.sellingSchedule.type === 'daily') {

                    const startDate = moment(sellingModel.sellingSchedule.startDate).startOf('day')
                        .add(sellingModel.sellingSchedule.startTime.getHours(), 'hours')
                        .add(sellingModel.sellingSchedule.startTime.getMinutes(), 'minutes').toDate();
                    const endDate = moment(sellingModel.sellingSchedule.startDate).endOf('day')
                        .add(sellingModel.sellingSchedule.startTime.getHours(), 'hours')
                        .add(sellingModel.sellingSchedule.startTime.getMinutes(), 'minutes').toDate();

                    let schedule: ISchedule = {
                        _id: new ObjectId(),
                        startDateTime: startDate,
                        endDateTime: endDate,
                        allowOnlineReservation: sellingModel.allowOnlineReservation,
                        prevSellingModel_id: null,
                        nextSellingModel_id: null,
                        resource_id: resource_id,
                        sellingModel_id: sellingModel._id
                    };

                    await db.schedules().insertOne(schedule);

                    await sellingModel.sellingSchedule.unavailableDates.forEach(async (item) => {
                        if (sellingModel.sellingSchedule.type === 'daily') {
                            const unAvailableStartDate = moment(item.startDate).startOf('day')
                                .add(sellingModel.sellingSchedule.startTime.getHours(), 'hours')
                                .add(sellingModel.sellingSchedule.startTime.getMinutes(), 'minutes').toDate();
                            const unAvailableEndDate = moment(item.endDate).endOf('day')
                                .add(sellingModel.sellingSchedule.startTime.getHours(), 'hours')
                                .add(sellingModel.sellingSchedule.startTime.getMinutes(), 'minutes').toDate();

                            let scheduleEvent: ISchedule = {
                                _id: new ObjectId(),
                                startDateTime: unAvailableStartDate,
                                endDateTime: unAvailableEndDate,
                                allowOnlineReservation: false,
                                prevSellingModel_id: null,
                                nextSellingModel_id: null,
                                resource_id: resource_id,
                                sellingModel_id: sellingModel._id
                            };

                            await addScheduleEvent(resource_id, scheduleEvent);
                        }
                    });
                }
            }
            else {
                logger.error('createSchedule : resource not found ' + resource_id);
                return false;
            }
        }
        else {
            logger.error('createSchedule : sellingModel not found ' + sellingModel_id);
            return false;
        }
    } catch (err) {
        logger.error(err);
    }

    return false;
}

export const addScheduleEvent = async (resource_id: string, scheduleEvent: ISchedule) => {
    let cursor = db.schedules().find({ resource_id: new ObjectId(resource_id) }).sort({ startDateTime: 1 });
    while (await cursor.hasNext()) {
        let schedule: ISchedule = await cursor.next();
        //Event bigger than schedule
        if (schedule.startDateTime >= scheduleEvent.startDateTime && schedule.endDateTime <= scheduleEvent.endDateTime) {
            schedule = {
                ...scheduleEvent, _id: schedule._id,
                prevSellingModel_id: schedule.prevSellingModel_id,
                nextSellingModel_id: schedule.nextSellingModel_id
            }
            await db.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
        }
        //Start before
        else if (schedule.startDateTime > scheduleEvent.startDateTime && schedule.endDateTime > scheduleEvent.endDateTime) {
            schedule.prevSellingModel_id = scheduleEvent._id;
            schedule.startDateTime = moment(scheduleEvent.endDateTime).startOf('hour').add(1, 'hours').toDate();
            scheduleEvent.nextSellingModel_id = schedule._id;
            await db.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
            await db.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
        }
        //Between
        else if (schedule.startDateTime < scheduleEvent.startDateTime && schedule.endDateTime > scheduleEvent.endDateTime) {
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
        else if (schedule.startDateTime < scheduleEvent.startDateTime && schedule.endDateTime < scheduleEvent.endDateTime) {
            schedule.nextSellingModel_id = scheduleEvent._id;
            schedule.endDateTime = moment(scheduleEvent.startDateTime).subtract(1, 'hours').endOf('hour').toDate();
            scheduleEvent.prevSellingModel_id = schedule._id;
            await db.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
            await db.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
        }
    }

}

export const cancelReservation = async (reservation: IReservation): Promise<boolean> => {

    return true;
}
