"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeReservation = exports.createOrUpdateSchedules = void 0;
const tslib_1 = require("tslib");
const mongodb_1 = require("mongodb");
const db_1 = tslib_1.__importDefault(require("../service/db"));
const Logger_1 = tslib_1.__importDefault(require("../tools/Logger"));
const moment_1 = tslib_1.__importDefault(require("moment"));
const createOrUpdateSchedules = (resource_id) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        yield db_1.default.sellingModels().deleteMany({ ressource_id: resource_id });
        let resource = yield db_1.default.resources().findOne({ _id: new mongodb_1.ObjectId(resource_id) });
        if (resource.sellingModel_ids.length) {
            let cursor = db_1.default.sellingModels().find({ _id: { $in: resource.sellingModel_ids } });
            while (yield cursor.hasNext()) {
                let sellingModel = yield cursor.next();
            }
        }
        return true;
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    return false;
});
exports.createOrUpdateSchedules = createOrUpdateSchedules;
const createSchedule = (sellingModel, resource) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        if (sellingModel.type === 'daily') {
            const startDate = moment_1.default(sellingModel.startDate).startOf('day')
                .add(sellingModel.startTime.getHours(), 'hours')
                .add(sellingModel.startTime.getMinutes(), 'minutes').toDate();
            const endDate = moment_1.default(sellingModel.startDate).endOf('day')
                .add(sellingModel.startTime.getHours(), 'hours')
                .add(sellingModel.startTime.getMinutes(), 'minutes').toDate();
            let schedule = {
                _id: new mongodb_1.ObjectId(),
                startDateTime: startDate,
                endDateTime: endDate,
                allowOnlineReservation: sellingModel.allowOnlineReservation,
                prevSellingModel_id: null,
                nextSellingModel_id: null,
                resource_id: resource._id,
                sellingModel_id: sellingModel._id
            };
            yield db_1.default.schedules().insertOne(schedule);
            yield sellingModel.unavailableDates.forEach((item) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                if (sellingModel.type === 'daily') {
                    const unAvailableStartDate = moment_1.default(item.startDate).startOf('day')
                        .add(sellingModel.startTime.getHours(), 'hours')
                        .add(sellingModel.startTime.getMinutes(), 'minutes').toDate();
                    const unAvailableEndDate = moment_1.default(item.endDate).endOf('day')
                        .add(sellingModel.startTime.getHours(), 'hours')
                        .add(sellingModel.startTime.getMinutes(), 'minutes').toDate();
                    let scheduleEvent = {
                        _id: new mongodb_1.ObjectId(),
                        startDateTime: unAvailableStartDate,
                        endDateTime: unAvailableEndDate,
                        allowOnlineReservation: false,
                        prevSellingModel_id: null,
                        nextSellingModel_id: null,
                        resource_id: resource._id,
                        sellingModel_id: sellingModel._id
                    };
                    yield addScheduleEvent(resource._id, scheduleEvent);
                }
            }));
        }
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    return false;
});
const addScheduleEvent = (resource_id, scheduleEvent) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        let cursor = db_1.default.schedules().find({ resource_id: resource_id }).sort({ startDateTime: 1 });
        while (yield cursor.hasNext()) {
            let schedule = yield cursor.next();
            if (schedule.startDateTime >= scheduleEvent.startDateTime && schedule.endDateTime <= scheduleEvent.endDateTime) {
                schedule = Object.assign(Object.assign({}, scheduleEvent), { _id: schedule._id, prevSellingModel_id: schedule.prevSellingModel_id, nextSellingModel_id: schedule.nextSellingModel_id });
                yield db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
            }
            else if (schedule.startDateTime > scheduleEvent.startDateTime && schedule.endDateTime > scheduleEvent.endDateTime) {
                schedule.prevSellingModel_id = scheduleEvent._id;
                schedule.startDateTime = moment_1.default(scheduleEvent.endDateTime).startOf('hour').add(1, 'hours').toDate();
                scheduleEvent.nextSellingModel_id = schedule._id;
                yield db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
                yield db_1.default.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
            }
            else if (schedule.startDateTime < scheduleEvent.startDateTime && schedule.endDateTime > scheduleEvent.endDateTime) {
                let endSchedule = Object.assign(Object.assign({}, schedule), { _id: new mongodb_1.ObjectId() });
                schedule.nextSellingModel_id = scheduleEvent._id;
                schedule.endDateTime = moment_1.default(scheduleEvent.startDateTime).subtract(1, 'hours').endOf('hour').toDate();
                scheduleEvent.prevSellingModel_id = schedule._id;
                scheduleEvent.nextSellingModel_id = endSchedule._id.toString();
                endSchedule.prevSellingModel_id = scheduleEvent._id;
                endSchedule.startDateTime = moment_1.default(scheduleEvent.endDateTime).startOf('hour').add(1, 'hours').toDate();
                yield db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
                yield db_1.default.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
                yield db_1.default.schedules().updateOne({ _id: endSchedule._id }, { $set: endSchedule }, { upsert: true });
            }
            else if (schedule.startDateTime < scheduleEvent.startDateTime && schedule.endDateTime < scheduleEvent.endDateTime) {
                schedule.nextSellingModel_id = scheduleEvent._id;
                schedule.endDateTime = moment_1.default(scheduleEvent.startDateTime).subtract(1, 'hours').endOf('hour').toDate();
                scheduleEvent.prevSellingModel_id = schedule._id;
                yield db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
                yield db_1.default.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
            }
            return true;
        }
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    return false;
});
const removeReservation = (reservation) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        let cursor = db_1.default.schedules().find({ reservation_id: reservation._id });
        while (yield cursor.hasNext()) {
            let schedule = yield cursor.next();
            let schedulePrev = null;
            let scheduleNext = null;
            if (schedule.prevSellingModel_id)
                schedulePrev = yield db_1.default.schedules().findOne({ _id: new mongodb_1.ObjectId(schedule.prevSellingModel_id) });
            if (schedule.nextSellingModel_id)
                scheduleNext = yield db_1.default.schedules().findOne({ _id: new mongodb_1.ObjectId(schedule.nextSellingModel_id) });
            if (schedulePrev && scheduleNext && schedulePrev.allowOnlineReservation && !schedulePrev.reservation_id && scheduleNext.allowOnlineReservation && !scheduleNext.reservation_id) {
                schedulePrev.endDateTime = scheduleNext.endDateTime;
                schedulePrev.nextSellingModel_id = scheduleNext.nextSellingModel_id;
                yield db_1.default.schedules().updateOne({ _id: schedulePrev._id }, { $set: schedulePrev });
                yield db_1.default.schedules().deleteOne({ _id: schedule._id });
                yield db_1.default.schedules().deleteOne({ _id: scheduleNext._id });
            }
            else if (schedulePrev && schedulePrev.allowOnlineReservation && !schedulePrev.reservation_id) {
                schedulePrev.endDateTime = schedule.endDateTime;
                schedulePrev.nextSellingModel_id = schedule.nextSellingModel_id;
                yield db_1.default.schedules().updateOne({ _id: schedulePrev._id }, { $set: schedulePrev });
                yield db_1.default.schedules().deleteOne({ _id: schedule._id });
            }
            else if (scheduleNext && scheduleNext.allowOnlineReservation && !scheduleNext.reservation_id) {
                scheduleNext.startDateTime = schedule.startDateTime;
                scheduleNext.prevSellingModel_id = schedule.prevSellingModel_id;
                yield db_1.default.schedules().updateOne({ _id: scheduleNext._id }, { $set: scheduleNext });
                yield db_1.default.schedules().deleteOne({ _id: schedule._id });
            }
            else {
                schedule.allowOnlineReservation = true;
                delete schedule.reservation_id;
                yield db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
            }
        }
        return true;
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    return false;
});
exports.removeReservation = removeReservation;
