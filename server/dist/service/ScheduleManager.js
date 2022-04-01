"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeReservation = exports.addReservation = exports.updateReservation = exports.createOrUpdateSchedules = void 0;
const tslib_1 = require("tslib");
const mongodb_1 = require("mongodb");
const db_1 = tslib_1.__importDefault(require("../service/db"));
const Logger_1 = tslib_1.__importDefault(require("../tools/Logger"));
const moment_1 = tslib_1.__importDefault(require("moment"));
const createOrUpdateSchedules = (resource_id) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        yield db_1.default.schedules().deleteMany({ resource_id: resource_id });
        let resource = yield db_1.default.resources().findOne({ _id: resource_id });
        let reservations = yield db_1.default.reservations().find({ resource_id: resource_id, scheduledDate: { $gte: moment_1.default().startOf('day').toDate() } })
            .sort({ scheduledDate: 1 }).toArray();
        let sellingModel = yield db_1.default.sellingModels().findOne({ appliedOnResourceType_ids: resource.resourceType_id });
        if (sellingModel)
            createSchedule(sellingModel, resource, reservations);
        return true;
    }
    catch (err) {
        Logger_1.default.error(err);
    }
    return false;
});
exports.createOrUpdateSchedules = createOrUpdateSchedules;
const combineDateTime = (date, time) => {
    let mDate = moment_1.default(date);
    let mTime = moment_1.default(time);
    return mDate.add(mTime.hours(), 'hours').add(mTime.minutes(), 'minutes').toDate();
};
const createSchedule = (sellingModel, resource, reservations) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    try {
        if (sellingModel.type === 'daily') {
            const startDate = combineDateTime(sellingModel.startDate, sellingModel.startTime);
            const endDate = combineDateTime(sellingModel.endDate, sellingModel.startTime);
            let schedule = {
                _id: new mongodb_1.ObjectId(),
                startDateTime: startDate,
                endDateTime: endDate,
                allowOnlineReservation: sellingModel.allowOnlineReservation,
                prevSellingModel_id: null,
                nextSellingModel_id: null,
                resource_id: resource._id,
                resourceType_id: resource.resourceType_id,
                sellingModel_id: sellingModel._id
            };
            yield db_1.default.schedules().insertOne(schedule);
            yield sellingModel.unavailableDates.forEach((item) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                if (sellingModel.type === 'daily') {
                    const unAvailableStartDate = combineDateTime(item.startDate, sellingModel.startTime);
                    const unAvailableEndDate = combineDateTime(item.endDate, sellingModel.startTime);
                    let scheduleEvent = {
                        _id: new mongodb_1.ObjectId(),
                        startDateTime: unAvailableStartDate,
                        endDateTime: unAvailableEndDate,
                        allowOnlineReservation: false,
                        prevSellingModel_id: null,
                        nextSellingModel_id: null,
                        resource_id: resource._id,
                        resourceType_id: resource.resourceType_id,
                        sellingModel_id: sellingModel._id
                    };
                    yield addScheduleEvent(resource._id, scheduleEvent);
                }
            }));
            yield reservations.forEach((item) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
                yield exports.addReservation(item, sellingModel, resource);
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
            if (moment_1.default(schedule.startDateTime) >= moment_1.default(scheduleEvent.startDateTime) && moment_1.default(schedule.endDateTime) <= moment_1.default(scheduleEvent.endDateTime)) {
                schedule = Object.assign(Object.assign({}, scheduleEvent), { _id: schedule._id, prevSellingModel_id: schedule.prevSellingModel_id, nextSellingModel_id: schedule.nextSellingModel_id });
                yield db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
            }
            else if (moment_1.default(schedule.startDateTime) > moment_1.default(scheduleEvent.startDateTime) && moment_1.default(schedule.endDateTime) > moment_1.default(scheduleEvent.endDateTime)) {
                schedule.prevSellingModel_id = scheduleEvent._id;
                schedule.startDateTime = moment_1.default(scheduleEvent.endDateTime).startOf('hour').add(1, 'hours').toDate();
                scheduleEvent.nextSellingModel_id = schedule._id;
                yield db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
                yield db_1.default.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
            }
            else if (moment_1.default(schedule.startDateTime) < moment_1.default(scheduleEvent.startDateTime) && moment_1.default(schedule.endDateTime) > moment_1.default(scheduleEvent.endDateTime)) {
                let endSchedule = Object.assign(Object.assign({}, schedule), { _id: new mongodb_1.ObjectId() });
                schedule.nextSellingModel_id = scheduleEvent._id;
                schedule.endDateTime = moment_1.default(scheduleEvent.startDateTime).subtract(1, 'hours').endOf('hour').toDate();
                scheduleEvent.prevSellingModel_id = schedule._id;
                scheduleEvent.nextSellingModel_id = endSchedule._id;
                endSchedule.prevSellingModel_id = scheduleEvent._id;
                endSchedule.startDateTime = moment_1.default(scheduleEvent.endDateTime).startOf('hour').add(1, 'hours').toDate();
                yield db_1.default.schedules().updateOne({ _id: schedule._id }, { $set: schedule });
                yield db_1.default.schedules().updateOne({ _id: scheduleEvent._id }, { $set: scheduleEvent }, { upsert: true });
                yield db_1.default.schedules().updateOne({ _id: endSchedule._id }, { $set: endSchedule }, { upsert: true });
            }
            else if (moment_1.default(schedule.startDateTime) < moment_1.default(scheduleEvent.startDateTime) && moment_1.default(schedule.endDateTime) < moment_1.default(scheduleEvent.endDateTime)) {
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
const updateReservation = (reservation) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    exports.removeReservation(reservation);
    exports.addReservation(reservation, null, null);
});
exports.updateReservation = updateReservation;
const addReservation = (reservation, sellingModel, resource) => tslib_1.__awaiter(void 0, void 0, void 0, function* () {
    let sellingModel_ = sellingModel;
    if (!sellingModel_)
        sellingModel_ = yield db_1.default.sellingModels().findOne({ appliedOnResourceType_ids: reservation.resource_id });
    let resource_ = resource;
    if (!resource_)
        resource_ = yield db_1.default.resources().findOne({ _id: reservation.resource_id });
    if (sellingModel_ && sellingModel_.type === 'daily') {
        let startDate = reservation.scheduledDate;
        let endDate = moment_1.default(startDate).add(reservation.duration, 'days').toDate();
        if (startDate && endDate) {
            let scheduleEvent = {
                _id: new mongodb_1.ObjectId(),
                startDateTime: startDate,
                endDateTime: endDate,
                allowOnlineReservation: false,
                reservation_id: reservation._id,
                prevSellingModel_id: null,
                nextSellingModel_id: null,
                resource_id: reservation.resource_id,
                resourceType_id: resource_ === null || resource_ === void 0 ? void 0 : resource_.resourceType_id,
                sellingModel_id: sellingModel_._id
            };
            yield addScheduleEvent(reservation.resource_id, scheduleEvent);
        }
    }
});
exports.addReservation = addReservation;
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
