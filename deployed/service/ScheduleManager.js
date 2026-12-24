"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeReservationFromSchedule = exports.addReservationToSchedule = exports.updateResourceSchedules = exports.init = void 0;
const db_1 = __importDefault(require("../db"));
const Logger_1 = __importDefault(require("../tools/Logger"));
const moment_1 = __importDefault(require("moment"));
const init = async () => {
    let client = null;
    try {
        client = await db_1.default.getConnection();
        await client.query('BEGIN');
        let resources = await db_1.default.resources.find({}, { creation_date: 1 }, client);
        for (let resource of resources)
            await (0, exports.updateResourceSchedules)(resource.id, client);
        await client.query('COMMIT');
    }
    catch (err) {
        Logger_1.default.error(err);
        if (client)
            await client.query('ROLLBACK');
    }
    finally {
        if (client)
            client.release();
    }
};
exports.init = init;
const updateResourceSchedules = async (resource_id, client) => {
    let resource = await db_1.default.resources.findOne({ id: resource_id }, client);
    if (resource && resource.pricing_model_ids.length) {
        let reservations = await db_1.default.reservations.find({
            resource_id: resource_id,
            end_date: { $gte: (0, moment_1.default)().subtract(30, 'day').startOf('day').toDate() },
            status: { $ne: 'canceled' }
        }, { start_date: 1 }, client);
        let pricingModels = await db_1.default.pricingModels.find({ id: { $in: resource.pricing_model_ids } }, { start_date: 1 }, client);
        if (pricingModels && pricingModels.length)
            await createSchedule(pricingModels, resource, reservations, client);
        return true;
    }
    else {
        await db_1.default.scheduleAvailabilities.delete({ resource_id: resource_id }, client);
    }
    return false;
};
exports.updateResourceSchedules = updateResourceSchedules;
const substractSchedule = (schedules, substractBy) => {
    let newSchedules = [];
    for (let schedule of schedules) {
        const scStartDate = (0, moment_1.default)(schedule.start_date);
        const scEndDate = (0, moment_1.default)(schedule.end_date);
        const subStartDate = (0, moment_1.default)(substractBy.start_date);
        const subEndDate = (0, moment_1.default)(substractBy.end_date);
        if (scStartDate >= subStartDate && scEndDate <= subEndDate) { //All
        }
        else if (scStartDate <= subStartDate && scEndDate >= subEndDate) { //Between
            if (scStartDate < subStartDate)
                newSchedules.push({ ...schedule, start_date: scStartDate.toDate(), end_date: (0, moment_1.default)(subStartDate).subtract(1, 's').toDate() });
            if (scEndDate > subEndDate) {
                const noIdSchedule = { ...schedule, start_date: (0, moment_1.default)(substractBy.end_date).add(1, 's').toDate(), end_date: scEndDate.toDate() };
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
};
const createSchedule = async (pricingModels, resource, reservations, client) => {
    try {
        let newSchedules = [];
        let lastEndDate = null;
        for (let pricingModel of pricingModels) {
            if (!lastEndDate || lastEndDate < pricingModel.end_date) {
                if (pricingModel.type == 'daily') {
                    pricingModel.start_date = (0, moment_1.default)(pricingModel.start_date).startOf('day').toDate();
                    pricingModel.end_date = (0, moment_1.default)(pricingModel.end_date).endOf('day').toDate();
                }
                let startDate = pricingModel.start_date;
                if (lastEndDate && lastEndDate > pricingModel.start_date)
                    startDate = (0, moment_1.default)(lastEndDate).add(1, 's').toDate();
                if (pricingModel.end_date) {
                    let allow_online_reservation = true;
                    if (resource.allow_online_reservation === false || pricingModel.allow_online_reservation === false)
                        allow_online_reservation = false;
                    let schedule = [{
                            start_date: startDate,
                            end_date: pricingModel.end_date,
                            pricing_model_id: pricingModel.id,
                            allow_online_reservation: allow_online_reservation
                        }];
                    if (pricingModel.unavailable_dates.length) {
                        for (let unavailable_date of pricingModel.unavailable_dates)
                            schedule = newSchedules.concat(substractSchedule(schedule, unavailable_date));
                    }
                    newSchedules = newSchedules.concat(schedule);
                }
            }
        }
        for (let reservation of reservations)
            newSchedules = substractSchedule(newSchedules, reservation);
        await db_1.default.scheduleAvailabilities.delete({ resource_id: resource.id }, client);
        let scheduleAvailabilities = newSchedules.map(newSchedule => {
            return {
                ...newSchedule,
                resource_id: resource.id,
                resource_type_id: resource.resource_type_id
            };
        });
        for (let scheduleAvailability of scheduleAvailabilities) {
            await db_1.default.scheduleAvailabilities.insert(scheduleAvailability, client);
        }
        return scheduleAvailabilities;
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    return [];
};
const addEventToScheduleAvailabilities = async (schedules, event, client) => {
    let newSchedules = substractSchedule(schedules, event);
    for (const oldSchedule of schedules)
        await db_1.default.scheduleAvailabilities.delete({ id: oldSchedule.id }, client);
    for (const newSchedule of newSchedules)
        await db_1.default.scheduleAvailabilities.insert(newSchedule, client);
};
const addReservationToSchedule = async (reservation, client) => {
    try {
        let oldSchedules = await db_1.default.scheduleAvailabilities.find({
            start_date: { $lte: reservation.start_date },
            end_date: { $gte: reservation.end_date },
            resource_id: reservation.resource_id
        }, { start_date: 1 }, client);
        if (oldSchedules.length >= 1)
            await addEventToScheduleAvailabilities(oldSchedules, reservation, client);
        else {
            let beforeSchedules = await db_1.default.scheduleAvailabilities.find({
                start_date: { $lte: reservation.start_date },
                end_date: { $gt: reservation.start_date, $lt: reservation.end_date },
                resource_id: reservation.resource_id
            }, { start_date: 1 }, client);
            if (beforeSchedules.length >= 1)
                await addEventToScheduleAvailabilities(beforeSchedules, reservation, client);
            let whileSchedules = await db_1.default.scheduleAvailabilities.find({
                start_date: { $gt: reservation.start_date },
                end_date: { $lt: reservation.end_date },
                resource_id: reservation.resource_id
            }, { start_date: 1 }, client);
            if (whileSchedules.length >= 1) {
                for (const oldSchedule of whileSchedules)
                    await db_1.default.scheduleAvailabilities.delete({ id: oldSchedule.id }, client);
            }
            let afterSchedules = await db_1.default.scheduleAvailabilities.find({
                start_date: { $gt: reservation.start_date, $lt: reservation.end_date },
                end_date: { $gte: reservation.end_date },
                resource_id: reservation.resource_id
            }, { start_date: 1 }, client);
            if (afterSchedules.length >= 1)
                await addEventToScheduleAvailabilities(afterSchedules, reservation, client);
        }
        return await db_1.default.reservations.insert(reservation, client);
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    return null;
};
exports.addReservationToSchedule = addReservationToSchedule;
const removeReservationFromSchedule = async (reservation, client) => {
    reservation.status = 'canceled';
    await db_1.default.reservations.update(reservation, { id: reservation.id }, client);
    //await db.reservations.delete({ id: reservation.id }, client);
    await (0, exports.updateResourceSchedules)(reservation.resource_id, client);
    return false;
};
exports.removeReservationFromSchedule = removeReservationFromSchedule;
//# sourceMappingURL=ScheduleManager.js.map